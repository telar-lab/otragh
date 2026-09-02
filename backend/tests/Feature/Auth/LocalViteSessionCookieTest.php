<?php

namespace Tests\Feature\Auth;

use App\Support\LocalViteSessions;
use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Tests\TestCase;

class LocalViteSessionCookieTest extends TestCase
{
    public function test_staging_issues_host_only_cookies_for_local_vite(): void
    {
        config([
            'app.env' => 'staging',
            'app.url' => 'https://dev.otragh3.ir',
            'session.domain' => 'dev.otragh3.ir',
            'session.secure' => true,
            'sanctum.stateful' => ['dev.otragh3.ir'],
        ]);

        $response = $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3000/',
            'Accept' => 'application/json',
        ])->get('/sanctum/csrf-cookie');

        $response->assertNoContent();
        $this->assertNotEmpty($response->headers->getCookies());

        foreach ($response->headers->getCookies() as $cookie) {
            $this->assertSame('', (string) $cookie->getDomain());
            $this->assertFalse($cookie->isSecure());
        }

        LocalViteSessions::apply();
        $frontendRequest = Request::create('/sanctum/csrf-cookie', 'GET', server: [
            'HTTP_ORIGIN' => 'http://localhost:3000',
            'HTTP_REFERER' => 'http://localhost:3000/',
        ]);
        $this->assertTrue(EnsureFrontendRequestsAreStateful::fromFrontend($frontendRequest));
    }

    public function test_production_keeps_session_cookie_scope(): void
    {
        config([
            'app.env' => 'production',
            'app.url' => 'https://otragh3.ir',
            'session.domain' => 'otragh3.ir',
            'session.secure' => true,
            'sanctum.stateful' => ['otragh3.ir'],
        ]);

        $response = $this->withHeaders([
            'Origin' => 'http://localhost:3000',
            'Referer' => 'http://localhost:3000/',
            'Accept' => 'application/json',
        ])->get('/sanctum/csrf-cookie');

        $response->assertNoContent();

        $sessionCookie = collect($response->headers->getCookies())
            ->first(fn ($cookie) => ! str_contains($cookie->getName(), 'XSRF'));

        $this->assertNotNull($sessionCookie);
        $this->assertSame('otragh3.ir', $sessionCookie->getDomain());
        $this->assertTrue($sessionCookie->isSecure());
    }
}
