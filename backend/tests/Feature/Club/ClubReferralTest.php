<?php

namespace Tests\Feature\Club;

use App\Enums\ClubVoucherStatus;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\ClubReferral;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Club\ClubReferralService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class ClubReferralTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        ClubSetting::current()->forceFill(['is_enabled' => true])->save();
    }

    private function completedOrderFor(Customer $customer, int $subtotal = 500000): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        /** @var Order $order */
        $order = Order::query()->create([
            'order_number' => 'R-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Completed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => $subtotal,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => $subtotal,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        return $order;
    }

    private function pendingReferral(): ClubReferral
    {
        $referrer = Customer::factory()->claimed()->create();
        $referee = Customer::factory()->claimed()->create();

        /** @var ClubReferral $referral */
        $referral = ClubReferral::query()->create([
            'referrer_customer_id' => $referrer->id,
            'referee_customer_id' => $referee->id,
            'referee_phone_hash' => hash('sha256', $referee->normalized_phone),
            'status' => 'pending',
        ]);

        return $referral;
    }

    public function test_completed_first_order_rewards_both_sides_once(): void
    {
        $referral = $this->pendingReferral();
        $referee = Customer::query()->findOrFail($referral->referee_customer_id);
        $order = $this->completedOrderFor($referee);

        $service = app(ClubReferralService::class);
        $rewarded = $service->qualifyForOrder($order);

        $this->assertNotNull($rewarded);
        $this->assertSame('rewarded', $rewarded->status->value);
        $this->assertSame(2, ClubVoucher::query()->where('source', 'referral')->count());
        $this->assertSame(1, ClubVoucher::query()->where('customer_id', $referral->referrer_customer_id)->count());
        $this->assertSame(1, ClubVoucher::query()->where('customer_id', $referral->referee_customer_id)->count());

        // Calling again (or with another order) must not issue more vouchers.
        $service->qualifyForOrder($order);
        $this->assertSame(2, ClubVoucher::query()->where('source', 'referral')->count());
        $this->assertSame(ClubVoucherStatus::Issued, ClubVoucher::query()->where('source', 'referral')->firstOrFail()->status);
    }

    public function test_order_below_referral_minimum_does_not_qualify(): void
    {
        $referral = $this->pendingReferral();
        $referee = Customer::query()->findOrFail($referral->referee_customer_id);
        $order = $this->completedOrderFor($referee, 50000);

        $result = app(ClubReferralService::class)->qualifyForOrder($order);

        $this->assertNull($result);
        $this->assertSame(0, ClubVoucher::query()->where('source', 'referral')->count());
        $this->assertSame('pending', $referral->fresh()?->status->value);
    }

    public function test_admin_can_list_qualify_and_reject_referrals(): void
    {
        $admin = User::factory()->admin()->create();
        $first = $this->pendingReferral();
        $second = $this->pendingReferral();

        $this->actingAs($admin);

        $this->withHeaders($this->sessionHeaders())
            ->getJson('/api/v1/admin/club/referrals')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->withHeaders($this->sessionHeaders())
            ->postJson("/api/v1/admin/club/referrals/{$first->id}/qualify")
            ->assertOk()
            ->assertJsonPath('data.status', 'rewarded');

        $this->withHeaders($this->sessionHeaders())
            ->postJson("/api/v1/admin/club/referrals/{$second->id}/reject", ['reason' => 'same device'])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');

        // A rewarded referral cannot be rejected.
        $this->withHeaders($this->sessionHeaders())
            ->postJson("/api/v1/admin/club/referrals/{$first->id}/reject", ['reason' => 'late'])
            ->assertUnprocessable();
    }
}
