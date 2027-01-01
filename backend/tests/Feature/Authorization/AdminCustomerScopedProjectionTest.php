<?php

namespace Tests\Feature\Authorization;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\Customer;
use App\Models\CustomerConsent;
use App\Models\StaffRole;
use App\Models\User;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Tests\Support\CreatesMarketingConsent;
use Tests\TestCase;

class AdminCustomerScopedProjectionTest extends TestCase
{
    use CreatesMarketingConsent;
    use DatabaseMigrations;

    public function test_manager_and_customer_service_can_read_only_the_redacted_business_scoped_support_profile(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('support-projection-a');
        $otherBusiness = $this->business('support-projection-b');
        $manager = User::factory()->create(['role' => UserRole::Admin]);
        $customerService = User::factory()->create(['role' => UserRole::Admin]);
        $marketing = User::factory()->create(['role' => UserRole::Admin]);
        $cashier = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($manager, $business, 'manager');
        $this->membership($manager, $otherBusiness, 'manager');
        $this->membership($customerService, $business, 'customer_service');
        $this->membership($marketing, $business, 'marketing');
        $this->membership($cashier, $business, 'cashier');

        $customer = Customer::factory()->create([
            'business_id' => $business->id,
            'name' => 'Synthetic Support Customer',
            'normalized_phone' => '09123456789',
            'notes' => 'private support note must not be exposed',
            'birth_date' => '1990-01-02',
            'gender' => 'female',
            'total_spent' => 987654,
            'total_orders' => 12,
            'sms_marketing_consent_at' => now('UTC'),
            'sms_marketing_consent_source' => 'profile',
        ]);
        $this->grantMarketingConsent($customer);

        foreach ([$manager, $customerService] as $allowedUser) {
            $this->actingAs($allowedUser)
                ->withHeader('X-Business-Id', (string) $business->id)
                ->getJson('/api/v1/admin/customers/'.$customer->id.'/support')
                ->assertOk()
                ->assertJsonPath('data.id', $customer->id)
                ->assertJsonPath('data.name', 'Synthetic Support Customer')
                ->assertJsonPath('data.phone', '09123456789')
                ->assertJsonPath('data.customer_code', $customer->customer_code)
                ->assertJsonPath('data.membership_code', $customer->membership_code)
                ->assertJsonPath('data.is_claimed', false)
                ->assertJsonMissingPath('data.notes')
                ->assertJsonMissingPath('data.birth_date')
                ->assertJsonMissingPath('data.gender')
                ->assertJsonMissingPath('data.total_spent')
                ->assertJsonMissingPath('data.total_orders')
                ->assertJsonMissingPath('data.financial_summary')
                ->assertJsonMissingPath('data.addresses')
                ->assertJsonMissingPath('data.sms_marketing_consent_at')
                ->assertJsonMissingPath('data.sms_marketing_consent_is_current')
                ->assertJsonMissingPath('data.consents');
        }

        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/support')
            ->assertForbidden();

        $this->actingAs($cashier)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/support')
            ->assertForbidden();

        $this->actingAs($manager)
            ->withHeader('X-Business-Id', (string) $otherBusiness->id)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/support')
            ->assertNotFound();

        $legacy = Customer::factory()->create(['business_id' => null]);
        $this->actingAs($manager)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$legacy->id.'/support')
            ->assertNotFound();

