<?php

namespace App\Jobs;

use App\Enums\SmsMessageStatus;
use App\Models\Order;
use App\Models\SmsMessage;
use App\Services\Sms\InvoiceSmsService;
use App\Services\Sms\SmsProvider;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Throwable;

final class SendInvoiceSmsJob implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 1;

    public function __construct(public readonly int $smsMessageId) {}

    public function handle(SmsProvider $provider, InvoiceSmsService $invoices): void
    {
        // A second HTTP request may find the same pending attempt while the
        // first synchronous job is calling SMS.ir. A per-attempt cache lock
        // ensures only one worker can invoke the provider at a time.
        $lock = Cache::lock('invoice-sms-send:'.$this->smsMessageId, 120);
        if (! $lock->get()) {
            return;
        }

        try {
            $message = SmsMessage::query()->find($this->smsMessageId);
            if ($message === null || $message->status !== SmsMessageStatus::Pending) {
                return;
            }

            $message->loadMissing(['order.items', 'order.customer']);
            $order = $message->order;
            if ($order === null) {
                $message->forceFill([
                    'status' => SmsMessageStatus::Failed,
                    'failure_reason' => 'Invoice SMS is missing its order.',
                ])->save();

                return;
            }

            try {
                // "sent" means SMS.ir accepted the Verify request. It does not
                // claim handset delivery; delivery status is a separate provider signal.
                $result = $provider->sendVerify(
                    $message->normalized_phone,
                    (int) config('services.smsir.invoice_template_id'),
                    $invoices->verifyParameters($order),
                );

                $message->forceFill([
                    'status' => SmsMessageStatus::Sent,
                    'provider_message_id' => $result['provider_message_id'],
                    'cost' => $result['cost'],
                    'sent_at' => now('UTC'),
                    'failure_reason' => null,
                ])->save();
            } catch (Throwable $e) {
                $message->forceFill([
                    'status' => SmsMessageStatus::Failed,
                    'failure_reason' => substr($e->getMessage(), 0, 500),
                ])->save();
            }

            $this->syncOrderInvoiceSmsState((int) $order->id);
        } finally {
            $lock->release();
        }
    }

    private function syncOrderInvoiceSmsState(int $orderId): void
    {
        DB::transaction(function () use ($orderId): void {
            $order = Order::query()->whereKey($orderId)->lockForUpdate()->first();
            if ($order === null) {
                return;
            }

            $latest = SmsMessage::query()
                ->where('order_id', $orderId)
                ->orderByDesc('id')
                ->first();

            $successfulStatuses = [
                SmsMessageStatus::Sent->value,
                SmsMessageStatus::Delivered->value,
            ];

            $successfulCount = SmsMessage::query()
                ->where('order_id', $orderId)
                ->whereIn('status', $successfulStatuses)
                ->count();

            $lastSuccessfulAt = SmsMessage::query()
                ->where('order_id', $orderId)
                ->whereIn('status', $successfulStatuses)
                ->max('sent_at');

            $latestStatus = match ($latest?->status) {
                SmsMessageStatus::Sent, SmsMessageStatus::Delivered => 'sent',
                SmsMessageStatus::Failed => 'failed',
                default => null,
            };

            $order->forceFill([
                'invoice_sms_status' => $latestStatus,
                'invoice_sms_sent_at' => $lastSuccessfulAt,
                'invoice_sms_count' => $successfulCount,
            ])->save();
        });
    }
}
