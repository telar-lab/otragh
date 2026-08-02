<?php

namespace Database\Factories;

use App\Models\Customer;
use App\Models\CustomerAddress;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CustomerAddress>
 */
class CustomerAddressFactory extends Factory
{
    protected $model = CustomerAddress::class;

    public function definition(): array
    {
        return [
            'customer_id' => Customer::factory(),
            'label' => 'منزل',
            'recipient_name' => fake()->name(),
            'recipient_phone' => '09'.fake()->numerify('#########'),
            'address_line' => fake()->address(),
            'postal_code' => null,
            'latitude' => null,
            'longitude' => null,
            'is_default' => false,
            'version' => 1,
        ];
    }

    public function default(): static
    {
        return $this->state(fn (): array => ['is_default' => true]);
    }
}
