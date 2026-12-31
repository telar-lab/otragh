<?php

namespace App\Services\Order;

use App\Enums\ClubVoucherStatus;
use App\Enums\ConsentSource;
use App\Enums\CouponRedemptionStatus;
use App\Enums\InventoryMovementType;
use App\Enums\OrderStatus;
use App\Enums\OrderType;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\SalesUnit;
use App\Models\ClubVoucher;
use App\Models\CouponRedemption;
use App\Models\Customer;
use App\Models\CustomerAddress;
use App\Models\CustomerConsent;
use App\Models\DailyInventory;
use App\Models\InventoryMovement;
use App\Models\MenuItem;
use App\Models\MenuItemOptionValue;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Payment;
use App\Models\SalesChannel;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Catalog\CatalogCache;
use App\Services\Checkout\CheckoutQuoteService;
use App\Services\Club\ClubReferralService;
use App\Services\Club\ClubReviewService;
use App\Services\Coupon\CouponService;
use App\Services\Coupon\SnappFoodDiscountService;
use App\Services\Customer\CustomerReceiptService;
use App\Support\BusinessDate;
use App\Support\PhoneNormalizer;
use App\Support\Quantity;
use App\Support\SequentialIdentifiers;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

final class OrderService
{
    public function __construct(
        private readonly CheckoutQuoteService $quotes,
        private readonly AuditLogger $auditLogger,
        private readonly CatalogCache $catalogCache,
        private readonly ClubReferralService $clubReferrals,
        private readonly ClubReviewService $clubReviews,
        private readonly CouponService $coupons,
        private readonly SnappFoodDiscountService $snappFoodDiscounts,
        private readonly CustomerReceiptService $customerReceipts,
    ) {}

