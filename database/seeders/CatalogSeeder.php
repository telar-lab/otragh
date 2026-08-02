<?php

namespace Database\Seeders;

use App\Enums\OptionSelectionType;
use App\Models\MenuCategory;
use App\Models\MenuItem;
use App\Models\MenuItemOption;
use App\Models\MenuItemOptionValue;
use Illuminate\Database\Seeder;

class CatalogSeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['slug' => 'roasted', 'name' => 'برشته و زغالی (بریونی)', 'sort_order' => 1],
            ['slug' => 'crispy', 'name' => 'سوخاری و کرانچی', 'sort_order' => 2],
            ['slug' => 'combos', 'name' => 'پکیج‌های اقتصادی', 'sort_order' => 3],
            ['slug' => 'sides', 'name' => 'پیش‌غذا و دورچین', 'sort_order' => 4],
            ['slug' => 'drinks', 'name' => 'نوشیدنی‌ها', 'sort_order' => 5],
        ];

        $categoryIds = [];
        foreach ($categories as $category) {
            $model = MenuCategory::query()->updateOrCreate(
                ['slug' => $category['slug']],
                [
                    'name' => $category['name'],
                    'sort_order' => $category['sort_order'],
                    'is_active' => true,
                    'version' => 1,
                    'archived_at' => null,
                ],
            );
            $categoryIds[$category['slug']] = $model->id;
        }

        $items = [
            ['slug' => 'm1', 'name' => 'بریونی ویژه زغالی (۶ عدد)', 'price' => 185000, 'category' => 'roasted', 'description' => 'کتف و بال مرغ طعم‌دار شده با سس مخصوص، برشته شده روی زغال داغ به همراه دورچین خیارشور، گوجه و پیاز و جعفری', 'with_options' => true],
            ['slug' => 'm2', 'name' => 'مرغ کنجدی بریان کامل', 'price' => 340000, 'category' => 'roasted', 'description' => 'یک عدد مرغ کامل مغزپخت و برشته شده با روکش کنجد طلایی و طعم لیمویی کاراملی', 'with_options' => true],
            ['slug' => 'm3', 'name' => 'فیله سوخاری اسپایسی (۴ تکه)', 'price' => 210000, 'category' => 'crispy', 'description' => 'فیله مرغ ترد و کرانچی تند، تهیه شده با مرغ تازه و ادویه‌جات ویژه، به همراه سیب‌زمینی و سس سیر', 'with_options' => false],
            ['slug' => 'm4', 'name' => 'رون مرغ سوخاری نرمال (۳ تکه)', 'price' => 235000, 'category' => 'crispy', 'description' => 'ران مرغ سوخاری طلایی ترد و آبدار به همراه سالاد کلم و نان مکدونالدی', 'with_options' => false],
            ['slug' => 'm5', 'name' => 'پکیج اقتصادی بریونی دو نفره', 'price' => 320000, 'category' => 'combos', 'description' => '۱۰ عدد کتف و بال بریونی زغالی + سیب زمینی سرخ کرده خانواده + ۲ عدد نوشابه قوطی', 'with_options' => false],
            ['slug' => 'm6', 'name' => 'سیب‌زمینی سرخ‌کرده ویژه با ادویه بریونی', 'price' => 85000, 'category' => 'sides', 'description' => 'سیب‌زمینی خلالی ضخیم و ترد، طعم‌دار شده با ترکیب ادویه‌جات مخصوص بریونی', 'with_options' => false],
            ['slug' => 'm7', 'name' => 'قارچ سوخاری کرانچی', 'price' => 95000, 'category' => 'sides', 'description' => 'قارچ‌های تازه دکمه‌ای سوخاری شده با روکش پانکو و سس تارتار', 'with_options' => false],
            ['slug' => 'm8', 'name' => 'سالاد کلم مخصوص (کالاسلو)', 'price' => 45000, 'category' => 'sides', 'description' => 'ترکیب کلم سفید و بنفش تازه، هویج رنده شده و سس مایونز شیرین مخصوص', 'with_options' => false],
            ['slug' => 'm9', 'name' => 'نوشابه قوطی (کوکا کولا / فانتا)', 'price' => 25000, 'category' => 'drinks', 'description' => '۳۳۰ میلی‌لیتر، خنک و تگری', 'with_options' => false],
            ['slug' => 'm10', 'name' => 'دوغ محلی سنتی غلیظ', 'price' => 30000, 'category' => 'drinks', 'description' => 'دوغ نعنایی خنک و محلی با کیفیت عالی', 'with_options' => false],
        ];

        foreach ($items as $index => $item) {
            $model = MenuItem::query()->updateOrCreate(
                ['slug' => $item['slug']],
                [
                    'menu_category_id' => $categoryIds[$item['category']],
                    'name' => $item['name'],
                    'description' => $item['description'],
                    'price' => $item['price'],
                    'is_available' => true,
                    'is_featured' => $index < 3,
                    'tracks_daily_stock' => false,
                    'sort_order' => $index + 1,
                    'version' => 1,
                    'archived_at' => null,
                ],
            );

            if ($item['with_options'] && $model->options()->count() === 0) {
                $this->seedRoastingOptions($model);
                $this->seedAddonOptions($model);
            }
        }
    }

    private function seedRoastingOptions(MenuItem $item): void
    {
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'درجه برشتگی',
            'key' => 'roasting_level',
            'selection_type' => OptionSelectionType::Single,
            'is_required' => true,
            'min_selections' => 1,
            'max_selections' => 1,
            'sort_order' => 1,
            'version' => 1,
        ]);

        foreach ([
            ['name' => 'معمولی', 'is_default' => true],
            ['name' => 'بسیار برشته و ترد', 'is_default' => false],
            ['name' => 'آبدار و مغزپخت', 'is_default' => false],
        ] as $index => $value) {
            MenuItemOptionValue::query()->create([
                'menu_item_option_id' => $option->id,
                'name' => $value['name'],
                'price_delta' => 0,
                'is_default' => $value['is_default'],
                'is_available' => true,
                'sort_order' => $index + 1,
            ]);
        }
    }

    private function seedAddonOptions(MenuItem $item): void
    {
        $option = MenuItemOption::query()->create([
            'menu_item_id' => $item->id,
            'name' => 'افزودنی‌ها',
            'key' => 'addons',
            'selection_type' => OptionSelectionType::Multiple,
            'is_required' => false,
            'min_selections' => 0,
            'max_selections' => 4,
            'sort_order' => 2,
            'version' => 1,
        ]);

        foreach ([
            'سس سیر دست‌ساز اضافه',
            'نان اضافه داغ',
            'کنجد اضافه',
            'سیب‌زمینی برشته اضافه',
        ] as $index => $name) {
            MenuItemOptionValue::query()->create([
                'menu_item_option_id' => $option->id,
                'name' => $name,
                'price_delta' => 0,
                'is_default' => false,
                'is_available' => true,
                'sort_order' => $index + 1,
            ]);
        }
    }
}
