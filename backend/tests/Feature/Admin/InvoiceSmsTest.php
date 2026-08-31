<?php

namespace Tests\Feature\Admin;

use App\Enums\SmsMessageStatus;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Sms\InvoiceSmsService;
use App\Services\Sms\SmsProvider;
use App\Support\BusinessDate;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\ApiTestCase;

class InvoiceSmsTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_pos_invoice_queues_one_sms_from_the_order(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create([
            'name' => 'علی تست',
            'normalized_phone' => '09121110010',
        ]);
        $item = MenuItem::factory()->tracksStock()->create([
            'name' => 'بریونی ویژه زغالی',
            'price' => 740000,
        ]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 10,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'cash',
        ]);

        $response->assertCreated();
        $orderId = (int) $response->json('data.order.id');
        $orderNumber = (string) $response->json('data.order.order_number');

        $this->assertSame(1, SmsMessage::query()->where('order_id', $orderId)->count());
        $sms = SmsMessage::query()->where('order_id', $orderId)->firstOrFail();
        $this->assertSame($customer->id, $sms->customer_id);
        $this->assertSame('09121110010', $sms->normalized_phone);
        $this->assertSame(SmsMessageStatus::Sent, $sms->status);
        $this->assertNotNull($sms->provider_message_id);
        $this->assertStringContainsString('علی تست عزیز، فاکتور شما:', $sms->body);
        $this->assertStringContainsString('• بریونی ویژه زغالی × ۱', $sms->body);
        $this->assertStringContainsString('مبلغ: ۷۴۰,۰۰۰ تومان | پرداخت شد', $sms->body);
        $this->assertStringContainsString('فاکتور: '.$orderNumber, $sms->body);
        $this->assertStringContainsString('بدون کاغذ، برای طبیعت', $sms->body);

        $list = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/sms/messages?order_id='.$orderId);
        $list->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.order_id', $orderId);

        app(InvoiceSmsService::class)->queueForOrder(
            Order::query()->findOrFail($orderId),
        );
        $this->assertSame(1, SmsMessage::query()->where('order_id', $orderId)->count());
    }

    public function test_invoice_sms_records_provider_failure(): void
    {
        $this->app->instance(SmsProvider::class, new class implements SmsProvider
        {
            public function sendOtp(string $normalizedPhone, string $code, string $purpose): void {}

            public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array
            {
                throw new RuntimeException('SMS.ir campaign delivery failed with HTTP 500.');
            }
        });

        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create(['normalized_phone' => '09121110011']);
        $item = MenuItem::factory()->tracksStock()->create(['price' => 10000]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 5,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'discount' => 0,
            'payment_method' => 'cash',
        ]);

        $response->assertCreated();
        $orderId = (int) $response->json('data.order.id');
        $sms = SmsMessage::query()->where('order_id', $orderId)->firstOrFail();
        $this->assertSame(SmsMessageStatus::Failed, $sms->status);
        $this->assertSame('SMS.ir campaign delivery failed with HTTP 500.', $sms->failure_reason);
    }
}
