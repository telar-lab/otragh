<?php

namespace App\Http\Resources;

use App\Models\MenuItemOptionValue;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MenuItemOptionValue */
class MenuItemOptionValueResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'price_delta' => $this->price_delta,
            'is_default' => $this->is_default,
            'is_available' => $this->is_available,
            'sort_order' => $this->sort_order,
        ];
    }
}
