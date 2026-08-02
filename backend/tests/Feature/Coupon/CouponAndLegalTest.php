<?php

namespace Tests\Feature\Coupon;

use App\Enums\LegalDocumentStatus;
use App\Enums\LegalDocumentType;
use App\Models\Coupon;
use App\Models\LegalDocument;
use App\Models\MenuItem;
use App\Models\User;
use Database\Seeders\CouponSeeder;
use Database\Seeders\LegalDocumentsSeeder;
use Tests\ApiTestCase;

class CouponAndLegalTest extends ApiTestCase
{
    public function test_coupon_validate_happy_and_minimum_subtotal_rejection(): void
    {
        $this->seed(CouponSeeder::class);
        $item = MenuItem::factory()->create(['price' => 120000]);

        $ok = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/coupons/validate', [
            'code' => 'WELCOME_OTRAGH',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $ok->assertOk()
            ->assertJsonPath('data.valid', true)
            ->assertJsonPath('data.discount_amount', 25000);

        $cheap = MenuItem::factory()->create(['price' => 50000]);
        $reject = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/coupons/validate', [
            'code' => 'WELCOME_OTRAGH',
            'items' => [['menu_item_id' => $cheap->id, 'quantity' => 1]],
        ]);
        $reject->assertOk()
            ->assertJsonPath('data.valid', false);
    }

    public function test_legal_current_returns_published_document(): void
    {
        $this->seed(LegalDocumentsSeeder::class);

        $response = $this->getJson('/api/v1/legal/documents/online_order_terms/current');
        $response->assertOk()
            ->assertJsonPath('data.type', 'online_order_terms')
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.version', 1);

        $this->assertNotEmpty($response->json('data.content_hash'));
    }

    public function test_admin_can_create_and_archive_coupon(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/coupons', [
            'code' => 'TEST10',
            'type' => 'percent',
            'value' => 10,
        ]);
        $create->assertCreated()->assertJsonPath('data.code', 'TEST10');
        $id = $create->json('data.id');

        $archive = $this->withHeaders($this->sessionHeaders())->deleteJson("/api/v1/admin/coupons/{$id}", [
            'reason' => 'retired',
        ]);
        $archive->assertOk()->assertJsonPath('data.archived', true);

        $this->assertNotNull(Coupon::query()->find($id)?->archived_at);
    }

    public function test_admin_can_publish_legal_draft(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $draft = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/legal/documents', [
            'type' => 'privacy',
            'title' => 'حریم خصوصی v2',
            'body' => 'متن جدید حریم خصوصی',
        ]);
        $draft->assertCreated();
        $id = $draft->json('data.id');

        LegalDocument::query()
            ->where('type', LegalDocumentType::Privacy)
            ->where('status', LegalDocumentStatus::Published)
            ->delete();

        $publish = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) fake()->uuid(),
        ])->postJson("/api/v1/admin/legal/documents/{$id}/publish", [
            'confirm' => true,
        ]);
        $publish->assertOk()->assertJsonPath('data.status', 'published');
    }
}
