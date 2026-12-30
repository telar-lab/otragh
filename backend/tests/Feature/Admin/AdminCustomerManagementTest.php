<?php

namespace Tests\Feature\Admin;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\ApiTestCase;
use Tests\Support\CreatesMarketingConsent;

class AdminCustomerManagementTest extends ApiTestCase
{
    use CreatesMarketingConsent;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_admin_can_create_show_update_and_list_customers(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Ali Rezaei',
            'phone' => '09121234567',
            'birth_date' => '1990-05-01',
            'notes' => 'VIP customer',
            'address' => [
                'label' => 'منزل',
                'recipient_name' => 'Ali Rezaei',
                'recipient_phone' => '09121234567',
                'address_line' => 'Sari street 1',
            ],
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.name', 'Ali Rezaei')
            ->assertJsonPath('data.phone', '09121234567')
            ->assertJsonPath('data.created_by_admin', true)
            ->assertJsonPath('data.is_claimed', false)
            ->assertJsonPath('data.gender', null);

        $customerId = $create->json('data.id');
        $membershipCode = $create->json('data.membership_code');
        $customerCode = $create->json('data.customer_code');
        $this->assertNotEmpty($membershipCode);
        $this->assertNotEmpty($customerCode);
        $this->assertSame('1001', $customerCode);
        $this->assertSame('1001', $membershipCode);
        $this->assertDoesNotMatchRegularExpression('/M/', $membershipCode);

        // Show by numeric id
        $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/customers/{$customerId}")
            ->assertOk()
            ->assertJsonPath('data.id', $customerId)
            ->assertJsonPath('data.addresses.0.address_line', 'Sari street 1');

        // Show by membership_code
        $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/customers/{$membershipCode}")
            ->assertOk()
            ->assertJsonPath('data.id', $customerId);

        // Show by customer_code
        $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/customers/{$customerCode}")
            ->assertOk()
            ->assertJsonPath('data.id', $customerId);

        // List with search (includes addresses for Admin UI after refresh)
        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/customers?search=Rezaei')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $customerId)
            ->assertJsonPath('data.0.addresses.0.address_line', 'Sari street 1');

        // Update with version
        $update = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => 1,
            'name' => 'Ali Rezaei Updated',
            'notes' => 'Updated notes',
        ]);
        $update->assertOk()
            ->assertJsonPath('data.name', 'Ali Rezaei Updated')
            ->assertJsonPath('data.notes', 'Updated notes')
            ->assertJsonPath('data.version', 2);

        $genderUpdate = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => 2,
            'gender' => 'female',
        ]);
        $genderUpdate->assertOk()
            ->assertJsonPath('data.gender', 'female')
            ->assertJsonPath('data.version', 3);

        $this->withHeaders($this->sessionHeaders())->getJson("/api/v1/admin/customers/{$customerId}")
            ->assertOk()
            ->assertJsonPath('data.gender', 'female');

        $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => 3,
            'gender' => 'unknown',
        ])->assertStatus(422);

        $createWithGender = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Sara',
            'phone' => '09120000002',
            'gender' => 'female',
        ]);
        $createWithGender->assertCreated()
            ->assertJsonPath('data.gender', 'female')
            ->assertJsonPath('data.customer_code', '1002')
            ->assertJsonPath('data.membership_code', '1002');

        // Stale version returns conflict
        $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => 1,
            'name' => 'Stale',
        ])->assertStatus(409);
    }

    public function test_auto_customer_code_ignores_custom_numbers_below_1001_and_skips_taken(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        Customer::factory()->create([
            'customer_code' => '85',
            'membership_code' => '85',
        ]);
        Customer::factory()->create([
            'customer_code' => '1001',
            'membership_code' => '1001',
        ]);
        Customer::factory()->create([
            'customer_code' => '1005',
            'membership_code' => '1005',
        ]);

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Next Auto',
            'phone' => '09120000999',
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.customer_code', '1002')
            ->assertJsonPath('data.membership_code', '1002');
    }

    public function test_admin_can_assign_custom_customer_code_on_create_and_edit(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $create = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Custom Code',
            'phone' => '09120000885',
            'customer_code' => '85',
        ]);

        $create->assertCreated()
            ->assertJsonPath('data.customer_code', '85')
            ->assertJsonPath('data.membership_code', '85')
            ->assertJsonPath('data.customer_code_is_manual', true);

        $customerId = $create->json('data.id');

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Duplicate',
            'phone' => '09120000886',
            'customer_code' => '85',
        ])->assertStatus(422)->assertJsonPath('errors.customer_code.0', 'این کد اشتراک قبلاً ثبت شده است.');

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Leading Zero',
            'phone' => '09120000887',
            'customer_code' => '085',
        ])->assertStatus(422);

        $auto = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Auto After Custom',
            'phone' => '09120000888',
        ]);
        $auto->assertCreated()
            ->assertJsonPath('data.customer_code', '1001')
            ->assertJsonPath('data.customer_code_is_manual', false);

        $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => 1,
            'customer_code' => '',
        ])->assertOk()
            ->assertJsonPath('data.customer_code', '1002')
            ->assertJsonPath('data.membership_code', '1002')
            ->assertJsonPath('data.customer_code_is_manual', false);

        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'Reuse Released',
            'phone' => '09120000889',
            'customer_code' => '85',
        ])->assertCreated()
            ->assertJsonPath('data.customer_code', '85')
            ->assertJsonPath('data.customer_code_is_manual', true);

        $rename = $this->withHeaders($this->sessionHeaders())->patchJson("/api/v1/admin/customers/{$customerId}", [
            'version' => 2,
            'customer_code' => '1005',
        ]);
        $rename->assertOk()
            ->assertJsonPath('data.customer_code', '1005')
            ->assertJsonPath('data.membership_code', '1005')
            ->assertJsonPath('data.customer_code_is_manual', true)
            ->assertJsonPath('data.version', 3);
    }

    public function test_admin_can_filter_birthday_today_segment(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $today = now(config('otragh.timezone', 'Asia/Tehran'));

        $birthdayCustomer = Customer::factory()->create([
            'name' => 'Birthday Person',
            'birth_date' => $today->copy()->subYears(30)->format('Y-m-d'),
        ]);
        Customer::factory()->create([
            'name' => 'Not Birthday',
            'birth_date' => $today->copy()->subYears(30)->subDays(10)->format('Y-m-d'),
        ]);

        $response = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?segment=birthday_today');

        $response->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $birthdayCustomer->id);
    }

    public function test_admin_can_filter_inactive_and_churn_segments(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        StoreSetting::query()->firstOrFail()->update(['customer_churn_min_orders' => 1]);

        $inactiveCustomer = Customer::factory()->create(['total_orders' => 1]);
        $this->createOrderAt($inactiveCustomer, $channel, now('UTC')->subDays(45));

        $churnCustomer = Customer::factory()->create(['total_orders' => 1]);
        $this->createOrderAt($churnCustomer, $channel, now('UTC')->subDays(120));

        $activeCustomer = Customer::factory()->create(['total_orders' => 1]);
        $this->createOrderAt($activeCustomer, $channel, now('UTC')->subDays(2));

        $inactiveResponse = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?segment=inactive');
        $inactiveIds = collect($inactiveResponse->json('data'))->pluck('id')->all();
        $this->assertContains($inactiveCustomer->id, $inactiveIds);
        $this->assertContains($churnCustomer->id, $inactiveIds);
        $this->assertNotContains($activeCustomer->id, $inactiveIds);

        $churnResponse = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?segment=churn');
        $churnIds = collect($churnResponse->json('data'))->pluck('id')->all();
        $this->assertContains($churnCustomer->id, $churnIds);
        $this->assertNotContains($inactiveCustomer->id, $churnIds);
        $this->assertNotContains($activeCustomer->id, $churnIds);
    }

    public function test_admin_customer_search_normalizes_persian_arabic_text_codes_and_phone_formats(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create([
            'name' => 'مهدی‌كاظمي',
            'normalized_phone' => '09121234567',
            'customer_code' => '1001',
            'membership_code' => '1001',
        ]);
        $this->actingAs($admin);

        $searchTerms = [
            'مهد',
            'مهدی کاظمی',
            'مهدی‌کاظمی',
            'مهدى‌كاظمي',
            '1001',
            '۱۰۰۱',
            '09121234567',
            '9121234567',
            '+989121234567',
            '00989121234567',
            '4567',
            '٤٥٦٧',
        ];

        foreach ($searchTerms as $term) {
            $response = $this->withHeaders($this->sessionHeaders())
                ->getJson('/api/v1/admin/customers?search='.rawurlencode($term));

            $response->assertOk()
                ->assertJsonPath('meta.total', 1)
                ->assertJsonPath('meta.per_page', 25)
                ->assertJsonPath('meta.last_page', 1)
                ->assertJsonPath('data.0.id', $customer->id);
        }
    }

    public function test_admin_customer_statistics_are_calculated_from_current_active_orders_and_paid_ledger(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $customer = Customer::factory()->create([
            'name' => 'Live Statistics Customer',
            'total_orders' => 0,
            'total_spent' => 0,
        ]);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $order = $this->createOrderAt($customer, $channel, now('UTC'));

        Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $customer->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 5000,
            'currency' => 'IRT',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $list = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?search=Live%20Statistics');
        $list->assertOk()
            ->assertJsonPath('data.0.total_orders', 1)
            ->assertJsonPath('data.0.total_spent', 5000);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers/'.$customer->id)
            ->assertOk()
            ->assertJsonPath('data.total_orders', 1)
            ->assertJsonPath('data.total_spent', 5000);

        $order->forceFill(['status' => OrderStatus::Voided])->save();

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers/'.$customer->id)
            ->assertOk()
            ->assertJsonPath('data.total_orders', 0)
            ->assertJsonPath('data.total_spent', 0);
    }

    public function test_admin_customer_pagination_enforces_maximum_per_page(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?per_page=101')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }

    public function test_customer_role_forbidden_from_admin_customer_endpoints(): void
    {
        $customer = Customer::factory()->claimed()->create();
        $this->actingAs(User::query()->findOrFail($customer->user_id));

        $this->withHeaders($this->sessionHeaders())->getJson('/api/v1/admin/customers')->assertForbidden();
        $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/admin/customers', [
            'name' => 'x',
            'phone' => '09121110000',
        ])->assertForbidden();
    }

    public function test_admin_can_archive_customer_and_anonymize_pii(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);

        $customer = Customer::factory()->create(['name' => 'To Be Archived', 'normalized_phone' => '09121119999']);

        $response = $this->withHeaders($this->sessionHeaders())->deleteJson("/api/v1/admin/customers/{$customer->id}", [
            'version' => 1,
            'reason' => 'duplicate record',
        ]);

        $response->assertOk()->assertJsonPath('data.archived', true);

        $customer->refresh();
        $this->assertNotNull($customer->archived_at);
        $this->assertNotSame('To Be Archived', $customer->name);
        $this->assertNotSame('09121119999', $customer->normalized_phone);
    }

    public function test_admin_can_merge_customers_and_move_orders(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        $source = Customer::factory()->create(['total_orders' => 1, 'total_spent' => 5000]);
        $target = Customer::factory()->create(['total_orders' => 2, 'total_spent' => 10000]);
        $order = $this->createOrderAt($source, $channel, now('UTC'));

        $response = $this->withHeaders($this->sessionHeaders())->postJson("/api/v1/admin/customers/{$source->id}/merge", [
            'version' => 1,
            'target_customer_id' => $target->id,
        ]);

        $response->assertOk()->assertJsonPath('data.merged', true);

        $order->refresh();
        $this->assertSame($target->id, $order->customer_id);

        $target->refresh();
        $source->refresh();
        $this->assertSame(3, $target->total_orders);
        $this->assertSame(15000, $target->total_spent);
        $this->assertNotNull($source->archived_at);
    }

    public function test_admin_can_list_customer_orders(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        $customer = Customer::factory()->create();
        $this->createOrderAt($customer, $channel, now('UTC'));

        $response = $this->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/customers/{$customer->id}/orders");

        $response->assertOk()->assertJsonPath('meta.total', 1);
    }

    private function createOrderAt(Customer $customer, SalesChannel $channel, $createdAt): Order
    {
        $order = Order::query()->create([
            'order_number' => 'T-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Completed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 5000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 5000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        $order->forceFill(['created_at' => $createdAt])->save();

        return $order->fresh();
    }

    public function test_admin_customer_resource_exposes_marketing_consent_and_opt_out_status(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = Customer::factory()->create(['name' => 'مشتری رضایت‌داده']);
        $this->grantMarketingConsent($customer);

        $response = $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers');

        $response->assertOk()
            ->assertJsonPath('data.0.id', $customer->id)
            ->assertJsonPath('data.0.sms_marketing_consent_source', 'profile')
            ->assertJsonPath('data.0.sms_marketing_opt_out_at', null)
            ->assertJsonPath('data.0.sms_marketing_consent_is_current', true);

        $this->assertNotNull($response->json('data.0.sms_marketing_consent_at'));
    }

    public function test_customer_lifecycle_uses_store_threshold_and_server_derived_last_purchase_metrics(): void
    {
        $admin = User::factory()->admin()->create();
        $settings = StoreSetting::factory()->create(['version' => 1]);
        $this->actingAs($admin);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        $this->withHeaders($this->sessionHeaders())
            ->patchJson('/api/v1/admin/settings', [
                'version' => 1,
                'customer_churn_days' => 60,
                'customer_churn_min_orders' => 2,
            ])
            ->assertOk()
            ->assertJsonPath('data.customer_churn_days', 60)
            ->assertJsonPath('data.customer_churn_min_orders', 2);

        $recent = Customer::factory()->create(['name' => 'Recent lifecycle customer']);
        $stale75 = Customer::factory()->create(['name' => 'Stale seventy five days']);
        $stale120 = Customer::factory()->create(['name' => 'Stale one hundred twenty days']);
        $lowFrequency = Customer::factory()->create(['name' => 'Low frequency customer']);
        $this->createOrderAt($recent, $channel, now('UTC')->subDays(30));
        $this->createOrderAt($stale75, $channel, now('UTC')->subDays(75));
        $this->createOrderAt($stale75, $channel, now('UTC')->subDays(80));
        $this->createOrderAt($stale120, $channel, now('UTC')->subDays(120));
        $this->createOrderAt($stale120, $channel, now('UTC')->subDays(125));
        $this->createOrderAt($lowFrequency, $channel, now('UTC')->subDays(180));

        $all = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?sort=last_purchase_at&direction=desc&per_page=100');
        $all->assertOk();

        $recentRow = collect($all->json('data'))->firstWhere('id', $recent->id);
        $stale75Row = collect($all->json('data'))->firstWhere('id', $stale75->id);
        $stale120Row = collect($all->json('data'))->firstWhere('id', $stale120->id);

        $this->assertNotNull($recentRow);
        $this->assertNotNull($stale75Row);
        $this->assertNotNull($stale120Row);
        $lowFrequencyRow = collect($all->json('data'))->firstWhere('id', $lowFrequency->id);
        $this->assertNotNull($lowFrequencyRow);
        $this->assertFalse($recentRow['is_churn_risk']);
        $this->assertFalse($lowFrequencyRow['is_churn_risk']);
        $this->assertTrue($stale75Row['is_churn_risk']);
        $this->assertTrue($stale120Row['is_churn_risk']);
        $this->assertNotNull($stale75Row['last_purchase_at']);

        $churn = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?segment=churn&sort=last_purchase_at&direction=desc&per_page=100');
        $churnIds = collect($churn->json('data'))->pluck('id')->all();

        $this->assertContains($stale75->id, $churnIds);
        $this->assertContains($stale120->id, $churnIds);
        $this->assertNotContains($recent->id, $churnIds);
        $this->assertSame([$stale75->id, $stale120->id], $churnIds);
        $this->assertSame(60, $settings->fresh()->customer_churn_days);
    }

    public function test_admin_customer_list_sorts_by_reconciled_outstanding_balance(): void
    {
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        $debtor = Customer::factory()->create(['name' => 'Outstanding customer']);
        $paid = Customer::factory()->create(['name' => 'Settled customer']);

        $debtOrder = $this->createOrderAt($debtor, $channel, now('UTC')->subDays(10));
        $debtOrder->forceFill([
            'payment_method' => PaymentMethod::Online,
            'settlement_terms' => 'deferred',
        ])->save();
        Payment::query()->create([
            'order_id' => $debtOrder->id,
            'customer_id' => $debtor->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 1000,
            'currency' => 'IRT',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $paidOrder = $this->createOrderAt($paid, $channel, now('UTC')->subDays(5));
        $paidOrder->forceFill([
            'payment_method' => PaymentMethod::Online,
            'settlement_terms' => 'deferred',
        ])->save();
        Payment::query()->create([
            'order_id' => $paidOrder->id,
            'customer_id' => $paid->id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 5000,
            'currency' => 'IRT',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $response = $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?sort=outstanding&direction=desc&per_page=100');

        $response->assertOk();
        $ids = collect($response->json('data'))->pluck('id')->all();
        $this->assertLessThan(array_search($paid->id, $ids, true), array_search($debtor->id, $ids, true));
    }

    public function test_customer_list_uses_one_consent_exists_query_for_the_entire_page(): void
    {
        $admin = User::factory()->admin()->create();
        $customers = Customer::factory()->count(5)->create();
        $this->grantMarketingConsent($customers[0]);
        $this->grantMarketingConsent($customers[2]);
        $this->grantMarketingConsent($customers[4]);
        $customers[4]->forceFill(['sms_marketing_opt_out_at' => now('UTC')])->save();

        DB::flushQueryLog();
        DB::enableQueryLog();

        $response = $this->actingAs($admin)
            ->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?per_page=100');

        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $response->assertOk();
        $consentQueries = array_filter(
            $queries,
            static fn (array $query): bool => str_contains(strtolower($query['query']), 'customer_consents'),
        );
        $this->assertCount(1, $consentQueries, 'The page should calculate active consent with one query, not one query per customer.');

        $rows = collect($response->json('data'))->keyBy('id');
        $this->assertTrue($rows[$customers[0]->id]['sms_marketing_consent_is_current']);
        $this->assertTrue($rows[$customers[2]->id]['sms_marketing_consent_is_current']);
        $this->assertFalse($rows[$customers[1]->id]['sms_marketing_consent_is_current']);
        $this->assertFalse($rows[$customers[4]->id]['sms_marketing_consent_is_current']);
    }
}
