<?php

namespace App\Services\Catalog;

use App\Enums\InventoryMovementType;
use App\Models\DailyInventory;
use App\Models\InventoryMovement;
use App\Models\MenuItem;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\BusinessDate;
use App\Support\Quantity;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

final class InventoryService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly CatalogCache $catalogCache,
    ) {}

    public function setOpeningQuantity(
        MenuItem $item,
        string $date,
        string $openingQuantity,
        User $actor,
        ?string $reason = null,
        ?int $expectedVersion = null,
        ?string $idempotencyKey = null,
    ): DailyInventory {
        $businessDate = $this->normalizeDate($date);

        return DB::transaction(function () use ($item, $businessDate, $openingQuantity, $actor, $reason, $expectedVersion, $idempotencyKey): DailyInventory {
            if ($idempotencyKey !== null) {
                $existing = InventoryMovement::query()->where('idempotency_key', $idempotencyKey)->first();
                if ($existing !== null) {
                    return DailyInventory::query()->findOrFail($existing->daily_inventory_id);
                }
            }

            /** @var DailyInventory $inventory */
            $inventory = DailyInventory::query()
                ->where('menu_item_id', $item->id)
                ->whereDate('business_date', $businessDate)
                ->lockForUpdate()
                ->first() ?? new DailyInventory([
                    'menu_item_id' => $item->id,
                    'business_date' => $businessDate,
                ]);

            if ($inventory->exists && $expectedVersion !== null) {
                $inventory->assertVersion($expectedVersion);
            }

            $before = $inventory->exists ? $inventory->toArray() : null;
            $previousOpening = $inventory->exists ? Quantity::normalize($inventory->opening_quantity) : Quantity::normalize(0);

            if (! $inventory->exists) {
                $inventory->reserved_quantity = Quantity::normalize(0);
                $inventory->sold_quantity = Quantity::normalize(0);
                $inventory->version = 1;
            }

            $inventory->opening_quantity = Quantity::normalize($openingQuantity);
            if ($inventory->exists) {
                $inventory->bumpVersion();
            }
            $inventory->save();

            if (! $item->tracks_daily_stock) {
                $item->tracks_daily_stock = true;
                $item->save();
            }

            InventoryMovement::query()->create([
                'menu_item_id' => $item->id,
                'daily_inventory_id' => $inventory->id,
                'type' => $before === null ? InventoryMovementType::Opening : InventoryMovementType::Adjustment,
                'quantity_delta' => Quantity::sub($openingQuantity, $previousOpening),
                'reason' => $reason,
                'actor_user_id' => $actor->id,
                'idempotency_key' => $idempotencyKey,
                'meta' => [
                    'opening_quantity' => $openingQuantity,
                    'previous_opening_quantity' => $previousOpening,
                ],
                'created_at' => BusinessDate::nowUtc(),
            ]);

            $this->auditLogger->record(
                action: 'inventory.opening_set',
                resourceType: 'daily_inventory',
                resourceId: (string) $inventory->id,
                before: $before,
                after: $inventory->toArray(),
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $inventory->fresh();
        });
    }

    public function adjust(
        MenuItem $item,
        string $date,
        string $quantityDelta,
        string $reason,
        User $actor,
        ?string $idempotencyKey = null,
    ): DailyInventory {
        $businessDate = $this->normalizeDate($date);

        return DB::transaction(function () use ($item, $businessDate, $quantityDelta, $reason, $actor, $idempotencyKey): DailyInventory {
            if ($idempotencyKey !== null) {
                $existing = InventoryMovement::query()->where('idempotency_key', $idempotencyKey)->first();
                if ($existing !== null) {
                    return DailyInventory::query()->findOrFail($existing->daily_inventory_id);
                }
            }

            /** @var DailyInventory $inventory */
            $inventory = DailyInventory::query()
                ->where('menu_item_id', $item->id)
                ->whereDate('business_date', $businessDate)
                ->lockForUpdate()
                ->first();

            if ($inventory === null) {
                if (Quantity::cmp($quantityDelta, 0) < 0) {
                    abort(422, 'Cannot adjust inventory below zero for a date with no opening stock.');
                }

                $inventory = DailyInventory::query()->create([
                    'menu_item_id' => $item->id,
                    'business_date' => $businessDate,
                    'opening_quantity' => Quantity::normalize($quantityDelta),
                    'reserved_quantity' => Quantity::normalize(0),
                    'sold_quantity' => Quantity::normalize(0),
                    'version' => 1,
                ]);
            } else {
                $next = Quantity::add($inventory->opening_quantity, $quantityDelta);
                if (Quantity::cmp($next, 0) < 0) {
                    abort(422, 'Adjustment would make opening quantity negative.');
                }
                $inventory->opening_quantity = $next;
                $inventory->bumpVersion();
                $inventory->save();
            }

            if (! $item->tracks_daily_stock) {
                $item->tracks_daily_stock = true;
                $item->save();
            }

            InventoryMovement::query()->create([
                'menu_item_id' => $item->id,
                'daily_inventory_id' => $inventory->id,
                'type' => InventoryMovementType::Adjustment,
                'quantity_delta' => Quantity::normalize($quantityDelta),
                'reason' => $reason,
                'actor_user_id' => $actor->id,
                'idempotency_key' => $idempotencyKey ?? (string) Str::uuid(),
                'meta' => null,
                'created_at' => BusinessDate::nowUtc(),
            ]);

            $this->auditLogger->record(
                action: 'inventory.adjusted',
                resourceType: 'daily_inventory',
                resourceId: (string) $inventory->id,
                after: $inventory->toArray(),
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $inventory->fresh();
        });
    }

    private function normalizeDate(string $date): string
    {
        return Carbon::parse($date, config('otragh.timezone', 'Asia/Tehran'))->toDateString();
    }
}
