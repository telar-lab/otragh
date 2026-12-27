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

        if ($idempotencyKey !== null) {
            $existing = CustomerReceipt::query()
                ->where('customer_id', $customer->id)
                ->where('idempotency_key', $idempotencyKey)
                ->first();

            if ($existing !== null) {
                return ['receipt' => $existing->load('allocations'), 'created' => false];
            }
        }

        $amount = (int) $input['amount'];
        $receivedAt = isset($input['received_at'])
            ? Carbon::parse($input['received_at'], 'UTC')
            : Carbon::now('UTC');

        return DB::transaction(function () use ($customer, $input, $actor, $amount, $receivedAt, $idempotencyKey): array {
            // Serialize receipts for one customer so two operators cannot over-allocate
            // the same invoice balance at the same time.
            Customer::query()->whereKey($customer->id)->lockForUpdate()->firstOrFail();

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

                CustomerReceiptAllocation::query()->create([
                    'receipt_id' => $receipt->id,
                    'order_id' => $order->id,
                    'amount' => $row['amount'],
                ]);

                Payment::query()->create([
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
    }

    /**
     * @return array{receipts: array<int, array<string, mixed>>, allocated_total: int, unallocated_credit: int}
     */
    public function listFor(Customer $customer): array
    {
        $receipts = CustomerReceipt::query()
            ->where('customer_id', $customer->id)
            ->with('allocations')
            ->orderByDesc('received_at')
            ->orderByDesc('id')
            ->get();

        $allocatedTotal = (int) CustomerReceiptAllocation::query()
            ->whereIn('receipt_id', $receipts->modelKeys())
            ->sum('amount');

        return [
            'receipts' => $receipts->map(fn (CustomerReceipt $receipt): array => $this->toArray($receipt))->all(),
            'allocated_total' => $allocatedTotal,
            'unallocated_credit' => max(0, (int) $receipts->sum('amount') - $allocatedTotal),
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
            'allocations' => $receipt->allocations
                ->map(fn (CustomerReceiptAllocation $allocation): array => [
                    'order_id' => $allocation->order_id,
                    'amount' => $allocation->amount,
                ])
                ->values()
                ->all(),
        ];
    }
}
