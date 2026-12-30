<?php

namespace App\Services\Customer;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Payment;
use App\Models\StoreSetting;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Legal\MarketingConsentService;
use App\Support\CustomerSearchNormalizer;
use App\Support\CustomerSubscriptionCode;
use App\Support\PhoneNormalizer;
use App\Support\SequentialIdentifiers;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class AdminCustomerService
{
    private const INACTIVE_DAYS = 30;

    public function __construct(
        private readonly CustomerAddressService $addresses,
        private readonly AuditLogger $auditLogger,
        private readonly CustomerFinancialSummary $financialSummary,
        private readonly MarketingConsentService $marketingConsent,
    ) {
        // Dependencies are initialized through constructor property promotion.
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function list(array $filters): LengthAwarePaginator
    {
        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);
        $query = Customer::query();

        if (empty($filters['include_archived'])) {
            $query->whereNull('archived_at');
        }

        if (empty($filters['search']) === false) {
            $searchText = CustomerSearchNormalizer::text((string) $filters['search']);
            $searchPhone = CustomerSearchNormalizer::phone((string) $filters['search']);
            $textPattern = '%'.$searchText.'%';
            $phonePattern = '%'.$searchPhone.'%';

            $query->where(function (Builder $builder) use ($searchText, $searchPhone, $textPattern, $phonePattern): void {
                if (strlen($searchText) > 0) {
                    $builder->where('search_name', 'like', $textPattern)
                        ->orWhere('search_codes', 'like', $textPattern);
                }

                if (strlen($searchPhone) > 0) {
                    if (strlen($searchText) > 0) {
                        $builder->orWhere('search_phone', 'like', $phonePattern);
                    } else {
                        $builder->where('search_phone', 'like', $phonePattern);
                    }
                }

                if (strlen($searchText) === 0 && strlen($searchPhone) === 0) {
                    $builder->whereRaw('1 = 0');
                }
            });
        }

        $lifecycleSettings = StoreSetting::query()->first(['customer_churn_days', 'customer_churn_min_orders']);
        $churnDays = (int) ($lifecycleSettings?->customer_churn_days ?? 90);
        $churnMinOrders = (int) ($lifecycleSettings?->customer_churn_min_orders ?? 3);
        $query->withMax([
            'orders as last_purchase_at' => fn (Builder $ordersQuery) => $ordersQuery
                ->where('status', OrderStatus::Completed->value),
        ], 'created_at')->withCount([
            'orders as completed_orders_count' => fn (Builder $ordersQuery) => $ordersQuery
                ->where('status', OrderStatus::Completed->value),
        ]);

        $this->applySegment($query, (string) ($filters['segment'] ?? 'all'), $churnDays, $churnMinOrders);

        if (empty($filters['from']) === false) {
            $query->where('created_at', '>=', $filters['from']);
        }

        if (empty($filters['to']) === false) {
            $query->where('created_at', '<=', $filters['to']);
        }

        $sort = in_array($filters['sort'] ?? null, ['created_at', 'name', 'total_orders', 'total_spent', 'last_purchase_at', 'outstanding'], true)
            ? $filters['sort']
            : 'created_at';
        $direction = ($filters['direction'] ?? 'desc') === 'asc' ? 'asc' : 'desc';

        if ($sort === 'total_orders') {
            $query->orderBy(
                Order::query()
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('customer_id', 'customers.id')
                    ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]),
                $direction,
            );
        } elseif ($sort === 'outstanding') {
            $paymentTotals = DB::table('payments')
                ->select('order_id', 'customer_id')
                ->selectRaw(
                    'COUNT(*) as payment_count, SUM(CASE WHEN status = ? THEN amount ELSE 0 END) as paid_amount',
                    [PaymentStatus::Paid->value],
                )
                ->groupBy('customer_id', 'order_id');

            $legacyPos = 'COALESCE(payment_totals.payment_count, 0) = 0 '.
                "AND customer_channels.code = 'pos' ".
                "AND customer_orders.settlement_terms = 'immediate' ".
                "AND customer_orders.payment_method IN ('cash', 'pos')";
            $paidAmount = 'COALESCE(payment_totals.paid_amount, 0)';
            $outstandingAmount = DB::table('orders as customer_orders')
                ->leftJoin('sales_channels as customer_channels', 'customer_channels.id', '=', 'customer_orders.sales_channel_id')
                ->leftJoinSub($paymentTotals, 'payment_totals', function ($join): void {
                    $join->on('payment_totals.order_id', '=', 'customer_orders.id')
                        ->on('payment_totals.customer_id', '=', 'customer_orders.customer_id');
                })
                ->whereColumn('customer_orders.customer_id', 'customers.id')
                ->whereNotIn('customer_orders.status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value])
                ->selectRaw(
                    'COALESCE(SUM(CASE WHEN '.$legacyPos.' THEN 0 '.
                    'WHEN customer_orders.total_amount > ('.$paidAmount.') '.
                    'THEN customer_orders.total_amount - ('.$paidAmount.') ELSE 0 END), 0)'
                );

            $query->orderBy($outstandingAmount, $direction);
        } elseif ($sort === 'total_spent') {
            $query->orderBy(
                Payment::query()
                    ->join('orders as customer_orders', 'customer_orders.id', '=', 'payments.order_id')
                    ->selectRaw('COALESCE(SUM(payments.amount), 0)')
                    ->whereColumn('customer_orders.customer_id', 'customers.id')
                    ->where('payments.status', PaymentStatus::Paid->value)
                    ->whereNotIn('customer_orders.status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value]),
                $direction,
            );
        } else {
            $query->orderBy($sort, $direction);
        }

        $this->marketingConsent->withCurrentConsentExists($query);
        $paginator = $query->with('addresses')->paginate($perPage);
        $summaries = $this->financialSummary->calculateMany($paginator->getCollection()->pluck('id')->all());

        $churnThreshold = Carbon::now('UTC')->subDays($churnDays);
        foreach ($paginator->getCollection() as $customer) {
            $customer->setAttribute('financial_summary', $summaries[(int) $customer->id]);
            $lastPurchaseAt = $customer->getAttribute('last_purchase_at');
            $customer->setAttribute(
                'is_churn_risk',
                $lastPurchaseAt !== null
                    && (int) $customer->getAttribute('completed_orders_count') >= $churnMinOrders
                    && Carbon::parse($lastPurchaseAt, 'UTC')->lt($churnThreshold),
            );
        }

        return $paginator;
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function create(array $input, User $actor): Customer
    {
        $normalizedPhone = PhoneNormalizer::normalize($input['phone']);

        $taken = Customer::query()->where('normalized_phone', $normalizedPhone)->exists();
        if ($taken) {
            throw ValidationException::withMessages([
                'phone' => ['This phone number is already registered.'],
            ]);
        }

        return DB::transaction(function () use ($input, $normalizedPhone, $actor): Customer {
            [$code, $isManual] = $this->resolveCreateCode(
                array_key_exists('customer_code', $input) && is_string($input['customer_code'])
                    ? $input['customer_code']
                    : null
            );

            $customer = Customer::query()->create([
                'normalized_phone' => $normalizedPhone,
                'membership_code' => $code,
                'customer_code' => $code,
                'customer_code_is_manual' => $isManual,
                'name' => $input['name'],
                'birth_date' => $input['birth_date'] ?? null,
                'gender' => $input['gender'] ?? null,
                'notes' => $input['notes'] ?? null,
                'customer_source' => $input['customer_source'] ?? 'direct',
                'created_by_admin' => true,
                'claimed_at' => null,
                'user_id' => null,
                'total_orders' => 0,
                'total_spent' => 0,
                'version' => 1,
            ]);

            foreach ($this->normalizeAddressInputs($input) as $addressInput) {
                $this->addresses->create($customer, $addressInput, $actor);
            }

            $this->auditLogger->record(
                action: 'customer.admin.create',
                resourceType: 'customer',
                resourceId: (string) $customer->id,
                after: [
                    'membership_code' => $customer->membership_code,
                    'customer_code' => $customer->customer_code,
                    'customer_code_is_manual' => $customer->customer_code_is_manual,
                    'normalized_phone' => $customer->normalized_phone,
                    'gender' => $customer->gender,
                ],
                actor: $actor,
            );

            return $customer->fresh(['addresses']);
        });
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function update(Customer $customer, array $input, User $actor): Customer
    {
        $customer->assertVersion($input['version'] ?? null);

        return DB::transaction(function () use ($customer, $input, $actor): Customer {
            $before = $customer->only(['name', 'normalized_phone', 'birth_date', 'gender', 'notes', 'customer_source', 'customer_code', 'customer_code_is_manual', 'version']);

            if (array_key_exists('name', $input)) {
                $customer->name = $input['name'];
            }

            if (array_key_exists('birth_date', $input)) {
                $customer->birth_date = $input['birth_date'];
            }

            if (array_key_exists('gender', $input)) {
                $customer->gender = $input['gender'];
            }

            if (array_key_exists('notes', $input)) {
                $customer->notes = $input['notes'];
            }

            if (array_key_exists('customer_source', $input)) {
                $customer->customer_source = $input['customer_source'];
            }

            if (array_key_exists('customer_code', $input)) {
                $raw = $input['customer_code'];
                $this->applyCustomerCodeChange(
                    $customer,
                    is_string($raw) ? $raw : null
                );
            }

            if (array_key_exists('phone', $input) && $input['phone'] !== null) {
                $this->applyPhoneChange($customer, (string) $input['phone']);
            }

            $customer->bumpVersion();
            $customer->save();

            if ($customer->isClaimed() && $customer->user !== null
                && ($customer->user->name !== $customer->name || $customer->user->phone !== $customer->normalized_phone)) {
                $customer->user->forceFill([
                    'name' => $customer->name,
                    'phone' => $customer->normalized_phone,
                ])->save();
            }

            // Only touch addresses when the address key is present; omit keeps existing rows.
            if (array_key_exists('address', $input) && is_array($input['address'])) {
                $line = trim((string) ($input['address']['address_line'] ?? ''));
                if ($line !== '') {
                    $default = $customer->addresses()->where('is_default', true)->first()
                        ?? $customer->addresses()->first();
                    if ($default === null) {
                        $this->addresses->create($customer, [
                            'label' => $input['address']['label'] ?? 'منزل',
                            'recipient_name' => $input['address']['recipient_name'] ?? $customer->name,
                            'recipient_phone' => $input['address']['recipient_phone'] ?? $customer->normalized_phone,
                            'address_line' => $line,
                            'is_default' => true,
                        ], $actor);
                    } else {
                        $this->addresses->update($default, [
                            'version' => $default->version,
                            'label' => $input['address']['label'] ?? $default->label,
                            'recipient_name' => $input['address']['recipient_name'] ?? $default->recipient_name,
                            'recipient_phone' => $input['address']['recipient_phone'] ?? $default->recipient_phone,
                            'address_line' => $line,
                            'is_default' => true,
                        ], $actor);
                    }
                }
            }

            $this->auditLogger->record(
                action: 'customer.admin.update',
                resourceType: 'customer',
                resourceId: (string) $customer->id,
                before: $before,
                after: $customer->only(['name', 'normalized_phone', 'birth_date', 'gender', 'notes', 'customer_source', 'customer_code', 'customer_code_is_manual', 'version']),
                actor: $actor,
            );

            return $customer->fresh(['addresses']);
        });
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function archive(Customer $customer, array $input, User $actor): Customer
    {
        $customer->assertVersion($input['version'] ?? null);

        if ($customer->isArchived()) {
            throw ValidationException::withMessages([
                'customer' => ['Customer is already archived.'],
            ]);
        }

        return DB::transaction(function () use ($customer, $input, $actor): Customer {
            $this->anonymize($customer, (string) $input['reason'], $actor);

            return $customer->fresh();
        });
    }

    /**
     * Move all orders from the source customer to the target, then archive the source.
     *
     * @param  array<string, mixed>  $input
     */
    public function merge(Customer $source, array $input, User $actor): Customer
    {
        $source->assertVersion($input['version'] ?? null);

        $target = (new Customer)->resolveRouteBinding((string) $input['target_customer_id']);

        if ($target === null) {
            throw ValidationException::withMessages([
                'target_customer_id' => ['Target customer was not found.'],
            ]);
        }

        if ($target->id === $source->id) {
            throw ValidationException::withMessages([
                'target_customer_id' => ['A customer cannot be merged into itself.'],
            ]);
        }

        if ($source->isArchived()) {
            throw ValidationException::withMessages([
                'customer' => ['Source customer is already archived.'],
            ]);
        }

        return DB::transaction(function () use ($source, $target, $actor): Customer {
            $movedOrders = Order::query()->where('customer_id', $source->id)->update([
                'customer_id' => $target->id,
            ]);

            $target->forceFill([
                'total_orders' => $target->total_orders + $source->total_orders,
                'total_spent' => $target->total_spent + $source->total_spent,
            ]);
            $target->bumpVersion();
            $target->save();

            $this->anonymize($source, "merged_into_customer_{$target->id}", $actor, ['total_orders' => 0, 'total_spent' => 0]);

            $this->auditLogger->record(
                action: 'customer.merge',
                resourceType: 'customer',
                resourceId: (string) $target->id,
                before: ['source_customer_id' => $source->id],
                after: ['moved_orders' => $movedOrders, 'target_total_orders' => $target->total_orders],
                actor: $actor,
            );

            return $target->fresh();
        });
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function ordersFor(Customer $customer, array $filters): LengthAwarePaginator
    {
        $perPage = min(max((int) ($filters['per_page'] ?? 25), 1), 100);
        $query = Order::query()->where('customer_id', $customer->id)->with(['salesChannel', 'payments']);

        if (empty($filters['status']) === false) {
            $query->where('status', $filters['status']);
        }

        $query->orderByDesc('created_at');

        return $query->paginate($perPage);
    }

    /**
     * @param  array<string, int>  $extraAttributes
     */
    private function anonymize(Customer $customer, string $reason, User $actor, array $extraAttributes = []): void
    {
        $before = $customer->only(['name', 'normalized_phone']);

        $customer->forceFill([
            ...$extraAttributes,
            'name' => 'مشتری حذف‌شده #'.$customer->id,
            'normalized_phone' => sprintf('ARCHIVED-%d', $customer->id),
            'archived_at' => now('UTC'),
        ]);
        $customer->bumpVersion();
        $customer->save();

        if ($customer->user_id !== null) {
            User::query()->whereKey($customer->user_id)->update([
                'name' => $customer->name,
                'phone' => $customer->normalized_phone,
            ]);
            DB::table('sessions')->where('user_id', $customer->user_id)->delete();
        }

        $this->auditLogger->record(
            action: 'customer.archive',
            resourceType: 'customer',
            resourceId: (string) $customer->id,
            before: $before,
            after: ['reason' => $reason, 'archived_at' => $customer->archived_at?->toIso8601String()],
            actor: $actor,
        );
    }

    /**
     * @return array{0: string, 1: bool}
     */
    private function resolveCreateCode(?string $raw): array
    {
        $parsed = CustomerSubscriptionCode::parseOptional($raw);
        if ($parsed === null) {
            $code = SequentialIdentifiers::nextAutoCustomerCode(
                Customer::query()->lockForUpdate()->pluck('customer_code')
            );

            return [$code, false];
        }

        $this->assertCustomerCodeAvailable($parsed);

        return [$parsed, true];
    }

    private function applyCustomerCodeChange(Customer $customer, ?string $raw): void
    {
        $parsed = CustomerSubscriptionCode::parseOptional($raw);
        if ($parsed === null) {
            $code = SequentialIdentifiers::nextAutoCustomerCode(
                Customer::query()
                    ->lockForUpdate()
                    ->where('id', '!=', $customer->id)
                    ->pluck('customer_code')
            );
            $customer->customer_code = $code;
            $customer->membership_code = $code;
            $customer->customer_code_is_manual = false;

            return;
        }

        if ($parsed === $customer->customer_code) {
            return;
        }

        $this->assertCustomerCodeAvailable($parsed, $customer->id);
        $customer->customer_code = $parsed;
        $customer->membership_code = $parsed;
        $customer->customer_code_is_manual = true;
    }

    private function assertCustomerCodeAvailable(string $code, ?int $ignoreId = null): void
    {
        if (CustomerSubscriptionCode::isValidShape($code) === false) {
            throw ValidationException::withMessages([
                'customer_code' => [CustomerSubscriptionCode::INVALID_MESSAGE],
            ]);
        }

        $taken = Customer::query()
            ->lockForUpdate()
            ->where(function ($query) use ($code): void {
                $query->where('customer_code', $code)
                    ->orWhere('membership_code', $code);
            })
            ->when($ignoreId !== null, fn ($query) => $query->where('id', '!=', $ignoreId))
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages([
                'customer_code' => [CustomerSubscriptionCode::DUPLICATE_MESSAGE],
            ]);
        }
    }

    private function applyPhoneChange(Customer $customer, string $phone): void
    {
        $normalized = PhoneNormalizer::normalize($phone);

        $taken = Customer::query()
            ->where('normalized_phone', $normalized)
            ->where('id', '!=', $customer->id)
            ->exists();

        if ($taken) {
            throw ValidationException::withMessages([
                'phone' => ['This phone number is already registered.'],
            ]);
        }

        $customer->normalized_phone = $normalized;
    }

    /**
     * @param  array<string, mixed>  $input
     * @return list<array<string, mixed>>
     */
    private function normalizeAddressInputs(array $input): array
    {
        if (isset($input['addresses']) && is_array($input['addresses'])) {
            return array_values($input['addresses']);
        }

        if (isset($input['address']) && is_array($input['address'])) {
            return [$input['address']];
        }

        return [];
    }

    /**
     * @param  Builder<Customer>  $query
     */
    private function applySegment(Builder $query, string $segment, int $churnDays, int $churnMinOrders): void
    {
        match ($segment) {
            'birthday_today' => $this->applyBirthdayToday($query),
            'inactive' => $this->applyInactivity($query, self::INACTIVE_DAYS),
            'churn' => $this->applyInactivity($query, $churnDays, $churnMinOrders),
            default => null,
        };
    }

    /**
     * @param  Builder<Customer>  $query
     */
    private function applyBirthdayToday(Builder $query): void
    {
        $today = Carbon::now(config('otragh.timezone', 'Asia/Tehran'));

        $query->whereNotNull('birth_date')
            ->whereMonth('birth_date', $today->month)
            ->whereDay('birth_date', $today->day);
    }

    /**
     * @param  Builder<Customer>  $query
     */
    private function applyInactivity(Builder $query, int $days, int $minimumCompletedOrders = 1): void
    {
        $threshold = Carbon::now('UTC')->subDays($days);

        $query->whereHas('orders', function (Builder $ordersQuery): void {
            $ordersQuery->where('status', OrderStatus::Completed->value);
        }, '>=', $minimumCompletedOrders)->whereDoesntHave('orders', function (Builder $ordersQuery) use ($threshold): void {
            $ordersQuery->where('status', OrderStatus::Completed->value)
                ->where('created_at', '>=', $threshold);
        });
    }
}
