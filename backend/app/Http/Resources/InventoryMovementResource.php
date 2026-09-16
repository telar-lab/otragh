<?php

namespace App\Http\Resources;

use App\Models\InventoryMovement;
use App\Support\Quantity;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin InventoryMovement */
class InventoryMovementResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'menu_item_id' => $this->menu_item_id,
            'daily_inventory_id' => $this->daily_inventory_id,
            'type' => $this->type->value,
            'quantity_delta' => Quantity::toApi($this->quantity_delta),
            'reason' => $this->reason,
            'actor_user_id' => $this->actor_user_id,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
