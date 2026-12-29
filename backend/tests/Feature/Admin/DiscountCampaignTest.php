<?php

namespace Tests\Feature\Admin;

use App\Jobs\ProcessSmsCampaignJob;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\MarketingTemplate;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Coupon\CouponCampaignService;
use App\Services\Coupon\SnappFoodDiscountService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Str;
use Tests\ApiTestCase;
use Tests\Support\CreatesMarketingConsent;

class DiscountCampaignTest extends ApiTestCase
{
    use CreatesMarketingConsent;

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
        $this->grantMarketingConsent($maleBirthday);
        Customer::factory()->create([
            'name' => 'دختر تولدی',
            'gender' => 'female',
            'birth_date' => $birthday,
        ]);
        $nonBirthdayMale = Customer::factory()->create([
            'name' => 'پسر غیرتولدی',
            'gender' => 'male',
            'birth_date' => $otherDay,
        ]);
        $this->grantMarketingConsent($nonBirthdayMale);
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
        $this->grantMarketingConsent($first);
        $second = Customer::factory()->create(['name' => 'سارا رضایی', 'normalized_phone' => '09121230102']);
        $this->grantMarketingConsent($second);
        $optedOut = Customer::factory()->create([
            'name' => 'مشتری لغو عضویت کرده',
            'normalized_phone' => '09121230103',
        ]);
        $this->grantMarketingConsent($optedOut);
        $optedOut->forceFill(['sms_marketing_opt_out_at' => now('UTC')])->save();

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        Bus::fake();

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaign-preview', [
                'target' => ['mode' => 'selected', 'customer_ids' => [$first->id, $second->id, $optedOut->id]],
            ])
            ->assertOk()
            ->assertJsonPath('data.count', 2);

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
                'customer_ids' => [$first->id, $second->id, $optedOut->id],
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
        $customer = Customer::factory()->create();
        $this->grantMarketingConsent($customer);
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
            'code' => 'CODE2345',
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
            ->assertJsonPath('data.0.code', 'CODE2345');

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes?search='.urlencode('یلدا'))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.code', 'GIFT6789');
    }

    public function test_launch_sms_only_campaign_sends_messages_without_coupons(): void
    {
        $first = Customer::factory()->create(['name' => 'علی کریمی', 'normalized_phone' => '09121230201', 'gender' => 'male']);
        $this->grantMarketingConsent($first);
        $second = Customer::factory()->create(['name' => 'مریم کریمی', 'normalized_phone' => '09121230202', 'gender' => 'female']);
        $this->grantMarketingConsent($second);

        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        Bus::fake();

        $this->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson('/api/v1/admin/discount-codes/campaigns', [
            'title' => 'تبریک تولد',
            'include_coupon' => false,
            'message' => '{عنوان_نام} عزیز، تولدت مبارک!',
            'target' => ['mode' => 'selected', 'customer_ids' => [$first->id, $second->id]],
        ])->assertCreated()
            ->assertJsonPath('data.coupons_count', 0)
            ->assertJsonPath('data.campaign.title', 'تبریک تولد');

        $this->assertSame(0, Coupon::query()->where('source', CouponCampaignService::SOURCE)->count());
        $messages = SmsMessage::query()->orderBy('id')->get();
        $this->assertCount(2, $messages);
        $this->assertNull($messages[0]->coupon_id);
        $this->assertNull($messages[1]->coupon_id);
        $this->assertStringContainsString('آقا علی کریمی', $messages[0]->body);
        $this->assertStringContainsString('خانم مریم کریمی', $messages[1]->body);
        Bus::assertDispatched(ProcessSmsCampaignJob::class);
    }

    public function test_preview_supports_customer_segments(): void
    {
        $loyal = Customer::factory()->create(['name' => 'مشتری وفادار', 'total_orders' => 7]);
        $this->grantMarketingConsent($loyal);
        Customer::factory()->create(['name' => 'مشتری تازه', 'total_orders' => 1]);
        $today = Carbon::now(config('otragh.timezone', 'Asia/Tehran'));
        $birthdayCustomer = Customer::factory()->create([
            'name' => 'مشتری تولدی',
            'birth_date' => $today->copy()->setYear(1991)->format('Y-m-d'),
        ]);
        $this->grantMarketingConsent($birthdayCustomer);

        $this->actingAs(User::factory()->admin()->create());

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaign-preview', [
                'target' => ['mode' => 'filter', 'segment' => 'loyal'],
            ])
            ->assertOk()
            ->assertJsonPath('data.count', 1)
            ->assertJsonPath('data.customers.0.id', $loyal->id);

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/campaign-preview', [
                'target' => ['mode' => 'filter', 'segment' => 'birthday_today'],
            ])
            ->assertOk()
            ->assertJsonPath('data.count', 1)
            ->assertJsonPath('data.customers.0.name', 'مشتری تولدی');
    }

    public function test_admin_can_manage_custom_marketing_templates(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $list = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes/templates')
            ->assertOk();
        $this->assertGreaterThanOrEqual(8, count($list->json('data')));
        $this->assertTrue((bool) $list->json('data.0.is_builtin'));

        $created = $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/templates', [
                'title' => 'عید غدیر',
                'message' => 'سلام {نام}، کد تخفیف {کد} برای عید غدیر فعال شد.',
                'mode' => 'coupon',
                'discount_type' => 'percent',
                'discount_value' => 25,
                'valid_days' => 5,
                'segment' => 'all',
            ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'عید غدیر')
            ->assertJsonPath('data.is_builtin', false);

        $templateId = (int) $created->json('data.id');
        $this->withHeaders($this->sessionHeaders())
            ->patchJson("/api/v1/admin/discount-codes/templates/{$templateId}", [
                'title' => 'عید غدیر خم',
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'عید غدیر خم');

        $this->withHeaders($this->sessionHeaders())
            ->deleteJson("/api/v1/admin/discount-codes/templates/{$templateId}")
            ->assertOk()
            ->assertJsonPath('data.deleted', true);
        $this->assertNull(MarketingTemplate::query()->find($templateId));

        $builtin = MarketingTemplate::query()->where('is_builtin', true)->firstOrFail();
        $this->withHeaders($this->sessionHeaders())
            ->deleteJson("/api/v1/admin/discount-codes/templates/{$builtin->id}")
            ->assertUnprocessable()
            ->assertJsonPath('errors.template.0', 'قالب‌های پیش‌فرض قابل حذف نیستند؛ می‌توانید متن آن‌ها را ویرایش کنید.');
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

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/discount-codes/templates')
            ->assertForbidden();

        $this->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/discount-codes/templates', [
                'title' => 'تست',
                'message' => 'متن تست قالب',
            ])->assertForbidden();
    }
}
