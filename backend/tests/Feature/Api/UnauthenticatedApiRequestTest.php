<?php

namespace Tests\Feature\Api;

use Tests\TestCase;

final class UnauthenticatedApiRequestTest extends TestCase
{
    public function test_api_guest_without_json_accept_header_receives_json_401_instead_of_login_redirect(): void
    {
        // A direct browser navigation typically sends text/html (or */*),
        // so this covers the case where expectsJson() is false.
        $response = $this->call(
            'GET',
            '/api/v1/me',
            [],
            [],
            [],
            ['HTTP_ACCEPT' => 'text/html'],
        );

        $response
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED')
            ->assertJsonPath('message', 'Unauthenticated.');
    }

    public function test_guest_order_submission_remains_protected_and_returns_json_401(): void
    {
        $response = $this->call(
            'POST',
            '/api/v1/orders',
            [],
            [],
            [],
            ['HTTP_ACCEPT' => 'text/html'],
        );

        $response
            ->assertUnauthorized()
            ->assertJsonPath('code', 'UNAUTHENTICATED')
            ->assertJsonPath('message', 'Unauthenticated.');
    }
}
