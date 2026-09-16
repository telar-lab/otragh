<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use App\Support\Quantity;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $menu_item_id
 * @property Carbon $business_date
 * @property string $opening_quantity
 * @property string $reserved_quantity
 * @property string $sold_quantity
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
            'opening_quantity' => 'decimal:3',
            'reserved_quantity' => 'decimal:3',
            'sold_quantity' => 'decimal:3',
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

    public function availableQuantity(): string
    {
        return Quantity::maxZero(Quantity::sub(
            $this->opening_quantity,
            Quantity::add($this->reserved_quantity, $this->sold_quantity),
        ));
    }
}
