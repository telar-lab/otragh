<?php

namespace App\Services\Club;

use App\Models\Customer;
use App\Models\SmsMessage;
use App\Services\Sms\SmsProvider;
use Throwable;

final class ClubSmsService
{
    public function __construct(
        private readonly SmsProvider $provider,
    ) {}

    public function canSendMarketing(Customer $customer): bool
    {
        return ! $customer->isArchived()
            && $customer->sms_marketing_consent_at !== null
            && $customer->sms_marketing_opt_out_at === null;
    }

    /**
     * Send one club (marketing) SMS for a consented customer, recording it like campaigns do.
     *
     * @param  array<string, mixed>  $context
     */
    public function sendMarketing(Customer $customer, string $body, ?int $smsirTemplateId = null, array $context = []): ?SmsMessage
    {
        if (! $this->canSendMarketing($customer)) {
            return null;
        }

        $message = SmsMessage::query()->create([
            'customer_id' => $customer->id,
            'order_id' => $context['order_id'] ?? null,
            'normalized_phone' => $customer->normalized_phone,
            'body' => $body,
            'status' => 'pending',
        ]);

        try {
            $result = $this->provider->sendTransactional($customer->normalized_phone, $body, $smsirTemplateId);
            $message->forceFill([
                'status' => 'sent',
                'provider_message_id' => $result['provider_message_id'] ?? null,
                'cost' => $result['cost'] ?? null,
                'sent_at' => now('UTC'),
            ])->save();
        } catch (Throwable $e) {
            $message->forceFill([
                'status' => 'failed',
                'failure_reason' => mb_substr($e->getMessage(), 0, 500),
            ])->save();

            return $message;
        }

        return $message;
    }
}
