<?php

namespace App\Http\Requests\Admin;

use App\Enums\SalesUnit;
use App\Http\Requests\Concerns\ResolvesSalesUnitInput;
use App\Models\MenuItem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMenuItemRequest extends FormRequest
{
    use ResolvesSalesUnitInput;

    public function authorize(): bool
    {
        return $this->user()?->can('create', MenuItem::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->prepareSalesUnitInput();
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['nullable', 'string', 'max:96', 'alpha_dash', Rule::unique('menu_items', 'slug')],
            'category_id' => ['required', 'integer', Rule::exists('menu_categories', 'id')->whereNull('archived_at')],
            'price' => ['required', 'integer', 'min:0'],
            'unit' => ['sometimes', Rule::enum(SalesUnit::class)],
            'sales_unit' => ['sometimes', Rule::enum(SalesUnit::class)],
            'description' => ['nullable', 'string', 'max:5000'],
            'is_available' => ['nullable', 'boolean'],
            'is_featured' => ['nullable', 'boolean'],
            'tracks_daily_stock' => ['nullable', 'boolean'],
            'daily_stock' => ['nullable', 'numeric', 'min:0'],
            'media_id' => ['nullable', 'integer', 'exists:media,id'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:100000'],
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
            $this->validateStockForUnit();
        });
    }
}
