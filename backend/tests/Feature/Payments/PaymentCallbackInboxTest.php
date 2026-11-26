<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentAttemptType;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Payment\PaymentProvider;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Mockery;
use RuntimeException;
use Tests\ApiTestCase;

class PaymentCallbackInboxTest extends ApiTestCase
{
    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
        config([
            'otragh.payment.driver' => 'zibal',
            'services.zibal.merchant_id' => 'zibal',
            'app.url' => 'https://dev.otragh3.ir',
        ]);
    }

    public function test_early_callback_is_durably_queued_then_verified_after_payment_authority_is_committed(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);
        $transactionLevel = DB::transactionLevel();

        $baselineTransactionLevel = DB::transactionLevel();
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturnUsing(function (): array {
            $this->get('/api/v1/payments/zibal/callback?trackId=12345678901&success=1&status=2')
                ->assertRedirect();
            $this->assertDatabaseHas('payment_callback_events', [
                'provider' => 'zibal',
                'track_id' => '12345678901',
                'status' => 'pending',
            ]);

            return [
                'authority' => '12345678901',
                'redirect_url' => 'https://gateway.zibal.ir/start/12345678901',
                'expires_at' => Carbon::now('UTC')->addMinutes(30),
            ];
        });
        $provider->shouldReceive('verifyPayment')->once()->andReturnUsing(function (string $authority, int $amount) use ($transactionLevel): array {
            $this->assertSame('12345678901', $authority);
            $this->assertSame($transactionLevel, DB::transactionLevel(), 'Provider HTTP verification must not open a service-owned database transaction.');

            return [
                'ok' => true,
                'already_verified' => false,
                'ref_id' => 'EARLY-REF-1',
                'card_pan' => '6037****1234',
                'code' => 100,
                'state' => 'paid',
                'status' => 1,
                'amount' => $amount * 10,
                'expected_amount' => $amount * 10,
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $this->actingAs($user)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [])
            ->assertSuccessful();

        $payment = Payment::query()->where('authority', '12345678901')->firstOrFail();
        $this->assertDatabaseHas('payment_callback_events', ['track_id' => '12345678901', 'status' => 'processed']);
        $this->assertDatabaseHas('payment_attempts', ['payment_id' => $payment->id, 'attempt_type' => PaymentAttemptType::Verify, 'success' => true]);
        $this->assertSame(PaymentStatus::Paid->value, $payment->status->value);
        $this->assertSame('EARLY-REF-1', $payment->ref_id);
        $this->assertDatabaseHas('payment_callback_events', [
            'provider' => 'zibal',
            'track_id' => '12345678901',
            'status' => 'processed',
        ]);
        $this->assertSame(1, PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Verify)
            ->count());
    }

    public function test_duplicate_early_callbacks_are_deduplicated_without_losing_the_event(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $order = $this->createOnlineOrder($customer);
        $transactionLevel = DB::transactionLevel();

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturnUsing(function (): array {
            $url = '/api/v1/payments/zibal/callback?trackId=12345678902&success=1&status=2';
            $this->get($url)->assertRedirect();
            $this->get($url)->assertRedirect();

            $this->assertSame(1, DB::table('payment_callback_events')
                ->where('provider', 'zibal')
                ->where('track_id', '12345678902')
                ->count());

            return [
                'authority' => '12345678902',
                'redirect_url' => 'https://gateway.zibal.ir/start/12345678902',
                'expires_at' => Carbon::now('UTC')->addMinutes(30),
            ];
        });
        $provider->shouldReceive('verifyPayment')->once()->andReturnUsing(fn (string $authority, int $amount): array => [
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'EARLY-REF-DUP',
            'card_pan' => null,
            'code' => 100,
            'state' => 'paid',
            'status' => 1,
            'amount' => $amount * 10,
            'expected_amount' => $amount * 10,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);

        $this->actingAs($user)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [])
            ->assertSuccessful();

        $payment = Payment::query()->where('authority', '12345678902')->firstOrFail();
        $this->assertSame(PaymentStatus::Paid->value, $payment->status->value);
        $this->assertSame(1, DB::table('payment_callback_events')
            ->where('provider', 'zibal')
            ->where('track_id', '12345678902')
            ->count());
    }

    public function test_transient_verify_failure_keeps_callback_retryable_for_a_later_successful_verify(): void
    {
        [$payment] = $this->createRedirectedPayment('12345678904');
        $transactionLevel = DB::transactionLevel();
        $baselineTransactionLevel = DB::transactionLevel();
        $provider = Mockery::mock(PaymentProvider::class);
        $attempt = 0;
        $provider->shouldReceive('verifyPayment')->twice()->andReturnUsing(function (string $authority, int $amount) use (&$attempt, $transactionLevel): array {
            $this->assertSame('12345678904', $authority);
            $this->assertSame($transactionLevel, DB::transactionLevel(), 'Provider HTTP verification must not open a service-owned database transaction.');
            if ($attempt++ === 0) {
                throw new RuntimeException('temporary provider timeout');
            }

            return [
                'ok' => true,
                'already_verified' => false,
                'ref_id' => 'RETRY-REF-1',
                'card_pan' => null,
                'code' => 100,
                'state' => 'paid',
                'status' => 1,
                'amount' => $amount * 10,
                'expected_amount' => $amount * 10,
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $url = '/api/v1/payments/zibal/callback?trackId=12345678904&success=1';
        $this->get($url)->assertRedirect();
        $this->assertSame(PaymentStatus::Redirected->value, $payment->fresh()->status->value);
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678904',
            'status' => 'pending',
            'attempts' => 1,
        ]);

        $this->travel(61)->seconds();
        $this->get($url)->assertRedirect();
        $this->assertDatabaseHas('payment_callback_events', ['track_id' => '12345678904', 'status' => 'processed', 'attempts' => 2]);
        $this->assertSame(PaymentStatus::Paid->value, $payment->fresh()->status->value);
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678904',
            'status' => 'processed',
            'attempts' => 2,
        ]);
    }

    public function test_transient_callback_failure_obeys_retry_backoff_before_another_provider_call(): void
    {
        [$payment] = $this->createRedirectedPayment('12345678906');

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('verifyPayment')->once()->andThrow(new RuntimeException('temporary provider timeout'));
        $this->app->instance(PaymentProvider::class, $provider);

        $url = '/api/v1/payments/zibal/callback?trackId=12345678906&success=1';
        $this->get($url)->assertRedirect();
        $this->get($url)->assertRedirect();

        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678906',
            'status' => 'pending',
            'attempts' => 1,
        ]);
        $this->assertSame(PaymentStatus::Redirected->value, $payment->fresh()->status->value);
    }

    public function test_callback_retry_limit_moves_payment_to_manual_review_without_marking_it_failed(): void
    {
        [$payment] = $this->createRedirectedPayment('12345678907');

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('verifyPayment')->times(8)->andThrow(new RuntimeException('temporary provider timeout'));
        $this->app->instance(PaymentProvider::class, $provider);

        $url = '/api/v1/payments/zibal/callback?trackId=12345678907&success=1';
        $backoffMinutes = [1, 2, 4, 8, 16, 30, 30, 30];

        foreach ($backoffMinutes as $index => $delay) {
            if ($index > 0) {
                $this->travel($delay)->minutes();
            }

            $this->get($url)->assertRedirect();
            $event = DB::table('payment_callback_events')->where('track_id', '12345678907')->first();
            $this->assertSame($index + 1, (int) $event->attempts);
        }

        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678907',
            'status' => 'review_required',
            'attempts' => 8,
        ]);
        $this->assertNotNull($payment->fresh()->review_required_at);
        $this->assertSame(PaymentStatus::Redirected->value, $payment->fresh()->status->value);
        $this->assertDatabaseHas('audit_logs', [
            'action' => 'payment.callback_event.review_required',
            'resource_type' => 'payment_callback_event',
        ]);

        $this->travelBack();
    }

    public function test_callback_metadata_variations_for_the_same_track_id_reuse_one_durable_event(): void
    {
        [$payment] = $this->createRedirectedPayment('12345678905');

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('verifyPayment')->once()->andReturn([
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'CALLBACK-METADATA-DEDUP',
            'card_pan' => null,
            'code' => 100,
            'state' => 'paid',
            'status' => 1,
            'amount' => 250000,
            'expected_amount' => 250000,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678905&success=1&status=2')
            ->assertRedirect();
        $this->get('/api/v1/payments/zibal/callback?trackId=12345678905&success=0&status=15&orderId=untrusted')
            ->assertRedirect();

        $this->assertSame(1, DB::table('payment_callback_events')->where('provider', 'zibal')->where('track_id', '12345678905')->count());
        $this->assertDatabaseHas('payment_callback_events', [
            'provider' => 'zibal',
            'track_id' => '12345678905',
            'status' => 'processed',
        ]);
        $this->assertSame(PaymentStatus::Paid->value, $payment->fresh()->status->value);
        $this->assertSame(1, PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Verify)
            ->count());
    }

    public function test_invalid_zibal_track_ids_are_rejected_without_persisting_callback_events(): void
    {
        $this->get('/api/v1/payments/zibal/callback?trackId=not-a-numeric-track-id')
            ->assertRedirect();

        $this->assertSame(0, DB::table('payment_callback_events')->count());
    }

    public function test_callback_verification_is_not_performed_inside_a_database_transaction(): void
    {
        [$payment] = $this->createRedirectedPayment('12345678903');
        $transactionLevel = DB::transactionLevel();

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('verifyPayment')->once()->andReturnUsing(function (string $authority, int $amount) use ($transactionLevel): array {
            $this->assertSame('12345678903', $authority);
            $this->assertSame($transactionLevel, DB::transactionLevel(), 'Provider HTTP verification must not open a service-owned database transaction.');

            return [
                'ok' => true,
                'already_verified' => false,
                'ref_id' => 'ZIBAL-TX-REF',
                'card_pan' => null,
                'code' => 100,
                'state' => 'paid',
                'status' => 1,
                'amount' => $amount * 10,
                'expected_amount' => $amount * 10,
            ];
        });
        $this->app->instance(PaymentProvider::class, $provider);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678903&success=1')
            ->assertRedirect();

        $this->assertDatabaseHas('payment_callback_events', ['track_id' => '12345678903', 'status' => 'processed']);
        $this->assertDatabaseHas('payment_attempts', ['payment_id' => $payment->id, 'attempt_type' => PaymentAttemptType::Verify, 'success' => true]);
        $this->assertSame(PaymentStatus::Paid->value, $payment->fresh()->status->value);
    }

    private function createOnlineOrder(Customer $customer): Order
    {
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-CALLBACK-INBOX-'.$customer->id,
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
            'accepted_terms_hash' => hash('sha256', 'callback-inbox-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    /**
     * @return array{0: Payment, 1: Order}
     */
    private function createRedirectedPayment(string $trackId): array
    {
        $customer = Customer::factory()->claimed()->create();
        $order = $this->createOnlineOrder($customer);
        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => 25000,
            'currency' => 'IRT',
            'authority' => $trackId,
            'version' => 1,
        ]);

        return [$payment, $order];
    }
}
