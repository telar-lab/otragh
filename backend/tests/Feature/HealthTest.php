<?php

namespace Tests\Feature;

use Tests\ApiTestCase;

class HealthTest extends ApiTestCase
{
    public function test_public_up_endpoint_is_available(): void
    {
        $this->get('/up')->assertOk();
    }

    public function test_ready_endpoint_reports_component_checks(): void
    {
        $response = $this->getJson('/api/v1/health/ready');

        $response->assertOk()
            ->assertJsonPath('data.status', 'ready')
            ->assertJsonStructure([
                'data' => [
                    'status',
                    'checks' => ['database', 'cache', 'queue', 'storage'],
                ],
            ]);
    }
}
