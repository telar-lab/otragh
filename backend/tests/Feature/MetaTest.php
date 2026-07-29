<?php

namespace Tests\Feature;

use Tests\ApiTestCase;

class MetaTest extends ApiTestCase
{
    public function test_meta_endpoint_returns_server_metadata(): void
    {
        $response = $this->getJson('/api/v1/meta');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'api_version',
                    'minimum_frontend_version',
                    'server_time',
                    'timezone',
                    'display_money_unit',
                ],
            ]);
    }
}
