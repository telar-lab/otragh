<?php

namespace Tests\Feature\Auth;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use App\Models\User;
use App\Services\Customer\AdminCustomerService;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Tests\ApiTestCase;

class CustomerAccountParityTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
    }

    public function test_self_registered_and_admin_created_customers_have_the_same_account_behavior(): void
    {
        $self = $this->registerCustomer('09121110001', 'Self Registered', 'Sari self address');
        $adminCreated = $this->adminCreateThenClaim('09121110002', 'Admin Created', 'Sari admin address');

        $this->assertAccountShape($self, createdByAdmin: false, expectedAddress: 'Sari self address');
        $this->assertAccountShape($adminCreated, createdByAdmin: true, expectedAddress: 'Sari admin address');
    }

    public function test_pos_orders_on_admin_created_customer_appear_after_storefront_login(): void
    {
        $admin = User::factory()->admin()->create();
        $customer = app(AdminCustomerService::class)->create([
            'name' => 'POS Guest',
            'phone' => '09121110003',
        ], $admin);

        $order = $this->createPosOrder($customer);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => '09121110003',
            'purpose' => 'login',
        ]);
        $login->assertOk();
        $challengeId = $login->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ]);
        $verify->assertOk();

        $customer->refresh();
        $this->assertTrue($customer->isClaimed());
        $this->assertSame(1, Customer::query()->where('normalized_phone', '09121110003')->count());
        $this->assertSame($customer->id, $order->fresh()->customer_id);
        $this->assertSame(1, Order::query()->where('customer_id', $customer->id)->count());
        $this->assertNotNull($customer->user);
        $this->assertTrue($customer->user->isCustomer());
    }

    public function test_customer_session_switch_isolates_orders_and_payment_status_between_accounts(): void
    {
        $customerA = Customer::factory()->claimed()->create([
            'normalized_phone' => '09121110010',
        ]);
        $customerB = Customer::factory()->claimed()->create([
            'normalized_phone' => '09121110011',
        ]);
        $orderA = $this->createOnlineOrder($customerA);
        $orderB = $this->createOnlineOrder($customerB);

        $this->loginCustomerWithOtp($customerA->normalized_phone);

        $this->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $orderA->id);
        $this->getJson("/api/v1/orders/{$orderA->id}/payment-status")
            ->assertOk()
            ->assertJsonPath('data.order_id', $orderA->id);
        $this->getJson("/api/v1/orders/{$orderB->id}")->assertForbidden();
        $this->getJson("/api/v1/orders/{$orderB->id}/payment-status")->assertForbidden();

        $this->postJson('/api/v1/auth/logout')
            ->assertOk()
            ->assertJsonPath('data.logged_out', true);
        Auth::forgetGuards();
        $this->getJson('/api/v1/me')->assertUnauthorized();

        // Re-authenticate in the same browser session as customer B.
        $this->loginCustomerWithOtp($customerB->normalized_phone);

        $this->getJson('/api/v1/orders')
            ->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $orderB->id);
        $this->getJson("/api/v1/orders/{$orderB->id}/payment-status")
            ->assertOk()
            ->assertJsonPath('data.order_id', $orderB->id);
        $this->getJson("/api/v1/orders/{$orderA->id}")->assertForbidden();
        $this->getJson("/api/v1/orders/{$orderA->id}/payment-status")->assertForbidden();
    }

    /**
     * @return array{customer_id: int, user_id: int, phone: string, name: string, expected_order_id: int|null}
     */
    private function registerCustomer(string $phone, string $name, string $address): array
    {
        $request = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $phone,
            'purpose' => 'register',
        ]);
        $request->assertOk();
        $challengeId = $request->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
            'name' => $name,
            'address' => $address,
        ]);
        $verify->assertOk()->assertJsonPath('data.role', 'customer');

        return [
            'customer_id' => (int) $verify->json('data.customer.id'),
            'user_id' => (int) $verify->json('data.user.id'),
            'phone' => $phone,
            'name' => $name,
            'expected_order_id' => null,
        ];
    }

    /**
     * @return array{customer_id: int, user_id: int, phone: string, name: string, expected_order_id: int|null}
     */
    private function adminCreateThenClaim(string $phone, string $name, string $address): array
    {
        $admin = User::factory()->admin()->create();
        $customer = app(AdminCustomerService::class)->create([
            'name' => $name,
            'phone' => $phone,
            'address' => [
                'label' => 'منزل',
                'recipient_name' => $name,
                'recipient_phone' => $phone,
                'address_line' => $address,
            ],
        ], $admin);
        $this->assertFalse($customer->isClaimed());

        $order = $this->createPosOrder($customer);

        $login = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $phone,
            'purpose' => 'login',
        ]);
        $login->assertOk();
        $challengeId = $login->json('data.challenge_id');

        $verify = $this->withHeaders($this->sessionHeaders())->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ]);
        $verify->assertOk()->assertJsonPath('data.role', 'customer');

        return [
            'customer_id' => $customer->id,
            'user_id' => (int) $verify->json('data.user.id'),
            'phone' => $phone,
            'name' => $name,
            'expected_order_id' => $order->id,
        ];
    }

    private function createOnlineOrder(Customer $customer): Order
    {
        $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();

        return Order::query()->create([
            'order_number' => 'T-ISO-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Pending,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Online,
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'customer-isolation-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }

    private function loginCustomerWithOtp(string $phone): void
    {
        Auth::shouldUse('web');
        $headers = $this->freshSessionHeaders();
        $request = $this->withHeaders($headers)->postJson('/api/v1/auth/customer/otp/request', [
            'phone' => $phone,
            'purpose' => 'login',
        ]);
        $request->assertOk();

        $challengeId = (string) $request->json('data.challenge_id');
        $this->withHeaders($headers)->postJson('/api/v1/auth/customer/otp/verify', [
            'challenge_id' => $challengeId,
            'code' => $this->otpCodeFor($challengeId),
        ])->assertOk()->assertJsonPath('data.role', 'customer');
    }

    /** @return array<string, string> */
    private function freshSessionHeaders(): array
    {
        $response = $this->get('/sanctum/csrf-cookie');
        $cookie = collect($response->headers->getCookies())
            ->first(fn ($cookie) => $cookie->getName() === 'XSRF-TOKEN');

        return $cookie === null
            ? []
            : ['X-XSRF-TOKEN' => urldecode($cookie->getValue())];
    }

    private function createPosOrder(Customer $customer): Order
    {
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();

        return Order::query()->create([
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
    }

    /**
     * @param  array{customer_id: int, user_id: int, phone: string, name: string, expected_order_id: int|null}  $account
     */
    private function assertAccountShape(array $account, bool $createdByAdmin, string $expectedAddress): void
    {
        $this->actingAs(User::query()->findOrFail($account['user_id']));

        $me = $this->getJson('/api/v1/me');
        $me->assertOk()
            ->assertJsonPath('data.role', 'customer')
            ->assertJsonPath('data.customer.id', $account['customer_id'])
            ->assertJsonPath('data.customer.phone', $account['phone'])
            ->assertJsonPath('data.user.phone', $account['phone']);
        $this->assertNotEmpty($me->json('data.customer.created_at'));

        $profile = $this->getJson('/api/v1/customer/profile');
        $profile->assertOk()
            ->assertJsonPath('data.id', $account['customer_id'])
            ->assertJsonPath('data.name', $account['name'])
            ->assertJsonPath('data.phone', $account['phone'])
            ->assertJsonPath('data.created_by_admin', $createdByAdmin);
        $this->assertNotEmpty($profile->json('data.created_at'));
        $this->assertNotEmpty($profile->json('data.claimed_at'));
        $this->assertNotEmpty($profile->json('data.membership_code'));
        $this->assertNotEmpty($profile->json('data.customer_code'));

        $addresses = $this->getJson('/api/v1/customer/addresses');
        $addresses->assertOk();
        $this->assertSame($expectedAddress, $addresses->json('data.0.address_line'));

        $orders = $this->getJson('/api/v1/orders');
        $orders->assertOk();
        if ($account['expected_order_id'] !== null) {
            $orders->assertJsonPath('meta.total', 1)
                ->assertJsonPath('data.0.id', $account['expected_order_id']);
        }

        $this->assertSame(1, Customer::query()->where('normalized_phone', $account['phone'])->count());
        $customer = Customer::query()->findOrFail($account['customer_id']);
        $this->assertTrue($customer->isClaimed());
        $this->assertSame($account['user_id'], $customer->user_id);
    }
}
