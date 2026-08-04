<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class Phase4OpsEndpointsTest extends ApiTestCase
{
    public function test_admin_dashboard_and_retention_and_shifts(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $headers = $this->sessionHeaders();

        $this->withHeaders($headers)->getJson('/api/v1/admin/dashboard?range=today')
            ->assertOk()
            ->assertJsonStructure(['data' => ['sales', 'payments', 'customers', 'top_items']]);

        $this->withHeaders($headers)->getJson('/api/v1/admin/retention-policy')
            ->assertOk()
            ->assertJsonPath('data.orders_years', 10);

        $open = $this->withHeaders($headers)->postJson('/api/v1/admin/shifts', [
            'opening_cash' => 100000,
            'register_identifier' => 'pos-1',
        ]);
        $open->assertCreated();
        $shiftId = $open->json('data.id');

        $close = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/shifts/{$shiftId}/close", [
            'counted_cash' => 100000,
            'version' => 1,
        ]);
        $close->assertOk()->assertJsonPath('data.shift.status', 'closed');

        $this->withHeaders($headers)->getJson("/api/v1/admin/shifts/{$shiftId}/z-report")
            ->assertOk();

        $this->withHeaders($headers)->getJson('/api/v1/admin/audit-logs')
            ->assertOk();

        $this->withHeaders($headers)->getJson('/api/v1/admin/reports/sales?from='.now()->toDateString().'&to='.now()->toDateString())
            ->assertOk();
    }

    public function test_customer_forbidden_from_ops_endpoints(): void
    {
        $this->actingAs(User::factory()->customer()->create());
        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/dashboard')->assertForbidden();
    }
}
