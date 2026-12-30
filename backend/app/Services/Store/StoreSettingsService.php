<?php

namespace App\Services\Store;

use App\Enums\DisplayMoneyUnit;
use App\Enums\ServiceAreaMode;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Catalog\CatalogCache;

final class StoreSettingsService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly CatalogCache $catalogCache,
    ) {}

    public function current(): StoreSetting
    {
        $settings = StoreSetting::query()->first();

        if ($settings === null) {
            $settings = StoreSetting::query()->create(self::defaults());
        }

        return $settings;
    }

    public function update(array $data, User $actor): StoreSetting
    {
        $settings = $this->current();
        $settings->assertVersion($data['version'] ?? null);
        $before = $settings->toArray();

        $settings->fill(collect($data)->except(['version'])->all());
        $settings->bumpVersion();
        $settings->save();

        $this->auditLogger->record(
            action: 'store_settings.updated',
            resourceType: 'store_settings',
            resourceId: (string) $settings->id,
            before: $before,
            after: $settings->toArray(),
            actor: $actor,
        );

        $this->catalogCache->flush();

        return $settings->fresh();
    }

    /** @return array<string, mixed> */
    public static function defaults(): array
    {
        return [
            'store_name' => 'مرغ بریان اتراق ساری',
            'phone' => '0911-740-0281',
            'address' => 'ساری - خیابان مهدیه - قبل از چهار راه',
            'working_hours' => 'همه‌روزه از ساعت 16 الی 24',
            'is_open' => true,
            'online_ordering_enabled' => true,
            'tax_enabled' => false,
            'tax_percent' => 0,
            'delivery_fee' => 35000,
            'packaging_prices' => ['none' => 0, 'simple' => 50000, 'special' => 150000],
            'free_delivery_enabled' => true,
            'free_delivery_minimum_subtotal' => 450000,
            'service_area_mode' => ServiceAreaMode::Unrestricted,
            'service_areas' => [],
            'display_money_unit' => DisplayMoneyUnit::Toman,
            'daily_capacity' => 50,
            'preorder_enabled' => true,
            'preorder_horizon_days' => 3,
            'customer_churn_days' => 90,
            'customer_churn_min_orders' => 3,
            'preorder_slots' => [
                '۱۷:۰۰ الی ۱۸:۳۰',
                '۱۸:۳۰ الی ۲۰:۰۰',
                '۲۰:۰۰ الی ۲۱:۳۰',
            ],
            'preorder_cutoffs' => null,
            'preorder_capacities' => null,
            'status_message' => null,
            'version' => 1,
        ];
    }
}
