<?php

namespace App\Services\Catalog;

use Illuminate\Support\Facades\Cache;

final class CatalogCache
{
    public const TTL_SECONDS = 60;

    public function remember(string $key, callable $callback): mixed
    {
        return Cache::remember($this->prefixed($key), self::TTL_SECONDS, $callback);
    }

    public function flush(): void
    {
        foreach ([
            'storefront',
            'storefront.categories',
            'storefront.categories,featured',
            'storefront.featured',
            'store.status',
            'menu.categories.active',
            'menu.categories.all',
            'admin.settings',
        ] as $key) {
            Cache::forget($this->prefixed($key));
        }

        // Item list caches are query-shaped; flush a known marker used by controllers.
        Cache::increment($this->prefixed('menu.items.epoch'));
    }

    public function itemsEpoch(): int
    {
        $epoch = Cache::get($this->prefixed('menu.items.epoch'));

        if ($epoch === null) {
            Cache::forever($this->prefixed('menu.items.epoch'), 1);

            return 1;
        }

        return (int) $epoch;
    }

    private function prefixed(string $key): string
    {
        return 'otragh.catalog.'.$key;
    }
}
