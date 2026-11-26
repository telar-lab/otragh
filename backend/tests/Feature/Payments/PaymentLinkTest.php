<?php

namespace Tests\Feature\Payments;

use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\User;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class PaymentLinkTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_admin_can_create_a_payment_link_for_an_unpaid_invoice_without_persisting_the_raw_token(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();

        $response = $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$order->id}/payment-links", [
            'expires_in_hours' => 24,
            'send_sms' => false,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.link.order_id', $order->id)
            ->assertJsonPath('data.link.status', 'active');

        $url = (string) $response->json('data.link.url');
        $this->assertMatchesRegularExpression('#/pay/[A-Za-z0-9._-]{24,64}$#', $url);
        $rawToken = basename($url);

        $this->assertDatabaseHas('payment_links', [
            'order_id' => $order->id,
            'status' => 'active',
            'token_hash' => hash('sha256', $rawToken),
            'payable_amount' => $order->total_amount,
        ]);
        $this->assertDatabaseMissing('payment_links', ['token_hash' => $rawToken]);
    }

    public function test_public_payment_link_view_does_not_expose_customer_pii_or_internal_notes(): void
    {
        $order = $this->createUnpaidOrder();
        $token = 'PublicTokenForPaymentLink123456';
        $this->createActiveLink($order, $token);

        $this->getJson('/api/v1/payment-links/'.$token)
            ->assertOk()
            ->assertJsonPath('data.order_number', $order->order_number)
            ->assertJsonMissingPath('data.customer_name')
            ->assertJsonMissingPath('data.customer_phone')
            ->assertJsonMissingPath('data.internal_notes')
            ->assertJsonMissingPath('data.token_hash');
    }

    public function test_public_payment_link_rejects_unknown_tokens_without_leaking_order_existence(): void
    {
        $this->getJson('/api/v1/payment-links/UnknownPaymentLinkToken123')
            ->assertNotFound();
    }

    private function createUnpaidOrder(): Order
    {
        $customer = Customer::factory()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-LINK-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'payment-link-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    private function createActiveLink(Order $order, string $token): void
    {
        // The table/model are intentionally part of the implementation under test.
        DB::table('payment_links')->insert([
            'order_id' => $order->id,
            'token_hash' => hash('sha256', $token),
            'status' => 'active',
            'payable_amount' => $order->total_amount,
            'invoice_amount_snapshot' => $order->total_amount,
            'currency' => 'IRT',
            'expires_at' => now('UTC')->addDay(),
            'created_at' => now('UTC'),
            'updated_at' => now('UTC'),
        ]);
    }
}
