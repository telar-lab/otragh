<?php

namespace Tests\Feature\Payments;

use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Payment\PaymentProvider;
use App\Support\BusinessDate;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Mockery;
use Tests\ApiTestCase;

class CustomerContinuePaymentTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
        config(['otragh.payment.driver' => 'zibal', 'app.url' => 'https://app.otragh.test']);

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturn([
            'authority' => '12345678977',
            'redirect_url' => 'https://gateway.zibal.ir/start/12345678977',
            'expires_at' => now('UTC')->addMinutes(30),
        ]);
        $this->app->instance(PaymentProvider::class, $provider);
    }

    public function test_customer_can_continue_a_fresh_active_payment_from_account_without_a_second_charge(): void
    {
        [, $user, $order] = $this->createOnlineOrder();

        $start = $this->startPayment($user, $order);
        $start->assertCreated();
        $authority = $start->json('data.next_action.authority');

        $this->actingAs($user);
        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.0.can_continue_payment', true)
            ->assertJsonPath('data.0.can_retry_payment', false);

        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/orders/'.$order->id.'/payment-status')
            ->assertOk()
            ->assertJsonPath('data.can_continue_payment', true)
            ->assertJsonPath('data.can_retry_payment', false);

        $continue = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [
            'return_url' => 'https://app.otragh.test/orders?invoice='.$order->order_number.'&orderId='.$order->id,
        ]);

        $continue->assertOk()
            ->assertJsonPath('data.next_action.type', 'redirect')
            ->assertJsonPath('data.next_action.authority', $authority);
        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseCount('payment_attempts', 1);
    }

    public function test_stale_active_payment_is_not_offerable_as_continue_or_retry(): void
    {
        [, $user, $order] = $this->createOnlineOrder();

        $this->startPayment($user, $order)->assertCreated();

        Payment::query()->where('order_id', $order->id)->update([
            'request_completed_at' => Carbon::now('UTC')->subMinutes(45),
            'expires_at' => Carbon::now('UTC')->addHour(),
        ]);

        $this->actingAs($user);
        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/orders/'.$order->id.'/payment-status')
            ->assertOk()
            ->assertJsonPath('data.can_continue_payment', false)
            ->assertJsonPath('data.can_retry_payment', false);

        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('data.0.can_continue_payment', false)
            ->assertJsonPath('data.0.can_retry_payment', false);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [
            'return_url' => 'https://app.otragh.test/orders?invoice='.$order->order_number.'&orderId='.$order->id,
        ])->assertStatus(409);

        $this->assertSame(1, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_another_customer_cannot_read_or_continue_this_payment(): void
    {
        [, $user, $order] = $this->createOnlineOrder();
        $this->startPayment($user, $order)->assertCreated();

        $other = Customer::factory()->claimed()->create();
        $otherUser = User::query()->findOrFail($other->user_id);

        $this->actingAs($otherUser);
        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/orders/'.$order->id.'/payment-status')
            ->assertForbidden();
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [
            'return_url' => 'https://app.otragh.test/orders?invoice='.$order->order_number.'&orderId='.$order->id,
        ])->assertForbidden();
    }

    private function startPayment(User $user, Order $order)
    {
        $this->actingAs($user);

        return $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [
            'return_url' => 'https://app.otragh.test/orders?invoice='.$order->order_number.'&orderId='.$order->id,
        ]);
    }

    /** @return array{0: Customer, 1: User, 2: Order} */
    private function createOnlineOrder(): array
    {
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

        $created = $this->withHeaders([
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
        $created->assertCreated();
        $order = Order::query()->findOrFail($created->json('data.order.id'));

        return [$customer, $user, $order];
    }
}
