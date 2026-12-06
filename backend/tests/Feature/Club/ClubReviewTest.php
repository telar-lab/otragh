<?php

namespace Tests\Feature\Club;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\ClubReviewRequest;
use App\Models\ClubSetting;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Services\Club\ClubReviewService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class ClubReviewTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        ClubSetting::current()->forceFill([
            'is_enabled' => true,
            'review_request_enabled' => true,
            'google_review_url' => 'https://maps.google.com/?cid=123',
            'google_min_stars_for_redirect' => 4,
        ])->save();
    }

    private function completedOrder(): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $customer = Customer::factory()->claimed()->create();

        /** @var Order $order */
        $order = Order::query()->create([
            'order_number' => 'V-'.Str::upper(Str::random(8)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Completed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 300000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 300000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);

        return $order;
    }

    public function test_scheduling_is_idempotent_per_order(): void
    {
        $order = $this->completedOrder();
        $service = app(ClubReviewService::class);

        $first = $service->scheduleForOrder($order);
        $second = $service->scheduleForOrder($order);

        $this->assertNotNull($first);
        $this->assertSame($first->id, $second?->id);
        $this->assertSame(1, ClubReviewRequest::query()->count());
    }

    public function test_low_rating_still_receives_google_link(): void
    {
        $request = app(ClubReviewService::class)->scheduleForOrder($this->completedOrder());
        $this->assertNotNull($request);

        $response = $this->postJson('/api/v1/club/reviews/'.$request->token, [
            'rating' => 2,
            'comment' => 'سفارش دیر رسید',
        ]);

        // Anti-gating: the Google link is returned regardless of the rating.
        $response->assertOk()
            ->assertJsonPath('data.redirect_recommended', false)
            ->assertJsonPath('data.google_review_url', 'https://maps.google.com/?cid=123');

        $this->assertSame('answered', $request->fresh()?->status);
        $this->assertSame(2, $request->fresh()?->rating);
    }

    public function test_high_rating_recommends_google_redirect(): void
    {
        $request = app(ClubReviewService::class)->scheduleForOrder($this->completedOrder());
        $this->assertNotNull($request);

        $this->postJson('/api/v1/club/reviews/'.$request->token, ['rating' => 5])
            ->assertOk()
            ->assertJsonPath('data.redirect_recommended', true);

        $this->postJson('/api/v1/club/reviews/'.$request->token.'/google-redirect')
            ->assertOk();
        $this->assertNotNull($request->fresh()?->redirected_to_google_at);
    }

    public function test_review_cannot_be_answered_twice(): void
    {
        $request = app(ClubReviewService::class)->scheduleForOrder($this->completedOrder());
        $this->assertNotNull($request);

        $this->postJson('/api/v1/club/reviews/'.$request->token, ['rating' => 5])->assertOk();
        $this->postJson('/api/v1/club/reviews/'.$request->token, ['rating' => 1])->assertUnprocessable();
    }

    public function test_unknown_token_and_disabled_club_return_404(): void
    {
        $this->getJson('/api/v1/club/reviews/'.Str::random(24))->assertNotFound();

        $request = app(ClubReviewService::class)->scheduleForOrder($this->completedOrder());
        $this->assertNotNull($request);

        ClubSetting::current()->forceFill(['is_enabled' => false])->save();
        $this->getJson('/api/v1/club/reviews/'.$request->token)->assertNotFound();
    }
}
