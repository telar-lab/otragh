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
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\Http;
use Tests\ApiTestCase;

class ZibalCallbackTest extends ApiTestCase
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

    public function test_callback_settles_the_payment_only_after_a_matching_server_side_verify(): void
    {
        [$payment] = $this->createPayment('12345678911', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'ZIBAL-REF-1',
                'cardNumber' => '6037****9876',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678911&success=1&status=2')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid->value, $payment->status->value);
        $this->assertSame('ZIBAL-REF-1', $payment->ref_id);
        $this->assertNotNull($payment->paid_at);
    }

    public function test_verified_callback_does_not_settle_after_invoice_payment_method_changes(): void
    {
        [$payment, $order] = $this->createPayment('12345678917', 25000);
        $order->forceFill(['payment_method' => 'cash'])->save();

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'ZIBAL-REF-METHOD-CHANGE',
                'cardNumber' => '6037****9876',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678917&success=1&status=2')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNotNull($payment->review_required_at);
    }

    public function test_spoofed_success_with_a_mismatched_amount_does_not_settle(): void
    {
        [$payment] = $this->createPayment('12345678912', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 1000,
                'status' => 1,
                'refNumber' => 'ZIBAL-REF-2',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678912&success=1')
            ->assertRedirect();

        $payment->refresh();
        // A spoofed amount is a financial discrepancy: never settled, never auto-failed.
        $this->assertSame(PaymentStatus::Redirected->value, $payment->status->value);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);

        $verify = PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Verify)
            ->first();
        $this->assertNotNull($verify);
        $this->assertSame('review_required', $verify->meta['state']);
        $this->assertSame(1000, $verify->meta['amount']);
        $this->assertSame(250000, $verify->meta['expected_amount']);
    }

    public function test_callback_with_a_refunded_verify_result_is_neither_settled_nor_failed(): void
    {
        [$payment] = $this->createPayment('12345678915', 25000);

        // Zibal documents verify result 202 as "not paid or failed" and points at the status
        // table, which includes the refund states. Status 15 means the money was returned.
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 202,
                'status' => 15,
                'amount' => 250000,
                'message' => 'transaction failed',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678915&success=0&status=15')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);

        $verify = PaymentAttempt::query()
            ->where('payment_id', $payment->id)
            ->where('attempt_type', PaymentAttemptType::Verify)
            ->first();
        $this->assertNotNull($verify);
        $this->assertSame('review_required', $verify->meta['state']);
        $this->assertSame(15, $verify->meta['status']);
    }

    public function test_incomplete_verify_response_leaves_the_payment_reconcilable(): void
    {
        [$payment] = $this->createPayment('12345678913', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'refNumber' => 'ZIBAL-REF-NO-AMOUNT',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678913&success=1')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
        $this->assertNull($payment->failed_at);
    }

    public function test_fractional_verify_amount_does_not_settle_the_payment(): void
    {
        [$payment] = $this->createPayment('12345678914', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000.5,
                'status' => 1,
                'refNumber' => 'ZIBAL-REF-FRACTION',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678914&success=1')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->paid_at);
    }

    public function test_provider_outage_leaves_the_payment_pending_instead_of_failed(): void
    {
        [$payment] = $this->createPayment('12345678916', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 100], 500),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678916&success=1')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);
        $this->assertNull($payment->failed_at);
    }

    public function test_callback_without_track_id_redirects_to_invalid(): void
    {
        $this->get('/api/v1/payments/zibal/callback?success=1')
            ->assertRedirect('https://dev.otragh3.ir/orders?payment=invalid');
    }

    /**
     * @return array{0: Payment, 1: Order}
     */
    private function createPayment(string $trackId, int $amountTomans): array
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
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => $amountTomans,
            'currency' => 'IRT',
            'authority' => $trackId,
            'version' => 1,
        ]);

        return [$payment, $order];
    }
}
