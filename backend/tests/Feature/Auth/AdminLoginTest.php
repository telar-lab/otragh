<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Support\Facades\Hash;
use Tests\ApiTestCase;

class AdminLoginTest extends ApiTestCase
{
    public function test_admin_can_login_with_valid_credentials(): void
    {
        $this->seed(AdminUserSeeder::class);

        $response = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.role', 'admin')
            ->assertJsonPath('data.user.username', 'admin');

        $this->assertAuthenticatedAs(User::query()->where('username', 'admin')->first());
    }

    public function test_admin_login_rejects_invalid_credentials(): void
    {
        $this->seed(AdminUserSeeder::class);

        $response = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'wrong-password',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'AUTH_FAILED');
    }

    public function test_customer_user_cannot_use_admin_login(): void
    {
        User::factory()->customer()->create([
            'username' => 'not-admin',
            'password' => Hash::make('secret-password'),
        ]);

        $response = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'not-admin',
            'password' => 'secret-password',
        ]);

        $response->assertStatus(422);
        $this->assertGuest();
    }
}
