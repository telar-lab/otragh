<?php

namespace App\Http\Resources;

use App\Models\MenuItemOption;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MenuItemOption */
class MenuItemOptionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'key' => $this->key,
            'selection_type' => $this->selection_type->value,
            'is_required' => $this->is_required,
            'min_selections' => $this->min_selections,
            'max_selections' => $this->max_selections,
            'sort_order' => $this->sort_order,
            'version' => $this->version,
            'values' => $this->when(
                $this->relationLoaded('values'),
                fn () => MenuItemOptionValueResource::collection($this->values)->resolve(),
            ),
        ];
    }
}
