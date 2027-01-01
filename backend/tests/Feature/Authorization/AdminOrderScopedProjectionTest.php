<?php

namespace Tests\Feature\Authorization;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\StaffRole;
use App\Models\User;
use Database\Seeders\RbacSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminOrderScopedProjectionTest extends TestCase
{
    use DatabaseMigrations;

    public function test_support_projection_is_permission_gated_business_scoped_and_redacted(): void
    {
        $this->seed([RbacSeeder::class, SalesChannelSeeder::class]);
        $business = $this->business('order-support-a');
        $other = $this->business('order-support-b');
        $support = User::factory()->create(['role' => UserRole::Admin]);
        $inventory = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($support, $business, 'customer_service');
        $this->membership($support, $other, 'customer_service');
        $this->membership($inventory, $business, 'inventory_purchasing');
        $order = $this->order($business, [
            'notes' => 'private notes',
            'delivery_address_snapshot' => ['recipient_name' => 'Private', 'address_line' => 'Private street'],
        ]);

        $this->actingAs($support)->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/orders/support')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $order->id)
            ->assertJsonPath('data.0.order_number', $order->order_number)
            ->assertJsonPath('data.0.customer.name', 'Projection Customer')
            ->assertJsonPath('data.0.items.0.name', 'Projection item')
            ->assertJsonMissingPath('data.0.total_amount')
            ->assertJsonMissingPath('data.0.payment_status')
            ->assertJsonMissingPath('data.0.notes')
            ->assertJsonMissingPath('data.0.delivery_address');

        $this->actingAs($inventory)->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/orders/support')->assertForbidden();

        $this->actingAs($support)->withHeader('X-Business-Id', (string) $other->id)
            ->getJson('/api/v1/admin/orders/support')->assertOk()->assertJsonCount(0, 'data');

        $this->actingAs($support)->withHeader('X-Business-Id', '')
            ->getJson('/api/v1/admin/orders/support')
            ->assertForbidden()->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');
    }

    public function test_fulfilment_projection_is_permission_gated_business_scoped_and_excludes_financial_fields(): void
    {
        $this->seed([RbacSeeder::class, SalesChannelSeeder::class]);
        $business = $this->business('order-fulfilment-a');
        $other = $this->business('order-fulfilment-b');
        $inventory = User::factory()->create(['role' => UserRole::Admin]);
        $support = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($inventory, $business, 'inventory_purchasing');
        $this->membership($inventory, $other, 'inventory_purchasing');
        $this->membership($support, $business, 'customer_service');
        $order = $this->order($business, [
            'delivery_type' => 'delivery',
            'delivery_address_snapshot' => [
                'label' => 'Home', 'recipient_name' => 'Recipient', 'recipient_phone' => '09121111111',
                'address_line' => 'Delivery-only address', 'postal_code' => '9876543210',
                'latitude' => 35.8, 'longitude' => 51.5, 'untrusted_extra' => 'must not leak',
            ],
        ]);

        $this->actingAs($inventory)->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/orders/fulfilment')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $order->id)
            ->assertJsonPath('data.0.delivery_type', 'delivery')
            ->assertJsonPath('data.0.items.0.name', 'Projection item')
            ->assertJsonPath('data.0.items.0.options.0.value_name', 'Extra cheese')
            ->assertJsonPath('data.0.delivery_address.address_line', 'Delivery-only address')
            ->assertJsonMissingPath('data.0.delivery_address.untrusted_extra')
            ->assertJsonMissingPath('data.0.total_amount')
            ->assertJsonMissingPath('data.0.subtotal')
            ->assertJsonMissingPath('data.0.payment_status')
            ->assertJsonMissingPath('data.0.payments')
            ->assertJsonMissingPath('data.0.customer');

        $this->actingAs($support)->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/orders/fulfilment')->assertForbidden();

        $this->actingAs($inventory)->withHeader('X-Business-Id', (string) $other->id)
            ->getJson('/api/v1/admin/orders/fulfilment')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_support_projection_excludes_orders_with_foreign_legacy_or_archived_customers(): void
    {
        $this->seed([RbacSeeder::class, SalesChannelSeeder::class]);
        $business = $this->business('order-scope-owner');
        $otherBusiness = $this->business('order-scope-other');
        $support = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($support, $business, 'customer_service');

        $foreignCustomer = Customer::factory()->create(['business_id' => $otherBusiness->id]);
        $legacyCustomer = Customer::factory()->create(['business_id' => null]);
        $archivedCustomer = Customer::factory()->create([
            'business_id' => $business->id,
            'archived_at' => now('UTC'),
        ]);

        $this->order($business, ['customer_id' => $foreignCustomer->id]);
        $this->order($business, ['customer_id' => $legacyCustomer->id]);
        $this->order($business, ['customer_id' => $archivedCustomer->id]);

        $this->actingAs($support)->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/orders/support')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_order_projection_pagination_rejects_out_of_range_values(): void
    {
        $this->seed([RbacSeeder::class, SalesChannelSeeder::class]);
        $business = $this->business('order-pagination');
        $support = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($support, $business, 'customer_service');

        $this->actingAs($support)->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/orders/support?per_page=101')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['per_page']);
    }

    private function business(string $name): Business
    {
        return Business::query()->create([
            'name' => $name, 'code' => $name.'-'.Str::lower(Str::random(5)), 'status' => 'active',
        ]);
    }

    private function membership(User $user, Business $business, string $roleKey): BusinessMembership
    {
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id, 'user_id' => $user->id,
            'status' => 'active', 'activated_at' => now('UTC'),
        ]);
        $roleId = StaffRole::query()->where('key', $roleKey)->value('id');
        $this->assertNotNull($roleId);
        $membership->roles()->attach($roleId);

        return $membership;
    }

    /** @param array<string, mixed> $overrides */
    private function order(Business $business, array $overrides = []): Order
    {
        $customer = Customer::factory()->create([
            'business_id' => $business->id, 'name' => 'Projection Customer', 'normalized_phone' => '09'.random_int(100000000, 999999999),
        ]);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        $order = Order::query()->create([
            'business_id' => $business->id,
            'order_number' => 'RBAC-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 100000, 'discount_amount' => 5000, 'tax_amount' => 0,
            'delivery_fee' => 10000, 'total_amount' => 105000,
            'delivery_address_snapshot' => [], 'delivery_type' => 'pickup',
            'packaging_type' => 'simple', 'delivery_date' => now('Asia/Tehran')->toDateString(),
            'delivery_slot_id' => 'slot-1', 'notes' => 'private notes',
            'accepted_terms_version' => 1, 'accepted_terms_hash' => hash('sha256', 'rbac-order-test'),
            'accepted_terms_at' => now('UTC'), 'version' => 1,
            ...$overrides,
        ]);
        $item = $order->items()->create([
            'name' => 'Projection item',
            'unit' => 'portion',
            'unit_price' => 100000,
            'quantity' => '2.000',
            'line_subtotal' => 200000,
            'tax_amount' => 0,
            'discount_amount' => 0,
            'sort_order' => 0,
        ]);
        $item->options()->create([
            'option_key' => 'cheese',
            'option_name' => 'Add-ons',
            'value_name' => 'Extra cheese',
            'price_delta' => 10000,
            'quantity' => 1,
        ]);

        return $order;
    }
}
