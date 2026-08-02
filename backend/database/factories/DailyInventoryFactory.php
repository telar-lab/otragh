<?php

namespace Database\Factories;

use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Support\BusinessDate;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<DailyInventory> */
class DailyInventoryFactory extends Factory
{
    protected $model = DailyInventory::class;

    public function definition(): array
    {
        return [
            'menu_item_id' => MenuItem::factory()->tracksStock(),
            'business_date' => BusinessDate::today(),
            'opening_quantity' => 20,
            'reserved_quantity' => 0,
            'sold_quantity' => 0,
            'version' => 1,
        ];
    }
}
