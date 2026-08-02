<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $menu_item_option_id
 * @property string $name
 * @property int $price_delta
 * @property bool $is_default
 * @property bool $is_available
 * @property int $sort_order
 * @property-read MenuItemOption|null $option
 */
class MenuItemOptionValue extends Model
{
    use HasFactory;

    protected $fillable = [
        'menu_item_option_id',
        'name',
        'price_delta',
        'is_default',
        'is_available',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'price_delta' => 'integer',
            'is_default' => 'boolean',
            'is_available' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    /** @return BelongsTo<MenuItemOption, $this> */
    public function option(): BelongsTo
    {
        return $this->belongsTo(MenuItemOption::class, 'menu_item_option_id');
    }
}
