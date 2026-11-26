<?php

namespace Tests\\Feature\\Payments;

use App\\Enums\\PaymentStatus;
use App\\Models\\Customer;
use App\\Models\\Order;
use App\\Models\\Payment;
use App\\Models\\PaymentCallbackEvent;
use App\\Models\\SalesChannel;
use App\\Models\\StoreSetting;
use App\\Models\\User;
use App\\Services\\Payment\\PaymentCallbackService;
use Database\\Seeders\\LegalDocumentsSeeder;
use Database\\Seeders\\SalesChannelSeeder;
use Illuminate\\Support\\Facades\\DB;
use Illuminate\\Support\\Facades\\Http;
use Tests\\ApiTestCase;

class PaymentCallbackInboxTest extends ApiTestCase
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

    public function test_callback_event_is_persisted_and_provider_verify_runs_outside_a_database_transaction(): void
    {
        $payment = $this->createPayment('CALLBACK-INBOX-1');

        Http::fake(function ($request) {
            $this->assertSame(0, DB::transactionLevel(), 'Provider HTTP must never run inside a database transaction.');

            return Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'CALLBACK-REF-1',
            ]);
        });

        $result = app(PaymentCallbackService::class)->handleZibalCallback('CALLBACK-INBOX-1');

        $this->assertSame('paid', $result['outcome']);
        $this->assertSame(PaymentStatus::Paid, $payment->fresh()->status);
        $this->assertDatabaseHas('payment_callback_events', [
            'provider' => 'zibal',
            'track_id' => 'CALLBACK-INBOX-1',
            'status' => 'processed',
            'outcome' => 'paid',
            'payment_id' => $payment->id,
            'attempts' => 1,
        ]);
        $this->assertDatabaseCount('payment_callback_events', 1);
    }

    public function test_callback_received_before_payment_authority_is_persisted_is_retained_and_processed_after_tx2(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'CALLBACK-REF-EARLY',
            ]),
        ]);

        $first = app(PaymentCallbackService::class)->handleZibalCallback('CALLBACK-EARLY-2');

        $this->assertSame('not_found', $first['outcome']);
        $this->assertDatabaseHas('payment_callback_events', [
            'provider' => 'zibal',
            'track_id' => 'CALLBACK-EARLY-2',
            'status' => 'pending',
            'payment_id' => null,
        ]);

        $payment = $this->createPayment('CALLBACK-EARLY-2');
        $result = app(PaymentCallbackService::class)->processPendingForAuthority('CALLBACK-EARLY-2');

        $this->assertSame('paid', $result['outcome']);
        $this->assertSame(PaymentStatus::Paid, $payment->fresh()->status);
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => 'CALLBACK-EARLY-2',
            'status' => 'processed',
            'outcome' => 'paid',
            'payment_id' => $payment->id,
        ]);
    }

    public function test_duplicate_callback_is_deduplicated_and_does_not_verify_a_processed_payment_twice(): void
    {
        $payment = $this->createPayment('CALLBACK-DUPLICATE-3');

        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'CALLBACK-REF-DUP',
            ]),
        ]);

        $service = app(PaymentCallbackService::class);
        $first = $service->handleZibalCallback('CALLBACK-DUPLICATE-3');
        $second = $service->handleZibalCallback('CALLBACK-DUPLICATE-3');

        $this->assertSame('paid', $first['outcome']);
        $this->assertSame('already_processed', $second['outcome']);
        $this->assertSame(PaymentStatus::Paid, $payment->fresh()->status);
        $this->assertDatabaseCount('payment_callback_events', 1);
        Http::assertSentCount(1);
    }

    public function test_transient_verify_failure_keeps_callback_pending_and_allows_a_later_retry(): void
    {
        $payment = $this->createPayment('CALLBACK-RETRY-4');

        Http::fakeSequence()
            ->push(['result' => 100], 503)
            ->push([
                'result' => 100,
                'amount' => 250000,
                'status' => 1,
                'refNumber' => 'CALLBACK-REF-RETRY',
            ]);

        $service = app(PaymentCallbackService::class);
        $first = $service->handleZibalCallback('CALLBACK-RETRY-4');

        $this->assertSame('pending', $first['outcome']);
        $this->assertSame(PaymentStatus::Redirected, $payment->fresh()->status);
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => 'CALLBACK-RETRY-4',
            'status' => 'pending',
            'attempts' => 1,
        ]);

        $second = $service->handleZibalCallback('CALLBACK-RETRY-4');

        $this->assertSame('paid', $second['outcome']);
        $this->assertSame(PaymentStatus::Paid, $payment->fresh()->status);
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => 'CALLBACK-RETRY-4',
            'status' => 'processed',
            'attempts' => 2,
            'outcome' => 'paid',
        ]);
        Http::assertSentCount(2);
    }

    public function test_callback_rejects_invalid_track_id_without_persisting_an_event(): void
    {
        $this->expectException(\\Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException::class);

        app(PaymentCallbackService::class)->handleZibalCallback(str_repeat('x', 65));
    }

    private function createPayment(string $trackId): Payment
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

        return Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => 25000,
            'currency' => 'IRT',
            'authority' => $trackId,
            'version' => 1,
        ]);
    }
}