        $archived = Customer::factory()->create([
            'business_id' => $business->id,
            'archived_at' => now('UTC'),
        ]);
        $this->actingAs($manager)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$archived->id.'/support')
            ->assertNotFound();
    }

    public function test_support_projection_requires_explicit_active_business_membership(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('support-projection-context');
        $customer = Customer::factory()->create(['business_id' => $business->id]);
        $manager = User::factory()->create(['role' => UserRole::Admin]);
        $suspended = User::factory()->create(['role' => UserRole::Admin]);
        $membership = $this->membership($suspended, $business, 'manager');
        $membership->forceFill(['suspended_at' => now('UTC')])->save();

        $this->actingAs($manager)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/support')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');

        $this->actingAs($suspended)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/support')
            ->assertForbidden();
    }

    public function test_marketing_consent_projection_is_separate_and_never_returns_raw_consent_evidence(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('consent-projection-a');
        $otherBusiness = $this->business('consent-projection-b');
        $marketing = User::factory()->create(['role' => UserRole::Admin]);
        $customerService = User::factory()->create(['role' => UserRole::Admin]);
        $manager = User::factory()->create(['role' => UserRole::Admin]);
        $cashier = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($marketing, $business, 'marketing');
        $this->membership($marketing, $otherBusiness, 'marketing');
        $this->membership($customerService, $business, 'customer_service');
        $this->membership($manager, $business, 'manager');
        $this->membership($cashier, $business, 'cashier');

        $customer = Customer::factory()->create([
            'business_id' => $business->id,
            'name' => 'Synthetic Consent Customer',
            'normalized_phone' => '09123456780',
            'notes' => 'must not be exposed',
            'total_spent' => 123456,
        ]);
        $consent = $this->grantMarketingConsent($customer);
        $consent->forceFill([
            'ip_address' => '203.0.113.10',
            'user_agent' => 'synthetic-user-agent',
            'withdrawal_ip_address' => '203.0.113.11',
            'withdrawal_user_agent' => 'synthetic-withdrawal-agent',
        ])->save();

        foreach ([$marketing, $customerService] as $allowedUser) {
            $this->actingAs($allowedUser)
                ->withHeader('X-Business-Id', (string) $business->id)
                ->getJson('/api/v1/admin/customers/'.$customer->id.'/marketing-consent')
                ->assertOk()
                ->assertJsonPath('data.customer.id', $customer->id)
                ->assertJsonPath('data.customer.name', 'Synthetic Consent Customer')
                ->assertJsonPath('data.customer.phone', '09123456780')
                ->assertJsonPath('data.marketing_consent.status', 'current')
                ->assertJsonPath('data.marketing_consent.is_current', true)
                ->assertJsonPath('data.marketing_consent.document_version', $consent->document_version)
                ->assertJsonPath('data.marketing_consent.source', 'profile')
                ->assertJsonMissingPath('data.customer.notes')
                ->assertJsonMissingPath('data.customer.total_spent')
                ->assertJsonMissingPath('data.marketing_consent.content_hash')
                ->assertJsonMissingPath('data.marketing_consent.ip_address')
                ->assertJsonMissingPath('data.marketing_consent.user_agent')
                ->assertJsonMissingPath('data.marketing_consent.withdrawal_ip_address')
                ->assertJsonMissingPath('data.marketing_consent.withdrawal_user_agent')
                ->assertJsonMissingPath('data.marketing_consent.withdrawal_source');
        }

        foreach ([$manager, $cashier] as $deniedUser) {
            $this->actingAs($deniedUser)
                ->withHeader('X-Business-Id', (string) $business->id)
                ->getJson('/api/v1/admin/customers/'.$customer->id.'/marketing-consent')
                ->assertForbidden();
        }

        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $otherBusiness->id)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/marketing-consent')
            ->assertNotFound();

        $legacy = Customer::factory()->create(['business_id' => null]);
        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$legacy->id.'/marketing-consent')
            ->assertNotFound();

        $consent->forceFill(['withdrawn_at' => now('UTC')])->save();
        $customer->forceFill(['sms_marketing_opt_out_at' => now('UTC')])->save();

        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$customer->id.'/marketing-consent')
            ->assertOk()
            ->assertJsonPath('data.marketing_consent.status', 'withdrawn')
            ->assertJsonPath('data.marketing_consent.is_current', false)
            ->assertJsonMissingPath('data.customer.name')
            ->assertJsonMissingPath('data.customer.phone');

        $unconsented = Customer::factory()->create([
            'business_id' => $business->id,
            'name' => 'Synthetic Unconsented Customer',
            'normalized_phone' => '09123456781',
        ]);
        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$unconsented->id.'/marketing-consent')
            ->assertOk()
            ->assertJsonPath('data.marketing_consent.status', 'not_granted')
            ->assertJsonPath('data.marketing_consent.is_current', false)
            ->assertJsonMissingPath('data.customer.name')
            ->assertJsonMissingPath('data.customer.phone');

        $outdated = Customer::factory()->create([
            'business_id' => $business->id,
            'name' => 'Synthetic Outdated Customer',
            'normalized_phone' => '09123456782',
            'sms_marketing_consent_at' => now('UTC'),
        ]);
        CustomerConsent::query()->create([
            'customer_id' => $outdated->id,
            'document_type' => 'marketing_consent',
            'document_version' => 0,
            'content_hash' => str_repeat('b', 64),
            'accepted_at' => now('UTC'),
            'source' => 'profile',
        ]);
        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/customers/'.$outdated->id.'/marketing-consent')
            ->assertOk()
            ->assertJsonPath('data.marketing_consent.status', 'outdated')
            ->assertJsonPath('data.marketing_consent.is_current', false)
            ->assertJsonMissingPath('data.customer.name')
            ->assertJsonMissingPath('data.customer.phone');
    }

    public function test_legacy_consent_list_is_business_scoped_permission_gated_and_redacted(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('consent-list-a');
        $otherBusiness = $this->business('consent-list-b');
        $marketing = User::factory()->create(['role' => UserRole::Admin]);
        $manager = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($marketing, $business, 'marketing');
        $this->membership($manager, $business, 'manager');

        $customer = Customer::factory()->create(['business_id' => $business->id]);
        $otherCustomer = Customer::factory()->create(['business_id' => $otherBusiness->id]);
        $consent = $this->grantMarketingConsent($customer);
        $otherConsent = $this->grantMarketingConsent($otherCustomer);
        $consent->forceFill([
            'ip_address' => '203.0.113.12',
            'user_agent' => 'synthetic-list-agent',
        ])->save();
        $otherConsent->forceFill(['ip_address' => '203.0.113.13'])->save();

        CustomerConsent::query()->create([
            'customer_id' => $customer->id,
            'document_type' => 'privacy',
            'document_version' => 1,
            'content_hash' => str_repeat('a', 64),
            'accepted_at' => now('UTC'),
            'source' => 'profile',
        ]);

        $this->actingAs($manager)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/consents')
            ->assertForbidden();

        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', '')
            ->getJson('/api/v1/admin/consents')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');

        $this->actingAs($marketing)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/admin/consents')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.customer_id', $customer->id)
            ->assertJsonMissingPath('data.0.content_hash')
            ->assertJsonMissingPath('data.0.ip_address')
            ->assertJsonMissingPath('data.0.user_agent')
            ->assertJsonMissingPath('data.0.withdrawal_ip_address')
            ->assertJsonMissingPath('data.0.withdrawal_user_agent');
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
