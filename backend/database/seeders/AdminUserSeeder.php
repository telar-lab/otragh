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
        // env() returns null once config is cached (deploy runs config:cache),
        // so read through config/otragh.php instead of env() directly.
        // config()'s default only applies when the key is absent, not when
        // it's present-but-null, so use ?? for keys config/otragh.php leaves
        // unset by default (phone).
        $username = config('otragh.admin.username', 'admin');
        $password = config('otragh.admin.password');
        $phone = config('otragh.admin.phone') ?? '09117400281';
        $name = config('otragh.admin.name', 'مدیریت اتراق');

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
                'name' => $name,
                'phone' => $phone,
                'phone_verified_at' => now('UTC'),
                'password' => Hash::make($password),
                'version' => 1,
            ],
        );
    }
}
