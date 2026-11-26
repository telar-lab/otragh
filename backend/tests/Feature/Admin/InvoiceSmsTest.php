<?php

namespace Tests\Feature\Admin;

use App\Enums\PaymentMethod;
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

    public function test_creating_a_pos_order_does_not_send_invoice_sms(): void
    {
        [$admin, $orderId] = $this->createPosOrder('09121110010', 'بریونی ویژه زغالی', 740000);

        $this->actingAs($admin);
        $this->assertSame(0, SmsMessage::query()->where('order_id', $orderId)->count());
    }

    public function test_invoice_sms_is_sent_only_when_requested(): void
    {
        [$admin, $orderId, $orderNumber, $customerCode] = $this->createPosOrder('09121110010', 'بریونی ویژه زغالی', 740000, 'علی تست');

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");

        $response->assertOk()
            ->assertJsonPath('data.order_id', $orderId)
            ->assertJsonPath('data.status', 'sent');

        $sms = SmsMessage::query()->where('order_id', $orderId)->firstOrFail();
        $this->assertSame(SmsMessageStatus::Sent, $sms->status);
        $this->assertStringContainsString('علی تست عزیز..', $sms->body);
        $this->assertStringContainsString('فاکتور '.$orderNumber.' ثبت شد', $sms->body);
        $this->assertStringContainsString('مبلغ: ۷۴۰,۰۰۰ تومان', $sms->body);
        $this->assertStringContainsString('کد اشتراک '.$customerCode, $sms->body);
        $this->assertStringContainsString('جزئیات فاکتور در سایت', $sms->body);
        $this->assertStringContainsString('/orders?invoice='.$orderNumber, $sms->body);
        $this->assertStringNotContainsString('بریونی ویژه زغالی', $sms->body);

        $again = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");
        $again->assertOk()->assertJsonPath('data.id', $sms->id);
        $this->assertSame(1, SmsMessage::query()->where('order_id', $orderId)->count());
    }

    public function test_invoice_sms_is_allowed_for_card_to_card_snappfood_orders(): void
    {
        [$admin, $orderId] = $this->createPosOrder(
            '09121110013',
            'بریونی اسنپ‌فود',
            50000,
            'مشتری اسنپ',
            'card_to_card',
            true,
        );

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");

        $response->assertOk()
            ->assertJsonPath('data.order_id', $orderId)
            ->assertJsonPath('data.status', 'sent');
    }

    public function test_invoice_sms_records_provider_failure_and_can_retry(): void
    {
        $provider = new class implements SmsProvider
        {
            public int $calls = 0;

            public function sendOtp(string $normalizedPhone, string $code, string $purpose): void {}

            public function sendVerify(string $normalizedPhone, int $templateId, array $parameters): array
            {
                $this->calls++;
                if ($this->calls === 1) {
                    throw new RuntimeException('SMS.ir invoice delivery failed with HTTP 500.');
                }

                return ['provider_message_id' => 'fake-retry', 'cost' => 0.0];
            }

            public function sendTransactional(string $normalizedPhone, string $message, ?int $smsirTemplateId = null): array
            {
                throw new RuntimeException('Invoice SMS must not use bulk send.');
            }
        };
        $this->app->instance(SmsProvider::class, $provider);

        [$admin, $orderId] = $this->createPosOrder('09121110011', 'فیله سوخاری', 10000);

        $this->actingAs($admin);
        $failed = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");
        $failed->assertOk()->assertJsonPath('data.status', 'failed');

        $retry = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");
        $retry->assertOk()->assertJsonPath('data.status', 'sent');
        $this->assertSame(1, SmsMessage::query()->where('order_id', $orderId)->count());
        $this->assertSame(2, $provider->calls);
    }

    public function test_invoice_sms_body_does_not_include_internal_customer_or_snappfood_classification(): void
    {
        [$admin, $orderId] = $this->createPosOrder('09121110026', 'مرغ تست', 50000);
        $order = Order::query()->findOrFail($orderId);
        $order->forceFill(['is_snappfood' => true, 'payment_method' => PaymentMethod::CardToCard])->save();
        $order->customer->forceFill(['customer_source' => 'snappfood'])->save();

        $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms")->assertOk();

        $body = (string) SmsMessage::query()->where('order_id', $orderId)->latest('id')->value('body');
        $this->assertStringNotContainsString('snappfood', $body);
        $this->assertStringNotContainsString('customer_source', $body);
        $this->assertStringNotContainsString('is_snappfood', $body);
    }

    public function test_invoice_sms_requires_smsir_invoice_template_id(): void
    {
        config([
            'otragh.sms.driver' => 'smsir',
            'services.smsir.api_key' => 'test-key',
            'services.smsir.template_id' => '1',
            'services.smsir.invoice_template_id' => null,
            'services.smsir.line_number' => '30002108024030',
        ]);

        [$admin, $orderId] = $this->createPosOrder('09121110012', 'فیله سوخاری', 10000);

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");

        $response->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_FAILED')
            ->assertJsonPath('errors.sms.0', 'ارسال پیامک فاکتور نیاز به قالب Verify در SMS.ir دارد. SMSIR_INVOICE_TEMPLATE_ID را در محیط سرور تنظیم کنید.');
        $this->assertSame(0, SmsMessage::query()->where('order_id', $orderId)->count());
    }

    public function test_invoice_sms_rejects_unpaid_online_orders(): void
    {
        [$admin, $orderId] = $this->createPosOrder('09121110013', 'فیله سوخاری', 10000, paymentMethod: 'online');

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");

        $response->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_FAILED')
            ->assertJsonPath('errors.sms.0', 'این قالب پیامک فقط برای فاکتورهای پرداخت‌شده (نقد یا کارت‌خوان) است.');
        $this->assertSame(0, SmsMessage::query()->where('order_id', $orderId)->count());
    }

    public function test_invoice_sms_token_is_customer_code_not_item_summary(): void
    {
        [$admin, $orderId, $orderNumber, $customerCode] = $this->createPosOrder(
            '09121110014',
            'مرغ بریان زغالی ویژه با نوشابه',
            50000,
        );

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms");

        $response->assertOk();
        $sms = SmsMessage::query()->where('order_id', $orderId)->firstOrFail();
        $this->assertStringContainsString('کد اشتراک '.$customerCode, $sms->body);
        $this->assertStringContainsString('فاکتور '.$orderNumber.' ثبت شد', $sms->body);
        $this->assertStringNotContainsString('مرغ بریان زغالی ویژه با نوشابه', $sms->body);
    }

    public function test_invoice_sms_includes_customer_order_link_and_domain_parameter(): void
    {
        config(['app.url' => 'https://dev.otragh3.ir']);

        [$admin, $orderId, $orderNumber] = $this->createPosOrder('09121110015', 'فیله سوخاری', 10000);

        $this->actingAs($admin);
        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/invoice-sms")->assertOk();

        $order = Order::query()->with('customer')->findOrFail($orderId);
        $service = app(InvoiceSmsService::class);
        $sms = SmsMessage::query()->where('order_id', $orderId)->firstOrFail();

        $this->assertSame('https://dev.otragh3.ir/orders?invoice='.$orderNumber, $service->customerInvoiceUrl($order));
        $this->assertStringContainsString("جزئیات فاکتور در سایت\nhttps://dev.otragh3.ir/orders?invoice=".$orderNumber, $sms->body);
        $this->assertStringNotContainsString("\ndev.otragh3.ir\n", $sms->body);

        $params = [];
        foreach ($service->verifyParameters($order) as $row) {
            $params[$row['name']] = $row['value'];
        }
        $this->assertSame($orderNumber, $params['PRICE']);
        $this->assertSame('dev.otragh3.ir', $params['DOMAIN']);
        $this->assertLessThanOrEqual(25, mb_strlen($params['DOMAIN'], 'UTF-8'));
        $this->assertLessThanOrEqual(25, mb_strlen($params['PRICE'], 'UTF-8'));
    }

    /**
     * @return array{0: User, 1: int, 2: string, 3: string}
     */
    private function createPosOrder(
        string $phone,
        string $itemName,
        int $price,
        string $name = 'مشتری تست',
        string $paymentMethod = 'cash',
        bool $isSnappfood = false,
    ): array {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create([
            'name' => $name,
            'normalized_phone' => $phone,
        ]);
        $item = MenuItem::factory()->tracksStock()->create([
            'name' => $itemName,
            'price' => $price,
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
            'payment_method' => $paymentMethod,
            'is_snappfood' => $isSnappfood,
        ]);
        $response->assertCreated();

        return [
            $admin,
            (int) $response->json('data.order.id'),
            (string) $response->json('data.order.order_number'),
            (string) $customer->customer_code,
        ];
    }
}
