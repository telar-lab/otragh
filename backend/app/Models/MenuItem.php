<?php

namespace App\Models;

use App\Enums\SalesUnit;
use App\Support\BusinessDate;
use App\Support\EnforcesOptimisticLock;
use App\Support\Quantity;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $price
 * @property SalesUnit $unit
 * @property bool $tracks_daily_stock
 * @property bool $is_available
 * @property Carbon|null $archived_at
 * @property-read MenuCategory|null $category
 * @property-read DailyInventory|null $todayInventory
 * @property-read Collection<int, MenuItemOption> $options
 */
class MenuItem extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'menu_category_id',
        'media_id',
        'name',
        'slug',
        'description',
        'price',
        'unit',
        'is_available',
        'is_featured',
        'tracks_daily_stock',
        'sort_order',
        'version',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'unit' => SalesUnit::class,
            'is_available' => 'boolean',
            'is_featured' => 'boolean',
            'tracks_daily_stock' => 'boolean',
            'sort_order' => 'integer',
            'version' => 'integer',
            'archived_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(MenuCategory::class, 'menu_category_id');
    }

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    public function options(): HasMany
    {
        return $this->hasMany(MenuItemOption::class)->orderBy('sort_order');
    }

    public function dailyInventories(): HasMany
    {
        return $this->hasMany(DailyInventory::class);
    }

    public function todayInventory(): HasOne
    {
        return $this->hasOne(DailyInventory::class)
            ->whereDate('business_date', BusinessDate::today());
    }

    public function scopeNotArchived(Builder $query): Builder
    {
        return $query->whereNull('archived_at');
    }

    public function scopeAvailable(Builder $query): Builder
    {
        return $query->where('is_available', true)->whereNull('archived_at');
    }

    public function salesUnit(): SalesUnit
    {
        return $this->unit instanceof SalesUnit ? $this->unit : SalesUnit::Portion;
    }

    public function availableQuantityToday(): ?string
    {
        if (! $this->tracks_daily_stock) {
            return null;
        }

        $inventory = $this->relationLoaded('todayInventory')
            ? $this->todayInventory
            : $this->todayInventory()->first();

        if (! $inventory instanceof DailyInventory) {
            return Quantity::normalize(0);
        }

        return $inventory->availableQuantity();
    }

    public function isSellableToday(): bool
    {
        if (! $this->is_available || $this->archived_at !== null) {
            return false;
        }

        if (! $this->tracks_daily_stock) {
            return true;
        }

        return Quantity::cmp($this->availableQuantityToday() ?? 0, 0) > 0;
    }
}
