<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Support\BusinessDate;
use Database\Seeders\LegalDocumentsSeeder;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class PaymentFlowTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        StoreSetting::factory()->create();
        $this->seed(SalesChannelSeeder::class);
        $this->seed(LegalDocumentsSeeder::class);
        config(['otragh.payment.driver' => 'fake']);
    }

    public function test_online_order_creates_payment_and_callback_marks_paid(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $user = User::query()->findOrFail($customer->user_id);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 50000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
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
        $quoteToken = $quote->json('data.quote_token');
        $termsVersion = $quote->json('data.accepted_terms_version');

        $order = $this->withHeaders([
            ...$headers,
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders', [
            'quote_token' => $quoteToken,
            'payment_method' => 'online',
            'accepted_terms_version' => $termsVersion,
            'delivery_address' => [
                'recipient_name' => 'Test',
                'recipient_phone' => $customer->normalized_phone,
                'address_line' => 'Street 1',
            ],
        ]);

        $order->assertCreated();
        $this->assertSame('redirect', $order->json('data.payment.next_action.type'));
        $authority = $order->json('data.payment.next_action.authority');
        $this->assertNotEmpty($authority);

        $payment = Payment::query()->where('authority', $authority)->firstOrFail();
        $this->assertSame(PaymentStatus::Redirected, $payment->status);

        $callback = $this->get('/api/v1/payments/zarinpal/callback?Authority='.$authority.'&Status=OK');
        $callback->assertRedirect();

        $payment->refresh();
        $this->assertSame(PaymentStatus::Paid, $payment->status);
        $this->assertNotNull($payment->ref_id);
    }

    public function test_customer_cannot_start_payment_on_another_customers_order(): void
    {
        $owner = Customer::factory()->claimed()->create();
        $other = Customer::factory()->claimed()->create();
        $item = MenuItem::factory()->create(['price' => 10000]);

        // Minimal direct order for owner
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');
        $order = Order::query()->create([
            'order_number' => 'T-PAY1',
            'customer_id' => $owner->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => 10000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 10000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'x'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
        $order->items()->create([
            'menu_item_id' => $item->id,
            'name' => $item->name,
            'unit_price' => 10000,
            'quantity' => 1,
            'line_subtotal' => 10000,
            'tax_amount' => 0,
            'discount_amount' => 0,
            'sort_order' => 0,
        ]);

        $this->actingAs(User::query()->findOrFail($other->user_id));
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/orders/'.$order->id.'/payments', [
            'provider' => 'zarinpal',
        ])->assertForbidden();
    }
}
