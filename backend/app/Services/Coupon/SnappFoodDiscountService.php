<?php

namespace App\Services\Coupon;

use App\Enums\CouponRedemptionStatus;
use App\Enums\CouponType;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\Order;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

final class SnappFoodDiscountService
{
    public const SOURCE = 'snappfood_next_order';

    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly CouponCodeGenerator $codes,
    ) {}

    /**
     * Issue a single-use percent coupon for the customer's next purchase after a SnappFood order.
     * A phone number can receive this SnappFood coupon only once.
     */
    public function issueForOrder(Order $order, ?User $actor = null): ?Coupon
    {
        $order->loadMissing('customer');
        $customer = $order->customer;

        if ($customer === null) {
            return null;
        }

        return DB::transaction(function () use ($order, $customer, $actor): ?Coupon {
            Customer::query()->whereKey($customer->id)->lockForUpdate()->first();

            if ($this->hasReceivedForCustomer($customer)) {
                return null;
            }

            $customerId = (int) $customer->id;
            $now = now('UTC');
            $percent = max(1, min(100, (int) config('otragh.snappfood.discount_percent', 15)));
            $days = max(1, (int) config('otragh.snappfood.discount_days', 7));

            $coupon = Coupon::query()->create([
                'code' => $this->codes->generateUnique(),
                'customer_id' => $customerId,
                'source' => self::SOURCE,
                'source_order_id' => $order->id,
                'type' => CouponType::Percent,
                'value' => $percent,
                'minimum_subtotal' => null,
                'starts_at' => $now,
                'ends_at' => $now->copy()->addDays($days),
                'is_active' => true,
                'stacking_policy' => 'exclusive',
                'cancellation_behavior' => 'release_on_cancel',
                'refund_behavior' => 'restore_eligibility',
                'max_redemptions' => 1,
                'max_redemptions_per_customer' => 1,
                'allowed_category_ids' => null,
                'allowed_menu_item_ids' => null,
                'allowed_customer_segments' => null,
                'version' => 1,
            ]);

            $this->auditLogger->record(
                action: 'snappfood_discount.issued',
                resourceType: 'coupon',
                resourceId: (string) $coupon->id,
                after: [
                    'code' => $coupon->code,
                    'customer_id' => $customerId,
                    'order_id' => $order->id,
                    'percent' => $percent,
                    'days' => $days,
                    'ends_at' => $coupon->ends_at?->toIso8601String(),
                ],
                actor: $actor,
            );

            return $coupon;
        });
    }

    public function hasReceivedForCustomer(Customer $customer): bool
    {
        return Coupon::query()
            ->where('source', self::SOURCE)
            ->where(function (Builder $query) use ($customer): void {
                $query->where('customer_id', $customer->id)
                    ->orWhereHas('customer', function (Builder $customerQuery) use ($customer): void {
                        $customerQuery->where('normalized_phone', $customer->normalized_phone);
                    });
            })
            ->exists();
    }

    public function activeForCustomer(Customer $customer): ?Coupon
    {
        $now = now('UTC');

        return Coupon::query()
            ->where('source', self::SOURCE)
            ->where('customer_id', $customer->id)
            ->where('is_active', true)
            ->whereNull('archived_at')
            ->where(function (Builder $query) use ($now): void {
                $query->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
            })
            ->where(function (Builder $query) use ($now): void {
                $query->whereNull('ends_at')->orWhere('ends_at', '>', $now);
            })
            ->whereDoesntHave('redemptions', function (Builder $query): void {
                $query->where('status', CouponRedemptionStatus::Applied);
            })
            ->orderByDesc('id')
            ->first();
    }

    public function forOrder(Order $order): ?Coupon
    {
        return Coupon::query()
            ->where('source', self::SOURCE)
            ->where('source_order_id', $order->id)
            ->first();
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function list(array $filters, ?string $onlySource = null): LengthAwarePaginator
    {
        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);
        $now = now('UTC');

        $query = Coupon::query()
            ->with(['customer', 'sourceOrder', 'redemptions', 'smsMessage'])
            ->orderByDesc('id');

        if ($onlySource !== null) {
            $query->where('source', $onlySource);
        } elseif (! empty($filters['source'])) {
            $source = match ((string) $filters['source']) {
                'snappfood' => self::SOURCE,
                'campaign' => CouponCampaignService::SOURCE,
                default => (string) $filters['source'],
            };
            $query->where('source', $source);
        }

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function (Builder $builder) use ($search): void {
                $builder->where('code', 'like', $search)
                    ->orWhere('label', 'like', $search)
                    ->orWhereHas('customer', function (Builder $customerQuery) use ($search): void {
                        $customerQuery->where('name', 'like', $search)
                            ->orWhere('normalized_phone', 'like', $search);
                    })
                    ->orWhereHas('sourceOrder', function (Builder $orderQuery) use ($search): void {
                        $orderQuery->where('order_number', 'like', $search);
                    });
            });
        }

        $status = (string) ($filters['status'] ?? 'all');
        if ($status === 'active') {
            $query->where('is_active', true)
                ->whereNull('archived_at')
                ->where(function (Builder $builder) use ($now): void {
                    $builder->whereNull('ends_at')->orWhere('ends_at', '>', $now);
                })
                ->whereDoesntHave('redemptions', function (Builder $builder): void {
                    $builder->where('status', CouponRedemptionStatus::Applied);
                });
        } elseif ($status === 'used') {
            $query->whereHas('redemptions', function (Builder $builder): void {
                $builder->where('status', CouponRedemptionStatus::Applied);
            });
        } elseif ($status === 'expired') {
            $query->whereDoesntHave('redemptions', function (Builder $builder): void {
                $builder->where('status', CouponRedemptionStatus::Applied);
            })->where(function (Builder $builder) use ($now): void {
                $builder->where('is_active', false)
                    ->orWhereNotNull('archived_at')
                    ->orWhere('ends_at', '<=', $now);
            });
        }

        return $query->paginate($perPage);
    }
}
