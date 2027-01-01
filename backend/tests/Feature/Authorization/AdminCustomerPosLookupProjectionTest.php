<?php

namespace Tests\Feature\Authorization;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\Customer;
use App\Models\StaffRole;
use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminCustomerPosLookupProjectionTest extends TestCase
{
    use DatabaseMigrations;

    public function test_cashier_can_search_only_minimal_customers_in_the_explicit_business(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('pos-lookup-a');
        $otherBusiness = $this->business('pos-lookup-b');
        $cashier = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($cashier, $business, 'cashier');

        $visible = Customer::factory()->create([
            'business_id' => $business->id,
            'name' => 'Synthetic Lookup Customer',
            'normalized_phone' => '09123456789',
            'notes' => 'must not be returned',
            'total_spent' => 987654,
            'total_orders' => 12,
        ]);
        Customer::factory()->create([
            'business_id' => $otherBusiness->id,
            'name' => 'Synthetic Lookup Customer Other Business',
            'normalized_phone' => '09123456780',
        ]);
        Customer::factory()->create([
            'business_id' => null,
            'name' => 'Synthetic Legacy Lookup Customer',
            'normalized_phone' => '09123456781',
        ]);

        $response = $this->actingAs($cashier)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=Synthetic%20Lookup');

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $visible->id)
            ->assertJsonPath('data.0.name', 'Synthetic Lookup Customer')
            ->assertJsonPath('data.0.phone', '09123456789')
            ->assertJsonPath('data.0.customer_code', $visible->customer_code)
            ->assertJsonMissingPath('data.0.total_spent')
            ->assertJsonMissingPath('data.0.total_orders')
            ->assertJsonMissingPath('data.0.notes')
            ->assertJsonMissingPath('data.0.birth_date')
            ->assertJsonMissingPath('data.0.sms_marketing_consent_at');

        $this->actingAs($cashier)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=091234')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $visible->id);

        $this->actingAs($cashier)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=%25%25')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_pos_lookup_requires_explicit_business_context_and_permission(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('pos-lookup-permission');
        $cashier = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($cashier, $business, 'cashier');

        $this->actingAs($cashier)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=Ali')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');

        $customerService = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($customerService, $business, 'customer_service');

        $this->actingAs($customerService)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=Ali')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');

        $suspendedCashier = User::factory()->create(['role' => UserRole::Admin]);
        $suspendedMembership = $this->membership($suspendedCashier, $business, 'cashier');
        $suspendedMembership->forceFill(['suspended_at' => now('UTC')])->save();

        $this->actingAs($suspendedCashier)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=Ali')
            ->assertForbidden();
    }

    public function test_pos_lookup_rejects_customer_role_and_malformed_search(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('pos-lookup-validation');
        $customer = User::factory()->customer()->create();

        $this->actingAs($customer)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=Ali')
            ->assertForbidden();

        $cashier = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($cashier, $business, 'cashier');

        $this->actingAs($cashier)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/pos-lookup?search=A')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['search']);
    }

    private function business(string $name): Business
    {
        return Business::query()->create([
            'name' => $name,
            'code' => $name.'-'.Str::lower(Str::random(5)),
            'status' => 'active',
        ]);
    }

    private function membership(User $user, Business $business, string $roleKey): BusinessMembership
    {
        $membership = BusinessMembership::query()->create([
            'business_id' => $business->id,
            'user_id' => $user->id,
            'status' => 'active',
            'activated_at' => now('UTC'),
        ]);
        $roleId = StaffRole::query()->where('key', $roleKey)->value('id');
        $this->assertNotNull($roleId);
        $membership->roles()->attach($roleId);

        return $membership;
    }
}
