<?php

namespace App\Services\Checkout;

use App\Enums\LegalDocumentType;
use App\Enums\OrderType;
use App\Models\Customer;
use App\Models\DailyInventory;
use App\Models\MenuItem;
use App\Models\MenuItemOptionValue;
use App\Models\StoreSetting;
use App\Services\Coupon\CouponService;
use App\Services\Legal\LegalDocumentService;
use App\Support\BusinessDate;
use App\Support\Quantity;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

final class CheckoutQuoteService
{
    public function __construct(
        private readonly CouponService $coupons,
        private readonly LegalDocumentService $legal,
    ) {}

    /**
     * @param  array{items: list<array{menu_item_id:int,quantity:mixed,options?:list<array{option_id?:int,value_id:int}>}>, order_type: string, delivery_date?: ?string, delivery_slot_id?: ?string, coupon_code?: ?string, payment_method?: ?string}  $input
     * @return array<string, mixed>
     */
    public function quote(array $input, ?Customer $customer = null): array
    {
        $settings = StoreSetting::query()->firstOrFail();
        if (! $settings->is_open || ! $settings->online_ordering_enabled) {
            throw ValidationException::withMessages([
                'store' => ['Online ordering is currently unavailable.'],
            ]);
        }

        $orderType = OrderType::from($input['order_type']);
        [$deliveryDate, $deliverySlotId] = $this->resolveDeliveryWindow($orderType, $input, $settings);
        $businessDate = $deliveryDate ?? BusinessDate::today();

        $lines = [];
        $subtotal = 0;
        $warnings = [];
        $stockChecks = [];

        foreach ($input['items'] as $index => $row) {
            $item = MenuItem::query()
                ->with(['options.values'])
                ->available()
                ->whereKey($row['menu_item_id'])
                ->first();

            if ($item === null) {
                throw ValidationException::withMessages([
                    "items.{$index}.menu_item_id" => ['Menu item is unavailable.'],
                ]);
            }

            $quantity = $item->salesUnit()->normalizeOrderQuantity($row['quantity'], "items.{$index}.quantity");

            $optionSnapshots = [];
            $optionDelta = 0;
            foreach ($row['options'] ?? [] as $opt) {
                $value = MenuItemOptionValue::query()
                    ->with('option')
                    ->whereKey($opt['value_id'])
                    ->first();

                if ($value === null || $value->option === null || $value->option->menu_item_id !== $item->id) {
                    throw ValidationException::withMessages([
                        "items.{$index}.options" => ['Invalid option selection.'],
                    ]);
                }

                if (! $value->is_available) {
                    throw ValidationException::withMessages([
                        "items.{$index}.options" => ['Selected option is unavailable.'],
                    ]);
                }

                $optionDelta += (int) $value->price_delta;
                $optionSnapshots[] = [
                    'option_id' => $value->menu_item_option_id,
                    'value_id' => $value->id,
                    'option_key' => $value->option->key,
                    'option_name' => $value->option->name,
                    'value_name' => $value->name,
                    'price_delta' => (int) $value->price_delta,
                ];
            }

            $unitPrice = (int) $item->price + $optionDelta;
            $lineSubtotal = Quantity::lineTotal($unitPrice, $quantity);
            $subtotal += $lineSubtotal;

            if ($item->tracks_daily_stock) {
                $stockChecks[$item->id] = Quantity::add($stockChecks[$item->id] ?? 0, $quantity);
            }

            $lines[] = [
                'menu_item_id' => $item->id,
                'name' => $item->name,
                'quantity' => Quantity::toApi($quantity),
                'unit' => $item->unit->value,
                'unit_price' => $unitPrice,
                'line_subtotal' => $lineSubtotal,
                'tracks_daily_stock' => $item->tracks_daily_stock,
                'options' => $optionSnapshots,
            ];
        }

        foreach ($stockChecks as $menuItemId => $needed) {
            $inventory = DailyInventory::query()
                ->where('menu_item_id', $menuItemId)
                ->whereDate('business_date', $businessDate)
                ->first();

            $available = $inventory?->availableQuantity() ?? Quantity::normalize(0);
            if (Quantity::cmp($available, $needed) < 0) {
                throw new HttpException(409, 'Insufficient stock for one or more items.');
            }
        }

        $discountAmount = 0;
        $couponCode = null;
        $couponId = null;
        $couponForcesFreeDelivery = false;

        if (! empty($input['coupon_code'])) {
            $result = $this->coupons->validate((string) $input['coupon_code'], $subtotal, $customer);
            if (! $result['valid']) {
                throw ValidationException::withMessages([
                    'coupon_code' => [$result['rejection_reason'] ?? 'Invalid coupon.'],
                ]);
            }
            $discountAmount = $result['discount_amount'];
            $couponCode = $result['coupon']?->code;
            $couponId = $result['coupon']?->id;
            $couponForcesFreeDelivery = $result['free_delivery'];
        }

        $taxAmount = 0;
        $deliveryFee = (int) $settings->delivery_fee;
        $freeDeliveryApplied = false;
        if ($couponForcesFreeDelivery
            || ($settings->free_delivery_enabled && $subtotal >= (int) $settings->free_delivery_minimum_subtotal)) {
            $deliveryFee = 0;
            $freeDeliveryApplied = true;
        }

        $total = max(0, $subtotal - $discountAmount) + $taxAmount + $deliveryFee;

        $terms = $this->legal->current(LegalDocumentType::OnlineOrderTerms);
        if ($terms === null) {
            throw ValidationException::withMessages([
                'terms' => ['Online order terms are not published yet.'],
            ]);
        }

        $quoteToken = (string) Str::uuid();
        $expiresAt = now('UTC')->addMinutes(15);

        $payload = [
            'quote_token' => $quoteToken,
            'expires_at' => $expiresAt->toIso8601String(),
            'customer_id' => $customer?->id,
            'order_type' => $orderType->value,
            'delivery_date' => $deliveryDate,
            'delivery_slot_id' => $deliverySlotId,
            'business_date' => $businessDate,
            'lines' => $lines,
            'subtotal' => $subtotal,
            'discount_amount' => $discountAmount,
            'tax_amount' => $taxAmount,
            'delivery_fee' => $deliveryFee,
            'total_amount' => $total,
            'coupon_id' => $couponId,
            'coupon_code' => $couponCode,
            'free_delivery_applied' => $freeDeliveryApplied,
            'accepted_terms_version' => $terms->version,
            'accepted_terms_document_id' => $terms->id,
            'terms_content_hash' => $terms->content_hash,
            'payment_method' => $input['payment_method'] ?? null,
            'warnings' => $warnings,
        ];

        Cache::put($this->cacheKey($quoteToken), $payload, $expiresAt);

        return $payload;
    }

