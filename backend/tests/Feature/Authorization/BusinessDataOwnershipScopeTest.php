<?php

namespace Tests\Feature\Authorization;

use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Models\Business;
use App\Models\Customer;
use App\Models\Order;
use App\Models\SalesChannel;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Str;
use Tests\TestCase;

class BusinessDataOwnershipScopeTest extends TestCase
{
    use DatabaseMigrations;

    public function test_customer_queries_are_explicitly_scoped_to_one_business(): void
    {
        $firstBusiness = $this->business('scope-customer-a');
        $secondBusiness = $this->business('scope-customer-b');

        $firstCustomer = Customer::factory()->create(['business_id' => $firstBusiness->id]);
        $secondCustomer = Customer::factory()->create(['business_id' => $secondBusiness->id]);
        $legacyCustomer = Customer::factory()->create(['business_id' => null]);

        $this->assertSame(
            [$firstCustomer->id],
            Customer::query()->forBusiness($firstBusiness->id)->pluck('id')->all(),
        );
        $this->assertSame(
            [$secondCustomer->id],
            Customer::query()->forBusiness($secondBusiness->id)->pluck('id')->all(),
        );
        $this->assertSame(
            [$legacyCustomer->id],
            Customer::query()->whereNull('business_id')->pluck('id')->all(),
        );
    }

    public function test_order_queries_require_matching_order_and_customer_business_ownership(): void
    {
        $firstBusiness = $this->business('scope-order-a');
        $secondBusiness = $this->business('scope-order-b');
        $firstCustomer = Customer::factory()->create(['business_id' => $firstBusiness->id]);
        $secondCustomer = Customer::factory()->create(['business_id' => $secondBusiness->id]);
        $channel = SalesChannel::query()->firstOrCreate(
            ['code' => 'pos'],
            ['name' => 'POS', 'is_active' => true],
        );

        $validOrder = $this->order($firstBusiness, $firstCustomer, $channel);
        $crossBusinessCustomerOrder = $this->order($firstBusiness, $secondCustomer, $channel);
        $legacyOrder = $this->order(null, $firstCustomer, $channel);

        $this->assertSame(
            [$validOrder->id],
            Order::query()->forBusiness($firstBusiness->id)->pluck('id')->all(),
        );
        $this->assertSame(
            [],
            Order::query()->forBusiness($secondBusiness->id)->pluck('id')->all(),
        );
        $this->assertDatabaseHas('orders', ['id' => $crossBusinessCustomerOrder->id]);
        $this->assertDatabaseHas('orders', ['id' => $legacyOrder->id]);
    }

    private function business(string $code): Business
    {
        return Business::query()->create([
            'name' => $code,
            'code' => $code.'-'.Str::lower(Str::random(5)),
            'status' => 'active',
        ]);
    }

    private function order(?Business $business, Customer $customer, SalesChannel $channel): Order
    {
        return Order::query()->create([
            'business_id' => $business?->id,
            'order_number' => 'SCOPE-'.Str::upper(Str::random(10)),
            'customer_id' => $customer->id,
            'sales_channel_id' => $channel->id,
            'status' => OrderStatus::Confirmed,
            'order_type' => OrderType::Immediate,
            'payment_method' => PaymentMethod::Cash,
            'subtotal' => 1000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 1000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'business-scope-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }
}
