<?php

namespace Tests\Feature\Api\V1;

use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class AdminOrdersApiTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
    }

    public function test_admin_orders_list_includes_items_and_uses_id_as_stable_tie_breaker(): void
    {
        $first = $this->createCustomerOrder('cash', 42000);
        $second = $this->createCustomerOrder('online', 51000);
        $timestamp = '2026-12-01 10:00:00';

        DB::table('orders')->whereIn('id', [$first->id, $second->id])->update([
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);

        $admin = User::factory()->admin()->create();
        Auth::forgetGuards();
        $this->actingAs($admin);
        $response = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/orders?per_page=10');

        $response->assertOk()
            ->assertJsonPath('data.0.id', $second->id)
            ->assertJsonPath('data.0.items.0.name', $second->items()->value('name'))
            ->assertJsonPath('data.1.id', $first->id)
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.last_page', 1);
    }

    public function test_admin_orders_date_filters_use_inclusive_tehran_calendar_day_boundaries(): void
    {
        $previousTehranDay = $this->createCustomerOrder('cash', 42000);
        $targetTehranDay = $this->createCustomerOrder('cash', 51000);

        DB::table('orders')->where('id', $previousTehranDay->id)->update([
            'created_at' => '2026-12-01 20:15:00',
        ]);
        DB::table('orders')->where('id', $targetTehranDay->id)->update([
            'created_at' => '2026-12-01 20:45:00',
        ]);

        $admin = User::factory()->admin()->create();
        Auth::forgetGuards();
        $this->actingAs($admin);
        $response = $this->withHeaders($this->sessionHeaders())->getJson(
            '/api/v1/admin/orders?from=2026-12-02&to=2026-12-02',
        );

        $response->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $targetTehranDay->id);
    }

    public function test_admin_orders_summary_excludes_cancelled_and_voided_amounts_and_groups_by_payment_method(): void
    {
        $this->createCustomerOrder('cash', 42000);
        $this->createCustomerOrder('online', 51000);
        $cancelled = $this->createCustomerOrder('cash', 23000);
        $voided = $this->createCustomerOrder('online', 17000);

        $cancelled->forceFill(['status' => OrderStatus::Cancelled])->save();
        $voided->forceFill(['status' => OrderStatus::Voided])->save();

        $admin = User::factory()->admin()->create();
        Auth::forgetGuards();
        $this->actingAs($admin);
        $response = $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/orders/summary');

        $response->assertOk()
            ->assertJsonPath('data.count', 4)
            ->assertJsonPath('data.total_amount', 93000)
            ->assertJsonPath('data.totals_by_payment_method.cash', 42000)
            ->assertJsonPath('data.totals_by_payment_method.online', 51000);
    }

    private function createCustomerOrder(string $paymentMethod, int $itemPrice): Order
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->create(['price' => $itemPrice]);

        $this->actingAs($user);
        $headers = $this->sessionHeaders();

        $quote = $this->withHeaders($headers)->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'order_type' => 'immediate',
            'payment_method' => $paymentMethod,
        ]);
        $quote->assertOk();

        $created = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', [
            'quote_token' => $quote->json('data.quote_token'),
            'payment_method' => $paymentMethod,
            'accepted_terms_version' => $quote->json('data.accepted_terms_version'),
            'delivery_address' => [
                'recipient_name' => 'Test Customer',
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'Test Street',
            ],
        ]);

        $created->assertCreated();

        return Order::query()->with('items')->findOrFail($created->json('data.order.id'));
    }
}
