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
use App\Services\Payment\PaymentService;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Tests\ApiTestCase;

class ZibalReconciliationTest extends ApiTestCase
{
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

    public function test_inquiry_paid_but_unverified_status_is_settled_only_by_a_matching_verify(): void
    {
        [$payment] = $this->createPayment('T-RECON-1', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response([
                'result' => 100,
                'status' => 2,
                'amount' => 250000,
                'refNumber' => 'REF-INQ-1',
            ]),
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'REF-INQ-1',
                'cardNumber' => '6037****2222',
            ]),
        ]);

        $this->assertSame(1, app(PaymentService::class)->reconcilePending());

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid, $payment->status);
        $this->assertSame('REF-INQ-1', $payment->ref_id);
        $this->assertNotNull($payment->paid_at);

        Http::assertSent(fn ($request): bool => str_contains($request->url(), '/v1/verify'));
    }

    public function test_inquiry_paid_but_unverified_status_is_not_settled_when_verify_reports_a_failed_transaction(): void
    {
        [$payment] = $this->createPayment('T-RECON-2', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 2, 'amount' => 250000]),
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 202, 'message' => 'transaction failed']),
        ]);

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertNotSame(PaymentStatus::Paid, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->ref_id);
    }

    public function test_inquiry_paid_but_unverified_status_is_not_settled_when_verify_amount_differs(): void
    {
        [$payment] = $this->createPayment('T-RECON-3', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 2, 'amount' => 250000]),
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 100, 'amount' => 1000, 'status' => 1]),
        ]);

        $service = app(PaymentService::class);
        $this->assertSame(1, $service->reconcilePending());
        // Repeated reconciliation must never turn a discrepancy into a settlement.
        $this->assertSame(0, $service->reconcilePending());

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);

        $verify = PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Verify)
            ->latest('id')
            ->first();
        $this->assertNotNull($verify);
        $this->assertSame('review_required', $verify->meta['state']);
        $this->assertSame(1000, $verify->meta['amount']);
        $this->assertSame(250000, $verify->meta['expected_amount']);
        $this->assertNotNull($payment->fresh()->review_required_at);
    }

    public function test_inquiry_refund_in_progress_neither_fails_nor_settles_the_payment(): void
    {
        [$payment] = $this->createPayment('T-RECON-10', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 16, 'amount' => 250000]),
            // A refunded payment still answers verify with a success-shaped payload; the
            // reconciler must not use it to settle the order.
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 100, 'amount' => 250000, 'status' => 1, 'refNumber' => 'REF-REFUND']),
        ]);

        $service = app(PaymentService::class);
        $this->assertSame(1, $service->reconcilePending());
        $this->assertSame(0, $service->reconcilePending());

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);
        Http::assertNotSent(fn ($request): bool => str_contains($request->url(), '/v1/verify'));

        $attempts = PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Reconcile)
            ->get();
        $this->assertCount(1, $attempts);
        $this->assertSame('review_required', $attempts->last()->meta['state']);
        $this->assertSame(16, $attempts->last()->meta['status']);
        $this->assertNotNull($payment->fresh()->review_required_at);
    }

    public function test_verify_result_202_with_a_refund_status_is_never_failed_by_reconciliation(): void
    {
        [$payment] = $this->createPayment('T-RECON-12', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 2, 'amount' => 250000]),
            // The refund arrived between the inquiry and the verify call, so verify answers
            // 202 with the refund status instead of a success-shaped payload.
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 202,
                'status' => 16,
                'amount' => 250000,
                'message' => 'transaction failed',
            ]),
        ]);

        $service = app(PaymentService::class);
        $this->assertSame(1, $service->reconcilePending());
        $this->assertSame(0, $service->reconcilePending());

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);

        $verify = PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Verify)
            ->latest('id')
            ->first();
        $this->assertNotNull($verify);
        $this->assertSame('review_required', $verify->meta['state']);
        $this->assertSame(16, $verify->meta['status']);
        $this->assertNotNull($payment->fresh()->review_required_at);
    }

    public function test_inquiry_invalid_merchant_neither_fails_nor_settles_the_payment(): void
    {
        [$payment] = $this->createPayment('T-RECON-11', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 21]),
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 100, 'amount' => 250000, 'status' => 1]),
        ]);

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);
        Http::assertNotSent(fn ($request): bool => str_contains($request->url(), '/v1/verify'));
    }

    public function test_inquiry_paid_status_alone_never_settles_the_payment(): void
    {
        [$payment] = $this->createPayment('T-RECON-4', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 1, 'amount' => 250000]),
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 202, 'message' => 'transaction failed']),
        ]);

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertNotSame(PaymentStatus::Paid, $payment->status);
        $this->assertNull($payment->paid_at);
    }

    public function test_inquiry_paid_status_with_an_incomplete_verify_response_stays_reconcilable(): void
    {
        [$payment] = $this->createPayment('T-RECON-5', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 1, 'amount' => 250000]),
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 100, 'refNumber' => 'REF-NO-AMOUNT']),
        ]);

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
    }

    public function test_inquiry_reports_a_definitive_failure_without_calling_verify(): void
    {
        [$payment] = $this->createPayment('T-RECON-6', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 3]),
        ]);

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Failed, $payment->status);
        Http::assertNotSent(fn ($request): bool => str_contains($request->url(), '/v1/verify'));
    }

    public function test_inquiry_with_a_fractional_status_leaves_the_payment_pending(): void
    {
        [$payment] = $this->createPayment('T-RECON-7', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response('{"result": 100, "status": 2.0, "amount": 250000}'),
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 100, 'amount' => 250000, 'status' => 1]),
        ]);

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        Http::assertNotSent(fn ($request): bool => str_contains($request->url(), '/v1/verify'));
    }

    public function test_inquiry_transport_failure_leaves_the_payment_pending(): void
    {
        [$payment] = $this->createPayment('T-RECON-8', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => fn () => throw new ConnectionException('Operation timed out'),
        ]);

        $this->assertSame(1, app(PaymentService::class)->reconcilePending());

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
    }

    public function test_providers_without_inquiry_still_reconcile_through_verify(): void
    {
        config(['otragh.payment.driver' => 'fake']);

        [$payment] = $this->createPayment('T-RECON-9', 25000, provider: 'fake');

        app(PaymentService::class)->reconcilePending();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid, $payment->status);
    }

    public function test_reconciliation_provider_http_runs_outside_its_own_database_transaction(): void
    {
        [$payment] = $this->createPayment('T-RECON-TX-1', 25000);
        $baselineTransactionLevel = DB::transactionLevel();

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => function () use ($baselineTransactionLevel) {
                $this->assertSame(
                    $baselineTransactionLevel,
                    DB::transactionLevel(),
                    'Provider HTTP must not run while reconciliation holds a database transaction.',
                );

                return Http::response(['result' => 100, 'status' => 16, 'amount' => 250000]);
            },
        ]);

        app(PaymentService::class)->reconcilePending();

        $this->assertSame(PaymentStatus::Redirected, $payment->fresh()->status);
    }

    public function test_review_required_payment_has_a_persistent_canonical_marker(): void
    {
        [$payment] = $this->createPayment('T-RECON-REVIEW-1', 25000);

        $this->assertTrue(
            Schema::hasColumn('payments', 'review_required_at'),
            'Payments must persist the canonical review_required timestamp.',
        );

        $payment->forceFill(['review_required_at' => now('UTC')]);
        $payment->save();
        Http::fake();

        $this->assertSame(0, app(PaymentService::class)->reconcilePending());
        $this->assertNotNull($payment->fresh()->review_required_at);
        Http::assertNothingSent();
    }

    public function test_reconciliation_records_a_30_minute_freshness_timestamp_and_does_not_repeat_early(): void
    {
        [$payment] = $this->createPayment('T-RECON-FRESHNESS-1', 25000);
        $payment->forceFill([
            'created_at' => now('UTC')->subMinutes(31),
            'request_completed_at' => now('UTC')->subMinutes(31),
        ])->save();

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 21]),
        ]);

        $service = app(PaymentService::class);
        $this->assertSame(1, $service->reconcilePending());
        $this->assertNotNull($payment->fresh()->last_rechecked_at);
        $this->assertNull($payment->fresh()->recheck_claimed_at);

        $this->assertSame(0, $service->reconcilePending());
        Http::assertSentCount(1);
    }

    public function test_reconciliation_respects_a_live_120_second_claim_and_recovers_an_expired_claim(): void
    {
        [$payment] = $this->createPayment('T-RECON-CLAIM-1', 25000);
        $payment->forceFill([
            'created_at' => now('UTC')->subMinutes(31),
            'request_completed_at' => now('UTC')->subMinutes(31),
            'last_rechecked_at' => now('UTC')->subMinutes(31),
            'recheck_claimed_at' => now('UTC')->subSeconds(60),
        ])->save();

        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 21]),
        ]);

        $service = app(PaymentService::class);
        $this->assertSame(0, $service->reconcilePending());
        Http::assertNothingSent();

        $payment->forceFill(['recheck_claimed_at' => now('UTC')->subSeconds(121)])->save();
        $this->assertSame(1, $service->reconcilePending());
        $this->assertNotNull($payment->fresh()->last_rechecked_at);
        $this->assertNull($payment->fresh()->recheck_claimed_at);
        Http::assertSentCount(1);
    }

    /**
     * @return array{0: Payment, 1: Order}
     */
    private function createPayment(string $trackId, int $amountTomans, string $provider = 'zibal'): array
    {
        $customer = Customer::factory()->claimed()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        $order = Order::query()->create([
            'order_number' => 'T-'.$trackId,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => $amountTomans,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $amountTomans,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'x'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => $provider,
            'status' => PaymentStatus::Redirected,
            'amount' => $amountTomans,
            'currency' => 'IRT',
            'authority' => $trackId,
            'version' => 1,
        ]);

        $payment->forceFill(['created_at' => now('UTC')->subMinutes(30)]);
        $payment->save();

        return [$payment, $order];
    }
}
