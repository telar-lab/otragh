<?php

namespace App\Http\Requests\Admin;

use App\Enums\SalesUnit;
use App\Http\Requests\Concerns\ResolvesSalesUnitInput;
use App\Models\MenuItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMenuItemRequest extends FormRequest
{
    use ResolvesSalesUnitInput;

    public function authorize(): bool
    {
        return $this->user()?->can('update', $this->route('item')) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->prepareSalesUnitInput();
    }

    public function rules(): array
    {
        /** @var MenuItem $item */
        $item = $this->route('item');

        return [
            'version' => ['required', 'integer', 'min:1'],
            'name' => ['sometimes', 'string', 'max:160'],
            'slug' => [
                'sometimes',
                'string',
                'max:96',
                'alpha_dash',
                Rule::unique('menu_items', 'slug')->ignore($item->id),
            ],
            'category_id' => ['sometimes', 'integer', Rule::exists('menu_categories', 'id')->whereNull('archived_at')],
            'price' => ['sometimes', 'integer', 'min:0'],
            'unit' => ['sometimes', Rule::enum(SalesUnit::class)],
            'sales_unit' => ['sometimes', Rule::enum(SalesUnit::class)],
            'description' => ['nullable', 'string', 'max:5000'],
            'is_available' => ['sometimes', 'boolean'],
            'is_featured' => ['sometimes', 'boolean'],
            'tracks_daily_stock' => ['sometimes', 'boolean'],
            'daily_stock' => ['nullable', 'numeric', 'min:0'],
            'inventory_version' => ['nullable', 'integer', 'min:1'],
            'media_id' => ['nullable', 'integer', 'exists:media,id'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:100000'],
            'option_groups' => ['nullable', 'array'],
            'option_groups.*.name' => ['required_with:option_groups', 'string', 'max:120'],
            'option_groups.*.key' => ['nullable', 'string', 'max:64', 'alpha_dash'],
            'option_groups.*.selection_type' => ['nullable', Rule::in(['single', 'multiple'])],
            'option_groups.*.is_required' => ['nullable', 'boolean'],
            'option_groups.*.min_selections' => ['nullable', 'integer', 'min:0'],
            'option_groups.*.max_selections' => ['nullable', 'integer', 'min:1'],
            'option_groups.*.sort_order' => ['nullable', 'integer', 'min:0'],
            'option_groups.*.values' => ['nullable', 'array'],
            'option_groups.*.values.*.name' => ['required_with:option_groups.*.values', 'string', 'max:120'],
            'option_groups.*.values.*.price_delta' => ['nullable', 'integer'],
            'option_groups.*.values.*.is_default' => ['nullable', 'boolean'],
            'option_groups.*.values.*.is_available' => ['nullable', 'boolean'],
            'option_groups.*.values.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function (): void {
            if (! $this->filled('daily_stock')) {
                return;
            }

            /** @var MenuItem $item */
            $item = $this->route('item');
            $this->salesUnitForMenuItem($item)->normalizeStock($this->input('daily_stock'));
        });
    }
}
