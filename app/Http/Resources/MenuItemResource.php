<?php

namespace App\Http\Resources;

use App\Models\MenuItem;
use App\Support\Quantity;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MenuItem */
class MenuItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->menu_category_id,
            'category' => $this->when(
                $this->relationLoaded('category') && $this->category !== null,
                fn () => (new MenuCategoryResource($this->category))->resolve(),
            ),
            'name' => $this->name,
            'slug' => $this->slug,
            'description' => $this->description,
            'price' => $this->price,
            'unit' => $this->salesUnit()->value,
            'is_available' => $this->is_available,
            'is_featured' => $this->is_featured,
            'tracks_daily_stock' => $this->tracks_daily_stock,
            'is_sellable_today' => $this->isSellableToday(),
            'available_quantity' => $this->availableQuantityToday() === null
                ? null
                : Quantity::toApi($this->availableQuantityToday()),
            'sort_order' => $this->sort_order,
            'version' => $this->version,
            'archived_at' => $this->archived_at?->toIso8601String(),
            'media' => $this->when(
                $this->relationLoaded('media') && $this->media !== null,
                fn () => (new MediaResource($this->media))->resolve(),
            ),
            'option_groups' => $this->when(
                $this->relationLoaded('options'),
                fn () => MenuItemOptionResource::collection($this->options)->resolve(),
            ),
            'today_inventory' => $this->when(
                $this->relationLoaded('todayInventory') && $this->todayInventory !== null,
                fn () => (new DailyInventoryResource($this->todayInventory))->resolve(),
            ),
        ];
    }
}
