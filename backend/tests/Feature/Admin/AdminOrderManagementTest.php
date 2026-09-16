<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\User;
use App\Support\BusinessDate;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class AdminOrderManagementTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_admin_can_list_and_show_orders(): void
    {
        $admin = User::factory()->admin()->create();
        [$posOrder] = $this->createPosOrder($admin);

        $this->actingAs($admin);

        $list = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/orders');
        $list->assertOk()
            ->assertJsonPath('meta.orders_count', 1)
            ->assertJsonPath('data.0.order_number', $posOrder->order_number);

        $show = $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/orders/{$posOrder->id}");
        $show->assertOk()->assertJsonPath('data.id', $posOrder->id);
    }

    public function test_customer_cannot_access_admin_order_endpoints(): void
    {
        // Avoid prior admin HTTP here: Sanctum session cookies then make
        // actingAs(customer) resolve as unauthenticated (401 instead of 403).
        $orderCustomer = Customer::factory()->claimed()->create();
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $orderCustomer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 1000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 1000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs(User::factory()->customer()->create());

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders')
            ->assertForbidden();

        $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}")
            ->assertForbidden();
    }

    public function test_admin_can_transition_order_through_lifecycle(): void
    {
        $admin = User::factory()->admin()->create();
        [$order] = $this->createPosOrder($admin, status: 'pending');

        $this->actingAs($admin);

        $confirm = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/transitions", [
            'to_status' => 'confirmed',
        ]);
        $confirm->assertOk()->assertJsonPath('data.order.status', 'confirmed');

        $complete = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/transitions", [
            'to_status' => 'completed',
        ]);
        $complete->assertOk()->assertJsonPath('data.order.status', 'completed');

        $invalid = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/transitions", [
            'to_status' => 'confirmed',
        ]);
        $invalid->assertStatus(422);
    }

    public function test_admin_void_reverses_inventory_from_confirmed_order(): void
    {
        $admin = User::factory()->admin()->create();
        [$order, $item] = $this->createPosOrder($admin, status: 'confirmed', quantity: 2, opening: 5);

        $this->actingAs($admin);

        $void = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/void", [
            'reason' => 'duplicate order',
            'refund_method' => 'cash',
        ]);
        $void->assertOk()->assertJsonPath('data.order.status', 'voided');

        $inventory = DailyInventory::query()
            ->where('menu_item_id', $item->id)
            ->whereDate('business_date', BusinessDate::today())
            ->firstOrFail();
        $this->assertEquals(0, $inventory->sold_quantity);

        $again = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/orders/{$order->id}/void", [
            'reason' => 'second attempt',
        ]);
        $again->assertStatus(422);
    }

    public function test_admin_can_view_invoice(): void
    {
        $admin = User::factory()->admin()->create();
        [$order] = $this->createPosOrder($admin);

        $this->actingAs($admin);

        $invoice = $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/orders/{$order->id}/invoice");
        $invoice->assertOk()->assertJsonPath('data.order_number', $order->order_number);
    }

    /**
     * @return array{0: Order, 1: MenuItem}
     */
    private function createPosOrder(User $admin, string $status = 'confirmed', int $quantity = 1, int $opening = 10): array
    {
        $customer = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->tracksStock()->create(['price' => 80000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => $opening,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => $quantity]],
            'discount' => 0,
            'payment_method' => 'cash',
        ]);
        $response->assertCreated();

        $order = Order::query()->findOrFail($response->json('data.order.id'));
        if ($status === 'pending') {
            $order->forceFill(['status' => 'pending'])->save();
        }

        return [$order->fresh(), $item];
    }
}
