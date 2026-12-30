<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\IdempotencyKey;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Payment\PaymentProvider;
use App\Services\Sms\SmsProvider;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Mockery;
use RuntimeException;
use Tests\ApiTestCase;

class PaymentLinkTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        config(['app.url' => 'https://dev.otragh3.ir']);
    }

    public function test_admin_can_create_a_payment_link_for_an_unpaid_invoice_without_persisting_the_raw_token(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();

        $idempotencyKey = (string) Str::uuid();
        $response = $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $idempotencyKey,
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
            'send_sms' => false,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.link.order_id', $order->id)
            ->assertJsonPath('data.link.status', 'active');

        $url = (string) $response->json('data.link.url');
        $this->assertMatchesRegularExpression('#/pay/[A-Za-z0-9._-]{24,64}$#', $url);
        $rawToken = basename($url);

        $this->assertDatabaseHas('payment_links', [
            'order_id' => $order->id,
            'status' => 'active',
            'token_hash' => hash('sha256', $rawToken),
            'payable_amount' => $order->total_amount,
        ]);
        $this->assertDatabaseMissing('payment_links', ['token_hash' => $rawToken]);
        $this->assertDatabaseMissing('payment_links', ['token_encrypted' => $rawToken]);
        $idempotencyRecord = IdempotencyKey::query()->where('key', $idempotencyKey)->firstOrFail();
        $this->assertStringNotContainsString($rawToken, json_encode($idempotencyRecord->response_body, JSON_THROW_ON_ERROR));

        $replay = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => $idempotencyKey,
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
            'send_sms' => false,
        ]);
        $replay->assertCreated();
        $this->assertSame($url, $replay->json('data.link.url'));
        $this->assertSame(1, DB::table('payment_links')->where('order_id', $order->id)->count());
    }

    public function test_public_payment_link_view_does_not_expose_customer_pii_or_internal_notes(): void
    {
        $order = $this->createUnpaidOrder();
        $token = 'PublicToken1234567890123';
        $this->createActiveLink($order, $token);

        $this->getJson('/api/v1/payment-links/'.$token)
            ->assertOk()
            ->assertJsonPath('data.order_number', $order->order_number)
            ->assertJsonMissingPath('data.customer_name')
            ->assertJsonMissingPath('data.customer_phone')
            ->assertJsonMissingPath('data.internal_notes')
            ->assertJsonMissingPath('data.token_hash');
    }

    public function test_creating_a_replacement_link_disables_the_previous_active_link(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();

        $first = $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
        ])->assertCreated();

        $firstToken = basename((string) $first->json('data.link.url'));

        $second = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 48,
        ])->assertCreated();

        $secondToken = basename((string) $second->json('data.link.url'));
        $this->assertNotSame($firstToken, $secondToken);
        $this->assertDatabaseHas('payment_links', [
            'token_hash' => hash('sha256', $firstToken),
            'status' => 'disabled',
            'active_order_id' => null,
        ]);
        $this->assertDatabaseHas('payment_links', [
            'token_hash' => hash('sha256', $secondToken),
            'status' => 'active',
            'active_order_id' => $order->id,
        ]);
    }

    public function test_changing_invoice_payment_method_cancels_its_active_payment_link(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'PayMethodChangeToken1234';
        $this->createActiveLink($order, $token, $admin);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/orders/'.$order->id, [
                'version' => $order->version,
                'reason' => 'تغییر روش تسویه فاکتور',
                'payment_method' => PaymentMethod::Cash->value,
            ])->assertOk();

        $this->getJson('/api/v1/payment-links/'.$token)
            ->assertOk()
            ->assertJsonPath('data.link_status', 'cancelled');

        $this->assertDatabaseHas('payment_links', [
            'token_hash' => hash('sha256', $token),
            'status' => 'cancelled',
            'active_order_id' => null,
        ]);
    }

    public function test_public_payment_start_binds_the_payment_to_the_link_and_uses_server_order_amount(): void
    {
        config(['otragh.payment.driver' => 'zibal', 'app.url' => 'https://dev.otragh3.ir']);
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'PayLinkStartToken1234567';
        $this->createActiveLink($order, $token, $admin);

        $linkId = (int) DB::table('payment_links')->where('token_hash', hash('sha256', $token))->value('id');
        $baselineTransactionLevel = DB::transactionLevel();
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturnUsing(function ($amountTomans, $orderId, $description, $callbackUrl, $mobile) use ($order, $linkId): array {
            $this->assertSame($order->total_amount, $amountTomans);
            $this->assertSame($order->order_number, $orderId);
            $this->assertNotSame('', $mobile);
            parse_str((string) parse_url($callbackUrl, PHP_URL_QUERY), $query);
            $this->assertSame((string) $linkId, $query['paymentLinkId'] ?? null);
            $this->assertMatchesRegularExpression('/^[a-f0-9]{64}$/', (string) ($query['paymentLinkSignature'] ?? ''));

            $callbackPath = (string) parse_url($callbackUrl, PHP_URL_PATH);
            $this->get($callbackPath.'?'.http_build_query([
                ...$query,
                'trackId' => '12345678905',
                'success' => '1',
                'status' => '2',
            ]))->assertRedirect();

            return [
                'authority' => '12345678905',
                'redirect_url' => 'https://gateway.zibal.ir/start/12345678905',
                'expires_at' => now('UTC')->addMinutes(30),
            ];
        });
        $provider->shouldReceive('verifyPayment')->once()->andReturnUsing(function (string $authority, int $amount) use ($baselineTransactionLevel): array {
            $this->assertSame('12345678905', $authority);
            $this->assertSame($baselineTransactionLevel, DB::transactionLevel());

            return [
                'ok' => true,
                'already_verified' => false,
                'ref_id' => 'LINK-REF-1',
                'card_pan' => '6037****1234',
                'code' => 100,
                'state' => 'paid',
                'status' => 1,
                'amount' => $amount * 10,
                'expected_amount' => $amount * 10,
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $this->postJson('/api/v1/payment-links/'.$token.'/payments', [
            'return_url' => 'https://attacker.example/steal',
        ])->assertSuccessful()
            ->assertJsonPath('data.next_action.redirect_url', 'https://dev.otragh3.ir/pay/'.$token.'?trackId=12345678905&payment=paid&order_id='.$order->id);

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'payment_link_id' => $linkId,
            'amount' => $order->total_amount,
            'authority' => '12345678905',
            'status' => PaymentStatus::Paid->value,
            'return_url' => 'https://dev.otragh3.ir/pay/'.$token,
        ]);
        $this->assertDatabaseHas('payment_links', [
            'id' => $linkId,
            'status' => 'paid',
            'active_order_id' => null,
        ]);
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678905',
            'payment_link_id' => $linkId,
            'status' => 'processed',
        ]);
    }

    public function test_new_payment_link_cannot_replace_a_link_while_an_online_payment_is_active(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $this->createActiveLink($order, 'PayLinkStartToken1234567', $admin);
        $linkId = (int) DB::table('payment_links')->where('order_id', $order->id)->value('id');

        Payment::query()->create([
            'order_id' => $order->id,
            'payment_link_id' => $linkId,
            'active_order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'authority' => '12345678906',
            'version' => 1,
        ]);

        $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
        ])->assertUnprocessable();

        $this->assertSame(1, DB::table('payment_links')->where('order_id', $order->id)->count());
        $this->assertDatabaseHas('payment_links', [
            'id' => $linkId,
            'status' => 'active',
            'active_order_id' => $order->id,
        ]);
    }

    public function test_admin_payment_link_list_returns_the_synchronized_expired_status(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'ExpiredAdminLinkToken12345';
        $this->createActiveLink($order, $token, $admin);

        DB::table('payment_links')
            ->where('token_hash', hash('sha256', $token))
            ->update(['expires_at' => now('UTC')->subMinute()]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}/payment-links")
            ->assertOk()
            ->assertJsonPath('data.links.0.status', 'expired');
    }

    public function test_public_payment_link_rejects_unknown_tokens_without_leaking_order_existence(): void
    {
        $this->getJson('/api/v1/payment-links/UnknownPaymentLinkToken123')
            ->assertNotFound();
    }

    public function test_admin_can_create_a_payment_link_for_a_card_to_card_invoice(): void
    {
        config([
            'services.card_to_card.enabled' => true,
            'services.card_to_card.bank_name' => 'بانک آزمایشی',
            'services.card_to_card.account_name' => 'فروشگاه اتراق',
            'services.card_to_card.card_number' => '6037990000000000',
            'services.card_to_card.iban' => 'IR000000000000000000000000',
        ]);
        config(['services.smsir.payment_link_template_id' => 548987]);
        $provider = new class implements SmsProvider
        {
            public int $calls = 0;

            public function sendOtp(string $normalizedPhone, string $code, string $purpose): void {}

            public function sendVerify(string $normalizedPhone, int $templateId, array $parameters): array
            {
                $this->calls++;

                return ['provider_message_id' => 'fake-payment-link-sms', 'cost' => 0.0];
            }

            public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array
            {
                throw new RuntimeException('Payment-link SMS must use Verify.');
            }

            public function sendCampaignBulk(string $normalizedPhone, string $message): array
            {
                throw new RuntimeException('Payment-link SMS must not use bulk send.');
            }
        };
        $this->app->instance(SmsProvider::class, $provider);

        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder(PaymentMethod::CardToCard);

        $response = $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
            'send_sms' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.link.status', 'active')
            ->assertJsonPath('data.sms_dispatched', true);
        $this->assertSame(1, $provider->calls);

        $token = basename((string) $response->json('data.link.url'));
        $this->getJson('/api/v1/payment-links/'.$token)
            ->assertOk()
            ->assertJsonPath('data.payment_method', 'card_to_card')
            ->assertJsonPath('data.link_status', 'active')
            ->assertJsonPath('data.card_to_card.available', true);

        $this->assertDatabaseHas('payment_links', [
            'order_id' => $order->id,
            'status' => 'active',
            'active_order_id' => $order->id,
        ]);
    }

    public function test_public_link_becomes_paid_and_non_payable_when_invoice_is_settled_elsewhere(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'ExtPaidLinkToken12345678';
        $this->createActiveLink($order, $token, $admin);
        $linkId = (int) DB::table('payment_links')
            ->where('token_hash', hash('sha256', $token))
            ->value('id');

        // Simulate a verified payment made through the customer's normal checkout,
        // not through this public payment link.
        Payment::query()->create([
            'order_id' => $order->id,
            'payment_link_id' => null,
            'active_order_id' => null,
            'customer_id' => $order->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'authority' => '12345678907',
            'ref_id' => 'DIRECT-CHECKOUT-PAID-1',
            'request_state' => 'terminal',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->getJson('/api/v1/payment-links/'.$token)
            ->assertOk()
            ->assertJsonPath('data.link_status', 'paid')
            ->assertJsonPath('data.payment_status', 'paid')
            ->assertJsonPath('data.paid_amount', $order->total_amount)
            ->assertJsonPath('data.amount_changed', false);

        $this->assertDatabaseHas('payment_links', [
            'id' => $linkId,
            'status' => 'paid',
            'active_order_id' => null,
        ]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}/payment-links")
            ->assertOk()
            ->assertJsonPath('data.payment_status', 'paid')
            ->assertJsonPath('data.paid_amount', $order->total_amount)
            ->assertJsonPath('data.remaining_amount', 0)
            ->assertJsonPath('data.can_create_link', false);
    }

    public function test_snappfood_invoice_cannot_create_or_keep_an_active_otragh_payment_link(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $order->forceFill(['is_snappfood' => true])->save();

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}/payment-links")
            ->assertOk()
            ->assertJsonPath('data.can_create_link', false)
            ->assertJsonPath('data.cannot_create_reason', 'این فاکتور متعلق به اسنپ‌فود است؛ پرداخت در سامانه اسنپ‌فود انجام می‌شود و لینک پرداخت اتراق برای آن مجاز نیست.');

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
            'send_sms' => true,
        ])->assertUnprocessable();

        $this->assertDatabaseMissing('payment_links', ['order_id' => $order->id]);

        // A legacy active link must be cancelled when the admin or public
        // payment-link view next observes that the invoice is Snappfood.
        $token = 'LegacySnappfoodLinkToken123';
        $this->createActiveLink($order, $token, $admin);

        $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}/payment-links")
            ->assertOk()
            ->assertJsonPath('data.can_create_link', false);

        $this->assertDatabaseHas('payment_links', [
            'order_id' => $order->id,
            'status' => 'cancelled',
            'active_order_id' => null,
        ]);

        $this->getJson('/api/v1/payment-links/'.$token)->assertNotFound();
    }

    public function test_public_payment_link_refuses_payment_after_invoice_amount_changes(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'ChangedAmountToken123456';
        $this->createActiveLink($order, $token, $admin);

        $order->forceFill([
            'subtotal' => 30000,
            'total_amount' => 30000,
        ])->save();

        $this->getJson('/api/v1/payment-links/'.$token)
            ->assertOk()
            ->assertJsonPath('data.amount_changed', true)
            ->assertJsonPath('data.link_status', 'amount_changed')
            ->assertJsonPath('data.total_amount', 30000)
            ->assertJsonPath('data.payable_amount', 25000);

        $this->postJson('/api/v1/payment-links/'.$token.'/payments')
            ->assertStatus(409);

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseHas('payment_links', [
            'token_hash' => hash('sha256', $token),
            'status' => 'amount_changed',
            'active_order_id' => null,
            'payable_amount' => 25000,
        ]);
    }

    public function test_local_fake_payment_link_callback_verifies_and_settles_exactly_once(): void
    {
        config([
            'app.env' => 'testing',
            'otragh.payment.driver' => 'fake',
        ]);

        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'FakeLinkCbToken123456789';
        $this->createActiveLink($order, $token, $admin);
        $linkId = (int) DB::table('payment_links')
            ->where('token_hash', hash('sha256', $token))
            ->value('id');

        $started = $this->postJson('/api/v1/payment-links/'.$token.'/payments')
            ->assertSuccessful();

        $redirectUrl = (string) $started->json('data.next_action.redirect_url');
        $this->assertNotSame('', $redirectUrl);
        $this->assertSame('/api/v1/payments/fake/callback', parse_url($redirectUrl, PHP_URL_PATH));

        parse_str((string) parse_url($redirectUrl, PHP_URL_QUERY), $query);
        $trackId = (string) ($query['trackId'] ?? '');
        $this->assertMatchesRegularExpression('/^[0-9]{10,18}$/', $trackId);

        $this->get($redirectUrl)->assertRedirect();

        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();
        $this->assertSame('fake', $payment->provider);
        $this->assertSame(PaymentStatus::Paid, $payment->status);
        $this->assertDatabaseHas('payment_links', [
            'id' => $linkId,
            'status' => 'paid',
            'active_order_id' => null,
        ]);
        $this->assertDatabaseHas('payment_callback_events', [
            'provider' => 'fake',
            'track_id' => $trackId,
            'payment_link_id' => $linkId,
            'status' => 'processed',
        ]);

        $attemptCount = DB::table('payment_attempts')->where('payment_id', $payment->id)->count();
        $this->assertSame(2, $attemptCount);
        $this->assertSame(1, DB::table('payment_attempts')
            ->where('payment_id', $payment->id)
            ->where('attempt_type', 'request')
            ->count());
        $this->assertSame(1, DB::table('payment_attempts')
            ->where('payment_id', $payment->id)
            ->where('attempt_type', 'verify')
            ->count());

        // A replay of the exact callback must reuse the processed inbox event.
        $this->get($redirectUrl)->assertRedirect();
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertSame(1, DB::table('payment_callback_events')
            ->where('provider', 'fake')
            ->where('track_id', $trackId)
            ->count());
        $this->assertSame($attemptCount, DB::table('payment_attempts')
            ->where('payment_id', $payment->id)
            ->count());
        $this->assertSame(1, DB::table('payment_attempts')
            ->where('payment_id', $payment->id)
            ->where('attempt_type', 'verify')
            ->count());
    }

    public function test_fake_payment_callback_is_hidden_outside_local_testing_or_fake_driver(): void
    {
        $application = app();
        $originalEnvironment = $application->environment();
        $originalDriver = config('otragh.payment.driver');

        try {
            config(['otragh.payment.driver' => 'fake']);
            $application->detectEnvironment(static fn (): string => 'production');

            $this->get('/api/v1/payments/fake/callback?trackId=12345678901')
                ->assertNotFound();

            $application->detectEnvironment(static fn (): string => 'testing');
            config(['otragh.payment.driver' => 'zibal']);

            $this->get('/api/v1/payments/fake/callback?trackId=12345678901')
                ->assertNotFound();
        } finally {
            $application->detectEnvironment(static fn (): string => $originalEnvironment);
            config(['otragh.payment.driver' => $originalDriver]);
        }
    }

    private function createUnpaidOrder(PaymentMethod $paymentMethod = PaymentMethod::Online): Order
    {
        $customer = Customer::factory()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-LINK-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => $paymentMethod->value,
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'payment-link-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    private function createActiveLink(Order $order, string $token, ?User $createdBy = null): void
    {
        // The table/model are intentionally part of the implementation under test.
        DB::table('payment_links')->insert([
            'order_id' => $order->id,
            'active_order_id' => $order->id,
            'created_by_user_id' => $createdBy?->id,
            'token_encrypted' => $createdBy !== null ? Crypt::encryptString($token) : null,
            'token_hash' => hash('sha256', $token),
            'status' => 'active',
            'payable_amount' => $order->total_amount,
            'invoice_amount_snapshot' => $order->total_amount,
            'currency' => 'IRT',
            'expires_at' => now('UTC')->addDay(),
            'created_at' => now('UTC'),
            'updated_at' => now('UTC'),
        ]);
    }
}
