<?php

namespace App\Services\Customer;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\CustomerReceiptAllocation;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Records immutable customer receipts and allocates them to invoices.
 *
 * Every allocation writes an authoritative paid Payment row, so the customer
 * balance, invoice history and reports keep one definition of "paid".
 */
final class CustomerReceiptService
{
    public const TENDERS = ['cash', 'pos', 'online', 'other'];

    public function __construct(private readonly AuditLogger $auditLogger) {}

    /**
     * @param  array{amount: int, tender: string, reference?: string|null, note?: string|null, received_at?: string|null, idempotency_key?: string|null, allocations: array<int, array{order_id: int|string, amount: int}>}  $input
     * @return array{receipt: CustomerReceipt, created: bool}
     */
    public function record(Customer $customer, array $input, User $actor): array
    {
        $idempotencyKey = isset($input['idempotency_key']) && $input['idempotency_key'] !== ''
            ? (string) $input['idempotency_key']
            : null;

        $amount = (int) $input['amount'];
        $receivedAt = isset($input['received_at'])
            ? Carbon::parse($input['received_at'], 'UTC')
            : Carbon::now('UTC');
        $requestFingerprint = $this->requestFingerprint($customer, $input);

        try {
            return DB::transaction(function () use ($customer, $input, $actor, $amount, $receivedAt, $idempotencyKey, $requestFingerprint): array {
                // Serialize receipts for one customer so two operators cannot over-allocate
                // the same invoice balance at the same time.
                Customer::query()->whereKey($customer->id)->lockForUpdate()->firstOrFail();

                if ($idempotencyKey !== null) {
                    $existing = CustomerReceipt::query()
                        ->where('idempotency_key', $idempotencyKey)
                        ->lockForUpdate()
                        ->first();

                    if ($existing !== null) {
                        $this->assertIdempotencyReplayMatches($existing, $customer, $input, $requestFingerprint);

                        return ['receipt' => $existing->load('allocations'), 'created' => false];
                    }
                }

                $allocations = collect($input['allocations'])
                    ->map(fn (array $row): array => [
                        'order_id' => (int) $row['order_id'],
                        'amount' => (int) $row['amount'],
                    ])
                    ->sortBy('order_id')
                    ->values();

                $allocatedTotal = (int) $allocations->sum('amount');
                if ($allocatedTotal > $amount) {
                    throw ValidationException::withMessages([
                        'allocations' => ['مجموع تخصیص‌ها نمی‌تواند از مبلغ رسید بیشتر باشد.'],
                    ]);
                }

                $orders = Order::query()
                    ->whereIn('id', $allocations->pluck('order_id')->all())
                    ->lockForUpdate()
                    ->get()
                    ->keyBy('id');

                $receipt = CustomerReceipt::query()->create([
                    'customer_id' => $customer->id,
                    'amount' => $amount,
                    'currency' => 'IRT',
                    'tender' => (string) $input['tender'],
                    'reference' => $input['reference'] ?? null,
                    'note' => $input['note'] ?? null,
                    'received_at' => $receivedAt,
                    'recorded_by_user_id' => $actor->id,
                    'idempotency_key' => $idempotencyKey,
                    'request_fingerprint' => $requestFingerprint,
                ]);

                foreach ($allocations as $row) {
                    /** @var Order|null $order */
                    $order = $orders->get($row['order_id']);

                    if ($order === null || (int) $order->customer_id !== (int) $customer->id) {
                        throw ValidationException::withMessages([
                            'allocations' => ['فاکتور انتخاب‌شده به این مشتری تعلق ندارد.'],
                        ]);
                    }

                    if (in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)) {
                        throw ValidationException::withMessages([
                            'allocations' => ['برای فاکتور لغوشده یا باطل‌شده نمی‌توان دریافت ثبت کرد.'],
                        ]);
                    }

                    $paid = (int) Payment::query()
                        ->where('order_id', $order->id)
                        ->where('status', PaymentStatus::Paid)
                        ->sum('amount');
                    $remaining = max(0, (int) $order->total_amount - $paid);

                    if ($row['amount'] > $remaining) {
                        throw ValidationException::withMessages([
                            'allocations' => ['مبلغ تخصیص از مانده فاکتور بیشتر است.'],
                        ]);
                    }

                    $payment = Payment::query()->create([
                        'order_id' => $order->id,
                        'active_order_id' => null,
                        'customer_id' => $customer->id,
                        'provider' => 'manual_receipt',
                        'status' => PaymentStatus::Paid,
                        'request_state' => 'terminal',
                        'amount' => $row['amount'],
                        'currency' => 'IRT',
                        'ref_id' => $input['reference'] ?? null,
                        'paid_at' => $receivedAt,
                        'version' => 1,
                    ]);

                    CustomerReceiptAllocation::query()->create([
                        'receipt_id' => $receipt->id,
                        'order_id' => $order->id,
                        'amount' => $row['amount'],
                        'payment_id' => $payment->id,
                    ]);
                }

                $this->auditLogger->record(
                    action: 'customer.receipt.recorded',
                    resourceType: 'customer_receipt',
                    resourceId: (string) $receipt->id,
                    after: [
                        'customer_id' => $customer->id,
                        'amount' => $amount,
                        'tender' => $input['tender'],
                        'allocated_total' => $allocatedTotal,
                    ],
                    actor: $actor,
                );

                return ['receipt' => $receipt->load('allocations'), 'created' => true];
            });
        } catch (QueryException $exception) {
            if ($idempotencyKey === null || ! $this->isIdempotencyUniqueViolation($exception)) {
                throw $exception;
            }

            // A concurrent request with the same key may win the unique index
            // after our transaction's first lookup. Resolve it as an idempotent replay.
            $existing = CustomerReceipt::query()->where('idempotency_key', $idempotencyKey)->first();
            if ($existing === null) {
                throw $exception;
            }

            $this->assertIdempotencyReplayMatches($existing, $customer, $input, $requestFingerprint);

            return ['receipt' => $existing->load('allocations'), 'created' => false];
        }
    }

    /**
     * Canonicalize a receipt attempt so equivalent allocation orderings hash identically.
     * received_at is included only when the caller supplied it; server-generated timestamps
     * must not make an otherwise identical retry look like a different request.
     *
     * @param  array<string, mixed>  $input
     */
    private function requestFingerprint(Customer $customer, array $input): string
    {
        $payload = [
            'customer_id' => (int) $customer->id,
            'amount' => (int) $input['amount'],
            'tender' => (string) $input['tender'],
            'reference' => $input['reference'] ?? null,
            'note' => $input['note'] ?? null,
            'allocations' => $this->normalizeAllocations($input['allocations'] ?? []),
        ];

        if (isset($input['received_at'])) {
            $payload['received_at'] = Carbon::parse($input['received_at'], 'UTC')
                ->utc()
                ->format('Y-m-d\\TH:i:s.u\\Z');
        }

        return hash('sha256', json_encode(
            $payload,
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES,
        ));
    }

    /**
     * @param  array<int, array{order_id: int|string, amount: int|string}>  $allocations
     * @return array<int, array{order_id: int, amount: int}>
     */
    private function normalizeAllocations(array $allocations): array
    {
        return collect($allocations)
            ->map(fn (array $row): array => [
                'order_id' => (int) $row['order_id'],
                'amount' => (int) $row['amount'],
            ])
            ->sortBy('order_id')
            ->values()
            ->all();
    }

    /**
     * Rejects a reused key unless it identifies the exact same receipt attempt.
     * Legacy rows without a stored fingerprint are compared against their immutable
     * receipt and allocation fields before they can be replayed.
     *
     * @param  array<string, mixed>  $input
     */
    private function assertIdempotencyReplayMatches(
        CustomerReceipt $existing,
        Customer $customer,
        array $input,
        string $requestFingerprint,
    ): void {
        if ((int) $existing->customer_id !== (int) $customer->id) {
            throw ValidationException::withMessages([
                'idempotency_key' => ['کلید تکرار قبلاً برای مشتری دیگری استفاده شده است.'],
            ]);
        }

        if ($existing->request_fingerprint !== null) {
            $matches = hash_equals($existing->request_fingerprint, $requestFingerprint);
        } else {
            $existing->loadMissing('allocations');
            $expected = [
                'amount' => (int) $input['amount'],
                'tender' => (string) $input['tender'],
                'reference' => $input['reference'] ?? null,
                'note' => $input['note'] ?? null,
                'allocations' => $this->normalizeAllocations($input['allocations'] ?? []),
            ];
            $actual = [
                'amount' => (int) $existing->amount,
                'tender' => (string) $existing->tender,
                'reference' => $existing->reference,
                'note' => $existing->note,
                'allocations' => $this->normalizeAllocations(
                    $existing->allocations->map(fn (CustomerReceiptAllocation $allocation): array => [
                        'order_id' => (int) $allocation->order_id,
                        'amount' => (int) $allocation->amount,
                    ])->all(),
                ),
            ];
            $matches = $expected === $actual;

            if ($matches && isset($input['received_at'])) {
                $requestedAt = Carbon::parse($input['received_at'], 'UTC');
                $matches = $existing->received_at?->equalTo($requestedAt) ?? false;
            }
        }

        if (! $matches) {
            throw ValidationException::withMessages([
                'idempotency_key' => ['کلید تکرار قبلاً با محتوای متفاوت استفاده شده است.'],
            ]);
        }
    }

    private function isIdempotencyUniqueViolation(QueryException $exception): bool
    {
        $message = strtolower($exception->getMessage());

        return str_contains($message, 'customer_receipts_idempotency_key_unique')
            || str_contains($message, 'customer_receipts.idempotency_key');
    }

    /**
     * @return array{receipts: array<int, array<string, mixed>>, allocated_total: int, unallocated_credit: int, reversed_total: int}
     */
    public function listFor(Customer $customer): array
    {
        $receipts = CustomerReceipt::query()
            ->where('customer_id', $customer->id)
            ->with('allocations')
            ->orderByDesc('received_at')
            ->orderByDesc('id')
            ->get();

        // Keep reversed receipts visible in history, but exclude them (and their
        // reversed allocations) from the active customer-credit totals.
        $activeReceipts = $receipts->filter(static fn (CustomerReceipt $receipt): bool => $receipt->reversed_at === null);
        $activeReceiptIds = $activeReceipts->modelKeys();

        $allocatedTotal = $activeReceiptIds === []
            ? 0
            : (int) CustomerReceiptAllocation::query()
                ->whereIn('receipt_id', $activeReceiptIds)
                ->whereNull('reversed_at')
                ->sum('amount');

        return [
            'receipts' => $receipts->map(fn (CustomerReceipt $receipt): array => $this->toArray($receipt))->all(),
            'allocated_total' => $allocatedTotal,
            'unallocated_credit' => max(0, (int) $activeReceipts->sum('amount') - $allocatedTotal),
            'reversed_total' => (int) $receipts->whereNotNull('reversed_at')->sum('amount'),
        ];
    }

    /**
     * Reverse a receipt without deleting it or its ledger rows.
     *
     * Each allocation keeps its row and gets `reversed_at`; the paid Payment row
     * it created moves to the `reversed` status, so every existing paid-balance
     * calculation (invoice, customer summary, reports) excludes it automatically.
     *
     * @return array{receipt: CustomerReceipt, reversed: bool}
     */
    public function reverse(CustomerReceipt $receipt, User $actor, string $reason): array
    {
        return DB::transaction(function () use ($receipt, $actor, $reason): array {
            Customer::query()->whereKey($receipt->customer_id)->lockForUpdate()->firstOrFail();
            /** @var CustomerReceipt $locked */
            $locked = CustomerReceipt::query()->whereKey($receipt->id)->lockForUpdate()->firstOrFail();

            if ($locked->reversed_at !== null) {
                return ['receipt' => $locked->load('allocations'), 'reversed' => false];
            }

            $locked->load('allocations');
            $now = Carbon::now('UTC');

            foreach ($locked->allocations as $allocation) {
                if ($allocation->reversed_at !== null) {
                    continue;
                }

                $payment = $allocation->payment_id !== null
                    ? Payment::query()->whereKey($allocation->payment_id)->first()
                    : $this->findAllocationPayment($locked, $allocation);

                if ($payment !== null && $payment->status === PaymentStatus::Paid) {
                    // Status transition is the reversal event; amount and paid_at stay intact.
                    Payment::query()
                        ->whereKey($payment->id)
                        ->where('status', PaymentStatus::Paid->value)
                        ->update([
                            'status' => PaymentStatus::Reversed->value,
                            'version' => DB::raw('version + 1'),
                            'updated_at' => $now,
                        ]);
                    $allocation->payment_id = $payment->id;
                }

                $allocation->reversed_at = $now;
                $allocation->save();
            }

            $locked->forceFill([
                'reversed_at' => $now,
                'reversed_by_user_id' => $actor->id,
                'reversal_reason' => $reason,
            ])->save();

            $this->auditLogger->record(
                action: 'customer.receipt.reversed',
                resourceType: 'customer_receipt',
                resourceId: (string) $locked->id,
                before: ['reversed_at' => null],
                after: [
                    'customer_id' => $locked->customer_id,
                    'amount' => $locked->amount,
                    'reversal_reason' => $reason,
                ],
                actor: $actor,
            );

            return ['receipt' => $locked->fresh('allocations'), 'reversed' => true];
        });
    }

    /**
     * Receipts created before allocations stored `payment_id` fall back to an
     * exact match on order, provider, amount and paid time (one receipt -> one row).
     */
    private function findAllocationPayment(CustomerReceipt $receipt, CustomerReceiptAllocation $allocation): ?Payment
    {
        return Payment::query()
            ->where('order_id', $allocation->order_id)
            ->where('customer_id', $receipt->customer_id)
            ->where('provider', 'manual_receipt')
            ->where('status', PaymentStatus::Paid->value)
            ->where('amount', $allocation->amount)
            ->where('paid_at', $receipt->received_at)
            ->orderBy('id')
            ->first();
    }

    /**
     * Read-only preview of historical POS tenders without a paid ledger row.
     * No row is written and nothing is auto-reconciled; an operator must review
     * the evidence and record a receipt explicitly.
     *
     * @return array{items: array<int, array<string, mixed>>, totals: array{count: int, amount: int}, read_only: true}
     */
    public function legacyUnreconciled(Customer $customer): array
    {
        $orders = Order::query()
            ->where('customer_id', $customer->id)
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value])
            ->where('settlement_terms', 'immediate')
            ->whereDoesntHave('payments', fn ($query) => $query->where('status', PaymentStatus::Paid->value))
            ->with(['salesChannel:id,code', 'payments'])
            ->orderBy('created_at')
            ->orderBy('id')
            ->get()
            ->filter(fn (Order $order): bool => $order->hasUnreconciledLegacyTender())
            ->values();

        $items = $orders->map(fn (Order $order): array => [
            'order_id' => $order->id,
            'order_number' => $order->order_number,
            'created_at' => $order->created_at?->toIso8601String(),
            'total_amount' => (int) $order->total_amount,
            'payment_method' => $order->getRawOriginal('payment_method'),
            'bucket' => $order->hasUnreconciledLegacyOnlineTender()
                ? 'legacy_online_unreconciled'
                : 'legacy_pos_unreconciled',
        ])->all();

        return [
            'items' => $items,
            'totals' => [
                'count' => count($items),
                'amount' => (int) collect($items)->sum('total_amount'),
            ],
            'read_only' => true,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(CustomerReceipt $receipt): array
    {
        return [
            'id' => $receipt->id,
            'customer_id' => $receipt->customer_id,
            'amount' => $receipt->amount,
            'currency' => $receipt->currency,
            'tender' => $receipt->tender,
            'reference' => $receipt->reference,
            'note' => $receipt->note,
            'received_at' => $receipt->received_at->toIso8601String(),
            'idempotency_key' => $receipt->idempotency_key,
            'reversed_at' => $receipt->reversed_at?->toIso8601String(),
            'reversal_reason' => $receipt->reversal_reason,
            'reversed' => $receipt->reversed_at !== null,
            'allocations' => $receipt->allocations
                ->map(fn (CustomerReceiptAllocation $allocation): array => [
                    'order_id' => $allocation->order_id,
                    'amount' => $allocation->amount,
                    'payment_id' => $allocation->payment_id,
                    'reversed_at' => $allocation->reversed_at?->toIso8601String(),
                ])
                ->values()
                ->all(),
        ];
    }
}