    /**
     * @param  array<string, mixed>  $input
     * @return array{order: Order, payment: null}
     */
    public function createFromQuote(array $input, Customer $customer, User $actor): array
    {
        $quote = $this->quotes->pull((string) $input['quote_token']);
        if ($quote === null) {
            throw ValidationException::withMessages([
                'quote_token' => ['Quote is invalid or expired.'],
            ]);
        }

        if (($quote['customer_id'] ?? null) !== null && (int) $quote['customer_id'] !== $customer->id) {
            throw new HttpException(403, 'Quote does not belong to this customer.');
        }

        if ((int) $input['accepted_terms_version'] !== (int) $quote['accepted_terms_version']) {
            throw ValidationException::withMessages([
                'accepted_terms_version' => ['Accepted terms version does not match the quote.'],
            ]);
        }

        $paymentMethod = PaymentMethod::from($input['payment_method']);
        $addressSnapshot = $this->resolveAddressSnapshot($input, $customer);

        $order = DB::transaction(function () use ($quote, $input, $customer, $actor, $paymentMethod, $addressSnapshot): Order {
            $channel = SalesChannel::query()->where('code', 'storefront')->firstOrFail();
            $businessDate = (string) $quote['business_date'];

            $this->consumeStock($quote['lines'], $businessDate, $actor);

            $order = Order::query()->create([
                'order_number' => $this->nextOrderNumber(),
                'customer_id' => $customer->id,
                'sales_channel_id' => $channel->id,
                'status' => OrderStatus::Pending,
                'order_type' => OrderType::from($quote['order_type']),
                'payment_method' => $paymentMethod,
                'subtotal' => $quote['subtotal'],
                'discount_amount' => $quote['discount_amount'],
                'tax_amount' => $quote['tax_amount'],
                'delivery_fee' => $quote['delivery_fee'],
                'total_amount' => $quote['total_amount'],
                'coupon_id' => $quote['coupon_id'],
                'coupon_code' => $quote['coupon_code'],
                'delivery_address_snapshot' => $addressSnapshot,
                'customer_address_id' => $input['address_id'] ?? null,
                'delivery_date' => $quote['delivery_date'],
                'delivery_slot_id' => $quote['delivery_slot_id'],
                'notes' => $input['notes'] ?? null,
                'accepted_terms_version' => $quote['accepted_terms_version'],
                'accepted_terms_document_id' => $quote['accepted_terms_document_id'],
                'accepted_terms_hash' => $quote['terms_content_hash'],
                'accepted_terms_at' => now('UTC'),
                'accepted_terms_ip' => request()->ip(),
                'accepted_terms_user_agent' => request()->userAgent(),
                'quote_token' => $quote['quote_token'],
                'version' => 1,
            ]);

            foreach ($quote['lines'] as $index => $line) {
                /** @var OrderItem $orderItem */
                $orderItem = $order->items()->create([
                    'menu_item_id' => $line['menu_item_id'],
                    'name' => $line['name'],
                    'unit' => $line['unit'] ?? SalesUnit::Portion->value,
                    'unit_price' => $line['unit_price'],
                    'quantity' => $line['quantity'],
                    'line_subtotal' => $line['line_subtotal'],
                    'tax_amount' => 0,
                    'discount_amount' => 0,
                    'sort_order' => $index,
                ]);

                foreach ($line['options'] as $option) {
                    $orderItem->options()->create([
                        'menu_item_option_id' => $option['option_id'],
                        'menu_item_option_value_id' => $option['value_id'],
                        'option_key' => $option['option_key'],
                        'option_name' => $option['option_name'],
                        'value_name' => $option['value_name'],
                        'price_delta' => $option['price_delta'],
                        'quantity' => 1,
                    ]);
                }
            }

            if ($quote['coupon_id'] !== null) {
                CouponRedemption::query()->create([
                    'coupon_id' => $quote['coupon_id'],
                    'order_id' => $order->id,
                    'customer_id' => $customer->id,
                    'code_snapshot' => $quote['coupon_code'],
                    'discount_amount' => $quote['discount_amount'],
                    'status' => CouponRedemptionStatus::Applied,
                    'idempotency_key' => (string) Str::uuid(),
                    'created_at' => now('UTC'),
                ]);

                ClubVoucher::query()
                    ->where('coupon_id', $quote['coupon_id'])
                    ->where('status', ClubVoucherStatus::Issued->value)
                    ->update([
                        'status' => ClubVoucherStatus::Used->value,
                        'used_at' => now('UTC'),
                        'used_order_id' => $order->id,
                    ]);
            }

            CustomerConsent::query()->create([
                'customer_id' => $customer->id,
                'legal_document_id' => $quote['accepted_terms_document_id'],
                'document_type' => 'online_order_terms',
                'document_version' => $quote['accepted_terms_version'],
                'content_hash' => $quote['terms_content_hash'],
                'accepted_at' => now('UTC'),
                'ip_address' => request()->ip(),
                'user_agent' => request()->userAgent(),
                'source' => ConsentSource::Checkout,
                'order_id' => $order->id,
            ]);

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'from_status' => null,
                'to_status' => OrderStatus::Pending->value,
                'reason' => 'order_created',
                'actor_user_id' => $actor->id,
                'created_at' => now('UTC'),
            ]);

            $customer->forceFill([
                'total_orders' => $customer->total_orders + 1,
                'total_spent' => $customer->total_spent + $order->total_amount,
            ])->save();

            $this->auditLogger->record(
                action: 'order.created',
                resourceType: 'order',
                resourceId: (string) $order->id,
                after: [
                    'order_number' => $order->order_number,
                    'total_amount' => $order->total_amount,
                    'payment_method' => $order->payment_method->value,
                ],
                actor: $actor,
            );

            return $order->load(['items.options', 'statusHistory', 'redemption']);
        });

        return ['order' => $order, 'payment' => null];
    }

    public function consumeQuote(string $quoteToken): void
    {
        $this->quotes->consume($quoteToken);
        $this->catalogCache->flush();
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function createPosOrder(array $input, User $admin): Order
    {
        $customer = Customer::query()->findOrFail($input['customer_id']);
        if ($customer->isArchived()) {
            throw ValidationException::withMessages([
                'customer_id' => ['Archived customers cannot be used for new POS orders.'],
            ]);
        }
        $isSnappfood = (bool) ($input['is_snappfood'] ?? false);
        $channel = SalesChannel::query()->where('code', 'pos')->firstOrFail();
        $manualDiscount = (int) ($input['discount'] ?? 0);
        $deliveryFee = (int) ($input['delivery_fee'] ?? 0);
        $deliveryType = ($input['delivery_type'] ?? 'pickup') === 'delivery' ? 'delivery' : 'pickup';
        $packagingType = in_array($input['packaging_type'] ?? 'none', ['none', 'simple', 'special'], true) ? ($input['packaging_type'] ?? 'none') : 'none';
        $packagingPrices = StoreSetting::query()->first()->packaging_prices ?? ['none' => 0, 'simple' => 50000, 'special' => 150000];
        $packagingFee = $packagingType === 'none' ? 0 : max(0, (int) ($packagingPrices[$packagingType] ?? 0));
        $deliveryAddress = $deliveryType === 'delivery' ? [
            'label' => $input['delivery_address']['label'] ?? 'تحویل',
            'recipient_name' => $input['delivery_address']['recipient_name'],
            'recipient_phone' => PhoneNormalizer::normalize($input['delivery_address']['recipient_phone']) ?? $input['delivery_address']['recipient_phone'],
            'address_line' => $input['delivery_address']['address_line'],
            'postal_code' => $input['delivery_address']['postal_code'] ?? null,
            'latitude' => $input['delivery_address']['latitude'] ?? null,
            'longitude' => $input['delivery_address']['longitude'] ?? null,
        ] : [
            'label' => 'POS',
            'recipient_name' => $customer->name,
            'recipient_phone' => $customer->normalized_phone,
            'address_line' => 'حضوری / صندوق',
        ];
        $paymentMethod = PaymentMethod::from($input['payment_method']);
        $couponCode = trim((string) ($input['coupon_code'] ?? ''));
        $settlementTerms = ($input['settlement_terms'] ?? 'immediate') === 'deferred' ? 'deferred' : 'immediate';
        $initialPayment = max(0, (int) ($input['initial_payment'] ?? 0));

        if ($initialPayment > 0 && $settlementTerms !== 'deferred') {
            throw ValidationException::withMessages([
                'initial_payment' => ['مبلغ پرداختی اولیه فقط برای فاکتور نسیه (دریافت بعدی) قابل ثبت است.'],
            ]);
        }

        $order = DB::transaction(function () use ($input, $admin, $customer, $channel, $manualDiscount, $deliveryFee, $paymentMethod, $couponCode, $isSnappfood, $settlementTerms, $initialPayment, $deliveryType, $packagingType, $packagingFee, $deliveryAddress): Order {
            // Re-read and lock the customer inside the transaction so an archive
            // racing with invoice creation cannot slip past the early guard.
            $customer = Customer::query()->lockForUpdate()->findOrFail($customer->id);
            if ($customer->isArchived()) {
                throw ValidationException::withMessages([
                    'customer_id' => ['Archived customers cannot be used for new POS orders.'],
                ]);
            }

            $lines = [];
            $subtotal = 0;
            foreach ($input['items'] as $index => $row) {
                $item = MenuItem::query()
                    ->with(['options.values'])
                    ->available()
                    ->whereKey($row['menu_item_id'])
                    ->lockForUpdate()
                    ->firstOrFail();
                $qty = $item->salesUnit()->normalizeOrderQuantity($row['quantity'], "items.{$index}.quantity");
                $optionSnapshots = [];
                $optionDelta = 0;
                $selectedValueIds = [];
                $selectedOptionCounts = [];
                foreach ($row['options'] ?? [] as $optionIndex => $optionRow) {
                    $value = MenuItemOptionValue::query()
                        ->with('option')
                        ->whereKey($optionRow['value_id'])
                        ->first();
                    if ($value === null || $value->option === null || $value->option->menu_item_id !== $item->id) {
                        throw ValidationException::withMessages([
                            "items.{$index}.options.{$optionIndex}.value_id" => ['گزینهٔ انتخاب‌شده متعلق به این کالا نیست.'],
                        ]);
                    }
                    if (! $value->is_available) {
                        throw ValidationException::withMessages([
                            "items.{$index}.options.{$optionIndex}.value_id" => ['گزینهٔ انتخاب‌شده دیگر در دسترس نیست.'],
                        ]);
                    }
                    if (in_array($value->id, $selectedValueIds, true)) {
                        throw ValidationException::withMessages([
                            "items.{$index}.options.{$optionIndex}.value_id" => ['یک مقدار گزینه نمی‌تواند دوبار انتخاب شود.'],
                        ]);
                    }
                    $selectedValueIds[] = $value->id;
                    $selectedOptionCounts[$value->menu_item_option_id] = ($selectedOptionCounts[$value->menu_item_option_id] ?? 0) + 1;
                    if ($selectedOptionCounts[$value->menu_item_option_id] > (int) $value->option->max_selections) {
                        throw ValidationException::withMessages([
                            "items.{$index}.options.{$optionIndex}.value_id" => ['تعداد مقادیر انتخاب‌شده برای این گروه گزینه بیش از حد مجاز است.'],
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
                foreach ($item->options as $optionDefinition) {
                    $selectedCount = $selectedOptionCounts[$optionDefinition->id] ?? 0;
                    $minimum = $optionDefinition->is_required
                        ? max(1, (int) $optionDefinition->min_selections)
                        : (int) $optionDefinition->min_selections;
                    if ($selectedCount < $minimum) {
                        throw ValidationException::withMessages([
                            "items.{$index}.options" => ["انتخاب گزینهٔ «{$optionDefinition->name}» الزامی است."],
                        ]);
                    }
                }

                $unit = (int) $item->price + $optionDelta;
                $lineSubtotal = Quantity::lineTotal($unit, $qty);
                $subtotal += $lineSubtotal;
                $lines[] = [
                    'menu_item_id' => $item->id,
                    'name' => $item->name,
                    'quantity' => $qty,
                    'unit' => $item->unit->value,
                    'unit_price' => $unit,
                    'line_subtotal' => $lineSubtotal,
                    'tracks_daily_stock' => $item->tracks_daily_stock,
                    'options' => $optionSnapshots,
                ];
            }

            $this->consumeStock($lines, BusinessDate::today(), $admin);

            $coupon = null;
            $couponDiscount = 0;
            if ($couponCode !== '') {
                $result = $this->coupons->validate($couponCode, $subtotal, $customer);
                if (! $result['valid'] || $result['coupon'] === null) {
                    throw ValidationException::withMessages([
                        'coupon_code' => [$result['rejection_reason'] ?? 'کد تخفیف معتبر نیست.'],
                    ]);
                }
                $coupon = $result['coupon'];
                $couponDiscount = min($result['discount_amount'], max(0, $subtotal - $manualDiscount));
            }

            $discount = min($subtotal, $manualDiscount + $couponDiscount);
            $total = max(0, $subtotal - $discount) + $deliveryFee + $packagingFee;

            if ($initialPayment > $total) {
                throw ValidationException::withMessages([
                    'initial_payment' => ['مبلغ پرداختی اولیه نمی‌تواند از مبلغ فاکتور بیشتر باشد.'],
                ]);
            }

            $order = Order::query()->create([
                'order_number' => $this->nextOrderNumber(),
                'customer_id' => $customer->id,
                'sales_channel_id' => $channel->id,
                'status' => OrderStatus::Confirmed,
                'order_type' => OrderType::Immediate,
                'payment_method' => $paymentMethod,
                'settlement_terms' => $settlementTerms,
                'is_snappfood' => $isSnappfood,
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'tax_amount' => 0,
                'delivery_fee' => $deliveryFee,
                'total_amount' => $total,
                'coupon_id' => $coupon?->id,
                'coupon_code' => $coupon?->code,
                'delivery_address_snapshot' => $deliveryAddress,
                'delivery_type' => $deliveryType,
                'packaging_type' => $packagingType,
                'packaging_fee' => $packagingFee,
                'delivery_date' => $input['delivery_date'] ?? null,
                'delivery_slot_id' => $input['delivery_slot_id'] ?? null,
                'accepted_terms_version' => 0,
                'accepted_terms_hash' => hash('sha256', 'pos'),
                'accepted_terms_at' => now('UTC'),
                'accepted_terms_ip' => request()->ip(),
                'accepted_terms_user_agent' => request()->userAgent(),
                'notes' => $input['notes'] ?? null,
                'version' => 1,
                'created_by_user_id' => $admin->id,
            ]);

            foreach ($lines as $index => $line) {
                $orderItem = $order->items()->create([
                    'menu_item_id' => $line['menu_item_id'],
                    'name' => $line['name'],
                    'unit' => $line['unit'] ?? SalesUnit::Portion->value,
                    'unit_price' => $line['unit_price'],
                    'quantity' => $line['quantity'],
                    'line_subtotal' => $line['line_subtotal'],
                    'sort_order' => $index,
                ]);
                foreach ($line['options'] as $option) {
                    $orderItem->options()->create([
                        'menu_item_option_id' => $option['option_id'],
                        'menu_item_option_value_id' => $option['value_id'],
                        'option_key' => $option['option_key'],
                        'option_name' => $option['option_name'],
                        'value_name' => $option['value_name'],
                        'price_delta' => $option['price_delta'],
                    ]);
                }
            }

            if ($coupon !== null) {
                CouponRedemption::query()->create([
                    'coupon_id' => $coupon->id,
                    'order_id' => $order->id,
                    'customer_id' => $customer->id,
                    'code_snapshot' => $coupon->code,
                    'discount_amount' => $couponDiscount,
                    'status' => CouponRedemptionStatus::Applied,
                    'idempotency_key' => (string) Str::uuid(),
                    'created_at' => now('UTC'),
                ]);
            }

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'from_status' => null,
                'to_status' => OrderStatus::Confirmed->value,
                'reason' => 'pos_created',
                'actor_user_id' => $admin->id,
                'created_at' => now('UTC'),
            ]);

            // Cash/card-reader are operator-confirmed POS tenders. Snappfood is
            // already paid by the customer on the platform and is recorded separately.
            // A deferred invoice may still receive part of the amount now; the rest
            // stays as the invoice balance in the customer receipt ledger.
            if ($settlementTerms === 'deferred') {
                if ($initialPayment > 0) {
                    $this->recordDeferredInitialPayment($order, $customer, $admin, $initialPayment, $paymentMethod);
                }
            } else {
                $this->recordPosPayment($order, $admin);
            }

            $customer->forceFill([
                'total_orders' => $customer->total_orders + 1,
                'total_spent' => $customer->total_spent + $order->total_amount,
            ])->save();

            $this->auditLogger->record(
                action: 'order.pos_created',
                resourceType: 'order',
                resourceId: (string) $order->id,
                after: [
                    'order_number' => $order->order_number,
                    'total_amount' => $order->total_amount,
                    'is_snappfood' => $isSnappfood,
                    'coupon_code' => $coupon?->code,
                    'settlement_terms' => $settlementTerms,
                    'initial_payment' => $initialPayment,
                ],
                actor: $admin,
            );

            if ($isSnappfood) {
                $this->snappFoodDiscounts->issueForOrder($order, $admin);
            }

            $this->catalogCache->flush();

            return $order->load(['items.options', 'customer', 'salesChannel', 'redemption', 'snappfoodDiscount', 'payments']);
        });

        // A paid POS sale is a successful order: qualify any pending friend referral.
        $this->clubReferrals->qualifyForOrder($order, $admin);

        return $order;
    }

    public function cancel(Order $order, string $reason, User $actor): Order
    {
        if (! in_array($order->status, [OrderStatus::Pending, OrderStatus::Confirmed], true)) {
            throw ValidationException::withMessages([
                'order' => ['Order cannot be cancelled in its current status.'],
            ]);
        }

        return DB::transaction(function () use ($order, $reason, $actor): Order {
            $from = $order->status;

            $this->reverseInventoryAndCoupon($order, $reason, $actor);

            $order->forceFill([
                'status' => OrderStatus::Cancelled,
                'cancelled_at' => now('UTC'),
                'cancel_reason' => $reason,
            ]);
            $order->bumpVersion();
            $order->save();

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'from_status' => $from->value,
                'to_status' => OrderStatus::Cancelled->value,
                'reason' => $reason,
                'actor_user_id' => $actor->id,
                'created_at' => now('UTC'),
            ]);

            $this->auditLogger->record(
                action: 'order.cancelled',
                resourceType: 'order',
                resourceId: (string) $order->id,
                before: ['status' => $from->value],
                after: ['status' => OrderStatus::Cancelled->value, 'reason' => $reason],
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $order->fresh(['items.options', 'statusHistory', 'redemption']);
        });
    }

    /**
     * Admin-only status transition (pending -> confirmed -> completed), or cancellation via the same route.
     */
    public function transition(Order $order, OrderStatus $toStatus, ?string $reason, ?string $estimatedReadyAt, User $actor): Order
    {
        $allowed = [
            OrderStatus::Pending->value => [OrderStatus::Confirmed, OrderStatus::Cancelled],
            OrderStatus::Confirmed->value => [OrderStatus::Completed, OrderStatus::Cancelled],
        ];

        $from = $order->status;
        $candidates = $allowed[$from->value] ?? [];
        if (! in_array($toStatus, $candidates, true)) {
            throw ValidationException::withMessages([
                'to_status' => ["Cannot transition order from {$from->value} to {$toStatus->value}."],
            ]);
        }

        $updated = DB::transaction(function () use ($order, $toStatus, $reason, $estimatedReadyAt, $actor, $from): Order {
            if ($toStatus === OrderStatus::Cancelled) {
                $this->reverseInventoryAndCoupon($order, $reason ?? 'admin_transition', $actor);
                $order->forceFill([
                    'cancelled_at' => now('UTC'),
                    'cancel_reason' => $reason ?? 'admin_transition',
                ]);
            }

            $order->forceFill(['status' => $toStatus]);
            if ($estimatedReadyAt !== null) {
                $order->forceFill(['estimated_ready_at' => $estimatedReadyAt]);
            }
            $order->bumpVersion();
            $order->save();

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'from_status' => $from->value,
                'to_status' => $toStatus->value,
                'reason' => $reason,
                'actor_user_id' => $actor->id,
                'created_at' => now('UTC'),
            ]);

            $this->auditLogger->record(
                action: 'order.transitioned',
                resourceType: 'order',
                resourceId: (string) $order->id,
                before: ['status' => $from->value],
                after: ['status' => $toStatus->value, 'reason' => $reason],
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $order->fresh(['items.options', 'statusHistory', 'redemption']);
        });

        if ($toStatus === OrderStatus::Completed) {
            $this->clubReferrals->qualifyForOrder($updated, $actor);
            $this->clubReviews->scheduleForOrder($updated);
        }

        return $updated;
    }

    /**
     * Admin-only void: reverses inventory/coupon from any non-terminal or completed status, unlike customer cancel.
     */
    public function void(Order $order, string $reason, ?string $refundMethod, User $actor): Order
    {
        if (in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)) {
            throw ValidationException::withMessages([
                'order' => ['Order is already cancelled or voided.'],
            ]);
        }

        return DB::transaction(function () use ($order, $reason, $refundMethod, $actor): Order {
            $from = $order->status;

            $this->reverseInventoryAndCoupon($order, $reason, $actor);

            $order->forceFill([
                'status' => OrderStatus::Voided,
                'voided_at' => now('UTC'),
                'void_reason' => $reason,
                'refund_method' => $refundMethod,
            ]);
            $order->bumpVersion();
            $order->save();

            OrderStatusHistory::query()->create([
                'order_id' => $order->id,
                'from_status' => $from->value,
                'to_status' => OrderStatus::Voided->value,
                'reason' => $reason,
                'actor_user_id' => $actor->id,
                'created_at' => now('UTC'),
            ]);

            $this->auditLogger->record(
                action: 'order.voided',
                resourceType: 'order',
                resourceId: (string) $order->id,
                before: ['status' => $from->value],
                after: ['status' => OrderStatus::Voided->value, 'reason' => $reason, 'refund_method' => $refundMethod],
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $order->fresh(['items.options', 'statusHistory', 'redemption']);
        });
    }

    /**
     * Admin edit/reprice for editable invoices (pending/confirmed, or completed unpaid).
     *
     * @param  array<string, mixed>  $input
     */
    public function adminUpdate(Order $order, array $input, User $actor): Order
    {
        $orderId = $order->id;

        $financialKeys = ['items', 'manual_discount', 'delivery_fee', 'payment_method'];
        $touchesMoney = collect($financialKeys)->contains(fn (string $key): bool => array_key_exists($key, $input));
        $reason = isset($input['reason']) ? trim((string) $input['reason']) : '';
        if ($touchesMoney && $reason === '') {
            throw ValidationException::withMessages([
                'reason' => ['An edit reason is required for financial invoice changes.'],
            ]);
        }

        return DB::transaction(function () use ($orderId, $input, $actor, $touchesMoney, $reason): Order {
            // Serialize invoice edits with payment reservation and final settlement.
            $order = Order::query()->whereKey($orderId)->lockForUpdate()->firstOrFail();
            $order->load(['items', 'payments']);
            $order->assertVersion($input['version'] ?? null);

            if ($touchesMoney && ! $order->isInvoiceEditable()) {
                throw ValidationException::withMessages([
                    'order' => ['Financial invoice changes require an unpaid, active invoice or a separate audited adjustment.'],
                ]);
            }

            $beforeItems = $order->items->map(static fn ($item): array => [
                'menu_item_id' => $item->menu_item_id,
                'name' => $item->name,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'line_subtotal' => $item->line_subtotal,
            ])->values()->all();

            $before = [
                'order_number' => $order->order_number,
                'status' => $order->status->value,
                'payment_status' => $order->effectivePaymentStatus()->value,
                'subtotal' => $order->subtotal,
                'discount_amount' => $order->discount_amount,
                'delivery_fee' => $order->delivery_fee,
                'total_amount' => $order->total_amount,
                'payment_method' => $order->payment_method->value,
                'is_snappfood' => (bool) $order->is_snappfood,
                'notes' => $order->notes,
                'version' => $order->version,
                'items' => $beforeItems,
            ];

            $statusBeforeEdit = $order->status;

            if (array_key_exists('notes', $input)) {
                $order->notes = $input['notes'];
            }

            if (array_key_exists('payment_method', $input)) {
                $order->payment_method = PaymentMethod::from($input['payment_method']);
            }

            if (array_key_exists('is_snappfood', $input)) {
                $order->is_snappfood = (bool) $input['is_snappfood'];
            }

            if (array_key_exists('delivery_fee', $input)) {
                $order->delivery_fee = (int) $input['delivery_fee'];
            }

            if (array_key_exists('manual_discount', $input)) {
                $order->discount_amount = (int) $input['manual_discount'];
            }

            if (array_key_exists('items', $input) && is_array($input['items'])) {
                $this->replaceItems($order, $input['items'], $actor);
            }

            if ($touchesMoney) {
                $order->subtotal = (int) $order->items()->sum('line_subtotal');
                $order->total_amount = max(0, $order->subtotal - $order->discount_amount + $order->delivery_fee);
            }
            // Editing must not reopen or change lifecycle status as a side effect.
            $order->status = $statusBeforeEdit;
            $order->bumpVersion();
            $order->save();

            // Only legacy Cash/Card Reader tenders may be operator-confirmed here.
            // Snappfood is recorded as paid at order creation and is never manually reconciled.
            if (array_key_exists('payment_method', $input) && ! $order->is_snappfood) {
                $this->recordPosPayment($order, $actor);
            }

            $order->load(['items']);
            $afterItems = $order->items->map(static fn ($item): array => [
                'menu_item_id' => $item->menu_item_id,
                'name' => $item->name,
                'quantity' => $item->quantity,
                'unit_price' => $item->unit_price,
                'line_subtotal' => $item->line_subtotal,
            ])->values()->all();

            $after = [
                'order_number' => $order->order_number,
                'status' => $order->status->value,
                'payment_status' => $order->effectivePaymentStatus()->value,
                'subtotal' => $order->subtotal,
                'discount_amount' => $order->discount_amount,
                'delivery_fee' => $order->delivery_fee,
                'total_amount' => $order->total_amount,
                'payment_method' => $order->payment_method->value,
                'is_snappfood' => (bool) $order->is_snappfood,
                'notes' => $order->notes,
                'version' => $order->version,
                'items' => $afterItems,
                'reason' => $reason !== '' ? $reason : null,
            ];

            if ($touchesMoney) {
                OrderStatusHistory::query()->create([
                    'order_id' => $order->id,
                    'from_status' => $statusBeforeEdit->value,
                    'to_status' => $statusBeforeEdit->value,
                    'reason' => $reason,
                    'actor_user_id' => $actor->id,
                    'meta' => [
                        'edit' => true,
                        'before_totals' => [
                            'subtotal' => $before['subtotal'],
                            'discount_amount' => $before['discount_amount'],
                            'delivery_fee' => $before['delivery_fee'],
                            'total_amount' => $before['total_amount'],
                        ],
                        'after_totals' => [
                            'subtotal' => $after['subtotal'],
                            'discount_amount' => $after['discount_amount'],
                            'delivery_fee' => $after['delivery_fee'],
                            'total_amount' => $after['total_amount'],
                        ],
                        'before_items' => $beforeItems,
                        'after_items' => $afterItems,
                        'version_before' => $before['version'],
                        'version_after' => $after['version'],
                    ],
                    'created_at' => now('UTC'),
                ]);
            }

            $this->auditLogger->record(
                action: 'order.admin_updated',
                resourceType: 'order',
                resourceId: (string) $order->id,
                before: $before,
                after: $after,
                actor: $actor,
            );

            $this->catalogCache->flush();

            return $order->fresh(['items.options', 'statusHistory', 'customer', 'salesChannel', 'payments']);
        });
    }

    /**
     * Initial (partial or full) payment taken when a deferred POS invoice is created.
     * Written through the customer receipt ledger so the invoice balance, receipts
     * history and financial summary keep one definition of "paid".
     */
    private function recordDeferredInitialPayment(
        Order $order,
        Customer $customer,
        User $actor,
        int $amount,
        PaymentMethod $method,
    ): void {
        $tender = match ($method) {
            PaymentMethod::Cash => 'cash',
            PaymentMethod::Pos => 'pos',
            PaymentMethod::Online => 'online',
            default => 'other',
        };

        $this->customerReceipts->record($customer, [
            'amount' => $amount,
            'tender' => $tender,
            'reference' => null,
            'note' => 'دریافت اولیه هنگام ثبت فاکتور نسیه #'.$order->order_number,
            'idempotency_key' => 'pos-initial-'.$order->order_number,
            'allocations' => [['order_id' => $order->id, 'amount' => $amount]],
        ], $actor);

        $order->unsetRelation('payments');
    }

    /**
     * Record the authoritative POS payment event exactly once.
     * Cash/Card Reader are operator-confirmed; Snappfood is already paid by the customer.
     */
    private function recordPosPayment(Order $order, User $actor): void
    {
        if (SalesChannel::query()->whereKey($order->sales_channel_id)->value('code') !== 'pos') {
            return;
        }

        // A deferred (credit) invoice is intentionally unpaid until an operator
        // records a customer receipt against it.
        if ($order->isDeferredSettlement()) {
            return;
        }

        $isCashOrCardReader = in_array($order->payment_method, [PaymentMethod::Cash, PaymentMethod::Pos], true);
        $isSnappfoodOnline = (bool) $order->is_snappfood && $order->payment_method === PaymentMethod::Online;

        if (! $isCashOrCardReader && ! $isSnappfoodOnline) {
            return;
        }

        if (Payment::query()->where('order_id', $order->id)->exists()) {
            return;
        }

        $provider = $isSnappfoodOnline ? 'Snappfood' : $order->payment_method->value;
        $requestState = $isSnappfoodOnline ? 'snappfood_paid' : 'manual_settled';
        $payment = Payment::query()->create([
            'order_id' => $order->id,
            'customer_id' => $order->customer_id,
            'provider' => $provider,
            'status' => PaymentStatus::Paid,
            'amount' => $order->total_amount,
            'currency' => 'IRT',
            'request_state' => $requestState,
            'paid_at' => now('UTC'),
            'version' => 1,
        ]);

        $order->unsetRelation('payments');
        $order->load('payments');

        $this->auditLogger->record(
            action: $isSnappfoodOnline ? 'payment.snappfood_recorded' : 'payment.pos_tender_settled',
            resourceType: 'payment',
            resourceId: (string) $payment->id,
            after: [
                'order_id' => $order->id,
                'order_number' => $order->order_number,
                'payment_method' => $order->payment_method->value,
                'provider' => $provider,
                'amount' => $order->total_amount,
                'currency' => 'IRT',
                'request_state' => $requestState,
                'is_snappfood' => (bool) $order->is_snappfood,
            ],
            actor: $actor,
        );
    }

    /**
     * @param  list<array<string, mixed>>  $items
     */
    private function replaceItems(Order $order, array $items, User $actor): void
    {
        $businessDate = $order->delivery_date?->toDateString()
            ?? $order->created_at?->timezone(config('otragh.timezone', 'Asia/Tehran'))->toDateString()
            ?? BusinessDate::today();

        foreach ($order->items as $existing) {
            if ($existing->menu_item_id === null) {
                continue;
            }
            $menuItem = MenuItem::query()->find($existing->menu_item_id);
            if ($menuItem === null || ! $menuItem->tracks_daily_stock) {
                continue;
            }
            $inventory = DailyInventory::query()
                ->where('menu_item_id', $existing->menu_item_id)
                ->whereDate('business_date', $businessDate)
                ->lockForUpdate()
                ->first();
            if ($inventory !== null) {
                $inventory->sold_quantity = Quantity::maxZero(Quantity::sub($inventory->sold_quantity, $existing->quantity));
                $inventory->bumpVersion();
                $inventory->save();
            }
        }

        $order->items()->each(function ($item): void {
            $item->options()->delete();
            $item->delete();
        });

        foreach ($items as $index => $line) {
            $menuItem = MenuItem::query()->findOrFail($line['menu_item_id']);
            $quantity = $menuItem->salesUnit()->normalizeOrderQuantity($line['quantity'], 'items.'.$index.'.quantity');
            $unitPrice = (int) ($line['unit_price'] ?? $menuItem->price);
            $lineSubtotal = Quantity::lineTotal($unitPrice, $quantity);

            if ($menuItem->tracks_daily_stock) {
                $inventory = DailyInventory::query()
                    ->where('menu_item_id', $menuItem->id)
                    ->whereDate('business_date', $businessDate)
                    ->lockForUpdate()
                    ->first();
                if ($inventory === null || Quantity::cmp($inventory->availableQuantity(), $quantity) < 0) {
                    throw ValidationException::withMessages([
                        'items' => ["Insufficient stock for {$menuItem->name}."],
                    ]);
                }
                $inventory->sold_quantity = Quantity::add($inventory->sold_quantity, $quantity);
                $inventory->bumpVersion();
                $inventory->save();

                InventoryMovement::query()->create([
                    'menu_item_id' => $menuItem->id,
                    'daily_inventory_id' => $inventory->id,
                    'type' => InventoryMovementType::Sale,
                    'quantity_delta' => Quantity::sub(0, $quantity),
                    'reason' => 'admin order edit',
                    'actor_user_id' => $actor->id,
                    'idempotency_key' => (string) Str::uuid(),
                    'meta' => ['order_id' => $order->id],
                    'created_at' => BusinessDate::nowUtc(),
                ]);
            }

            $order->items()->create([
                'menu_item_id' => $menuItem->id,
                'name' => $menuItem->name,
                'unit' => $menuItem->unit->value,
                'unit_price' => $unitPrice,
                'quantity' => $quantity,
                'line_subtotal' => $lineSubtotal,
                'tax_amount' => 0,
                'discount_amount' => 0,
                'sort_order' => $index,
            ]);
        }
    }

    private function reverseInventoryAndCoupon(Order $order, string $reason, User $actor): void
    {
        $businessDate = $order->delivery_date?->toDateString() ?? $order->created_at?->timezone(config('otragh.timezone', 'Asia/Tehran'))->toDateString()
            ?? BusinessDate::today();

        foreach ($order->items as $item) {
            if ($item->menu_item_id === null) {
                continue;
            }
            $menuItem = MenuItem::query()->find($item->menu_item_id);
            if ($menuItem === null || ! $menuItem->tracks_daily_stock) {
                continue;
            }

            $inventory = DailyInventory::query()
                ->where('menu_item_id', $item->menu_item_id)
                ->whereDate('business_date', $businessDate)
                ->lockForUpdate()
                ->first();

            if ($inventory === null) {
                continue;
            }

            $inventory->sold_quantity = Quantity::maxZero(Quantity::sub($inventory->sold_quantity, $item->quantity));
            $inventory->bumpVersion();
            $inventory->save();

            InventoryMovement::query()->create([
                'menu_item_id' => $item->menu_item_id,
                'daily_inventory_id' => $inventory->id,
                'type' => InventoryMovementType::Reversal,
                'quantity_delta' => $item->quantity,
                'reason' => $reason,
                'actor_user_id' => $actor->id,
                'idempotency_key' => (string) Str::uuid(),
                'meta' => ['order_id' => $order->id, 'order_item_id' => $item->id],
                'created_at' => BusinessDate::nowUtc(),
            ]);
        }

        if ($order->redemption !== null && $order->redemption->status === CouponRedemptionStatus::Applied) {
            $order->redemption->forceFill([
                'status' => CouponRedemptionStatus::Released,
                'released_at' => now('UTC'),
            ])->save();
        }
    }

    public function submitFeedback(Order $order, int $rating, ?string $comment): Order
    {
        if ($order->feedback_at !== null) {
            throw ValidationException::withMessages([
                'feedback' => ['Feedback already submitted.'],
            ]);
        }

        $order->forceFill([
            'feedback_rating' => $rating,
            'feedback_comment' => $comment,
            'feedback_at' => now('UTC'),
        ]);
        $order->bumpVersion();
        $order->save();

        return $order->fresh();
    }

    /**
     * @param  list<array{menu_item_id:int,quantity:mixed,tracks_daily_stock?:bool}>  $lines
     */
    private function consumeStock(array $lines, string $businessDate, User $actor): void
    {
        $needed = [];
        foreach ($lines as $line) {
            if (! ($line['tracks_daily_stock'] ?? false)) {
                $item = MenuItem::query()->find($line['menu_item_id']);
                if ($item === null || ! $item->tracks_daily_stock) {
                    continue;
                }
            }
            $item = MenuItem::query()->find($line['menu_item_id']);
            if ($item === null || ! $item->tracks_daily_stock) {
                continue;
            }
            $needed[$item->id] = Quantity::add($needed[$item->id] ?? 0, $line['quantity']);
        }

        ksort($needed);

        foreach ($needed as $menuItemId => $qty) {
            $inventory = DailyInventory::query()
                ->where('menu_item_id', $menuItemId)
                ->whereDate('business_date', $businessDate)
                ->lockForUpdate()
                ->first();

            if ($inventory === null || Quantity::cmp($inventory->availableQuantity(), $qty) < 0) {
                throw new HttpException(409, 'Insufficient stock for one or more items.');
            }

            $inventory->sold_quantity = Quantity::add($inventory->sold_quantity, $qty);
            $inventory->bumpVersion();
            $inventory->save();

            InventoryMovement::query()->create([
                'menu_item_id' => $menuItemId,
                'daily_inventory_id' => $inventory->id,
                'type' => InventoryMovementType::Sale,
                'quantity_delta' => Quantity::sub(0, $qty),
                'reason' => 'order_sale',
                'actor_user_id' => $actor->id,
                'idempotency_key' => (string) Str::uuid(),
                'meta' => ['business_date' => $businessDate],
                'created_at' => BusinessDate::nowUtc(),
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    private function resolveAddressSnapshot(array $input, Customer $customer): array
    {
        if (! empty($input['address_id'])) {
            $address = CustomerAddress::query()
                ->where('customer_id', $customer->id)
                ->whereKey($input['address_id'])
                ->firstOrFail();

            return [
                'label' => $address->label,
                'recipient_name' => $address->recipient_name,
                'recipient_phone' => $address->recipient_phone,
                'address_line' => $address->address_line,
                'postal_code' => $address->postal_code,
                'latitude' => $address->latitude,
                'longitude' => $address->longitude,
            ];
        }

        $delivery = $input['delivery_address'] ?? null;
        if (! is_array($delivery) || empty($delivery['address_line']) || empty($delivery['recipient_name']) || empty($delivery['recipient_phone'])) {
            throw ValidationException::withMessages([
                'delivery_address' => ['A delivery address is required.'],
            ]);
        }

        return [
            'label' => $delivery['label'] ?? 'تحویل',
            'recipient_name' => $delivery['recipient_name'],
            'recipient_phone' => PhoneNormalizer::normalize($delivery['recipient_phone']) ?? $delivery['recipient_phone'],
            'address_line' => $delivery['address_line'],
            'postal_code' => $delivery['postal_code'] ?? null,
            'latitude' => $delivery['latitude'] ?? null,
            'longitude' => $delivery['longitude'] ?? null,
        ];
    }

    private function nextOrderNumber(): string
    {
        return SequentialIdentifiers::nextInvoiceNumber(
            Order::query()->pluck('order_number')
        );
    }
}
