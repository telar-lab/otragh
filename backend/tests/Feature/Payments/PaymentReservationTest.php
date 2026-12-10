<?php

namespace Tests\Feature\Payments;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentAttemptType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\PaymentAttempt;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Payment\FakePaymentProvider;
use App\Services\Payment\PaymentProvider;
use App\Services\Payment\PaymentService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Tests\TestCase;

class PaymentReservationTest extends TestCase
{
    use DatabaseMigrations;

    public function test_repeated_payment_start_reuses_the_existing_active_reservation_without_a_second_provider_call(): void
    {
        $this->seed(SalesChannelSeeder::class);
        config(['otragh.payment.driver' => 'fake']);
        $this->app->instance(PaymentProvider::class, new FakePaymentProvider());

        $customer = Customer::factory()->claimed()->create();
        $actor = User::query()->findOrFail($customer->user_id);
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        $order = Order::query()->create([
            'order_number' => 'T-PAYMENT-RESERVATION-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => OrderStatus::Pending,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Online,
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'payment-reservation'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $service = app(PaymentService::class);
        $first = $service->startPayment($order, $customer, $actor);
        $second = $service->startPayment($order->fresh(), $customer, $actor);

        $this->assertSame(201, $first['response_status']);
        $this->assertSame(409, $second['response_status']);
        $this->assertSame($first['payment']->id, $second['payment']->id);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertSame(1, Payment::query()->where('active_order_id', $order->id)->count());
        $this->assertSame(
            1,
            PaymentAttempt::query()
                ->where('payment_id', $first['payment']->id)
                ->where('attempt_type', PaymentAttemptType::Request->value)
                ->count(),
        );
    }
}
