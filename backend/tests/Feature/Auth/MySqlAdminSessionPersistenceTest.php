<?php

namespace Tests\\Feature\\Auth;

use App\\Models\\User;
use Database\\Seeders\\AdminUserSeeder;
use Illuminate\\Support\\Facades\\Auth;
use Illuminate\\Support\\Facades\\Crypt;
use PHPUnit\\Framework\\Attributes\\Group;
use Tests\\ApiTestCase;

#[Group('mysql')]
class MySqlAdminSessionPersistenceTest extends ApiTestCase
{
    public function test_admin_login_session_cookie_roundtrip_persists_with_mysql_database_sessions(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');
        $this->assertSame('database', config('session.driver'), 'This integration test must use database-backed sessions.');

        $this->assertAdminLoginSessionRoundtrip();
    }

    public function test_admin_session_route_lock_uses_mysql_cache_locks(): void
    {
        $this->assertSame('mysql', config('database.default'), 'This integration test must run against MySQL/InnoDB.');

        config(['session.block_store' => 'database']);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/me')
            ->assertUnauthorized();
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
        $currentSessionId = str_contains($sessionId, '|')
            ? substr($sessionId, strrpos($sessionId, '|') + 1)
            : $sessionId;

        $this->assertDatabaseHas('sessions', [
            'id' => $currentSessionId,
            'user_id' => User::query()->where('username', 'admin')->value('id'),
        ]);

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
}
