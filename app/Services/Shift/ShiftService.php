<?php

namespace App\Services\Shift;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Models\Order;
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

            $orders = Order::query()
                ->where('created_at', '>=', $locked->opened_at)
                ->where('created_at', '<=', now('UTC'))
                ->whereNotIn('status', [OrderStatus::Cancelled->value, OrderStatus::Voided->value])
                ->get();

            $gross = (int) $orders->sum('total_amount');
            $discounts = (int) $orders->sum('discount_amount');
            $cash = (int) $orders->where('payment_method', PaymentMethod::Cash)->sum('total_amount');
            $pos = (int) $orders->where('payment_method', PaymentMethod::Pos)->sum('total_amount');
            $online = (int) $orders->where('payment_method', PaymentMethod::Online)->sum('total_amount');
            $expectedCash = $locked->opening_cash + $cash;
            $counted = (int) $input['counted_cash'];
            $variance = $counted - $expectedCash;

            $z = ZReport::query()->updateOrCreate(
                ['register_shift_id' => $locked->id],
                [
                    'orders_count' => $orders->count(),
                    'gross_sales' => $gross,
                    'discounts' => $discounts,
                    'refunds' => 0,
                    'net_sales' => $gross,
                    'cash_sales' => $cash,
                    'pos_sales' => $pos,
                    'online_sales' => $online,
                    'payload' => [
                        'opening_cash' => $locked->opening_cash,
                        'expected_cash' => $expectedCash,
                        'counted_cash' => $counted,
                        'variance' => $variance,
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
