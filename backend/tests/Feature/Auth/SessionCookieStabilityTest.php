<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Database\Seeders\AdminUserSeeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Cookie;
use Tests\ApiTestCase;

/**
 * Regression coverage for the intermittent Admin false-logout:
 * Laravel's StartSession middleware issues a brand-new session cookie for every
 * response, including unauthenticated 401 and public API responses. When one of
 * those responses lands after an authenticated response, it overwrites the
 * browser's session cookie with an empty session and the next request looks
 * logged out. Unauthenticated API responses must therefore never carry a
 * session (or CSRF) cookie.
 */
class SessionCookieStabilityTest extends ApiTestCase
{
    public function test_unauthenticated_api_response_does_not_issue_a_new_session_cookie(): void
    {
        $response = $this->getJson('/api/v1/me')->assertUnauthorized();

        $this->assertNull(
            $this->cookieNamed($response, config('session.cookie')),
            'An unauthenticated API response must not rotate the browser session cookie.',
        );
        $this->assertNull(
            $this->cookieNamed($response, 'XSRF-TOKEN'),
            'An unauthenticated API response must not rotate the CSRF cookie either.',
        );
    }

    public function test_public_api_response_does_not_issue_a_new_session_cookie(): void
    {
        $response = $this->getJson('/api/v1/meta')->assertOk();

        $this->assertNull(
            $this->cookieNamed($response, config('session.cookie')),
            'Public API traffic must not be able to overwrite an authenticated session cookie.',
        );
    }

    public function test_request_with_an_unknown_session_id_never_replaces_the_browser_cookie(): void
    {
        $response = $this->withCookie(config('session.cookie'), Str::random(40))
            ->getJson('/api/v1/me')
            ->assertUnauthorized();

        $this->assertNull(
            $this->cookieNamed($response, config('session.cookie')),
            'A late request carrying a stale session ID must not hand the browser a replacement cookie.',
        );
    }

    public function test_authenticated_api_response_keeps_the_session_cookie(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin, 'web')->getJson('/api/v1/me');

        $response->assertOk();
        $this->assertNotNull(
            $this->cookieNamed($response, config('session.cookie')),
            'Authenticated API responses must keep issuing the session cookie.',
        );
    }

    public function test_csrf_cookie_endpoint_still_bootstraps_the_session_and_csrf_cookies(): void
    {
        $response = $this->get('/sanctum/csrf-cookie');

        $response->assertNoContent();
        $this->assertNotNull(
            $this->cookieNamed($response, config('session.cookie')),
            'The CSRF bootstrap endpoint must keep issuing a session cookie.',
        );
        $this->assertNotNull(
            $this->cookieNamed($response, 'XSRF-TOKEN'),
            'The CSRF bootstrap endpoint must keep issuing the XSRF-TOKEN cookie.',
        );
    }

    public function test_logout_response_returns_the_rotated_session_cookie(): void
    {
        $this->seed(AdminUserSeeder::class);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
            'remember' => true,
        ]);
        $login->assertOk();

        $sessionCookie = $this->cookieNamed($login, config('session.cookie'));
        $this->assertNotNull($sessionCookie);
        $sessionCookieValue = Crypt::decryptString($sessionCookie->getValue());

        Auth::forgetGuards();
        $logout = $this->withCookie(config('session.cookie'), $sessionCookieValue)
            ->postJson('/api/v1/auth/logout');

        $logout->assertOk()->assertJsonPath('data.logged_out', true);
        $this->assertNotNull(
            $this->cookieNamed($logout, config('session.cookie')),
            'Logout must return the rotated session cookie so the browser drops the invalidated session ID.',
        );
    }

    public function test_unauthenticated_spa_shell_does_not_issue_a_new_session_cookie(): void
    {
        $spaPath = public_path('index.html');
        $createdForTest = ! file_exists($spaPath);

        if ($createdForTest) {
            file_put_contents($spaPath, '<!doctype html><html><body><div id="root"></div></body></html>');
        }

        try {
            $response = $this->get('/admin');

            $response->assertOk();
            $this->assertNull(
                $this->cookieNamed($response, config('session.cookie')),
                'A page load that started before login must not overwrite the active session cookie.',
            );
        } finally {
            if ($createdForTest && file_exists($spaPath)) {
                unlink($spaPath);
            }
        }
    }

    public function test_authenticated_spa_shell_keeps_the_session_cookie(): void
    {
        $spaPath = public_path('index.html');
        $createdForTest = ! file_exists($spaPath);

        if ($createdForTest) {
            file_put_contents($spaPath, '<!doctype html><html><body><div id="root"></div></body></html>');
        }

        try {
            $admin = User::factory()->admin()->create();

            $response = $this->actingAs($admin, 'web')->get('/admin');

            $response->assertOk();
            $this->assertNotNull(
                $this->cookieNamed($response, config('session.cookie')),
                'Authenticated page loads must keep the session alive.',
            );
        } finally {
            if ($createdForTest && file_exists($spaPath)) {
                unlink($spaPath);
            }
        }
    }

    private function cookieNamed(TestResponse $response, string $name): ?Cookie
    {
        return collect($response->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === $name);
    }
}
