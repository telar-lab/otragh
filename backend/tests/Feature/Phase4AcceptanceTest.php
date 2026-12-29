<?php

namespace Tests\Feature;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Payment\PaymentProvider;
use App\Support\BusinessDate;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Str;
use Mockery;
use Tests\ApiTestCase;
use Tests\Support\CreatesMarketingConsent;

/**
 * End-to-end Phase 4 acceptance: SMS, payments, admin orders/customers/ops.
 * Provider drivers stay on fake for CI.
 */
class Phase4AcceptanceTest extends ApiTestCase
{
    use CreatesMarketingConsent;

    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
        config([
            'otragh.sms.driver' => 'fake',
            'otragh.payment.driver' => 'fake',
        ]);
    }

    public function test_phase4_admin_order_edit_void_invoice_and_ops_surface(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $headers = $this->sessionHeaders();

        $customer = Customer::factory()->create(['name' => 'Phase4 Customer']);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 80000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'sold_quantity' => 0,
            'reserved_quantity' => 0,
        ]);

        $pos = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 2]],
            'discount' => 0,
            'payment_method' => 'online',
        ]);
        $pos->assertCreated();
        $orderId = $pos->json('data.order.id');

        Order::query()->whereKey($orderId)->update(['status' => OrderStatus::Pending->value]);

        $edit = $this->withHeaders($headers)->patchJson("/api/v1/admin/orders/{$orderId}", [
            'version' => 1,
            'reason' => 'qty correction',
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'manual_discount' => 5000,
        ]);
        $edit->assertOk()
            ->assertJsonPath('data.order.discount_amount', 5000)
            ->assertJsonPath('data.order.version', 2);

        $invoiceJson = $this->withHeaders($headers)->getJson("/api/v1/admin/orders/{$orderId}/invoice");
        $invoiceJson->assertOk()->assertJsonPath('data.order_number', $pos->json('data.order.order_number'));

        $invoicePdf = $this->withHeaders($headers)->get("/api/v1/admin/orders/{$orderId}/invoice?format=pdf");
        $invoicePdf->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $invoicePdf->headers->get('Content-Type'));

        $void = $this->withHeaders($headers)->postJson("/api/v1/admin/orders/{$orderId}/void", [
            'reason' => 'test void',
            'refund_method' => 'cash',
        ]);
        $void->assertOk()->assertJsonPath('data.order.status', 'voided');

        $this->withHeaders($headers)->getJson('/api/v1/admin/dashboard?range=today')->assertOk();
        $this->withHeaders($headers)->getJson('/api/v1/admin/customers')->assertOk();
        $this->withHeaders($headers)->getJson('/api/v1/admin/audit-logs')->assertOk();
        $this->withHeaders($headers)->getJson('/api/v1/admin/retention-policy')
            ->assertOk()
            ->assertJsonPath('data.floors.orders_years', 10);

        $shift = $this->withHeaders($headers)->postJson('/api/v1/admin/shifts', [
            'opening_cash' => 50000,
            'register_identifier' => 'pos-phase4',
        ]);
        $shift->assertCreated();
        $shiftId = $shift->json('data.id');

        $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/shifts/{$shiftId}/close", [
            'counted_cash' => 50000,
            'version' => 1,
        ])->assertOk();

        $zPdf = $this->withHeaders($headers)->get("/api/v1/admin/shifts/{$shiftId}/z-report?format=pdf");
        $zPdf->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $zPdf->headers->get('Content-Type'));
    }

    public function test_phase4_dashboard_all_range_returns_server_side_all_time_totals(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();

        $oldCustomer = Customer::factory()->create();
        $oldCreatedAt = now('UTC')->subYears(2);
        $oldCustomer->forceFill(['created_at' => $oldCreatedAt])->save();

        $oldOrder = Order::query()->create([
            'order_number' => 'T-ALLTIME-OLD',
            'customer_id' => $oldCustomer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Completed,
            'order_type' => 'immediate',
            'payment_method' => 'cash',
            'subtotal' => 10000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 10000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'all-time-old'),
            'accepted_terms_at' => $oldCreatedAt,
            'version' => 1,
        ]);
        $oldOrder->forceFill(['created_at' => $oldCreatedAt])->save();

        for ($index = 1; $index <= 11; $index++) {
            OrderItem::query()->create([
                'order_id' => $oldOrder->id,
                'menu_item_id' => null,
                'name' => 'All-time item '.$index,
                'unit' => 'portion',
                'unit_price' => 1000,
                'quantity' => 1,
                'line_subtotal' => 1000,
                'tax_amount' => 0,
                'discount_amount' => 0,
                'sort_order' => $index,
            ]);
        }

        Order::query()->create([
            'order_number' => 'T-ALLTIME-CANCELLED',
            'customer_id' => Customer::factory()->create()->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Cancelled,
            'order_type' => 'immediate',
            'payment_method' => 'cash',
            'subtotal' => 5000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 5000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'all-time-cancelled'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        Order::query()->create([
            'order_number' => 'T-ALLTIME-CURRENT',
            'customer_id' => Customer::factory()->create()->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Completed,
            'order_type' => 'immediate',
            'payment_method' => 'cash',
            'subtotal' => 20000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 20000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'all-time-current'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        Payment::query()->create([
            'order_id' => $oldOrder->id,
            'customer_id' => $oldCustomer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 10000,
            'currency' => 'IRT',
            'paid_at' => $oldCreatedAt,
            'version' => 1,
        ]);

        $cancelledOrder = Order::query()->where('order_number', 'T-ALLTIME-CANCELLED')->firstOrFail();
        Payment::query()->create([
            'order_id' => $cancelledOrder->id,
            'customer_id' => $cancelledOrder->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 5000,
            'currency' => 'IRT',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/dashboard?range=all')
            ->assertOk()
            ->assertJsonPath('data.sales.orders_count', 2)
            ->assertJsonPath('data.sales.total_amount', 30000)
            ->assertJsonPath('data.orders.completed_count', 2)
            ->assertJsonPath('data.orders.pending_count', 0)
            ->assertJsonPath('data.payments.paid_amount', 15000)
            ->assertJsonPath('data.payments.by_method.cash', 15000)
            ->assertJsonCount(11, 'data.top_items');
    }

    public function test_phase4_online_payment_callback_marks_paid(): void
    {
        config(['otragh.payment.driver' => 'zibal']);
        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('requestPayment')->once()->andReturn([
            'authority' => '12345678902',
            'redirect_url' => 'https://gateway.zibal.ir/start/12345678902',
            'expires_at' => now('UTC')->addMinutes(30),
        ]);
        $provider->shouldReceive('verifyPayment')->once()->andReturn([
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'ZIBAL-PHASE4-1',
            'card_pan' => '****1234',
            'code' => 100,
            'state' => 'paid',
            'status' => 1,
            'amount' => 400000,
            'expected_amount' => 400000,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);
        $owner = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($owner->user_id);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 40000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 5,
            'sold_quantity' => 0,
            'reserved_quantity' => 0,
        ]);

        $this->actingAs($user);
        $headers = $this->sessionHeaders();

        $quote = $this->withHeaders($headers)->postJson('/api/v1/checkout/quote', [
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'order_type' => 'immediate',
            'payment_method' => 'online',
        ]);
        $quote->assertOk();

        $order = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', [
            'quote_token' => $quote->json('data.quote_token'),
            'payment_method' => 'online',
            'accepted_terms_version' => $quote->json('data.accepted_terms_version'),
            'delivery_address' => [
                'recipient_name' => 'Buyer',
                'recipient_phone' => $owner->normalized_phone,
                'address_line' => 'Street 1',
            ],
        ]);
        $order->assertCreated()
            ->assertJsonPath('data.payment', null);
        $this->assertDatabaseCount('payments', 0);

        $orderId = (int) $order->json('data.order.id');
        $paymentStart = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$orderId.'/payments', []);
        $paymentStart->assertCreated();

        $this->assertSame('redirect', $paymentStart->json('data.next_action.type'));
        $authority = $paymentStart->json('data.next_action.authority');

        $this->get('/api/v1/payments/zibal/callback?trackId='.$authority.'&success=1')
            ->assertRedirect();

        $payment = Payment::query()->where('authority', $authority)->firstOrFail();
        $this->assertSame(PaymentStatus::Paid->value, $payment->status->value);
    }

    public function test_phase4_sms_campaign_dry_run(): void
    {
        Bus::fake();
        Customer::factory()->count(2)->create()->each(fn (Customer $customer) => $this->grantMarketingConsent($customer));

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $campaign = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/sms/campaigns', [
            'title' => 'Phase4 promo',
            'message' => 'Hello',
            'segment' => 'all',
            'dry_run' => true,
        ]);
        $campaign->assertCreated()
            ->assertJsonPath('data.dry_run', true)
            ->assertJsonPath('data.estimated_recipients', 2);
    }

    public function test_phase4_customer_cannot_access_admin_surfaces(): void
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $customer = Customer::factory()->create();
        $order = Order::query()->create([
            'order_number' => 'T-P4DENY',
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => 'immediate',
            'payment_method' => 'cash',
            'subtotal' => 1000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 1000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'x'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->actingAs(User::factory()->customer()->create());
        $headers = $this->sessionHeaders();

        $this->withHeaders($headers)->getJson('/api/v1/admin/orders')->assertForbidden();
        $this->withHeaders($headers)->getJson("/api/v1/admin/orders/{$order->id}")->assertForbidden();
        $this->withHeaders($headers)->getJson('/api/v1/admin/customers')->assertForbidden();
        $this->withHeaders($headers)->getJson('/api/v1/admin/sms/campaigns')->assertForbidden();
        $this->withHeaders($headers)->getJson('/api/v1/admin/dashboard')->assertForbidden();
        $this->withHeaders($headers)->getJson('/api/v1/admin/shifts')->assertForbidden();
        $this->withHeaders($headers)->getJson('/api/v1/admin/audit-logs')->assertForbidden();
        $this->withHeaders($headers)->getJson('/api/v1/admin/retention-policy')->assertForbidden();
    }
}
