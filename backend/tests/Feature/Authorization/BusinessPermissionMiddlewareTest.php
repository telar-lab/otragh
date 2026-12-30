<?php

namespace Tests\Feature\Authorization;

use App\Enums\UserRole;
use App\Models\Business;
use App\Models\BusinessMembership;
use App\Models\StaffRole;
use App\Models\User;
use App\Support\ApiResponse;
use Database\Seeders\RbacSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class BusinessPermissionMiddlewareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Route::middleware(['auth:sanctum', 'business.permission:pos.sell'])
            ->get('/api/v1/_test/rbac/pos', static function (Request $request) {
                /** @var BusinessMembership $membership */
                $membership = $request->attributes->get('business_membership');

                return ApiResponse::success([
                    'business_id' => $request->attributes->get('business_id'),
                    'membership_id' => $membership->id,
                ]);
            });

        Route::middleware(['auth:sanctum', 'business.permission:pos.sell'])
            ->get('/api/v1/_test/rbac/business/{business}', static function (Request $request) {
                return ApiResponse::success([
                    'business_id' => $request->attributes->get('business_id'),
                ]);
            });
    }

    public function test_active_cashier_membership_can_access_only_the_explicit_business_context(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-middleware-active');
        $user = User::factory()->create(['role' => UserRole::Admin]);
        $membership = $this->membership($user, $business, 'cashier');

        $this->actingAs($user)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertOk()
            ->assertJsonPath('data.business_id', $business->id)
            ->assertJsonPath('data.membership_id', $membership->id);
    }

    public function test_route_business_parameter_takes_precedence_over_client_header(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-middleware-route');
        $otherBusiness = $this->business('rbac-middleware-other');
        $user = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($user, $business, 'cashier');

        $this->actingAs($user)
            ->withHeader('X-Business-Id', (string) $otherBusiness->id)
            ->getJson('/api/v1/_test/rbac/business/'.$business->id)
            ->assertOk()
            ->assertJsonPath('data.business_id', $business->id);
    }

    public function test_missing_or_invalid_business_context_is_denied(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-middleware-context');
        $user = User::factory()->create(['role' => UserRole::Admin]);
        $this->membership($user, $business, 'cashier');

        $this->actingAs($user)
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');

        $this->withHeader('X-Business-Id', '1.5')
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertForbidden()
            ->assertJsonPath('code', 'BUSINESS_CONTEXT_REQUIRED');
    }

    public function test_membership_and_permission_are_required_and_fail_closed(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-middleware-no-role');
        $otherBusiness = $this->business('rbac-middleware-no-membership');
        $user = User::factory()->create(['role' => UserRole::Admin]);
        $membership = $this->membership($user, $business, 'customer_service');

        $this->actingAs($user)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');

        $this->withHeader('X-Business-Id', (string) $otherBusiness->id)
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');

        $membership->update(['status' => 'suspended', 'suspended_at' => now('UTC')]);
        $this->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');
    }

    public function test_customer_cannot_use_staff_permission_even_with_an_owner_role_assignment(): void
    {
        $this->seed(RbacSeeder::class);
        $business = $this->business('rbac-middleware-customer');
        $customer = User::factory()->create(['role' => UserRole::Customer]);
        $this->membership($customer, $business, 'owner');

        $this->actingAs($customer)
            ->withHeader('X-Business-Id', (string) $business->id)
            ->getJson('/api/v1/_test/rbac/pos')
            ->assertForbidden()
            ->assertJsonPath('code', 'FORBIDDEN');
    }

    public function test_unauthenticated_request_is_rejected_before_business_context_resolution(): void
    {
        $this->getJson('/api/v1/_test/rbac/pos')
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED');
    }

    private function business(string $code): Business
    {
        return Business::query()->create([
            'name' => 'Synthetic permission middleware test',
            'code' => $code,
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
        $membership->roles()->attach(StaffRole::query()->where('key', $roleKey)->value('id'));

        return $membership;
    }
}
