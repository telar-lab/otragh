<?php

namespace App\Jobs;

use App\Enums\SmsCampaignStatus;
use App\Enums\SmsMessageStatus;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Services\Sms\SmsProvider;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Throwable;

final class ProcessSmsCampaignJob implements ShouldQueue
{
    use Dispatchable;
    use InteractsWithQueue;
    use Queueable;
    use SerializesModels;

    public int $tries = 1;

    public function __construct(public readonly int $smsCampaignId) {}

    public function handle(SmsProvider $provider): void
    {
        $campaign = SmsCampaign::query()->find($this->smsCampaignId);
        if ($campaign === null || $campaign->status === SmsCampaignStatus::Cancelled) {
            return;
        }

        $campaign->forceFill(['status' => SmsCampaignStatus::Sending])->save();

        $chunkSize = (int) config('otragh.sms.campaign_chunk_size', 50);
        $smsirTemplateId = $campaign->smsir_template_id !== null ? (int) $campaign->smsir_template_id : null;

        SmsMessage::query()
            ->where('sms_campaign_id', $campaign->id)
            ->where('status', SmsMessageStatus::Pending->value)
            ->chunkById($chunkSize, function (Collection $messages) use ($provider, $campaign, $smsirTemplateId): void {
                if ($campaign->fresh()?->status === SmsCampaignStatus::Cancelled) {
                    return;
                }

                foreach ($messages as $message) {
                    $this->sendOne($message, $provider, $campaign->message, $smsirTemplateId);
                }
            });

        $campaign->refresh();
        if ($campaign->status === SmsCampaignStatus::Cancelled) {
            return;
        }

        $sentCount = SmsMessage::query()
            ->where('sms_campaign_id', $campaign->id)
            ->where('status', SmsMessageStatus::Sent->value)
            ->count();
        $failedCount = SmsMessage::query()
            ->where('sms_campaign_id', $campaign->id)
            ->where('status', SmsMessageStatus::Failed->value)
            ->count();

        $status = ($campaign->estimated_recipients > 0 && $failedCount >= $campaign->estimated_recipients)
            ? SmsCampaignStatus::Failed
            : SmsCampaignStatus::Completed;

        $campaign->forceFill([
            'status' => $status,
            'sent_count' => $sentCount,
            'failed_count' => $failedCount,
        ]);
        $campaign->bumpVersion();
        $campaign->save();
    }

    private function sendOne(SmsMessage $message, SmsProvider $provider, ?string $campaignMessage, ?int $smsirTemplateId): void
    {
        $body = $message->body ?? $campaignMessage ?? '';

        try {
            $result = $provider->sendTransactional($message->normalized_phone, $body, $smsirTemplateId);

            $message->forceFill([
                'status' => SmsMessageStatus::Sent,
                'provider_message_id' => $result['provider_message_id'],
                'cost' => $result['cost'],
                'sent_at' => now('UTC'),
            ])->save();
        } catch (Throwable $e) {
            $message->forceFill([
                'status' => SmsMessageStatus::Failed,
                'failure_reason' => substr($e->getMessage(), 0, 500),
            ])->save();
        }
    }
}
