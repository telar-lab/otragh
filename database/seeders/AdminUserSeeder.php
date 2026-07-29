<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $username = env('OTRAGH_ADMIN_USERNAME', 'admin');
        $password = env('OTRAGH_ADMIN_PASSWORD');
        $phone = env('OTRAGH_ADMIN_PHONE', '09117400281');

        if ($password === null || $password === '') {
            if (app()->environment('production')) {
                throw new \RuntimeException('OTRAGH_ADMIN_PASSWORD must be set before seeding production.');
            }

            $password = 'change-me-now';
        }

        User::query()->updateOrCreate(
            ['username' => $username],
            [
                'role' => UserRole::Admin,
                'name' => env('OTRAGH_ADMIN_NAME', 'مدیریت اتراق'),
                'phone' => $phone,
                'phone_verified_at' => now('UTC'),
                'password' => Hash::make($password),
                'version' => 1,
            ],
        );
    }
}
