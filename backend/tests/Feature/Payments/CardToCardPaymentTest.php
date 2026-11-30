<?php

namespace Tests\Feature\Payments;

use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Customer\CustomerFinancialSummary;
use App\Services\Payment\PaymentProvider;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Mockery;
use Tests\ApiTestCase;

class CardToCardPaymentTest extends ApiTestCase
{
    private const TOKEN = 'CardToCardPublicToken123';

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        config([
            'app.url' => 'https://dev.otragh3.ir',
            'services.card_to_card.enabled' => true,
            'services.card_to_card.bank_name' => 'بانک آزمایشی',
            'services.card_to_card.account_name' => 'فروشگاه اتراق',
            'services.card_to_card.card_number' => '6037990000000000',
            'services.card_to_card.iban' => 'IR000000000000000000000000',
            'otragh.payment.driver' => 'zibal',
        ]);
        Storage::fake('local');
    }

    public function test_public_link_exposes_configured_bank_details_without_exposing_private_fields(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.card_to_card.available', true)
            ->assertJsonPath('data.card_to_card.bank_name', 'بانک آزمایشی')
            ->assertJsonPath('data.card_to_card.account_name', 'فروشگاه اتراق')
            ->assertJsonPath('data.card_to_card.card_number', '6037990000000000')
            ->assertJsonMissingPath('data.card_to_card.receipt_path')
            ->assertJsonMissingPath('data.customer_phone');
    }

    public function test_bank_details_are_not_returned_by_unrelated_payment_status_endpoint(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);

        $this->getJson('/api/v1/payment-links/'.self::TOKEN.'/status')
            ->assertOk()
            ->assertJsonMissingPath('data.card_to_card')
            ->assertDontSee(str_repeat('6', 16));
    }

    public function test_customer_submission_stays_pending_review_and_does_not_create_an_online_payment(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);

        $response = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt.jpg'),
                'transfer_reference' => 'TX-12345678',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.submission.status', 'pending_review');

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.card_to_card.available', false)
            ->assertJsonPath('data.card_to_card.submission_status', 'pending_review');

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
        $this->assertDatabaseHas('card_to_card_submissions', [
            'order_id' => $order->id,
            'status' => 'pending_review',
            'transfer_reference' => 'TX-12345678',
            'active_payment_link_id' => DB::table('payment_links')->where('order_id', $order->id)->value('id'),
        ]);
        $this->assertSame('pending', $order->fresh()->effectivePaymentStatus()->value);
        $this->assertCount(1, Storage::disk('local')->allFiles('card-to-card-receipts'));
    }

    public function test_admin_can_list_submissions_and_stream_a_private_receipt(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $this->submitCardToCard();

        $response = $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id.'/payment-links')
            ->assertOk()
            ->assertJsonPath('data.card_to_card_submissions.0.status', 'pending_review');

        $receiptUrl = (string) $response->json('data.card_to_card_submissions.0.receipt_url');
        $this->get($receiptUrl)
            ->assertOk()
            ->assertHeader('Cache-Control', 'max-age=0, no-store, private');
    }

    public function test_disabling_a_payment_link_cancels_pending_card_to_card_review(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $submissionId = $this->submitCardToCard();
        $linkId = (int) DB::table('payment_links')->where('order_id', $order->id)->value('id');

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/payment-links/'.$linkId.'/disable', [
                'reason' => 'فاکتور توسط اپراتور غیرفعال شد.',
            ])->assertOk();

        $this->assertDatabaseHas('card_to_card_submissions', [
            'id' => $submissionId,
            'status' => 'cancelled',
            'active_payment_link_id' => null,
        ]);
    }

    public function test_amount_change_cancels_pending_card_to_card_review_and_closes_the_path(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $submissionId = $this->submitCardToCard();

        $order->forceFill(['total_amount' => 30000])->save();

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.link_status', 'amount_changed')
            ->assertJsonPath('data.card_to_card.available', false);

        $this->assertDatabaseHas('card_to_card_submissions', [
            'id' => $submissionId,
            'status' => 'cancelled',
            'active_payment_link_id' => null,
        ]);
    }

    public function test_cancelled_order_cancels_pending_card_to_card_review(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $submissionId = $this->submitCardToCard();

        $order->forceFill(['status' => 'cancelled'])->save();

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.link_status', 'cancelled')
            ->assertJsonPath('data.card_to_card.available', false);

        $this->assertDatabaseHas('card_to_card_submissions', [
            'id' => $submissionId,
            'status' => 'cancelled',
            'active_payment_link_id' => null,
        ]);
    }

    public function test_expired_invoice_closes_the_card_to_card_submission_path(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        DB::table('payment_links')->where('order_id', $order->id)->update([
            'expires_at' => now('UTC')->subMinute(),
        ]);

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.link_status', 'expired')
            ->assertJsonPath('data.card_to_card.available', false);

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt.jpg'),
                'transfer_reference' => 'TX-12345681',
            ])->assertStatus(409);

        $this->assertSame(0, DB::table('card_to_card_submissions')->where('order_id', $order->id)->count());
    }

    public function test_card_to_card_invoice_link_accepts_manual_receipt_but_never_starts_zibal(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $order->forceFill(['payment_method' => PaymentMethod::CardToCard])->save();
        $this->createActiveLink($order, $admin);

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.payment_method', 'card_to_card')
            ->assertJsonPath('data.link_status', 'active')
            ->assertJsonPath('data.card_to_card.available', true);

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt-card-to-card.jpg'),
                'transfer_reference' => 'TX-22334455',
            ])->assertCreated()
            ->assertJsonPath('data.submission.status', 'pending_review');

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.link_status', 'active')
            ->assertJsonPath('data.card_to_card.submission_status', 'pending_review');

        $this->postJson('/api/v1/payment-links/'.self::TOKEN.'/payments', [])
            ->assertStatus(409);

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_card_to_card_submission_is_rejected_when_invoice_is_no_longer_online_payable(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $order->forceFill(['payment_method' => PaymentMethod::Cash])->save();

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt.jpg'),
                'transfer_reference' => 'TX-12345680',
            ])->assertStatus(409);

        $this->assertSame(0, DB::table('card_to_card_submissions')->where('order_id', $order->id)->count());
        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
    }

    public function test_same_idempotency_key_reuses_the_original_submission(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $key = (string) Str::uuid();

        $first = $this->withHeaders(['Idempotency-Key' => $key])->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
            'receipt' => UploadedFile::fake()->image('receipt-a.jpg'),
            'transfer_reference' => 'TX-12345679',
        ])->assertCreated();

        $second = $this->withHeaders(['Idempotency-Key' => $key])->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
            'receipt' => UploadedFile::fake()->image('receipt-b.jpg'),
            'transfer_reference' => 'TX-12345679',
        ])->assertCreated();

        $this->assertSame($first->json('data.submission.id'), $second->json('data.submission.id'));
        $this->assertSame(1, DB::table('card_to_card_submissions')->where('payment_link_id', DB::table('payment_links')->where('order_id', $order->id)->value('id'))->count());
    }

    public function test_non_admin_customer_cannot_read_receipts_or_review_card_to_card_submissions(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $submissionId = $this->submitCardToCard();
        $receiptUrl = '/api/v1/admin/card-to-card-submissions/'.$submissionId.'/receipt';

        $otherCustomer = Customer::factory()->claimed()->create();
        $otherUser = User::query()->findOrFail($otherCustomer->user_id);

        $this->actingAs($otherUser)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/orders/'.$order->id.'/payment-links')
            ->assertForbidden();

        $this->actingAs($otherUser)->withHeaders($this->sessionHeaders())
            ->get($receiptUrl)
            ->assertForbidden();

        $this->actingAs($otherUser)->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/card-to-card-submissions/'.$submissionId.'/review', [
                'decision' => 'approve',
                'reason' => 'This user must not be allowed to approve.',
            ])->assertForbidden();

        $this->getJson('/api/v1/payment-links/not-a-valid-token')->assertNotFound();
    }

    public function test_only_admin_approval_creates_a_manual_card_to_card_payment_and_marks_the_order_paid(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $submissionId = $this->submitCardToCard();

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/card-to-card-submissions/'.$submissionId.'/review', [
                'decision' => 'approve',
                'reason' => 'رسید و واریز با حساب بانکی تطبیق داده شد.',
            ])->assertOk()
            ->assertJsonPath('data.submission.status', 'approved');

        $this->assertDatabaseHas('payments', [
            'order_id' => $order->id,
            'provider' => 'card_to_card',
            'status' => PaymentStatus::Paid->value,
            'authority' => null,
            'ref_id' => 'TX-12345678',
        ]);
        $this->assertSame(PaymentStatus::Paid, $order->fresh()->effectivePaymentStatus());
        $summary = app(CustomerFinancialSummary::class)->calculate($order->customer);
        $this->assertSame(25000, $summary['paid_amount']);
        $this->assertSame(0, $summary['outstanding_amount']);
        $this->assertSame(0, $summary['legacy_pos_unreconciled_amount']);
        $this->assertSame('card_to_card', $order->fresh()->payment_method->value);
        $this->assertDatabaseHas('payment_links', [
            'order_id' => $order->id,
            'status' => 'paid',
            'active_order_id' => null,
        ]);

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers/'.$order->customer_id)
            ->assertOk()
            ->assertJsonPath('data.financial_summary.paid_amount', 25000)
            ->assertJsonPath('data.financial_summary.outstanding_amount', 0);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers/'.$order->customer_id.'/orders')
            ->assertOk()
            ->assertJsonPath('data.0.payment_status', 'paid')
            ->assertJsonPath('data.0.payment_reconciliation_required', false)
            ->assertJsonPath('data.0.paid_amount', 25000)
            ->assertJsonPath('data.0.remaining_amount', 0);
    }

    public function test_late_verified_zibal_payment_is_held_for_review_while_card_to_card_submission_is_pending(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $this->submitCardToCard();
        $linkId = (int) DB::table('payment_links')->where('order_id', $order->id)->value('id');

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'payment_link_id' => $linkId,
            'active_order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => 25000,
            'currency' => 'IRT',
            'authority' => '12345678995',
            'request_state' => 'ready',
            'request_completed_at' => now('UTC')->subMinute(),
            'redirect_url' => 'https://gateway.zibal.ir/start/12345678995',
            'version' => 1,
        ]);

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('verifyPayment')->once()->andReturn([
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'ZIBAL-REF-1',
            'card_pan' => '****1234',
            'code' => 100,
            'state' => 'paid',
            'status' => 1,
            'amount' => 250000,
            'expected_amount' => 250000,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678995&success=1')->assertRedirect();

        $this->assertNotNull($payment->fresh()->review_required_at);
        $this->assertSame(PaymentStatus::Redirected, $payment->fresh()->status);
        $this->assertSame('review_required', $payment->fresh()->request_state);
        $this->assertSame(PaymentStatus::Pending, $order->fresh()->effectivePaymentStatus());
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678995',
            'status' => 'review_required',
        ]);
    }

    public function test_zibal_success_after_order_amount_change_is_review_required_not_paid(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $linkId = (int) DB::table('payment_links')->where('order_id', $order->id)->value('id');

        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'payment_link_id' => $linkId,
            'active_order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => 25000,
            'currency' => 'IRT',
            'authority' => '12345678997',
            'request_state' => 'ready',
            'request_completed_at' => now('UTC')->subMinute(),
            'redirect_url' => 'https://gateway.zibal.ir/start/12345678997',
            'version' => 1,
        ]);
        $order->forceFill(['total_amount' => 30000])->save();

        $provider = Mockery::mock(PaymentProvider::class);
        $provider->shouldReceive('verifyPayment')->once()->andReturn([
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'ZIBAL-REF-AMOUNT',
            'card_pan' => '****1234',
            'code' => 100,
            'state' => 'paid',
            'status' => 1,
            'amount' => 250000,
            'expected_amount' => 250000,
        ]);
        $this->app->instance(PaymentProvider::class, $provider);

        $this->get('/api/v1/payments/zibal/callback?trackId=12345678997&success=1')->assertRedirect();

        $this->assertNotNull($payment->fresh()->review_required_at);
        $this->assertSame(PaymentStatus::Redirected, $payment->fresh()->status);
        $this->assertSame(PaymentStatus::Pending, $order->fresh()->effectivePaymentStatus());
        $this->assertDatabaseHas('payment_callback_events', [
            'track_id' => '12345678997',
            'status' => 'review_required',
        ]);
    }

    public function test_rejection_does_not_create_a_payment_or_settle_the_order(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $submissionId = $this->submitCardToCard();

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->postJson('/api/v1/admin/card-to-card-submissions/'.$submissionId.'/review', [
                'decision' => 'reject',
                'reason' => 'رسید با مبلغ فاکتور تطبیق ندارد.',
            ])->assertOk()
            ->assertJsonPath('data.submission.status', 'rejected');

        $this->assertSame(0, Payment::query()->where('order_id', $order->id)->count());
        $this->assertSame(PaymentStatus::Pending, $order->fresh()->effectivePaymentStatus());
        $this->assertDatabaseHas('card_to_card_submissions', [
            'id' => $submissionId,
            'status' => 'rejected',
            'active_payment_link_id' => null,
        ]);
    }

    public function test_pending_card_to_card_review_blocks_zibal_start_and_active_zibal_blocks_card_to_card_submission(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        $this->submitCardToCard();

        $this->postJson('/api/v1/payment-links/'.self::TOKEN.'/payments', [])
            ->assertStatus(409);

        $secondOrder = $this->createUnpaidOrder();
        $secondToken = 'CardToCardSecondToken123';
        $this->createActiveLink($secondOrder, $admin, $secondToken);
        Payment::query()->create([
            'order_id' => $secondOrder->id,
            'payment_link_id' => DB::table('payment_links')->where('order_id', $secondOrder->id)->value('id'),
            'active_order_id' => $secondOrder->id,
            'customer_id' => $secondOrder->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Redirected,
            'amount' => $secondOrder->total_amount,
            'currency' => 'IRT',
            'authority' => '12345678999',
            'version' => 1,
        ]);

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.$secondToken.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt.jpg'),
                'transfer_reference' => 'TX-12345680',
            ])->assertStatus(409);

        $this->assertSame(0, DB::table('card_to_card_submissions')->where('order_id', $secondOrder->id)->count());
    }

    public function test_paid_invoice_cannot_accept_a_new_card_to_card_submission(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $token = 'CardToCardThirdsToken123';
        $this->createActiveLink($order, $admin, $token);
        $linkId = (int) DB::table('payment_links')->where('order_id', $order->id)->value('id');

        Payment::query()->create([
            'order_id' => $order->id,
            'payment_link_id' => $linkId,
            'customer_id' => $order->customer_id,
            'provider' => 'zibal',
            'status' => PaymentStatus::Paid,
            'amount' => 25000,
            'currency' => 'IRT',
            'authority' => '12345678996',
            'ref_id' => 'ZIBAL-PAID-1',
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.$token.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt.jpg'),
                'transfer_reference' => 'TX-12345682',
            ])->assertStatus(409);

        $this->assertSame(0, DB::table('card_to_card_submissions')->where('order_id', $order->id)->count());
    }

    public function test_public_payment_link_does_not_expose_internal_customer_or_snappfood_classification(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $order->forceFill(['is_snappfood' => true])->save();
        $order->customer->forceFill(['customer_source' => 'snappfood'])->save();
        $this->createActiveLink($order, $admin);

        $response = $this->getJson('/api/v1/payment-links/'.self::TOKEN)->assertOk();
        $response->assertJsonMissingPath('data.is_snappfood')
            ->assertJsonMissingPath('data.customer_source')
            ->assertJsonMissingPath('data.order.is_snappfood')
            ->assertJsonMissingPath('data.order.customer_source')
            ->assertJsonMissingPath('data.customer.customer_source');

        $payload = json_encode($response->json(), JSON_THROW_ON_ERROR);
        $this->assertStringNotContainsString('customer_source', $payload);
        $this->assertStringNotContainsString('is_snappfood', $payload);
    }

    public function test_incomplete_bank_configuration_disables_card_to_card_without_leaking_partial_details(): void
    {
        [$order, $admin] = $this->createOrderAndAdmin();
        $this->createActiveLink($order, $admin);
        config(['services.card_to_card.card_number' => '']);

        $this->getJson('/api/v1/payment-links/'.self::TOKEN)
            ->assertOk()
            ->assertJsonPath('data.card_to_card.available', false)
            ->assertJsonPath('data.card_to_card.card_number', null);
    }

    public function test_admin_customer_invoice_history_uses_one_payment_query_for_multiple_orders(): void
    {
        [$firstOrder, $admin] = $this->createOrderAndAdmin();

        for ($index = 0; $index < 4; $index++) {
            $order = $this->createUnpaidOrder();
            $order->forceFill(['customer_id' => $firstOrder->customer_id])->save();
        }

        $paymentQueries = 0;
        DB::listen(static function (QueryExecuted $query) use (&$paymentQueries): void {
            $sql = strtolower(ltrim($query->sql));
            if (str_starts_with($sql, 'select') && str_contains($sql, 'payments')) {
                $paymentQueries++;
            }
        });

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers/'.$firstOrder->customer_id.'/orders')
            ->assertOk()
            ->assertJsonCount(5, 'data');

        $this->assertSame(
            1,
            $paymentQueries,
            'Customer invoice history must eager-load payment rows once instead of querying per invoice.'
        );
    }

    public function test_admin_customer_list_uses_one_grouped_financial_summary_query(): void
    {
        [, $admin] = $this->createOrderAndAdmin();

        for ($index = 0; $index < 4; $index++) {
            $this->createUnpaidOrder();
        }

        $paymentQueries = 0;
        DB::listen(static function (QueryExecuted $query) use (&$paymentQueries): void {
            $sql = strtolower(ltrim($query->sql));
            if (str_starts_with($sql, 'select') && str_contains($sql, 'payments')) {
                $paymentQueries++;
            }
        });

        $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/customers?per_page=10')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.financial_summary.currency', 'IRT');

        $this->assertSame(
            1,
            $paymentQueries,
            'Paginated customer financial summaries must be calculated with one grouped payment query.'
        );
    }

    private function submitCardToCard(): int
    {
        $response = $this->withHeaders(['Idempotency-Key' => (string) Str::uuid()])
            ->post('/api/v1/payment-links/'.self::TOKEN.'/card-to-card', [
                'receipt' => UploadedFile::fake()->image('receipt.jpg'),
                'transfer_reference' => 'TX-12345678',
            ])->assertCreated();

        return (int) $response->json('data.submission.id');
    }

    /**
     * @return array{0: Order, 1: User}
     */
    private function createOrderAndAdmin(): array
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();

        return [$order, $admin];
    }

    private function createUnpaidOrder(): Order
    {
        $customer = Customer::factory()->create();
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-C2C-'.$customer->id,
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
            'accepted_terms_hash' => hash('sha256', 'card-to-card-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    private function createActiveLink(Order $order, User $admin, string $token = self::TOKEN): void
    {
        DB::table('payment_links')->insert([
            'order_id' => $order->id,
            'active_order_id' => $order->id,
            'created_by_user_id' => $admin->id,
            'token_encrypted' => encrypt($token),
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
