<?php

namespace Tests\Feature\Club;

use App\Enums\ClubVoucherSource;
use App\Enums\ClubVoucherStatus;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\SmsMessageStatus;
use App\Models\ClubOffer;
use App\Models\ClubReviewRequest;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Models\Customer;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\SmsMessage;
use App\Services\Club\ClubSmsService;
use App\Services\Club\ClubVoucherService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\ApiTestCase;
use Tests\Support\CreatesMarketingConsent;

class ClubAssistantAndAutomationTest extends ApiTestCase
{
    use CreatesMarketingConsent;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        ClubSetting::current()->forceFill([
            'is_enabled' => true,
            'birthday_offer_enabled' => true,
            'review_request_enabled' => true,
            'menu_assistant_enabled' => true,
        ])->save();
    }

    private function consentedCustomer(array $attributes = []): Customer
    {
        $customer = Customer::factory()->claimed()->create($attributes);
        $this->grantMarketingConsent($customer);

        return $customer->refresh();
    }

    private function orderFor(Customer $customer): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        /** @var Order $order */
        $order = Order::query()->create([
            'order_number' => 'A-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Completed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 200000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 200000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        return $order;
    }

    public function test_menu_assistant_filters_by_budget_and_availability(): void
    {
        MenuItem::factory()->create(['name' => 'سالاد فصل', 'description' => 'سالاد گیاهی تازه', 'price' => 60000]);
        MenuItem::factory()->create(['name' => 'مرغ بریان ویژه', 'description' => 'پیشنهاد سرآشپز', 'price' => 350000, 'is_featured' => true]);
        MenuItem::factory()->create(['name' => 'آیتم ناموجود', 'price' => 50000, 'is_available' => false]);

        $response = $this->postJson('/api/v1/club/menu-assistant', [
            'budget' => 100000,
            'preference' => 'cheap',
        ]);

        $response->assertOk()->assertJsonPath('data.mode', 'rules');
        $names = collect($response->json('data.items'))->pluck('name')->all();
        $this->assertContains('سالاد فصل', $names);
        $this->assertNotContains('مرغ بریان ویژه', $names);
        $this->assertNotContains('آیتم ناموجود', $names);
    }

    public function test_menu_assistant_supports_vegetarian_preference(): void
    {
        MenuItem::factory()->create(['name' => 'سالاد گیاهی', 'description' => 'بدون گوشت', 'price' => 80000]);
        MenuItem::factory()->create(['name' => 'جوجه کباب', 'description' => 'مرغ', 'price' => 250000]);

        $response = $this->postJson('/api/v1/club/menu-assistant', ['preference' => 'vegetarian']);

        $response->assertOk();
        $names = collect($response->json('data.items'))->pluck('name')->all();
        $this->assertContains('سالاد گیاهی', $names);
        $this->assertNotContains('جوجه کباب', $names);
    }

    public function test_assistant_is_404_when_disabled(): void
    {
        ClubSetting::current()->forceFill(['menu_assistant_enabled' => false])->save();

        $this->postJson('/api/v1/club/menu-assistant', [])->assertNotFound();
    }

    public function test_birthday_command_issues_one_voucher_and_one_sms_per_year(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-06-01 09:00:00', 'Asia/Tehran'));
        $customer = $this->consentedCustomer(['birth_date' => '1990-06-01']);
        $silent = Customer::factory()->claimed()->create(['birth_date' => '1990-06-01']);

        $this->artisan('club:birthday-offers')
            ->expectsOutputToContain('Birthday offers issued: 1')
            ->assertSuccessful();

        $this->assertSame(1, ClubVoucher::query()->where('customer_id', $customer->id)->where('source', 'birthday')->count());
        $this->assertSame(0, ClubVoucher::query()->where('customer_id', $silent->id)->count());
        $this->assertSame(1, SmsMessage::query()->where('customer_id', $customer->id)->count());

        $this->artisan('club:birthday-offers')->assertSuccessful();
        $this->assertSame(1, ClubVoucher::query()->where('customer_id', $customer->id)->where('source', 'birthday')->count());

        Carbon::setTestNow();
    }

    public function test_review_command_sends_only_for_consented_customers(): void
    {
        $customer = $this->consentedCustomer();
        $silent = Customer::factory()->claimed()->create();

        $request = ClubReviewRequest::query()->create([
            'order_id' => $this->orderFor($customer)->id,
            'customer_id' => $customer->id,
            'token' => Str::random(24),
            'status' => 'scheduled',
        ]);
        $request->forceFill(['created_at' => now('UTC')->subHours(2)])->save();
        $blocked = ClubReviewRequest::query()->create([
            'order_id' => $this->orderFor($silent)->id,
            'customer_id' => $silent->id,
            'token' => Str::random(24),
            'status' => 'scheduled',
        ]);
        $blocked->forceFill(['created_at' => now('UTC')->subHours(2)])->save();

        $this->artisan('club:send-review-requests')
            ->expectsOutputToContain('Review requests sent: 1')
            ->assertSuccessful();

        $this->assertSame('sent', $request->fresh()?->status);
        $this->assertSame('scheduled', $blocked->fresh()?->status);
        $this->assertSame(1, SmsMessage::query()->where('customer_id', $customer->id)->where('status', SmsMessageStatus::Sent)->count());
    }

    public function test_expire_and_reminder_commands(): void
    {
        $customer = $this->consentedCustomer();
        $voucher = app(ClubVoucherService::class)->issue(
            $customer,
            ClubOffer::activeBySlug('welcome') ?? ClubOffer::query()->firstOrFail(),
            ClubVoucherSource::Welcome,
            'test',
        );

        $voucher->forceFill(['expires_at' => now('UTC')->addDay()])->save();
        $this->artisan('club:remind-expiring-vouchers')->assertSuccessful();
        $this->assertNotNull($voucher->fresh()?->reminded_at);

        $voucher->forceFill(['expires_at' => now('UTC')->subMinute()])->save();
        $this->artisan('club:expire-vouchers')->assertSuccessful();
        $this->assertSame(ClubVoucherStatus::Expired, $voucher->fresh()?->status);
    }

    public function test_sms_webhook_opt_out_keyword_stops_marketing(): void
    {
        config(['services.smsir.webhook_secret' => 'webhook-secret']);
        $customer = $this->consentedCustomer();

        $this->withHeaders(['X-Webhook-Secret' => 'webhook-secret'])
            ->postJson('/api/v1/webhooks/sms/smsir', [
                'mobile' => $customer->normalized_phone,
                'message' => 'لغو',
            ])->assertOk();

        $this->assertNotNull($customer->fresh()?->sms_marketing_opt_out_at);
        $this->assertNull(app(ClubSmsService::class)->sendMarketing($customer->fresh(), 'test'));
    }
}
