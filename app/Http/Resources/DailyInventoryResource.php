<?php

namespace App\Http\Resources;

use App\Models\DailyInventory;
use App\Support\Quantity;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DailyInventory */
class DailyInventoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'menu_item_id' => $this->menu_item_id,
            'business_date' => $this->business_date?->format('Y-m-d'),
            'opening_quantity' => Quantity::toApi($this->opening_quantity),
            'reserved_quantity' => Quantity::toApi($this->reserved_quantity),
            'sold_quantity' => Quantity::toApi($this->sold_quantity),
            'available_quantity' => Quantity::toApi($this->availableQuantity()),
            'version' => $this->version,
            'menu_item' => MenuItemResource::make($this->whenLoaded('item')),
        ];
    }
}
