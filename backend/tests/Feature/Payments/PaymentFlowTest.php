<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentAttemptType;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Customer\CustomerFinancialSummary;
use App\Services\Payment\PaymentProvider;
use App\Services\Payment\PaymentService;
use App\Support\BusinessDate;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Mockery;
use Tests\ApiTestCase;

class PaymentFlowTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
        config(['otragh.payment.driver' => 'fake']);
    }

    public function test_online_order_creates_payment_and_callback_marks_paid(): void
    {
        config(['otragh.payment.driver' => 'zibal', 'app.url' => 'https://app.otragh.test']);
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturn([
            'authority' => '12345678901',
            'redirect_url' => 'https://gateway.zibal.ir/start/12345678901',
            'expires_at' => now('UTC')->addMinutes(30),
        ]);
        $provider->shouldReceive('verifyPayment')->once()->andReturn([
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'ZIBAL-PAYMENT-FLOW-1',
            'card_pan' => '****1234',
            'code' => 100,
            'state' => 'paid',
            'status' => 1,
            'amount' => 500000,
            'expected_amount' => 500000,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 50000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'sold_quantity' => 0,
            'reserved_quantity' => 0,
        ]);

        $this->actingAs($user);
        $headers = $this->sessionHeaders();

        $quote = $this->withHeaders($headers)->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'order_type' => 'immediate',
            'payment_method' => 'online',
        ]);
        $quote->assertOk();
        $quoteToken = $quote->json('data.quote_token');
        $termsVersion = $quote->json('data.accepted_terms_version');

        $order = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', [
            'quote_token' => $quoteToken,
            'payment_method' => 'online',
            'accepted_terms_version' => $termsVersion,
            'delivery_address' => [
                'recipient_name' => 'Test',
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'Street 1',
            ],
        ]);

        $order->assertCreated()
            ->assertJsonPath('data.payment', null);
        $this->assertDatabaseCount('payments', 0);

        $orderId = (int) $order->json('data.order.id');
        $invoiceNumber = (string) $order->json('data.order.order_number');
        $expectedReturnUrl = 'https://app.otragh.test/orders?invoice='.$invoiceNumber.'&orderId='.$orderId;
        $paymentStart = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$orderId.'/payments', ['return_url' => $expectedReturnUrl]);
        $paymentStart->assertCreated();

        $orderAmount = (int) Order::query()->where('customer_id', $customer->id)->value('total_amount');

        // Customer financial figures must come from the payment ledger, not order creation.
        $this->withHeaders($headers)->getJson('/api/v1/customer/profile')
            ->assertOk()
            ->assertJsonPath('data.financial_summary.order_count', 1)
            ->assertJsonPath('data.financial_summary.order_value', $orderAmount)
            ->assertJsonPath('data.financial_summary.paid_amount', 0)
            ->assertJsonPath('data.financial_summary.outstanding_amount', $orderAmount)
            ->assertJsonPath('data.financial_summary.legacy_pos_unreconciled_amount', 0);

        $this->withHeaders($headers)->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.0.payment_status', 'redirected')
            ->assertJsonPath('data.0.paid_amount', 0)
            ->assertJsonPath('data.0.remaining_amount', $orderAmount);

        $this->assertSame('redirect', $paymentStart->json('data.next_action.type'));
        $authority = $paymentStart->json('data.next_action.authority');
        $this->assertNotEmpty($authority);

        $payment = Payment::query()->where('authority', $authority)->firstOrFail();
        $this->assertSame(
            $expectedReturnUrl.'&payment=failed&order_id='.$orderId,
            app(PaymentService::class)->resultRedirectUrl($payment, 'failed'),
        );
        $this->assertSame(PaymentStatus::Redirected, $payment->status);

        PaymentAttempt::query()->create([
            'payment_id' => $payment->id,
            'attempt_type' => PaymentAttemptType::Reconcile,
            'provider_status_code' => 100,
            'success' => true,
            'meta' => ['state' => 'paid'],
            'created_at' => now('UTC'),
        ]);

        $initialHistory = $this->withHeaders($headers)->getJson('/api/v1/orders/'.$payment->order_id.'/payment-status');
        $initialHistory->assertOk()
            ->assertJsonPath('data.attempts.0.attempt_type', 'request')
            ->assertJsonPath('data.attempts.0.status', 'redirected')
            ->assertJsonPath('data.attempts.0.ref_number', null)
            ->assertJsonPath('data.attempts.0.verified_at', null)
            ->assertJsonPath('data.attempts.1.attempt_type', 'reconcile')
            ->assertJsonPath('data.attempts.1.status', 'processing')
            ->assertJsonPath('data.attempts.1.verified_at', null);

        $callback = $this->get('/api/v1/payments/zibal/callback?trackId='.$authority.'&success=1');
        $callback->assertRedirect($expectedReturnUrl.'&payment=paid&order_id='.$orderId);

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid->value, $payment->status->value);
        $this->assertNotNull($payment->ref_id);

        $verifiedHistory = $this->withHeaders($headers)->getJson('/api/v1/orders/'.$payment->order_id.'/payment-status');
        $verifiedHistory->assertOk()
            ->assertJsonPath('data.attempts.0.attempt_type', 'request')
            ->assertJsonPath('data.attempts.0.status', 'redirected')
            ->assertJsonPath('data.attempts.1.attempt_type', 'reconcile')
            ->assertJsonPath('data.attempts.1.status', 'processing')
            ->assertJsonPath('data.attempts.1.verified_at', null)
            ->assertJsonPath('data.attempts.2.attempt_type', 'verify')
            ->assertJsonPath('data.attempts.2.status', 'verified')
            ->assertJsonPath('data.attempts.2.verified_at', fn ($value) => is_string($value) && $value !== '');

        $this->withHeaders($headers)->getJson('/api/v1/customer/profile')
            ->assertOk()
            ->assertJsonPath('data.financial_summary.order_count', 1)
            ->assertJsonPath('data.financial_summary.order_value', $orderAmount)
            ->assertJsonPath('data.financial_summary.paid_amount', $orderAmount)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0)
            ->assertJsonPath('data.financial_summary.legacy_pos_unreconciled_amount', 0);

        $this->withHeaders($headers)->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.0.payment_status', 'paid')
            ->assertJsonPath('data.0.paid_amount', $orderAmount)
            ->assertJsonPath('data.0.remaining_amount', 0);
    }

    public function test_quote_based_online_order_failure_callback_returns_to_the_exact_customer_invoice_url(): void
    {
        config(['otragh.payment.driver' => 'zibal', 'app.url' => 'https://app.otragh.test']);
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturn([
            'authority' => '12345678912',
            'redirect_url' => 'https://gateway.zibal.ir/start/12345678912',
            'expires_at' => now('UTC')->addMinutes(30),
        ]);
        $provider->shouldReceive('verifyPayment')->once()->andReturn([
            'ok' => false,
            'already_verified' => false,
            'ref_id' => null,
            'card_pan' => null,
            'code' => 202,
            'state' => 'unpaid',
            'status' => 2,
            'amount' => 500000,
            'expected_amount' => 500000,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);

        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 50000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'sold_quantity' => 0,
            'reserved_quantity' => 0,
        ]);

        $this->actingAs($user);
        $headers = $this->sessionHeaders();
        $quote = $this->withHeaders($headers)->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'order_type' => 'immediate',
            'payment_method' => 'online',
        ]);
        $quote->assertOk();

        $order = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', [
            'quote_token' => $quote->json('data.quote_token'),
            'payment_method' => 'online',
            'accepted_terms_version' => $quote->json('data.accepted_terms_version'),
            'delivery_address' => [
                'recipient_name' => 'Test',
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'Street 1',
            ],
        ]);
        $order->assertCreated()->assertJsonPath('data.payment', null);

        $orderId = (int) $order->json('data.order.id');
        $invoiceNumber = (string) $order->json('data.order.order_number');
        $expectedReturnUrl = 'https://app.otragh.test/orders?invoice='.$invoiceNumber.'&orderId='.$orderId;
        $paymentStart = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$orderId.'/payments', ['return_url' => $expectedReturnUrl]);
        $paymentStart->assertCreated();

        $authority = $paymentStart->json('data.next_action.authority');
        $callback = $this->get('/api/v1/payments/zibal/callback?trackId='.$authority.'&success=0');
        $callback->assertRedirect($expectedReturnUrl.'&payment=failed&order_id='.$orderId);

        $payment = Payment::query()->where('authority', $authority)->firstOrFail();
        $this->assertSame(PaymentStatus::Failed, $payment->status);
        $this->assertSame($expectedReturnUrl, $payment->return_url);
    }

    public function test_online_order_creation_replays_the_same_order_without_starting_payment(): void
    {
        config(['otragh.payment.driver' => 'zibal']);
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldNotReceive('requestPayment');
        $this->app->instance(PaymentProvider::class, $provider);

        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->create(['price' => 42000]);

        $this->actingAs($user);
        $headers = $this->sessionHeaders();

        $quote = $this->withHeaders($headers)->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'order_type' => 'immediate',
            'payment_method' => 'online',
        ]);
        $quote->assertOk();

        $payload = [
            'quote_token' => $quote->json('data.quote_token'),
            'payment_method' => 'online',
            'accepted_terms_version' => $quote->json('data.accepted_terms_version'),
            'delivery_address' => [
                'recipient_name' => 'Test',
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'Street 2',
            ],
        ];
        $idempotencyKey = (string) Str::uuid();
        $requestHeaders = [...$headers, 'Idempotency-Key' => $idempotencyKey];

        $first = $this->withHeaders($requestHeaders)->postJson('/api/v1/orders', $payload);
        $second = $this->withHeaders($requestHeaders)->postJson('/api/v1/orders', $payload);

        $first->assertCreated()->assertJsonPath('data.payment', null);
        $second->assertCreated()->assertJsonPath('data.payment', null);
        $this->assertSame($first->json('data.order.id'), $second->json('data.order.id'));
        $this->assertDatabaseCount('orders', 1);
        $this->assertDatabaseCount('payments', 0);
        $this->assertDatabaseCount('idempotency_keys', 1);
    }

    public function test_checkout_quote_cannot_create_orders_with_two_different_idempotency_keys(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->create(['price' => 42000]);

        $this->actingAs($user);
        $headers = $this->sessionHeaders();

        $quote = $this->withHeaders($headers)->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'order_type' => 'immediate',
            'payment_method' => 'cash',
        ]);
        $quote->assertOk();

        $payload = [
            'quote_token' => $quote->json('data.quote_token'),
            'payment_method' => 'cash',
            'accepted_terms_version' => $quote->json('data.accepted_terms_version'),
            'delivery_address' => [
                'recipient_name' => 'Test',
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'Street 3',
            ],
        ];

        $first = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', $payload);
        $first->assertCreated();

        $second = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', $payload);
        $second->assertUnprocessable();

        $this->assertDatabaseCount('orders', 1);
    }

    public function test_repeated_payment_start_reuses_the_same_active_payment_instead_of_creating_a_duplicate(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);

        $requestCount = 0;
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->andReturnUsing(function (...$arguments) use (&$requestCount): array {
            $requestCount++;
            $authority = 'D1-TRACK-'.$requestCount;

            return [
                'authority' => $authority,
                'redirect_url' => 'https://gateway.zibal.ir/start/'.$authority,
                'expires_at' => now('UTC')->addMinutes(30),
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $this->actingAs($user);
        $url = '/api/v1/orders/'.$order->id.'/payments';

        $first = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, []);
        $first->assertCreated();

        $second = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, []);
        $this->assertSame(1, $requestCount, 'An active payment must be reused without another provider request.');
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $second->assertOk();

        $this->assertSame($first->json('data.payment.id'), $second->json('data.payment.id'));
        $this->assertSame(
            $first->json('data.next_action.redirect_url'),
            $second->json('data.next_action.redirect_url'),
        );
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseCount('payment_attempts', 1);
    }

    public function test_payment_return_url_is_same_origin_path_allowlisted_and_first_accepted_destination_wins(): void
    {
        config(['app.url' => 'https://app.otragh.test']);

        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);
        $requestCount = 0;
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturnUsing(function () use (&$requestCount): array {
            $requestCount++;

            return [
                'authority' => 'RETURN-URL-TRACK-1',
                'redirect_url' => 'https://gateway.zibal.ir/start/RETURN-URL-TRACK-1',
                'expires_at' => now('UTC')->addMinutes(30),
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $this->actingAs($user);
        $url = '/api/v1/orders/'.$order->id.'/payments';

        $first = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, []);
        $first->assertCreated();

        $expectedReturnUrl = 'https://app.otragh.test/orders?invoice=INV-123&orderId='.$order->id;
        $second = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, ['return_url' => $expectedReturnUrl]);
        $second->assertOk();

        $third = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, [
            'return_url' => 'https://app.otragh.test/orders?invoice=INV-999&orderId='.$order->id,
        ]);
        $third->assertOk();

        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();
        $this->assertSame($expectedReturnUrl, $payment->return_url);
        $redirect = app(PaymentService::class)->resultRedirectUrl($payment, 'success');
        $this->assertStringContainsString('invoice=INV-123', $redirect);
        $this->assertStringContainsString('orderId='.$order->id, $redirect);
        $this->assertStringContainsString('payment=success', $redirect);
        $this->assertStringContainsString('order_id='.$order->id, $redirect);
        $this->assertSame(1, $requestCount);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_payment_start_rejects_external_and_non_order_return_destinations(): void
    {
        config(['app.url' => 'https://app.otragh.test']);

        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);
        $this->actingAs($user);
        $url = '/api/v1/orders/'.$order->id.'/payments';

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, [
            'return_url' => 'https://evil.example/orders?invoice=INV-123',
        ])->assertUnprocessable()->assertJsonValidationErrors(['return_url']);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, [
            'return_url' => 'https://app.otragh.test/admin',
        ])->assertUnprocessable()->assertJsonValidationErrors(['return_url']);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, [
            'return_url' => '//evil.example/orders?invoice=INV-123',
        ])->assertUnprocessable()->assertJsonValidationErrors(['return_url']);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, [
            'return_url' => 'https://app.otragh.test/pay/PayLinkStartToken1234567',
        ])->assertUnprocessable()->assertJsonValidationErrors(['return_url']);

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_concurrent_payment_start_does_not_send_a_second_provider_request_while_the_first_is_in_flight(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturnUsing(function () use ($order): array {
            $second = $this->withHeaders([
                ...$this->sessionHeaders(),
                'Idempotency-Key' => (string) Str::uuid(),
            ])->postJson('/api/v1/orders/'.$order->id.'/payments', []);

            $second->assertStatus(409)
                ->assertJsonPath('code', 'PAYMENT_IN_PROGRESS');

            return [
                'authority' => '12345678912',
                'redirect_url' => 'https://gateway.zibal.ir/start/12345678912',
                'expires_at' => now('UTC')->addMinutes(30),
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $this->actingAs($user);
        $first = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', []);

        $first->assertCreated()
            ->assertJsonPath('data.payment.status', 'redirected');
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertSame(1, DB::table('payment_attempts')->where('payment_id', Payment::query()->where('order_id', $order->id)->value('id'))->count());
    }

    public function test_unknown_provider_request_keeps_the_payment_active_and_blocks_a_second_attempt(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andThrow(new \RuntimeException('connection timed out'));
        $this->app->instance(PaymentProvider::class, $provider);

        $this->actingAs($user);
        $url = '/api/v1/orders/'.$order->id.'/payments';

        $first = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, []);
        $first->assertCreated();

        $second = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson($url, []);
        $second->assertStatus(409)->assertJsonPath('code', 'PAYMENT_IN_PROGRESS');

        $payment = Payment::query()->where('order_id', $order->id)->firstOrFail();
        $this->assertSame(PaymentStatus::Pending, $payment->status);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_legacy_pos_cash_orders_without_payment_rows_are_not_reported_as_customer_debt(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $channelId = SalesChannel::query()->where('code', 'pos')->value('id');

        $order = Order::query()->create([
            'order_number' => 'T-LEGACY-POS-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'completed',
            'order_type' => 'immediate',
            'payment_method' => 'cash',
            'subtotal' => 12000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 12000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 0,
            'accepted_terms_hash' => hash('sha256', 'legacy-pos'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $order->load(['payments', 'salesChannel']);
        $this->assertSame(PaymentStatus::Pending, $order->effectivePaymentStatus());
        $this->assertSame(0, $order->paidAmount());
        $this->assertTrue($order->hasUnreconciledLegacyPosTender());

        $summary = app(CustomerFinancialSummary::class)->calculate($customer);
        $this->assertSame(12000, $summary['order_value']);
        $this->assertSame(0, $summary['paid_amount']);
        $this->assertSame(0, $summary['outstanding_amount']);
        $this->assertSame(12000, $summary['legacy_pos_unreconciled_amount']);

        $user = User::query()->findOrFail($customer->user_id);
        $this->actingAs($user)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.0.payment_status', 'unknown')
            ->assertJsonPath('data.0.payment_reconciliation_required', true)
            ->assertJsonPath('data.0.paid_amount', 0)
            ->assertJsonPath('data.0.remaining_amount', null);
    }

    private function createOnlineOrder(Customer $customer): Order
    {
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-D1-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'd1-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    public function test_customer_cannot_start_payment_on_another_customers_order(): void
    {
        $owner = Customer::factory()->claimed()->create();
        $other = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 10000]);

        // Minimal direct order for owner
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');
        $order = Order::query()->create([
            'order_number' => 'T-PAY1',
            'customer_id' => $owner->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => 10000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 10000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'x'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
        $order->items()->create([
            'menu_item_id' => $item->id,
            'name' => $item->name,
            'unit_price' => 10000,
            'quantity' => 1,
            'line_subtotal' => 10000,
            'tax_amount' => 0,
            'discount_amount' => 0,
            'sort_order' => 0,
        ]);

        $this->actingAs(User::query()->findOrFail($other->user_id));
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [
            'provider' => 'zibal',
        ])->assertForbidden();
    }
}
