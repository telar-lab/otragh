<?php

namespace Database\Factories;

use App\Models\MenuCategory;
use App\Models\MenuItem;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<MenuItem> */
class MenuItemFactory extends Factory
{
    protected $model = MenuItem::class;

    public function definition(): array
    {
        $name = fake()->unique()->words(3, true);

        return [
            'menu_category_id' => MenuCategory::factory(),
            'media_id' => null,
            'name' => $name,
            'slug' => Str::slug($name).'-'.fake()->unique()->numerify('###'),
            'description' => fake()->sentence(),
            'price' => fake()->numberBetween(10000, 400000),
            'unit' => 'portion',
            'is_available' => true,
            'is_featured' => false,
            'tracks_daily_stock' => false,
            'sort_order' => fake()->numberBetween(0, 100),
            'version' => 1,
            'archived_at' => null,
        ];
    }

    public function tracksStock(): static
    {
        return $this->state(fn (): array => [
            'tracks_daily_stock' => true,
        ]);
    }
}
