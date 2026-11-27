<?php

namespace App\Console\Commands;

use App\Enums\PaymentStatus;
use App\Models\Payment;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Payment\PaymentService;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;

final class ReconcilePendingPaymentsCommand extends Command
{
    protected $signature = 'payments:reconcile-pending
        {--confirm : Execute reconciliation; without this option the command is dry-run only}
        {--reason= : Required audit reason for a confirmed execution}
        {--actor-id= : ID of the authenticated admin responsible for the execution}';

    protected $description = 'Inspect eligible pending Zibal payments and reconcile them with an audited manual confirmation';

    public function handle(PaymentService $payments, AuditLogger $auditLogger): int
    {
        $now = Carbon::now('UTC');
        $candidates = Payment::query()
            ->whereIn('status', [PaymentStatus::Pending, PaymentStatus::Redirected])
            ->whereNotNull('authority')
            ->whereNull('review_required_at')
            ->where('created_at', '<=', $now->copy()->subMinutes(30))
            ->where(function ($query) use ($now): void {
                $query->whereNull('last_rechecked_at')
                    ->orWhere('last_rechecked_at', '<=', $now->copy()->subMinutes(30));
            })
            ->where(function ($query) use ($now): void {
                $query->whereNull('recheck_claimed_at')
                    ->orWhere('recheck_claimed_at', '<=', $now->copy()->subSeconds(120));
            })
            ->orderBy('id')
            ->get(['id', 'order_id']);

        if (! $this->option('confirm')) {
            $this->components->info('DRY RUN — no payment or audit data was changed.');
            $this->table(
                ['Payment ID', 'Order ID'],
                $candidates->map(static fn (Payment $payment): array => [
                    $payment->id,
                    $payment->order_id,
                ])->all(),
            );
            $this->line('Eligible payments: '.$candidates->count());
            $this->line('To execute, pass --confirm together with --reason and --actor-id.');

            return self::SUCCESS;
        }

        $reason = trim((string) $this->option('reason'));
        if ($reason === '' || mb_strlen($reason) < 10 || mb_strlen($reason) > 500) {
            $this->components->error('--reason is required and must contain 10 to 500 characters.');

            return self::FAILURE;
        }

        $actorId = filter_var($this->option('actor-id'), FILTER_VALIDATE_INT);
        if ($actorId === false || $actorId < 1) {
            $this->components->error('--actor-id must identify an existing admin user.');

            return self::FAILURE;
        }

        $actor = User::query()->find($actorId);
        if (! $actor instanceof User || ! $actor->isAdmin()) {
            $this->components->error('--actor-id must identify an existing admin user.');

            return self::FAILURE;
        }

        $processed = $payments->reconcilePending();

        $auditLogger->record(
            action: 'payment.reconciliation.command_executed',
            resourceType: 'payment_reconciliation',
            before: ['eligible_payment_count' => $candidates->count()],
            after: [
                'processed_payment_count' => $processed,
                'reason' => $reason,
                'mode' => 'manual_confirmed',
            ],
            actor: $actor,
        );

        $this->components->info('Reconciliation completed. Payments claimed: '.$processed);

        return self::SUCCESS;
    }
}
