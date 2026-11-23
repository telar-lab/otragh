<?php

namespace Tests\Feature\Admin;

use App\Enums\UserRole;
use App\Models\AuditLog;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\Media;
use App\Models\MenuItem;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\SequentialIdentifiers;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class PrelaunchResetTest extends ApiTestCase
{
    public function test_guest_cannot_reset(): void
    {
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => true,
        ])->assertUnauthorized();
    }

    public function test_customer_cannot_reset(): void
    {
        $customer = User::factory()->customer()->create();
        $this->actingAs($customer);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => true,
        ])->assertForbidden();
    }

    public function test_requires_confirmation_backup_and_idempotency_key(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/operations/prelaunch-reset', [
                'confirmation' => 'RESET',
                'backup_acknowledged' => true,
            ])
            ->assertStatus(422);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'nope',
            'backup_acknowledged' => true,
        ])->assertStatus(422);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => false,
        ])->assertStatus(422);
    }

    public function test_admin_reset_is_blocked_in_production_without_deleting_business_data(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create();
        $this->actingAs($admin);

        app()->detectEnvironment(fn (): string => 'production');

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => true,
        ])->assertForbidden();

        $this->assertDatabaseHas('customers', ['id' => $customer->id]);
        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_admin_reset_wipes_business_data_keeps_admin_and_audit_logs(): void
    {
        Storage::fake('public');
        StoreSetting::factory()->create();
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        Customer::factory()->claimed()->create(['customer_code' => '1500', 'membership_code' => '1500']);
        MenuItem::factory()->create();
        Coupon::factory()->create();
        $media = Media::factory()->create();
        Storage::disk('public')->put($media->path, 'img');

        AuditLog::query()->create([
            'request_id' => (string) Str::uuid(),
            'actor_user_id' => $admin->id,
            'action' => 'admin.login',
            'resource_type' => 'user',
            'resource_id' => (string) $admin->id,
            'created_at' => now('UTC'),
        ]);

        $key = (string) Str::uuid();
        $headers = [...$this->sessionHeaders(), 'Idempotency-Key' => $key];

        $first = $this->withHeaders($headers)->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => true,
        ]);

        $first->assertOk()
            ->assertJsonPath('data.next_invoice_number', '101')
            ->assertJsonPath('data.next_customer_code', '1001')
            ->assertJsonPath('data.deleted.customers', 1)
            ->assertJsonPath('data.deleted.menu_items', 1)
            ->assertJsonPath('data.deleted.coupons', 1);

        $this->assertSame(0, Customer::query()->count());
        $this->assertSame(0, User::query()->where('role', UserRole::Customer->value)->count());
        $this->assertSame(0, MenuItem::query()->count());
        $this->assertSame(0, Coupon::query()->count());
        $this->assertSame(0, Media::query()->count());
        $this->assertTrue(User::query()->whereKey($admin->id)->exists());
        $this->assertSame(1, StoreSetting::query()->count());
        $this->assertDatabaseHas('audit_logs', ['action' => 'admin.login']);
        $this->assertDatabaseHas('audit_logs', ['action' => 'admin.prelaunch_reset']);
        $this->assertFalse(Storage::disk('public')->exists($media->path));
        $this->assertSame('101', SequentialIdentifiers::nextInvoiceNumber([]));
        $this->assertSame('1001', SequentialIdentifiers::nextAutoCustomerCode([]));

        $replay = $this->withHeaders($headers)->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => true,
        ]);
        $replay->assertOk()->assertJsonPath('data.deleted.customers', 1);
        $this->assertSame(0, Customer::query()->count());
    }

    public function test_persian_reset_confirmation_is_accepted(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        Customer::factory()->create();

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'ریست',
            'backup_acknowledged' => true,
        ])->assertOk();

        $this->assertSame(0, Customer::query()->count());
    }

    public function test_reset_flushes_storefront_catalog_cache(): void
    {
        StoreSetting::factory()->create();
        $admin = User::factory()->admin()->create();
        MenuItem::factory()->create(['name' => 'Cached Wings']);

        $warm = $this->getJson('/api/v1/storefront?include=categories');
        $warm->assertOk();
        $this->assertNotEmpty($warm->json('data.categories'));
        $this->assertNotEmpty($warm->json('data.items'));

        $this->actingAs($admin);
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/operations/prelaunch-reset', [
            'confirmation' => 'RESET',
            'backup_acknowledged' => true,
        ])->assertOk();

        $fresh = $this->getJson('/api/v1/storefront?include=categories');
        $fresh->assertOk();
        $this->assertSame([], $fresh->json('data.categories'));
        $this->assertSame([], $fresh->json('data.items'));
    }
}
