<?php

namespace Tests\Feature;

use Tests\ApiTestCase;

class SpaShellCacheTest extends ApiTestCase
{
    /**
     * The SPA shell must never be cacheable: a cached shell points at bundled
     * assets that a later deploy removed, and Firefox (which uses a separate
     * cache for private windows) then keeps running the old login code in the
     * main profile only.
     */
    public function test_spa_shell_is_served_without_browser_caching(): void
    {
        $spaPath = public_path('index.html');
        $createdForTest = ! file_exists($spaPath);

        if ($createdForTest) {
            file_put_contents($spaPath, '<!doctype html><html><body><div id="root"></div></body></html>');
        }

        try {
            foreach (['/', '/admin', '/admin/club', '/orders'] as $uri) {
                $response = $this->get($uri);

                $response->assertOk();

                $cacheControl = strtolower((string) $response->headers->get('Cache-Control'));

                $this->assertStringContainsString('no-store', $cacheControl, "SPA shell for {$uri} must not be stored by the browser.");
                $this->assertStringNotContainsString('public', $cacheControl, "SPA shell for {$uri} must not be publicly cacheable.");
                $this->assertStringContainsString('no-cache', $cacheControl, "SPA shell for {$uri} must be revalidated.");
            }
        } finally {
            if ($createdForTest && file_exists($spaPath)) {
                unlink($spaPath);
            }
        }
    }
}
