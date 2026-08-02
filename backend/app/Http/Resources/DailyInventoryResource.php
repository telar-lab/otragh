<?php

namespace App\Http\Resources;

use App\Models\DailyInventory;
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
            'opening_quantity' => $this->opening_quantity,
            'reserved_quantity' => $this->reserved_quantity,
            'sold_quantity' => $this->sold_quantity,
            'available_quantity' => $this->availableQuantity(),
            'version' => $this->version,
            'menu_item' => MenuItemResource::make($this->whenLoaded('item')),
        ];
    }
}
