<?php

namespace Tests\Feature;

use Tests\ApiTestCase;

class ExampleTest extends ApiTestCase
{
    public function test_up_endpoint_returns_successful_response(): void
    {
        $this->get('/up')->assertOk();
    }
}
