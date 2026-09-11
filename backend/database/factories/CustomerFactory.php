<?php

namespace Database\Factories;

use App\Models\Customer;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Customer> */
class CustomerFactory extends Factory
{
    protected $model = Customer::class;

    public function definition(): array
    {
        $code = (string) fake()->unique()->numberBetween(1001, 999999);

        return [
            'user_id' => null,
            'normalized_phone' => '09'.fake()->unique()->numerify('#########'),
            'membership_code' => $code,
            'customer_code' => $code,
            'customer_code_is_manual' => false,
            'name' => fake()->name(),
            'birth_date' => null,
            'gender' => null,
            'created_by_admin' => false,
            'claimed_at' => null,
            'total_orders' => 0,
            'total_spent' => 0,
            'version' => 1,
        ];
    }

    public function claimed(?User $user = null): static
    {
        return $this->state(function (array $attributes) use ($user): array {
            $phone = $attributes['normalized_phone'] ?? ('09'.$this->faker->numerify('#########'));
            $user ??= User::factory()->customer()->create([
                'phone' => $phone,
            ]);

            return [
                'user_id' => $user->id,
                'normalized_phone' => $phone,
                'name' => $user->name,
                'claimed_at' => now(),
            ];
        });
    }

    public function adminCreated(): static
    {
        return $this->state(fn (): array => [
            'created_by_admin' => true,
            'claimed_at' => null,
            'user_id' => null,
        ]);
    }
}
