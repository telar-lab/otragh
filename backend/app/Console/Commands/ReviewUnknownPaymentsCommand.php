<?php

namespace App\Console\Commands;

use App\Models\Payment;
use App\Models\PaymentCallbackEvent;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Payment\PaymentService;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

final class ReviewUnknownPaymentsCommand extends Command
{
    protected $signature = 'payments:review-unknown
        {--payment-id= : Mark one unresolved unknown Payment for manual review}
        {--orphaned-callbacks : Mark orphaned callback inbox events for manual review}
        {--confirm : Execute the manual-review action; without this option the command is dry-run only}
        {--reason= : Required audit reason for a confirmed execution}
        {--actor-id= : ID of the admin responsible for the execution}';

    protected $description = 'Inspect unknown payments and orphaned callbacks; never settles, fails, or deletes records';

    public function handle(PaymentService $payments, AuditLogger $auditLogger): int
    {
        $paymentQuery = Payment::query()
            ->whereIn('status', ['pending', 'redirected'])
            ->where('request_state', 'unknown')
            ->whereNull('review_required_at')
            ->orderBy('id');

        if ($this->option('payment-id') !== null) {
            $paymentQuery->whereKey((int) $this->option('payment-id'));
        }

        $unknownPayments = $paymentQuery->get(['id', 'order_id', 'status', 'request_state', 'authority']);
        $orphanedEvents = $this->orphanedCallbackEvents();

        if (! $this->option('confirm')) {
            $this->components->info('DRY RUN — no payment or callback event was changed.');
            $this->table(
                ['Payment ID', 'Order ID', 'Status', 'Request state', 'Has provider authority'],
                $unknownPayments->map(static fn (Payment $payment): array => [
                    $payment->id,
                    $payment->order_id,
                    $payment->status->value,
                    $payment->request_state,
                    $payment->authority !== null ? 'yes' : 'no',
                ])->all(),
            );

            if ($this->option('orphaned-callbacks')) {
                $this->table(
                    ['Callback event ID', 'Provider', 'Status', 'Attempts'],
                    $orphanedEvents->map(static fn (PaymentCallbackEvent $event): array => [
                        $event->id,
                        $event->provider,
                        $event->status,
                        $event->attempts,
                    ])->all(),
                );
            }

            $this->line('Unknown payments: '.$unknownPayments->count());
            $this->line('Orphaned callback events: '.($this->option('orphaned-callbacks') ? $orphanedEvents->count() : 'not selected'));
            $this->line('To execute, pass --confirm, --reason and --actor-id; select --payment-id and/or --orphaned-callbacks.');

            return self::SUCCESS;
        }

        if ($this->option('payment-id') === null && ! $this->option('orphaned-callbacks')) {
            $this->components->error('Select --payment-id and/or --orphaned-callbacks before confirming.');

            return self::FAILURE;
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

        $markedPayments = 0;
        if ($this->option('payment-id') !== null) {
            $payment = $unknownPayments->first();
            if ($payment === null) {
                $this->components->error('The selected payment is not an eligible unresolved unknown payment.');

                return self::FAILURE;
            }

            $payments->markPaymentForManualReview($payment->id, $actor, $reason);
            $markedPayments = 1;
        }

        $markedEvents = 0;
        if ($this->option('orphaned-callbacks')) {
            $markedEvents = DB::transaction(function () use ($reason, $actor): int {
                $events = $this->orphanedCallbackEvents(lockForUpdate: true);
                foreach ($events as $event) {
                    $beforeStatus = $event->status;
                    $event->forceFill([
                        'status' => 'review_required',
                        'processing_started_at' => null,
                        'retry_after_at' => null,
                        'last_error' => 'Orphaned callback requires manual review.',
                    ])->save();

                    $this->auditLogger->record(
                        action: 'payment.callback_event.orphaned_manual_review',
                        resourceType: 'payment_callback_event',
                        resourceId: (string) $event->id,
                        before: ['status' => $beforeStatus, 'attempts' => $event->attempts],
                        after: ['status' => 'review_required', 'reason' => $reason],
                        actor: $actor,
                    );
                }

                return $events->count();
            });
        }

        $auditLogger->record(
            action: 'payment.unknown_review.command_executed',
            resourceType: 'payment_unknown_review',
            before: [
                'eligible_unknown_payment_count' => $unknownPayments->count(),
                'orphaned_callback_event_count' => $orphanedEvents->count(),
            ],
            after: [
                'payments_marked_for_review' => $markedPayments,
                'orphaned_events_marked_for_review' => $markedEvents,
                'reason' => $reason,
                'mode' => 'manual_confirmed',
            ],
            actor: $actor,
        );

        $this->components->info(
            'Manual review recorded. Payments: '.$markedPayments.'; orphaned callback events: '.$markedEvents.'. No payment was settled, failed or deleted.',
        );

        return self::SUCCESS;
    }

    /**
     * @return \Illuminate\Database\Eloquent\Collection<int, PaymentCallbackEvent>
     */
    /** @return Collection<int, PaymentCallbackEvent> */
    private function orphanedCallbackEvents(bool $lockForUpdate = false): Collection
    {
        $staleClaimThreshold = now('UTC')->subSeconds(120);
        $query = PaymentCallbackEvent::query()
            ->where('provider', 'zibal')
            ->where(function ($query) use ($staleClaimThreshold): void {
                $query->where('status', 'pending')
                    ->orWhere(function ($processing) use ($staleClaimThreshold): void {
                        $processing->where('status', 'processing')
                            ->where(function ($stale) use ($staleClaimThreshold): void {
                                $stale->whereNull('processing_started_at')
                                    ->orWhere('processing_started_at', '<=', $staleClaimThreshold);
                            });
                    });
            })
            ->whereNotExists(function ($query): void {
                $query->selectRaw('1')
                    ->from('payments')
                    ->where('payments.provider', 'zibal')
                    ->whereColumn('payments.authority', 'payment_callback_events.track_id');
            })
            ->orderBy('id');

        if ($lockForUpdate) {
            $query->lockForUpdate();
        }

        return $query->get();
    }
}
