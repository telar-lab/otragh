<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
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

    public function test_admin_remember_cookie_uses_a_fourteen_day_window(): void
    {
        $this->seed(AdminUserSeeder::class);
        $expectedExpiry = now()->addDays(14)->timestamp;

        $response = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
            'remember' => true,
        ]);

        $response->assertOk();

        $cookie = collect($response->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === Auth::guard('web')->getRecallerName());

        $this->assertNotNull($cookie, 'Expected a persistent Admin remember cookie.');
        $this->assertEqualsWithDelta($expectedExpiry, $cookie->getExpiresTime(), 5);
        $this->assertTrue((bool) session()->get('admin_remembered'));
    }

    public function test_authenticated_admin_activity_renews_the_fourteen_day_remember_cookie(): void
    {
        $admin = User::factory()->admin()->create();
        $admin->forceFill(['remember_token' => Str::random(60)])->save();
        $expectedExpiry = now()->addDays(14)->timestamp;

        $response = $this->actingAs($admin, 'web')
            ->withSession(['admin_remembered' => true])
            ->getJson('/api/v1/me');

        $response->assertOk();

        $cookie = collect($response->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === Auth::guard('web')->getRecallerName());

        $this->assertNotNull($cookie, 'Expected authenticated Admin activity to refresh the remember cookie.');
        $this->assertEqualsWithDelta($expectedExpiry, $cookie->getExpiresTime(), 5);
    }

    public function test_customer_activity_does_not_receive_an_admin_remember_cookie(): void
    {
        $customer = User::factory()->customer()->create();
        $customer->forceFill(['remember_token' => Str::random(60)])->save();

        $response = $this->actingAs($customer, 'web')
            ->withSession(['admin_remembered' => true])
            ->getJson('/api/v1/me');

        $response->assertOk();

        $cookie = collect($response->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === Auth::guard('web')->getRecallerName());

        $this->assertNull($cookie, 'Customer sessions must not receive the Admin rolling remember cookie.');
    }

}
