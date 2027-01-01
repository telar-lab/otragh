<?php

namespace App\Services\Shift;

use App\Enums\OrderStatus;
use App\Enums\PaymentStatus;
use App\Models\CustomerReceiptAllocation;
use App\Models\Order;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\RegisterShift;
use App\Models\User;
use App\Models\ZReport;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ShiftService
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    /**
     * @param  array<string, mixed>  $input
     */
    public function open(array $input, User $actor): RegisterShift
    {
        $register = (string) $input['register_identifier'];

        $open = RegisterShift::query()
            ->where('register_identifier', $register)
            ->where('status', 'open')
            ->exists();

        if ($open) {
            throw ValidationException::withMessages([
                'register_identifier' => ['An open shift already exists for this register.'],
            ]);
        }

        $shift = RegisterShift::query()->create([
            'register_identifier' => $register,
            'opened_by_user_id' => $actor->id,
            'status' => 'open',
            'opening_cash' => (int) $input['opening_cash'],
            'opened_at' => now('UTC'),
            'version' => 1,
        ]);

        $this->auditLogger->record(
            action: 'shift.opened',
            resourceType: 'register_shift',
            resourceId: (string) $shift->id,
            after: ['register' => $register, 'opening_cash' => $shift->opening_cash],
            actor: $actor,
        );

        return $shift;
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function close(RegisterShift $shift, array $input, User $actor): RegisterShift
    {
        $shift->assertVersion($input['version'] ?? null);

        if ($shift->status !== 'open') {
            throw ValidationException::withMessages(['shift' => ['Shift is already closed.']]);
        }

        return DB::transaction(function () use ($shift, $input, $actor): RegisterShift {
            $locked = RegisterShift::query()->whereKey($shift->id)->lockForUpdate()->firstOrFail();
            if ($locked->status !== 'open') {
                return $locked;
            }

            $closedAt = now('UTC');
            $orders = Order::query()
                ->where('created_at', '>=', $locked->opened_at)
                ->where('created_at', '<=', $closedAt)
                ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value])
                ->get();

            // Invoice value for the shift is based on invoice creation time.
            $gross = (int) $orders->sum('total_amount');
            $discounts = (int) $orders->sum('discount_amount');

            // Collections are based on the authoritative paid ledger and the
            // actual collection time, not on the invoice payment_method intent.
            $collected = ['cash' => 0, 'pos' => 0, 'online' => 0, 'other' => 0];
            $paidPayments = Payment::query()
                ->where('status', PaymentStatus::Paid->value)
                ->whereNotNull('paid_at')
                ->where('paid_at', '>=', $locked->opened_at)
                ->where('paid_at', '<=', $closedAt)
                ->get(['id', 'provider', 'amount']);

            $manualPaymentIds = $paidPayments
                ->where('provider', 'manual_receipt')
                ->pluck('id')
                ->all();
            $manualAllocations = $manualPaymentIds === []
                ? collect()
                : CustomerReceiptAllocation::query()
                    ->whereIn('payment_id', $manualPaymentIds)
                    ->with('receipt:id,tender')
                    ->get()
                    ->keyBy('payment_id');

            foreach ($paidPayments as $payment) {
                $tender = 'online';
                if ($payment->provider === 'manual_receipt') {
                    $tender = (string) ($manualAllocations->get($payment->id)?->receipt->tender ?? 'other');
                }
                if (! array_key_exists($tender, $collected)) {
                    $tender = 'other';
                }
                $collected[$tender] += (int) $payment->amount;
            }

            // Reversed receipts collected in this window (or collected earlier
            // and reversed now) reduce the matching tender and are refunds.
            $reversedAllocations = CustomerReceiptAllocation::query()
                ->whereNotNull('reversed_at')
                ->where('reversed_at', '>=', $locked->opened_at)
                ->where('reversed_at', '<=', $closedAt)
                ->with('receipt:id,tender')
                ->get();
            $reversedPaymentIds = $reversedAllocations->pluck('payment_id')->filter()->unique()->all();
            $reversedPaymentPaidAt = $reversedPaymentIds === []
                ? []
                : Payment::query()
                    ->whereIn('id', $reversedPaymentIds)
                    ->get(['id', 'paid_at'])
                    ->mapWithKeys(static fn (Payment $payment): array => [$payment->id => $payment->paid_at])
                    ->all();
            $refunds = 0;
            foreach ($reversedAllocations as $allocation) {
                $amount = (int) $allocation->amount;
                $refunds += $amount;
                $paidAt = $reversedPaymentPaidAt[$allocation->payment_id] ?? null;
                // A receipt collected in this same window is already excluded
                // from the Paid query above; only reverse collections that were
                // paid before the shift start (or have no paid timestamp).
                if ($paidAt !== null && $paidAt >= $locked->opened_at) {
                    continue;
                }
                $tender = (string) $allocation->receipt->tender;
                if (! array_key_exists($tender, $collected)) {
                    $tender = 'other';
                }
                $collected[$tender] -= $amount;
            }

            // Independent refunds actually paid back during this shift reduce
            // the matching tender and are reported as cash outflow.
            $shiftRefunds = Refund::query()
                ->where('status', 'completed')
                ->where('refunded_at', '>=', $locked->opened_at)
                ->where('refunded_at', '<=', $closedAt)
                ->selectRaw('tender, SUM(amount) as refund_amount')
                ->groupBy('tender')
                ->pluck('refund_amount', 'tender');
            foreach ($shiftRefunds as $tender => $amount) {
                $refundAmount = (int) $amount;
                $refunds += $refundAmount;
                $bucket = match (strtolower((string) $tender)) {
                    'cash' => 'cash',
                    'pos' => 'pos',
                    'online', 'card_to_card' => 'online',
                    default => 'other',
                };
                $collected[$bucket] -= $refundAmount;
            }

            // Historical immediate cash/POS invoices without a paid ledger row
            // stay in an explicit unknown bucket and never inflate expected cash.
            $paidOrderIds = Payment::query()
                ->whereIn('order_id', $orders->pluck('id')->all())
                ->where('status', PaymentStatus::Paid->value)
                ->distinct()
                ->pluck('order_id')
                ->all();
            $legacyUnreconciled = 0;
            foreach ($orders as $order) {
                if (in_array((int) $order->id, array_map('intval', $paidOrderIds), true)) {
                    continue;
                }
                $method = $order->payment_method->value;
                $isLegacyMethod = in_array($method, ['cash', 'pos'], true)
                    || ($method === 'card_to_card' && (bool) $order->is_snappfood);
                if ($order->settlement_terms === 'immediate' && $isLegacyMethod) {
                    $legacyUnreconciled += (int) $order->total_amount;
                }
            }

            $cash = $collected['cash'];
            $pos = $collected['pos'];
            $online = $collected['online'];
            $expectedCash = $locked->opening_cash + $cash;
            $counted = (int) $input['counted_cash'];
            $variance = $counted - $expectedCash;
            $netSales = $gross - $discounts - $refunds;

            $z = ZReport::query()->updateOrCreate(
                ['register_shift_id' => $locked->id],
                [
                    'orders_count' => $orders->count(),
                    'gross_sales' => $gross,
                    'discounts' => $discounts,
                    'refunds' => $refunds,
                    'net_sales' => $netSales,
                    'cash_sales' => $cash,
                    'pos_sales' => $pos,
                    'online_sales' => $online,
                    'payload' => [
                        'opening_cash' => $locked->opening_cash,
                        'expected_cash' => $expectedCash,
                        'counted_cash' => $counted,
                        'variance' => $variance,
                        'other_sales' => $collected['other'],
                        'legacy_unreconciled_amount' => $legacyUnreconciled,
                        'collections_by_tender' => $collected,
                    ],
                ],
            );

            $locked->forceFill([
                'status' => 'closed',
                'closed_by_user_id' => $actor->id,
                'expected_cash' => $expectedCash,
                'counted_cash' => $counted,
                'variance' => $variance,
                'notes' => $input['notes'] ?? null,
                'closed_at' => now('UTC'),
            ]);
            $locked->bumpVersion();
            $locked->save();

            $this->auditLogger->record(
                action: 'shift.closed',
                resourceType: 'register_shift',
                resourceId: (string) $locked->id,
                after: ['z_report_id' => $z->id, 'variance' => $variance],
                actor: $actor,
            );

            return $locked->fresh(['zReport']);
        });
    }
}
