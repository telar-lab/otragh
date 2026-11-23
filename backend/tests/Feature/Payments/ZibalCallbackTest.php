<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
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
        [$payment] = $this->createPayment('T-ZIBAL-1', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'ZIBAL-REF-1',
                'cardNumber' => '6037****9876',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=T-ZIBAL-1&success=1&status=2')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid, $payment->status);
        $this->assertSame('ZIBAL-REF-1', $payment->ref_id);
        $this->assertNotNull($payment->paid_at);
    }

    public function test_spoofed_success_with_a_mismatched_amount_does_not_settle(): void
    {
        [$payment] = $this->createPayment('T-ZIBAL-2', 25000);

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 1000,
                'status' => 1,
                'refNumber' => 'ZIBAL-REF-2',
            ]),
        ]);

        $this->get('/api/v1/payments/zibal/callback?trackId=T-ZIBAL-2&success=1')
            ->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Failed, $payment->status);
        $this->assertNull($payment->paid_at);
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
