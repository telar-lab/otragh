<?php

namespace Database\Seeders;

use App\Models\StoreSetting;
use App\Services\Store\StoreSettingsService;
use Illuminate\Database\Seeder;

class StoreSettingsSeeder extends Seeder
{
    public function run(): void
    {
        if (StoreSetting::query()->exists()) {
            return;
        }

        StoreSetting::query()->create(StoreSettingsService::defaults());
    }
}
