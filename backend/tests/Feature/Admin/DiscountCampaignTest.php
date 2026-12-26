<?php

namespace Tests\Feature\Admin;

use App\Jobs\ProcessSmsCampaignJob;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Coupon\CouponCampaignService;
use App\Services\Coupon\SnappFoodDiscountService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class DiscountCampaignTest extends ApiTestCase
{
    public function test_admin_can_preview_campaign_recipients_by_gender_and_birthday_today(): void
    {
        $today = Carbon::now(config('otragh.timezone', 'Asia/Tehran'));
        $birthday = $today->copy()->setYear(1990)->format('Y-m-d');
        $otherDay = $today->copy()->setYear(1990)->subDay()->format('Y-m-d');

        $maleBirthday = Customer::factory()->create([
            'name' => 'پسر تولدی',
            'gender' => 'male',
            'birth_date' => $birthday,
        ]);
        Customer::factory()->create([
            'name' => 'دختر تولدی',
            'gender' => 'female',
            'birth_date' => $birthday,
        ]);
        Customer::factory()->create([
            'name' => 'پسر غیرتولدی',
            'gender' => 'male',
            'birth_date' => $otherDay,
        ]);
        Customer::factory()->create([
            'name' => 'بایگانی',
            'gender' => 'male',
            'birth_date' => $birthday,
            'archived_at' => now('UTC'),
        ]);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaign-preview', [
                'target' => ['mode' => 'filter', 'gender' => 'male', 'birthday_today' => true],
            ])
            ->assertOk()
            ->assertJsonPath('data.count', 1)
            ->assertJsonPath('data.customers.0.id', $maleBirthday->id)
            ->assertJsonPath('data.customers.0.name', 'پسر تولدی');

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaign-preview', [
                'target' => ['mode' => 'selected', 'customer_ids' => [$maleBirthday->id]],
            ])
            ->assertOk()
            ->assertJsonPath('data.count', 1)
            ->assertJsonPath('data.customers.0.name', 'پسر تولدی');
    }

    public function test_launch_campaign_issues_unique_single_use_coupons_and_personalized_sms(): void
    {
        $first = Customer::factory()->create(['name' => 'زهرا محمدی', 'normalized_phone' => '09121230101']);
        $second = Customer::factory()->create(['name' => 'سارا رضایی', 'normalized_phone' => '09121230102']);
        Customer::factory()->create(['name' => 'مشتری خارج لیست', 'normalized_phone' => '09121230103']);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        Bus::fake();

        $response = $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/discount-codes/campaigns', [
            'title' => 'روز مادر',
            'type' => 'percent',
            'value' => 20,
            'valid_days' => 10,
            'message' => 'سلام {نام}، کد {کد} با {درصد} درصد تخفیف تا {روز} روز اعتبار دارد. اعتبار تا {اعتبار_تا} - {مناسبت}',
            'target' => [
                'mode' => 'selected',
                'customer_ids' => [$first->id, $second->id],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.coupons_count', 2)
            ->assertJsonPath('data.campaign.title', 'روز مادر')
            ->assertJsonPath('data.campaign.estimated_recipients', 2);

        $coupons = Coupon::query()->where('source', CouponCampaignService::SOURCE)->orderBy('customer_id')->get();
        $this->assertCount(2, $coupons);
        $this->assertSame([$first->id, $second->id], $coupons->pluck('customer_id')->all());
        $this->assertCount(2, $coupons->pluck('code')->unique());
        $this->assertSame(['روز مادر', 'روز مادر'], $coupons->pluck('label')->all());

        foreach ($coupons as $coupon) {
            $this->assertMatchesRegularExpression('/^[A-HJ-NP-Z2-9]{8}$/', $coupon->code);
            $this->assertStringStartsNotWith('SNP-', $coupon->code);
            $this->assertSame(20, $coupon->value);
            $this->assertSame(1, $coupon->max_redemptions);
            $this->assertSame(1, $coupon->max_redemptions_per_customer);
            $this->assertTrue($coupon->is_active);
            $this->assertSame(10, (int) round($coupon->starts_at->diffInDays($coupon->ends_at)));
        }

        $messages = SmsMessage::query()->orderBy('id')->get();
        $this->assertCount(2, $messages);

        foreach ($coupons as $coupon) {
            $message = $messages->firstWhere('coupon_id', $coupon->id);
            $this->assertNotNull($message);
            $customer = $coupon->customer_id === $first->id ? $first : $second;
            $this->assertSame($customer->normalized_phone, $message->normalized_phone);
            $this->assertStringContainsString($customer->name, $message->body);
            $this->assertStringContainsString($coupon->code, $message->body);
            $this->assertStringContainsString('۲۰ درصد تخفیف', $message->body);
            $this->assertStringContainsString('۱۰ روز', $message->body);
            $this->assertStringContainsString('روز مادر', $message->body);
        }

        Bus::assertDispatched(ProcessSmsCampaignJob::class);
    }

    public function test_launch_campaign_validates_empty_target_and_percent(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/discount-codes/campaigns', [
            'title' => 'روز زن',
            'type' => 'percent',
            'value' => 10,
            'message' => 'کد تخفیف {کد} برای شما فعال شد.',
            'target' => ['mode' => 'filter', 'gender' => 'female'],
        ])->assertUnprocessable()
            ->assertJsonPath('errors.target.0', 'هیچ مشتری واجد شرایطی برای این انتخاب پیدا نشد.');

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/discount-codes/campaigns', [
            'title' => 'تخفیف ویژه',
            'type' => 'percent',
            'value' => 150,
            'message' => 'کد تخفیف {کد} برای شما فعال شد.',
            'target' => ['mode' => 'all'],
        ])->assertUnprocessable()
            ->assertJsonPath('errors.value.0', 'درصد تخفیف باید بین ۱ تا ۱۰۰ باشد.');
    }

    public function test_launch_campaign_requires_idempotency_key(): void
    {
        Customer::factory()->create();
        $this->actingAs(User::factory()->admin()->create());

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaigns', [
                'title' => 'تخفیف ویژه',
                'value' => 10,
                'message' => 'کد تخفیف {کد} برای شما فعال شد.',
                'target' => ['mode' => 'all'],
            ])->assertUnprocessable()
            ->assertJsonPath('errors.Idempotency-Key.0', 'Idempotency-Key header is required.');
    }

    public function test_admin_can_list_all_discount_codes_and_filter_by_source(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create(['name' => 'مشتری کدها']);
        $this->actingAs($admin);

        Coupon::query()->create([
            'code' => 'SNAP2345',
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
        Coupon::query()->create([
            'code' => 'GIFT6789',
            'customer_id' => $customer->id,
            'source' => CouponCampaignService::SOURCE,
            'label' => 'شب یلدا',
            'type' => 'fixed',
            'value' => 50000,
            'starts_at' => now('UTC'),
            'ends_at' => now('UTC')->addDays(5),
            'is_active' => true,
            'max_redemptions' => 1,
            'max_redemptions_per_customer' => 1,
        ]);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes?source=campaign')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'GIFT6789')
            ->assertJsonPath('data.0.label', 'شب یلدا')
            ->assertJsonPath('data.0.source', CouponCampaignService::SOURCE);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes?source=snappfood')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'SNAP2345');

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes?search='.urlencode('یلدا'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'GIFT6789');
    }

    public function test_customer_cannot_access_discount_code_admin_endpoints(): void
    {
        $this->actingAs(User::factory()->customer()->create());

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes')
            ->assertForbidden();

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaign-preview', ['target' => ['mode' => 'all']])
            ->assertForbidden();

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/discount-codes/campaigns', [
            'title' => 'تست',
            'value' => 10,
            'message' => 'کد تخفیف {کد}',
            'target' => ['mode' => 'all'],
        ])->assertForbidden();
    }
}
