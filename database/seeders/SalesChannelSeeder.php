<?php

namespace Database\Seeders;

use App\Models\SalesChannel;
use Illuminate\Database\Seeder;

class SalesChannelSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['code' => 'storefront', 'name' => 'Storefront'],
            ['code' => 'pos', 'name' => 'POS'],
        ] as $channel) {
            SalesChannel::query()->updateOrCreate(
                ['code' => $channel['code']],
                ['name' => $channel['name'], 'is_active' => true],
            );
        }
    }
}
