<?php

namespace Tests\Feature;

use App\Models\AuditLog;
use Database\Seeders\AdminUserSeeder;
use Tests\ApiTestCase;

class AuditLogTest extends ApiTestCase
{
    public function test_admin_login_creates_audit_log(): void
    {
        $this->seed(AdminUserSeeder::class);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/admin/login', [
            'username' => 'admin',
            'password' => 'change-me-now',
        ])->assertOk();

        $this->assertDatabaseHas('audit_logs', [
            'action' => 'admin.login',
            'resource_type' => 'user',
        ]);

        $log = AuditLog::query()->firstOrFail();
        $this->assertNotEmpty($log->request_id);
    }
}
