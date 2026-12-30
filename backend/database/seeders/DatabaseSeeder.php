<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            AdminUserSeeder::class,
            StoreSettingsSeeder::class,
            CatalogSeeder::class,
            SalesChannelSeeder::class,
            CouponSeeder::class,
            LegalDocumentsSeeder::class,
            RbacSeeder::class,
        ]);

    }
}
