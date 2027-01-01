<?php

namespace App\Services\Customer;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\Customer;
use App\Models\CustomerReceipt;
use App\Models\CustomerReceiptAllocation;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Refund;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

/**
 * Builds one chronological customer statement from immutable ledger rows.
 *
 * Debit events increase what the customer owes: active invoices and completed
 * refunds (money returned to the customer). Credit events reduce it: manual
 * receipts (including reversals) and non-receipt paid payments. Receipt
 * allocations are already represented by their receipt event and are never
 * counted again. Legacy unreconciled POS tenders stay outside the balance.
 */
final class CustomerStatementService
{
    public const EVENT_TYPES = ['invoice', 'payment', 'receipt', 'receipt_reversal', 'refund'];

    public const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled', 'voided', 'paid', 'reversed'];

    private const TEHRAN_TIMEZONE = 'Asia/Tehran';

    public function __construct(
        private readonly CustomerFinancialSummary $financialSummary,
        private readonly CustomerReceiptService $receiptService,
    ) {}

    /**
     * @param  array{from?: string|null, to?: string|null, event_type?: string|null, status?: string|null, document?: string|null, page?: int|string|null, per_page?: int|string|null}  $filters
     * @return array{data: array<string, mixed>, meta: array{page: int, per_page: int, total: int, last_page: int}}
     */
    public function statement(Customer $customer, array $filters = []): array
    {
        $allEvents = $this->events($customer);

        $rangeStart = $this->parseTehranDate($filters['from'] ?? null, startOfDay: true);
        $rangeEnd = $this->parseTehranDate($filters['to'] ?? null, startOfDay: false);

        if ($rangeStart !== null && $rangeEnd !== null && $rangeStart->gt($rangeEnd)) {
            throw ValidationException::withMessages([
                'to' => ['بازه تاریخ باید مساوی یا بعد از تاریخ شروع باشد.'],
            ]);
        }

        $openingBalance = 0;
        $rangeEvents = [];

        foreach ($allEvents as $event) {
            $occurredAt = Carbon::parse($event['occurred_at'], 'UTC');

            if ($rangeStart !== null && $occurredAt->lt($rangeStart)) {
                $openingBalance += $event['debit'] - $event['credit'];

                continue;
            }

            if ($rangeEnd !== null && $occurredAt->gt($rangeEnd)) {
                continue;
            }

            $rangeEvents[] = $event;
        }

        // Balance and period totals must include every ledger event in the date
        // range. Display filters only hide rows; they must never change the
        // customer's actual opening/running/closing balance.
        $debitTotal = 0;
        $creditTotal = 0;
        $running = $openingBalance;

        foreach ($rangeEvents as $index => $event) {
            $debitTotal += $event['debit'];
            $creditTotal += $event['credit'];
            $running += $event['debit'] - $event['credit'];
            $rangeEvents[$index]['balance_after'] = $running;
        }

        $closingBalance = $running;
        $filtered = [];

        foreach ($rangeEvents as $event) {
            if (($filters['event_type'] ?? null) !== null && $event['type'] !== $filters['event_type']) {
                continue;
            }

            if (($filters['status'] ?? null) !== null && $event['status'] !== $filters['status']) {
                continue;
            }

            if (($filters['document'] ?? null) !== null && $filters['document'] !== '') {
                $needle = mb_strtolower((string) $filters['document']);
                $haystack = mb_strtolower((string) ($event['reference'] ?? '').' '.($event['description'] ?? ''));
                if (! str_contains($haystack, $needle)) {
                    continue;
                }
            }

            $filtered[] = $event;
        }

        $total = count($filtered);

        $perPage = max(1, min(100, (int) ($filters['per_page'] ?? 50)));
        $page = max(1, (int) ($filters['page'] ?? 1));
        $lastPage = max(1, (int) ceil($total / $perPage));
        $page = min($page, $lastPage);
        $paged = array_slice($filtered, ($page - 1) * $perPage, $perPage);

        $summary = $this->financialSummary->calculate($customer);
        $receipts = $this->receiptService->listFor($customer);
        $refundedAmount = (int) Refund::query()
            ->where('customer_id', $customer->id)
            ->where('status', 'completed')
            ->sum('amount');
        $customerCredit = (int) $receipts['unallocated_credit'];
        $netBalance = (int) $summary['order_value']
            - (int) $summary['legacy_unreconciled_amount']
            + $refundedAmount
            - (int) $summary['paid_amount']
            - $customerCredit;

        return [
            'data' => [
                'customer' => [
                    'id' => $customer->id,
                    'name' => $customer->name,
                    'phone' => $customer->normalized_phone,
                    'customer_code' => $customer->customer_code,
                    'membership_code' => $customer->membership_code,
                ],
                'currency' => 'IRT',
                'summary' => [
                    'currency' => 'IRT',
                    'order_count' => $summary['order_count'],
                    'order_value' => $summary['order_value'],
                    'paid_amount' => $summary['paid_amount'],
                    'outstanding_amount' => $summary['outstanding_amount'],
                    'customer_credit' => $customerCredit,
                    'refunded_amount' => $refundedAmount,
                    'receipts_reversed_amount' => (int) $receipts['reversed_total'],
                    'legacy_unreconciled_amount' => $summary['legacy_unreconciled_amount'],
                    'legacy_pos_unreconciled_amount' => $summary['legacy_pos_unreconciled_amount'],
                    'legacy_online_unreconciled_amount' => $summary['legacy_online_unreconciled_amount'],
                    'net_balance' => $netBalance,
                ],
                'opening_balance' => $openingBalance,
                'debit_total' => $debitTotal,
                'credit_total' => $creditTotal,
                'closing_balance' => $closingBalance,
                'events' => array_values(array_map(fn (array $event): array => $this->presentEvent($event), $paged)),
                'legacy_unreconciled' => $this->receiptService->legacyUnreconciled($customer),
                'read_only' => true,
            ],
            'meta' => [
                'page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'last_page' => $lastPage,
            ],
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function events(Customer $customer): array
    {
        $events = [];

        $orders = Order::query()
            ->where('customer_id', $customer->id)
            ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value])
            ->with(['salesChannel', 'payments'])
            ->get();

        $activeOrders = $orders->keyBy('id');

        foreach ($orders as $order) {
            // Legacy POS tenders without ledger evidence are not confirmed debt
            // and stay outside the running balance.
            if ($order->hasUnreconciledLegacyTender()) {
                continue;
            }

            $events[] = [
                'occurred_at' => $order->created_at->copy()->utc()->toIso8601String(),
                '_timestamp' => $order->created_at->getTimestamp(),
                '_priority' => 1,
                'type' => 'invoice',
                'description' => 'صدور فاکتور '.$order->order_number,
                'document_type' => 'order',
                'document_id' => $order->id,
                'reference' => $order->order_number,
                'debit' => (int) $order->total_amount,
                'credit' => 0,
                'balance_after' => 0,
                'status' => $order->status->value,
                'tender' => $order->payment_method?->value,
                'order_id' => $order->id,
                'payment_id' => null,
                'receipt_id' => null,
                'refund_id' => null,
            ];
        }

        $receipts = CustomerReceipt::query()
            ->where('customer_id', $customer->id)
            ->orderBy('id')
            ->get();

        foreach ($receipts as $receipt) {
            $events[] = [
                'occurred_at' => $receipt->received_at->copy()->utc()->toIso8601String(),
                '_timestamp' => $receipt->received_at->getTimestamp(),
                '_priority' => 2,
                'type' => 'receipt',
                'description' => 'دریافت دستی RCPT-'.$receipt->id,
                'document_type' => 'customer_receipt',
                'document_id' => $receipt->id,
                'reference' => $receipt->reference ?: 'RCPT-'.$receipt->id,
                'debit' => 0,
                'credit' => (int) $receipt->amount,
                'balance_after' => 0,
                'status' => $receipt->reversed_at !== null ? 'reversed' : 'paid',
                'tender' => $receipt->tender,
                'order_id' => null,
                'payment_id' => null,
                'receipt_id' => $receipt->id,
                'refund_id' => null,
            ];

            if ($receipt->reversed_at !== null) {
                $events[] = [
                    'occurred_at' => $receipt->reversed_at->copy()->utc()->toIso8601String(),
                    '_timestamp' => $receipt->reversed_at->getTimestamp(),
                    '_priority' => 5,
                    'type' => 'receipt_reversal',
                    'description' => 'برگشت دریافت دستی RCPT-'.$receipt->id,
                    'document_type' => 'customer_receipt',
                    'document_id' => $receipt->id,
                    'reference' => $receipt->reference ?: 'RCPT-'.$receipt->id,
                    'debit' => (int) $receipt->amount,
                    'credit' => 0,
                    'balance_after' => 0,
                    'status' => 'reversed',
                    'tender' => $receipt->tender,
                    'order_id' => null,
                    'payment_id' => null,
                    'receipt_id' => $receipt->id,
                    'refund_id' => null,
                ];
            }
        }

        $receiptPaymentIds = CustomerReceiptAllocation::query()
            ->whereNotNull('payment_id')
            ->whereIn('receipt_id', $receipts->modelKeys())
            ->pluck('payment_id')
            ->map(fn ($id): int => (int) $id)
            ->all();

        $payments = Payment::query()
            ->where('customer_id', $customer->id)
            ->where('status', PaymentStatus::Paid->value)
            ->when($receiptPaymentIds !== [], fn ($query) => $query->whereNotIn('id', $receiptPaymentIds))
            ->whereIn('order_id', $activeOrders->keys()->all())
            ->orderBy('id')
            ->get();

        foreach ($payments as $payment) {
            /** @var Order|null $order */
            $order = $activeOrders->get($payment->order_id);
            $paidAt = $payment->paid_at ?? $payment->created_at;

            $events[] = [
                'occurred_at' => $paidAt->copy()->utc()->toIso8601String(),
                '_timestamp' => $paidAt->getTimestamp(),
                '_priority' => 3,
                'type' => 'payment',
                'description' => 'پرداخت فاکتور '.($order->order_number ?? '#'.$payment->order_id),
                'document_type' => 'payment',
                'document_id' => $payment->id,
                'reference' => $order->order_number ?? (string) $payment->order_id,
                'debit' => 0,
                'credit' => (int) $payment->amount,
                'balance_after' => 0,
                'status' => 'paid',
                'tender' => $payment->provider,
                'order_id' => $payment->order_id,
                'payment_id' => $payment->id,
                'receipt_id' => null,
                'refund_id' => null,
            ];
        }

        $refunds = Refund::query()
            ->where('customer_id', $customer->id)
            ->where('status', 'completed')
            ->orderBy('id')
            ->get();

        foreach ($refunds as $refund) {
            $order = $activeOrders->get($refund->order_id);

            $events[] = [
                'occurred_at' => $refund->refunded_at->copy()->utc()->toIso8601String(),
                '_timestamp' => $refund->refunded_at->getTimestamp(),
                '_priority' => 4,
                'type' => 'refund',
                'description' => 'برگشت وجه فاکتور '.($order->order_number ?? '#'.$refund->order_id),
                'document_type' => 'refund',
                'document_id' => $refund->id,
                'reference' => $refund->reference ?: 'REF-'.$refund->id,
                'debit' => (int) $refund->amount,
                'credit' => 0,
                'balance_after' => 0,
                'status' => 'completed',
                'tender' => $refund->tender,
                'order_id' => $refund->order_id,
                'payment_id' => $refund->payment_id,
                'receipt_id' => null,
                'refund_id' => $refund->id,
            ];
        }

        usort($events, static function (array $a, array $b): int {
            return [$a['_timestamp'], $a['_priority'], $a['document_id']]
                <=> [$b['_timestamp'], $b['_priority'], $b['document_id']];
        });

        return $events;
    }

    /**
     * @param  array<string, mixed>  $event
     * @return array<string, mixed>
     */
    private function presentEvent(array $event): array
    {
        unset($event['_timestamp'], $event['_priority']);

        return $event;
    }

    private function parseTehranDate(?string $date, bool $startOfDay): ?Carbon
    {
        if ($date === null || $date === '') {
            return null;
        }

        $parsed = Carbon::createFromFormat('Y-m-d', $date, self::TEHRAN_TIMEZONE);

        return ($startOfDay ? $parsed->startOfDay() : $parsed->endOfDay())->utc();
    }
}
