<?php

namespace Database\Factories;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/** @extends Factory<User> */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'role' => UserRole::Customer,
            'username' => null,
            'name' => fake()->name(),
            'email' => null,
            'phone' => '09'.fake()->numerify('#########'),
            'phone_verified_at' => now(),
            'password' => null,
            'version' => 1,
            'remember_token' => Str::random(10),
        ];
    }

    public function admin(): static
    {
        return $this->state(fn (): array => [
            'role' => UserRole::Admin,
            'username' => fake()->unique()->userName(),
            'password' => static::$password ??= Hash::make('password'),
            'phone' => '09'.fake()->numerify('#########'),
            'phone_verified_at' => now(),
        ]);
    }

    public function customer(): static
    {
        return $this->state(fn (): array => [
            'role' => UserRole::Customer,
            'username' => null,
            'password' => null,
        ]);
    }
}