    public function pull(string $quoteToken): ?array
    {
        $payload = Cache::get($this->cacheKey($quoteToken));

        return is_array($payload) ? $payload : null;
    }

    public function consume(string $quoteToken): void
    {
        Cache::forget($this->cacheKey($quoteToken));
    }

    private function cacheKey(string $quoteToken): string
    {
        return 'otragh.quote.'.$quoteToken;
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array{0: ?string, 1: ?string}
     */
    private function resolveDeliveryWindow(OrderType $orderType, array $input, StoreSetting $settings): array
    {
        if ($orderType === OrderType::Immediate) {
            return [BusinessDate::today(), null];
        }

        if (! $settings->preorder_enabled) {
            throw ValidationException::withMessages([
                'order_type' => ['Pre-orders are disabled.'],
            ]);
        }

        $date = $input['delivery_date'] ?? null;
        $slot = $input['delivery_slot_id'] ?? null;
        if ($date === null || $slot === null) {
            throw ValidationException::withMessages([
                'delivery_date' => ['Delivery date and slot are required for pre-orders.'],
            ]);
        }

        $parsed = Carbon::parse($date, config('otragh.timezone', 'Asia/Tehran'))->toDateString();
        $today = BusinessDate::today();
        $max = Carbon::parse($today, config('otragh.timezone', 'Asia/Tehran'))
            ->addDays((int) $settings->preorder_horizon_days)
            ->toDateString();

        if ($parsed <= $today || $parsed > $max) {
            throw ValidationException::withMessages([
                'delivery_date' => ['Delivery date is outside the pre-order horizon.'],
            ]);
        }

        $slots = $settings->preorder_slots ?? [];
        if (! in_array($slot, $slots, true)) {
            throw ValidationException::withMessages([
                'delivery_slot_id' => ['Invalid delivery slot.'],
            ]);
        }

        return [$parsed, (string) $slot];
    }
}
