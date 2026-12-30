<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Payment\PaymentService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Tests\ApiTestCase;

class FakePaymentLinkCallbackTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        config([
            'app.url' => 'https://dev.otragh3.ir',
            'otragh.payment.driver' => 'fake',
        ]);
    }

    public function test_local_fake_payment_link_callback_verifies_and_settles_exactly_once(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'FakePayLinkToken12345678';
        $this->createActiveLink($order, $token, $admin);

        $started = $this->postJson('/api/v1/payment-links/'.$token.'/payments')
            ->assertSuccessful();

        $redirectUrl = (string) $started->json('data.next_action.redirect_url');
        $this->assertSame('/api/v1/payments/fake/callback', parse_url($redirectUrl, PHP_URL_PATH));
        parse_str((string) parse_url($redirectUrl, PHP_URL_QUERY), $query);
        $trackId = (string) ($query['trackId'] ?? '');
        $this->assertMatchesRegularExpression('/^[0-9]{11,64}$/D', $trackId);

        $callbackPath = (string) parse_url($redirectUrl, PHP_URL_PATH);
        $callbackQuery = (string) parse_url($redirectUrl, PHP_URL_QUERY);
        $callback = $this->get($callbackPath.'?'.$callbackQuery)
            ->assertRedirect();

        $this->assertStringStartsWith('https://dev.otragh3.ir/pay/'.$token.'?', (string) $callback->headers->get('Location'));
        $this->assertStringContainsString('payment=paid', (string) $callback->headers->get('Location'));

        $payment = Payment::query()->where('authority', $trackId)->where('provider', 'fake')->firstOrFail();
        $linkId = (int) DB::table('payment_links')->where('token_hash', hash('sha256', $token))->value('id');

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
            'attempts' => 1,
        ]);
        $this->assertSame(1, PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', 'verify')
            ->count());

        $this->get($callbackPath.'?'.$callbackQuery)->assertRedirect();
        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid, $payment->status);
        $this->assertSame(1, PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', 'verify')
            ->count());
        $this->assertSame(1, DB::table('payment_callback_events')
            ->where('provider', 'fake')
            ->where('track_id', $trackId)
            ->where('status', 'processed')
            ->count());
    }

    public function test_fake_callback_does_not_disclose_unknown_payment_or_mutate_payment_state(): void
    {
        $response = $this->get('/api/v1/payments/fake/callback?trackId=12345678901')
            ->assertRedirect();

        $location = (string) $response->headers->get('Location');
        $this->assertSame('https://dev.otragh3.ir/orders?payment=pending', $location);
        $this->assertStringNotContainsString('order_id', $location);
        $this->assertDatabaseHas('payment_callback_events', [
            'provider' => 'fake',
            'track_id' => '12345678901',
            'status' => 'pending',
        ]);
        $this->assertSame(0, Payment::query()->count());
        $this->assertSame(0, PaymentAttempt::query()->count());
    }

    public function test_fake_callback_is_hidden_when_driver_is_not_fake(): void
    {
        config(['otragh.payment.driver' => 'zibal']);

        $this->get('/api/v1/payments/fake/callback?trackId=12345678901')
            ->assertNotFound();
    }

    public function test_fake_callback_is_hidden_outside_local_and_testing_environments(): void
    {
        $this->app->detectEnvironment(fn (): string => 'staging');
        config([
            'app.env' => 'staging',
            'otragh.payment.driver' => 'fake',
        ]);

        $this->get('/api/v1/payments/fake/callback?trackId=12345678901')
            ->assertNotFound();

        try {
            app(PaymentService::class)->handleFakeCallback('12345678901');
            $this->fail('Fake callback service must reject Staging even when the driver is fake.');
        } catch (NotFoundHttpException) {
            $this->assertTrue(true);
        }

        $this->app->detectEnvironment(fn (): string => 'testing');
        config(['app.env' => 'testing', 'otragh.payment.driver' => 'zibal']);

        try {
            app(PaymentService::class)->handleFakeCallback('12345678901');
            $this->fail('Fake callback service must reject a non-fake driver.');
        } catch (NotFoundHttpException) {
            $this->assertTrue(true);
        }

        $this->app->detectEnvironment(fn (): string => 'production');
        config(['app.env' => 'production', 'otragh.payment.driver' => 'fake']);

        $this->get('/api/v1/payments/fake/callback?trackId=12345678901')
            ->assertNotFound();
    }

    public function test_fake_callback_rejects_malformed_identifiers_without_persisting_an_event(): void
    {
        $this->get('/api/v1/payments/fake/callback?trackId=FAKE123')
            ->assertRedirect('https://dev.otragh3.ir/orders?payment=invalid');

        $this->assertSame(0, DB::table('payment_callback_events')->where('provider', 'fake')->count());
        $this->assertSame(0, Payment::query()->count());
    }

    public function test_fake_callback_cannot_settle_disabled_cancelled_or_expired_payment_links(): void
    {
        $admin = User::factory()->admin()->create();

        foreach (['disabled', 'cancelled', 'expired'] as $terminalState) {
            $order = $this->createUnpaidOrder();
            $token = substr(hash('sha256', $terminalState.'-'.$order->id), 0, 24);
            $this->createActiveLink($order, $token, $admin);

            $started = $this->postJson('/api/v1/payment-links/'.$token.'/payments')
                ->assertSuccessful();
            $redirectUrl = (string) $started->json('data.next_action.redirect_url');
            $callbackPath = (string) parse_url($redirectUrl, PHP_URL_PATH);
            $callbackQuery = (string) parse_url($redirectUrl, PHP_URL_QUERY);
            parse_str($callbackQuery, $query);
            $trackId = (string) ($query['trackId'] ?? '');

            $linkUpdate = ['active_order_id' => null];
            if ($terminalState === 'expired') {
                $linkUpdate = ['expires_at' => now('UTC')->subMinute()];
            } else {
                $linkUpdate['status'] = $terminalState;
            }
            DB::table('payment_links')->where('token_hash', hash('sha256', $token))->update($linkUpdate);

            $this->get($callbackPath.'?'.$callbackQuery)->assertRedirect();

            $payment = Payment::query()->where('authority', $trackId)->where('provider', 'fake')->firstOrFail();
            $this->assertNotSame(PaymentStatus::Paid, $payment->status);
            $this->assertNotNull($payment->review_required_at);
            $this->assertDatabaseMissing('payment_links', [
                'token_hash' => hash('sha256', $token),
                'status' => 'paid',
            ]);
        }
    }

    public function test_fake_callback_cannot_settle_a_payment_after_invoice_amount_changes(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $token = 'FakeAmountToken123456789';
        $this->createActiveLink($order, $token, $admin);

        $started = $this->postJson('/api/v1/payment-links/'.$token.'/payments')
            ->assertSuccessful();
        $redirectUrl = (string) $started->json('data.next_action.redirect_url');
        $callbackPath = (string) parse_url($redirectUrl, PHP_URL_PATH);
        $callbackQuery = (string) parse_url($redirectUrl, PHP_URL_QUERY);
        parse_str($callbackQuery, $query);
        $trackId = (string) ($query['trackId'] ?? '');

        $order->forceFill(['total_amount' => 26000, 'subtotal' => 26000])->save();

        $this->get($callbackPath.'?'.$callbackQuery)->assertRedirect();

        $payment = Payment::query()->where('authority', $trackId)->where('provider', 'fake')->firstOrFail();
        $this->assertNotSame(PaymentStatus::Paid, $payment->status);
        $this->assertNotNull($payment->review_required_at);
        $this->assertDatabaseMissing('payment_links', [
            'token_hash' => hash('sha256', $token),
            'status' => 'paid',
        ]);
    }

    private function createUnpaidOrder(): Order
    {
        $customer = Customer::factory()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-FAKE-LINK-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => PaymentMethod::Online->value,
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'fake-payment-link-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    private function createActiveLink(Order $order, string $token, User $createdBy): void
    {
        DB::table('payment_links')->insert([
            'order_id' => $order->id,
            'active_order_id' => $order->id,
            'created_by_user_id' => $createdBy->id,
            'token_encrypted' => Crypt::encryptString($token),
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
