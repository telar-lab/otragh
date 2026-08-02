<?php

namespace App\Models;

use App\Enums\OptionSelectionType;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $menu_item_id
 * @property string $name
 * @property string $key
 * @property OptionSelectionType $selection_type
 * @property-read Collection<int, MenuItemOptionValue> $values
 */
class MenuItemOption extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'menu_item_id',
        'name',
        'key',
        'selection_type',
        'is_required',
        'min_selections',
        'max_selections',
        'sort_order',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'selection_type' => OptionSelectionType::class,
            'is_required' => 'boolean',
            'min_selections' => 'integer',
            'max_selections' => 'integer',
            'sort_order' => 'integer',
            'version' => 'integer',
        ];
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(MenuItem::class, 'menu_item_id');
    }

    public function values(): HasMany
    {
        return $this->hasMany(MenuItemOptionValue::class)->orderBy('sort_order');
    }
}
