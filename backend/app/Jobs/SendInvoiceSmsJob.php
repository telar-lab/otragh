<?php

namespace App\Jobs;

use App\Enums\SmsMessageStatus;
use App\Models\SmsMessage;
use App\Services\Sms\InvoiceSmsService;
use App\Services\Sms\SmsProvider;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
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
    }
}
