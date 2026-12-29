<?php

namespace App\Services\Sms;

use App\Enums\SmsCampaignSegment;
use App\Enums\SmsCampaignStatus;
use App\Enums\SmsMessageStatus;
use App\Jobs\ProcessSmsCampaignJob;
use App\Models\Customer;
use App\Models\NotificationTemplate;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Legal\MarketingConsentService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class SmsCampaignService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly MarketingConsentService $marketingConsent,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, User $actor): SmsCampaign
    {
        $segment = SmsCampaignSegment::from($data['segment']);
        $dryRun = (bool) ($data['dry_run'] ?? false);
        $scheduledAt = ! empty($data['scheduled_at'])
            ? Carbon::parse($data['scheduled_at'])->utc()
            : null;

        $message = $this->resolveContent($data);

        $query = $this->recipientsQuery($segment);
        $recipientCount = (clone $query)->count();
        $estimatedCost = round($recipientCount * (float) config('otragh.sms.estimated_cost_per_message', 150), 2);

        $campaign = DB::transaction(function () use (
            $data, $actor, $segment, $dryRun, $message,
            $scheduledAt, $query, $recipientCount, $estimatedCost,
        ): SmsCampaign {
            $campaign = SmsCampaign::query()->create([
                'title' => $data['title'],
                'message' => $message,
                // Campaign text uses the Bulk API; SMS.ir Verify template IDs are not applicable.
                'smsir_template_id' => null,
                'segment' => $segment,
                'status' => $dryRun ? SmsCampaignStatus::Completed : SmsCampaignStatus::Queued,
                'scheduled_at' => $scheduledAt,
                'dry_run' => $dryRun,
                'estimated_recipients' => $recipientCount,
                'estimated_cost' => $estimatedCost,
                'sent_count' => 0,
                'failed_count' => 0,
                'created_by_user_id' => $actor->id,
                'version' => 1,
            ]);

            if (! $dryRun) {
                $this->createPendingMessages($campaign, $query, $message);
            }

            $this->auditLogger->record(
                action: $dryRun ? 'sms_campaign.dry_run' : 'sms_campaign.created',
                resourceType: 'sms_campaign',
                resourceId: (string) $campaign->id,
                after: [
                    'segment' => $segment->value,
                    'estimated_recipients' => $recipientCount,
                    'dry_run' => $dryRun,
                ],
                actor: $actor,
            );

            return $campaign;
        });

        if (! $dryRun) {
            $job = new ProcessSmsCampaignJob($campaign->id);
            if ($scheduledAt !== null && $scheduledAt->isFuture()) {
                dispatch($job->delay($scheduledAt));
            } else {
                dispatch($job);
            }
        }

        return $campaign->fresh();
    }

    public function cancel(SmsCampaign $campaign, ?string $reason, User $actor): SmsCampaign
    {
        if (in_array($campaign->status, [
            SmsCampaignStatus::Completed,
            SmsCampaignStatus::Cancelled,
            SmsCampaignStatus::Failed,
        ], true)) {
            throw ValidationException::withMessages([
                'campaign' => ['Campaign cannot be cancelled in its current status.'],
            ]);
        }

        return DB::transaction(function () use ($campaign, $reason, $actor): SmsCampaign {
            $from = $campaign->status;

            SmsMessage::query()
                ->where('sms_campaign_id', $campaign->id)
                ->where('status', SmsMessageStatus::Pending->value)
                ->update(['status' => SmsMessageStatus::Cancelled->value, 'updated_at' => now('UTC')]);

            $campaign->forceFill([
                'status' => SmsCampaignStatus::Cancelled,
                'cancelled_at' => now('UTC'),
                'cancel_reason' => $reason,
            ]);
            $campaign->bumpVersion();
            $campaign->save();

            $this->auditLogger->record(
                action: 'sms_campaign.cancelled',
                resourceType: 'sms_campaign',
                resourceId: (string) $campaign->id,
                before: ['status' => $from->value],
                after: ['status' => SmsCampaignStatus::Cancelled->value, 'reason' => $reason],
                actor: $actor,
            );

            return $campaign->fresh();
        });
    }

    /** @return Builder<Customer> */
    public function recipientsQuery(SmsCampaignSegment $segment): Builder
    {
        $query = Customer::query()
            ->whereNull('archived_at')
            ->whereNotNull('normalized_phone')
            ->where('normalized_phone', '!=', '')
            ->whereNotNull('sms_marketing_consent_at')
            ->whereNull('sms_marketing_opt_out_at');

        return match ($segment) {
            SmsCampaignSegment::All => $query,
            SmsCampaignSegment::BirthdayToday => $this->birthdayTodayQuery($query),
            SmsCampaignSegment::Inactive => $this->noRecentOrdersQuery($query, (int) config('otragh.sms.campaign_inactive_days', 90)),
            SmsCampaignSegment::Churn => $this->noRecentOrdersQuery($query, (int) config('otragh.sms.campaign_churn_days', 180)),
            SmsCampaignSegment::Loyal => $query->where(
                'total_orders',
                '>=',
                (int) config('otragh.sms.campaign_loyal_min_orders', 5),
            ),
        };
    }

    /**
     * Resolve an app-owned reusable message template. SMS.ir Verify template IDs
     * are intentionally not part of marketing campaign content.
     *
     * @param  array<string, mixed>  $data
     */
    private function resolveContent(array $data): ?string
    {
        $message = $data['message'] ?? null;

        if (! empty($data['notification_template_id'])) {
            $template = NotificationTemplate::query()->findOrFail($data['notification_template_id']);
            $message ??= $template->body;
        }

        return $message;
    }

    /** @param  Builder<Customer>  $query */
    private function birthdayTodayQuery(Builder $query): Builder
    {
        $today = Carbon::now(config('otragh.timezone', 'Asia/Tehran'));

        return $query->whereNotNull('birth_date')
            ->whereMonth('birth_date', $today->month)
            ->whereDay('birth_date', $today->day);
    }

    /** @param  Builder<Customer>  $query */
    private function noRecentOrdersQuery(Builder $query, int $days): Builder
    {
        $cutoff = Carbon::now('UTC')->subDays($days);

        return $query->whereDoesntHave('orders', function (Builder $orders) use ($cutoff): void {
            $orders->where('created_at', '>=', $cutoff);
        });
    }

    /** @param  Builder<Customer>  $query */
    private function createPendingMessages(SmsCampaign $campaign, Builder $query, ?string $message): void
    {
        $chunkSize = (int) config('otragh.sms.campaign_chunk_size', 50);
        $now = now('UTC');

        (clone $query)->select(['id', 'normalized_phone', 'name', 'birth_date'])
            ->orderBy('id')
            ->chunkById($chunkSize, function ($customers) use ($campaign, $message, $now): void {
                $rows = $customers->map(fn (Customer $customer): array => [
                    'sms_campaign_id' => $campaign->id,
                    'customer_id' => $customer->id,
                    'normalized_phone' => $customer->normalized_phone,
                    'body' => $this->personalizeBody($message, $customer),
                    'status' => SmsMessageStatus::Pending->value,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                if ($rows !== []) {
                    SmsMessage::query()->insert($rows);
                }
            });
    }

    private function personalizeBody(?string $template, Customer $customer): ?string
    {
        if ($template === null) {
            return null;
        }

        $name = trim((string) $customer->name);
        $displayName = $name !== '' ? $name : 'مشتری';
        $birth = $customer->birth_date?->toDateString() ?? 'ثبت نشده';

        return str_replace(
            ['{عنوان_نام}', '{عنوان}', '{جنسیت}', '{نام}', '{تلفن}', '{تاریخ_تولد}'],
            [$displayName, '', '', $displayName, $customer->normalized_phone, $birth],
            $template,
        );
    }
}
