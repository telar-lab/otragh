<?php

namespace Tests\Feature\Admin;

use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Coupon\CouponService;
use App\Services\Coupon\SnappFoodDiscountService;
use App\Support\BusinessDate;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class SnappFoodDiscountTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_snappfood_order_issues_single_use_seven_day_coupon_for_customer(): void
    {
        [$admin, $customer, $user] = $this->customerWithUser('09121230001', 'علی تست');
        $item = $this->menuItem(200000);

        $this->actingAs($admin);
        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.order.is_snappfood', true)
            ->assertJsonPath('data.order.snappfood_discount.value', 15)
            ->assertJsonPath('data.order.snappfood_discount.status', 'active');

        $code = (string) $response->json('data.order.snappfood_discount.code');
        $this->assertMatchesRegularExpression('/^[A-HJ-NP-Z2-9]{8}$/', $code);
        $coupon = Coupon::query()->where('code', $code)->firstOrFail();

        $this->assertSame($customer->id, $coupon->customer_id);
        $this->assertSame(SnappFoodDiscountService::SOURCE, $coupon->source);
        $this->assertSame(1, $coupon->max_redemptions);
        $this->assertSame(1, $coupon->max_redemptions_per_customer);
        $this->assertTrue($coupon->is_active);
        $this->assertNotNull($coupon->ends_at);
        $this->assertSame(7, (int) round($coupon->starts_at->diffInDays($coupon->ends_at)));
    }

    public function test_coupon_validation_is_restricted_to_the_issued_customer(): void
    {
        [, $customer, $user] = $this->customerWithUser('09121230002', 'مشتری مالک کد');
        $item = $this->menuItem(200000);
        $coupon = Coupon::query()->create([
            'code' => 'OWNER123',
            'customer_id' => $customer->id,
            'source' => SnappFoodDiscountService::SOURCE,
            'type' => 'percent',
            'value' => 15,
            'starts_at' => now('UTC'),
            'ends_at' => now('UTC')->addDays(7),
            'is_active' => true,
            'max_redemptions' => 1,
            'max_redemptions_per_customer' => 1,
        ]);

        $this->actingAs($user);
        $validate = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/coupons/validate', [
            'code' => $coupon->code,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
        ]);
        $validate->assertOk()
            ->assertJsonPath('data.valid', true)
            ->assertJsonPath('data.discount_amount', 30000);

        $otherCustomer = Customer::factory()->create(['normalized_phone' => '09121230022']);
        $reject = app(CouponService::class)->validate($coupon->code, 200000, $otherCustomer);
        $this->assertFalse($reject['valid']);
        $this->assertSame('این کد تخفیف مخصوص مشتری دیگری است.', $reject['rejection_reason']);
    }

    public function test_second_snappfood_order_for_same_phone_does_not_issue_another_code(): void
    {
        [$admin, $customer] = $this->customerWithUser('09121230003', 'مشتری تکراری');
        $item = $this->menuItem(100000);

        $this->actingAs($admin);
        $first = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ])->assertCreated();
        $firstCode = (string) $first->json('data.order.snappfood_discount.code');
        $firstOrderId = (int) $first->json('data.order.id');

        $second = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ])->assertCreated();
        $second->assertJsonMissingPath('data.order.snappfood_discount');
        $secondOrderId = (int) $second->json('data.order.id');

        $this->assertSame(1, Coupon::query()->where('source', SnappFoodDiscountService::SOURCE)->count());
        $this->assertTrue((bool) Coupon::query()->where('code', $firstCode)->value('is_active'));
        $this->assertSame(1, Coupon::query()->where('source_order_id', $firstOrderId)->count());
        $this->assertSame(0, Coupon::query()->where('source_order_id', $secondOrderId)->count());

        // The eligibility check is keyed by the normalized phone number, not only customer id.
        $probe = new Customer(['normalized_phone' => '09121230003']);
        $this->assertTrue(app(SnappFoodDiscountService::class)->hasReceivedForCustomer($probe));
    }

    public function test_pos_order_applies_customer_snappfood_coupon_once(): void
    {
        [$admin, $customer] = $this->customerWithUser('09121230004', 'مشتری استفاده');
        $item = $this->menuItem(200000);

        $this->actingAs($admin);
        $snapp = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ])->assertCreated();
        $code = (string) $snapp->json('data.order.snappfood_discount.code');

        $applied = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'coupon_code' => $code,
        ]);
        $applied->assertCreated()
            ->assertJsonPath('data.order.subtotal', 200000)
            ->assertJsonPath('data.order.discount_amount', 30000)
            ->assertJsonPath('data.order.total_amount', 170000)
            ->assertJsonPath('data.order.coupon_code', $code);
        $usedOrderId = (int) $applied->json('data.order.id');
        $this->assertSame(1, CouponRedemption::query()->where('order_id', $usedOrderId)->count());

        $again = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'cash',
            'coupon_code' => $code,
        ]);
        $again->assertUnprocessable()
            ->assertJsonPath('errors.coupon_code.0', 'سقف استفاده از این کد تکمیل شده است.');
    }

    public function test_snappfood_discount_sms_is_sent_once_and_can_be_retried(): void
    {
        [$admin, $customer] = $this->customerWithUser('09121230005', 'مشتری پیامک');
        $item = $this->menuItem(100000);

        $this->actingAs($admin);
        $created = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ])->assertCreated();
        $orderId = (int) $created->json('data.order.id');
        $code = (string) $created->json('data.order.snappfood_discount.code');

        $sent = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/snappfood-discount-sms");
        $sent->assertOk()->assertJsonPath('data.status', 'sent');

        $sms = SmsMessage::query()->where('coupon_id', $created->json('data.order.snappfood_discount.id'))->firstOrFail();
        $this->assertNull($sms->order_id);
        $this->assertStringContainsString($code, $sms->body);
        $this->assertStringContainsString('اسنپ‌فود', $sms->body);
        $this->assertStringContainsString('۱۵ درصد تخفیف', $sms->body);

        $again = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/snappfood-discount-sms");
        $again->assertOk()->assertJsonPath('data.id', $sms->id);
        $this->assertSame(1, SmsMessage::query()->where('coupon_id', $sms->coupon_id)->count());
    }

    public function test_snappfood_discount_sms_requires_template_when_driver_is_smsir(): void
    {
        config([
            'otragh.sms.driver' => 'smsir',
            'services.smsir.api_key' => 'test-key',
            'services.smsir.snappfood_template_id' => null,
        ]);

        [$admin, $customer] = $this->customerWithUser('09121230006', 'مشتری قالب');
        $item = $this->menuItem(100000);

        $this->actingAs($admin);
        $created = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ])->assertCreated();
        $orderId = (int) $created->json('data.order.id');

        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/orders/{$orderId}/snappfood-discount-sms");

        $response->assertUnprocessable()
            ->assertJsonPath('errors.sms.0', 'ارسال پیامک کد تخفیف اسنپ‌فود نیاز به قالب Verify در SMS.ir دارد. SMSIR_SNAPPFOOD_TEMPLATE_ID را در محیط سرور تنظیم کنید.');
    }

    public function test_admin_can_list_snappfood_discounts_and_read_customer_active_code(): void
    {
        [$admin, $customer] = $this->customerWithUser('09121230007', 'مشتری لیست');
        $item = $this->menuItem(100000);

        $this->actingAs($admin);
        $created = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/orders', [
            'customer_id' => $customer->id,
            'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            'payment_method' => 'online',
            'is_snappfood' => true,
        ])->assertCreated();
        $code = (string) $created->json('data.order.snappfood_discount.code');

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/snappfood-discounts?status=active&search='.$code)
            ->assertOk()
            ->assertJsonPath('data.0.code', $code)
            ->assertJsonPath('data.0.customer_name', 'مشتری لیست');

        $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/customers/{$customer->id}/snappfood-discount")
            ->assertOk()
            ->assertJsonPath('data.discount.code', $code);
    }

    public function test_admin_can_validate_coupon_for_pos_before_creating_order(): void
    {
        [$admin, $customer, $user] = $this->customerWithUser('09121230008', 'مشتری صندوق');
        $item = $this->menuItem(200000);
        $coupon = Coupon::query()->create([
            'code' => 'POSCHECK1',
            'customer_id' => $customer->id,
            'source' => SnappFoodDiscountService::SOURCE,
            'type' => 'percent',
            'value' => 15,
            'starts_at' => now('UTC'),
            'ends_at' => now('UTC')->addDays(7),
            'is_active' => true,
            'max_redemptions' => 1,
            'max_redemptions_per_customer' => 1,
        ]);

        $this->actingAs($admin);
        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/coupons/validate', [
                'code' => $coupon->code,
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            ])
            ->assertOk()
            ->assertJsonPath('data.valid', true)
            ->assertJsonPath('data.subtotal', 200000)
            ->assertJsonPath('data.discount_amount', 30000)
            ->assertJsonPath('data.coupon.code', 'POSCHECK1');

        $other = Customer::factory()->create(['normalized_phone' => '09121230028']);
        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/coupons/validate', [
                'code' => $coupon->code,
                'customer_id' => $other->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            ])
            ->assertOk()
            ->assertJsonPath('data.valid', false)
            ->assertJsonPath('data.discount_amount', 0)
            ->assertJsonPath('data.rejection_reason', 'این کد تخفیف مخصوص مشتری دیگری است.');

        $this->actingAs($user);
        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/coupons/validate', [
                'code' => $coupon->code,
                'customer_id' => $customer->id,
                'items' => [['menu_item_id' => $item->id, 'quantity' => 1]],
            ])
            ->assertForbidden();
    }

    /**
     * @return array{0: User, 1: Customer, 2: User}
     */
    private function customerWithUser(string $phone, string $name): array
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->customer()->create(['phone' => $phone, 'name' => $name]);
        $customer = Customer::factory()->create([
            'user_id' => $user->id,
            'normalized_phone' => $phone,
            'name' => $name,
            'claimed_at' => now(),
        ]);

        return [$admin, $customer, $user];
    }

    private function menuItem(int $price): MenuItem
    {
        $item = MenuItem::factory()->tracksStock()->create(['price' => $price]);
        DailyInventory::factory()->create([
            'menu_item_id' => $item->id,
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 50,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
        ]);

        return $item;
    }
}
