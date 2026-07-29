<?php

namespace Tests\Feature;

use App\Models\Customer;
use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Tests\ApiTestCase;

class MeTest extends ApiTestCase
{
    public function test_authenticated_admin_can_fetch_profile(): void
    {
        $this->seed(AdminUserSeeder::class);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
        ])->assertOk();

        $response = $this->getJson('/api/v1/me');

        $response->assertOk()
            ->assertJsonPath('data.role', 'admin');
    }

    public function test_customer_can_update_profile_fields(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);

        $this->actingAs($user);

        $response = $this->patchJson('/api/v1/me', [
            'name' => 'Updated Name',
            'birth_date' => '1990-05-01',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.user.name', 'Updated Name');

        $this->assertSame('1990-05-01', $customer->fresh()->birth_date?->format('Y-m-d'));
    }
}
