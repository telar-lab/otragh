<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $menu_item_id
 * @property Carbon $business_date
 * @property int $opening_quantity
 * @property int $reserved_quantity
 * @property int $sold_quantity
 * @property int $version
 * @property-read MenuItem|null $item
 */
class DailyInventory extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'menu_item_id',
        'business_date',
        'opening_quantity',
        'reserved_quantity',
        'sold_quantity',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'business_date' => 'date',
            'opening_quantity' => 'integer',
            'reserved_quantity' => 'integer',
            'sold_quantity' => 'integer',
            'version' => 'integer',
        ];
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(MenuItem::class, 'menu_item_id');
    }

    public function movements(): HasMany
    {
        return $this->hasMany(InventoryMovement::class);
    }

    public function availableQuantity(): int
    {
        return max(0, $this->opening_quantity - $this->reserved_quantity - $this->sold_quantity);
    }
}
