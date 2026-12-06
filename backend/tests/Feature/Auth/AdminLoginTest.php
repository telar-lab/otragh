<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Routing\Events\RouteMatched;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\Group;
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

    public function test_admin_login_session_cookie_authenticates_the_next_independent_request(): void
    {
        $this->assertAdminLoginSessionRoundtrip();
    }

    #[Group('mysql')]
    public function test_admin_login_session_cookie_roundtrip_persists_with_mysql_database_sessions(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');
        $this->assertSame('database', config('session.driver'), 'This integration test must use database-backed sessions.');

        $this->assertAdminLoginSessionRoundtrip();
    }

    private function assertAdminLoginSessionRoundtrip(): void
    {
        $this->seed(AdminUserSeeder::class);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
        ]);

        $login->assertOk();
        $this->assertSame('otragh-session', config('session.cookie'));

        $sessionCookie = collect($login->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === config('session.cookie'));

        $this->assertNotNull($sessionCookie, 'Admin login must issue the configured session cookie.');

        // The test client encrypts outgoing request cookies, so restore the plaintext session ID first.
        $sessionId = Crypt::decryptString($sessionCookie->getValue());

        if (config('session.driver') === 'database') {
            // Laravel prepends a cookie integrity prefix; the database handler stores only the session ID after that prefix.
            $currentSessionId = str_contains($sessionId, '|')
                ? substr($sessionId, strrpos($sessionId, '|') + 1)
                : $sessionId;

            $this->assertDatabaseHas('sessions', [
                'id' => $currentSessionId,
                'user_id' => User::query()->where('username', 'admin')->value('id'),
            ]);
        }

        // Simulate separate HTTP requests: Laravel's test application otherwise retains resolved guards.
        Auth::forgetGuards();
        $this->withCookie($sessionCookie->getName(), $sessionId)
            ->getJson('/api/v1/me')
            ->assertOk()
            ->assertJsonPath('data.user.username', 'admin');

        Auth::forgetGuards();
        $this->getJson('/api/v1/admin/dashboard?range=all')->assertOk();

        Auth::forgetGuards();
        $this->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('data.logged_out', true);

        Auth::forgetGuards();
        $this->getJson('/api/v1/me')->assertUnauthorized();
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

    public function test_admin_logout_rotates_remember_token_and_invalidates_the_session(): void
    {
        $this->seed(AdminUserSeeder::class);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
            'remember' => true,
        ]);

        $login->assertOk();

        $sessionCookie = collect($login->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === config('session.cookie'));
        $this->assertNotNull($sessionCookie, 'Remember Me login must issue a session cookie.');

        $sessionCookieValue = Crypt::decryptString($sessionCookie->getValue());
        $admin = User::query()->where('username', 'admin')->firstOrFail();
        $oldRememberToken = $admin->getRememberToken();
        $this->assertNotEmpty($oldRememberToken, 'Remember Me login must establish a remember token.');

        Auth::forgetGuards();
        $logout = $this->withCookie(config('session.cookie'), $sessionCookieValue)
            ->postJson('/api/v1/auth/logout');

        $logout->assertOk()->assertJsonPath('data.logged_out', true);

        $this->assertNotSame(
            $oldRememberToken,
            User::query()->findOrFail($admin->id)->getRememberToken(),
            'Logout must rotate the remember token so stale recaller cookies cannot authenticate.',
        );

        $logoutSessionCookie = collect($logout->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === config('session.cookie'));
        $logoutSessionCookieValue = $logoutSessionCookie
            ? Crypt::decryptString($logoutSessionCookie->getValue())
            : $sessionCookieValue;

        Auth::forgetGuards();
        $this->withCookie(config('session.cookie'), $logoutSessionCookieValue)
            ->getJson('/api/v1/me')
            ->assertUnauthorized();
    }

    public function test_admin_session_sensitive_routes_enable_session_blocking(): void
    {
        $observedLocks = [];

        Event::listen(RouteMatched::class, function (RouteMatched $event) use (&$observedLocks): void {
            $uri = $event->route->uri();
            if (in_array($uri, [
                'api/v1/me',
                'api/v1/admin/dashboard',
                'api/v1/auth/admin/login',
                'api/v1/auth/logout',
                'sanctum/csrf-cookie',
            ], true)) {
                $observedLocks[$uri] = [
                    'lock' => $event->route->locksFor(),
                    'wait' => $event->route->waitsFor(),
                ];
            }
        });

        $this->getJson('/api/v1/me')->assertUnauthorized();
        $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
        $this->postJson('/api/v1/auth/logout')->assertUnauthorized();
        $this->get('/sanctum/csrf-cookie')->assertNoContent();

        foreach ([
            'api/v1/me',
            'api/v1/admin/dashboard',
            'api/v1/auth/logout',
            'sanctum/csrf-cookie',
        ] as $uri) {
            $this->assertSame(
                ['lock' => 30, 'wait' => 30],
                $observedLocks[$uri] ?? null,
                "Expected session blocking on {$uri}.",
            );
        }

        $this->assertSame('array', config('session.block_store'));
    }

    #[Group('mysql')]
    public function test_admin_session_route_lock_uses_mysql_cache_locks(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');

        config(['session.block_store' => 'database']);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/me')
            ->assertUnauthorized();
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

    public function test_admin_login_rate_limits_five_failed_attempts_per_account_and_ip_for_fifteen_minutes(): void
    {
        $this->seed(AdminUserSeeder::class);
        $ip = '198.51.100.20';

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postAdminLogin('admin', 'wrong-password', $ip)->assertStatus(422);
        }

        $blocked = $this->postAdminLogin('admin', 'wrong-password', $ip);

        $blocked->assertStatus(429)
            ->assertJsonPath('code', 'ADMIN_LOGIN_RATE_LIMITED');
        $this->assertNotEmpty($blocked->headers->get('Retry-After'));
    }

    public function test_admin_login_account_limit_cannot_be_bypassed_by_rotating_ips(): void
    {
        $this->seed(AdminUserSeeder::class);

        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $ip = '198.51.100.'.$attempt;
            $this->postAdminLogin('admin', 'wrong-password', $ip)->assertStatus(422);
        }

        $blocked = $this->postAdminLogin('ADMIN', 'wrong-password', '203.0.113.200');

        $blocked->assertStatus(429)
            ->assertJsonPath('code', 'ADMIN_LOGIN_RATE_LIMITED');
        $this->assertNotEmpty($blocked->headers->get('Retry-After'));
    }

    public function test_admin_login_ip_throttle_returns_a_distinct_rate_limit_response(): void
    {
        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $this->postAdminLogin('unknown-'.$attempt, 'wrong-password', '198.51.100.30')
                ->assertStatus(422);
        }

        $blocked = $this->postAdminLogin('another-unknown', 'wrong-password', '198.51.100.30');

        $blocked->assertStatus(429)
            ->assertJsonPath('code', 'ADMIN_LOGIN_RATE_LIMITED');
        $this->assertNotEmpty($blocked->headers->get('Retry-After'));
    }

    public function test_successful_admin_login_clears_account_and_account_ip_failure_counters(): void
    {
        $this->seed(AdminUserSeeder::class);
        $ip = '198.51.100.40';

        for ($attempt = 0; $attempt < 3; $attempt++) {
            $this->postAdminLogin('admin', 'wrong-password', $ip)->assertStatus(422);
        }

        $this->postAdminLogin('admin', 'change-me-now', $ip)->assertOk();

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postAdminLogin('admin', 'wrong-password', $ip)->assertStatus(422);
        }

        $blocked = $this->postAdminLogin('admin', 'wrong-password', $ip);
        $blocked->assertStatus(429);
    }

    public function test_rate_limit_response_does_not_reveal_whether_admin_identifier_exists(): void
    {
        $this->seed(AdminUserSeeder::class);

        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $this->postAdminLogin('admin', 'wrong-password', '198.51.100.'.$attempt)->assertStatus(422);
        }
        $knownBlocked = $this->postAdminLogin('admin', 'wrong-password', '203.0.113.10');

        for ($attempt = 1; $attempt <= 10; $attempt++) {
            $this->postAdminLogin('missing-admin', 'wrong-password', '203.0.113.'.(20 + $attempt))->assertStatus(422);
        }
        $unknownBlocked = $this->postAdminLogin('missing-admin', 'wrong-password', '203.0.113.50');

        $knownBlocked->assertStatus(429);
        $unknownBlocked->assertStatus(429);
        $this->assertSame($knownBlocked->json('code'), $unknownBlocked->json('code'));
        $this->assertSame($knownBlocked->json('message'), $unknownBlocked->json('message'));
    }

    private function postAdminLogin(string $username, string $password, string $ip): TestResponse
    {
        return $this->withServerVariables(['REMOTE_ADDR' => $ip])
            ->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/auth/admin/login', [
                'username' => $username,
                'password' => $password,
            ]);
    }
}
