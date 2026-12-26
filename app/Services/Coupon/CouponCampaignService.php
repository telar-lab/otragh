<?php

namespace App\Services\Coupon;

use App\Enums\CouponType;
use App\Enums\SmsCampaignSegment;
use App\Enums\SmsCampaignStatus;
use App\Enums\SmsMessageStatus;
use App\Jobs\ProcessSmsCampaignJob;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Support\PersianDigits;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class CouponCampaignService
{
    public const SOURCE = 'campaign';

    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly CouponCodeGenerator $codes,
    ) {}

    /**
     * @param  array<string, mixed>  $target
     * @return Builder<Customer>
     */
    public function recipientsQuery(array $target): Builder
    {
        $query = Customer::query()
            ->whereNull('archived_at')
            ->whereNotNull('normalized_phone')
            ->where('normalized_phone', '!=', '');

        $mode = (string) ($target['mode'] ?? 'all');

        if ($mode === 'selected') {
            $ids = array_values(array_unique(array_map('intval', (array) ($target['customer_ids'] ?? []))));
            if ($ids === []) {
                return $query->whereRaw('1 = 0');
            }

            $query->whereIn('id', $ids);
        } elseif ($mode === 'filter') {
            if (! empty($target['gender'])) {
                $query->where('gender', (string) $target['gender']);
            }

            if (! empty($target['birthday_today'])) {
                $today = Carbon::now(config('otragh.timezone', 'Asia/Tehran'));
                $query->whereNotNull('birth_date')
                    ->whereMonth('birth_date', $today->month)
                    ->whereDay('birth_date', $today->day);
            }
        }

        return $query->orderBy('id');
    }

    /**
     * @param  array<string, mixed>  $target
     * @return array{count: int, customers: list<array<string, mixed>>}
     */
    public function preview(array $target): array
    {
        $query = $this->recipientsQuery($target);
        $count = (clone $query)->count();

        $customers = (clone $query)
            ->limit(10)
            ->get(['id', 'name', 'normalized_phone', 'birth_date', 'gender'])
            ->map(fn (Customer $customer): array => [
                'id' => $customer->id,
                'name' => $customer->name,
                'phone' => $customer->normalized_phone,
                'birth_date' => $customer->birth_date?->format('Y-m-d'),
                'gender' => $customer->gender?->value,
            ])
            ->all();

        return [
            'count' => $count,
            'customers' => $customers,
        ];
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{campaign: SmsCampaign, coupons_count: int}
     */
    public function launch(array $data, User $actor): array
    {
        $recipients = $this->recipientsQuery((array) $data['target']);
        $count = (clone $recipients)->count();

        if ($count === 0) {
            throw ValidationException::withMessages([
                'target' => ['هیچ مشتری واجد شرایطی برای این انتخاب پیدا نشد.'],
            ]);
        }

        $maxRecipients = max(1, (int) config('otragh.discount_campaign.max_recipients', 2000));
        if ($count > $maxRecipients) {
            throw ValidationException::withMessages([
                'target' => ['تعداد گیرندگان از سقف مجاز ('.$maxRecipients.') بیشتر است.'],
            ]);
        }

        $title = trim((string) $data['title']);
        $bodyTemplate = (string) $data['message'];
        $type = CouponType::from((string) ($data['type'] ?? CouponType::Percent->value));
        $value = (int) $data['value'];
        $days = max(1, (int) ($data['valid_days'] ?? 7));
        $segment = ! empty($data['target']['birthday_today']) && ($data['target']['mode'] ?? '') === 'filter'
            ? SmsCampaignSegment::BirthdayToday
            : SmsCampaignSegment::All;
        $estimatedCost = round($count * (float) config('otragh.sms.estimated_cost_per_message', 150), 2);

        [$campaign, $couponsCount] = DB::transaction(function () use (
            $actor, $title, $bodyTemplate, $type, $value, $days, $segment, $count, $estimatedCost, $recipients, $data,
        ): array {
            $now = now('UTC');

            $campaign = SmsCampaign::query()->create([
                'title' => $title,
                'message' => $bodyTemplate,
                'smsir_template_id' => null,
                'segment' => $segment,
                'status' => SmsCampaignStatus::Queued,
                'scheduled_at' => null,
                'dry_run' => false,
                'estimated_recipients' => $count,
                'estimated_cost' => $estimatedCost,
                'sent_count' => 0,
                'failed_count' => 0,
                'created_by_user_id' => $actor->id,
                'version' => 1,
            ]);

            $couponsCount = 0;

            (clone $recipients)
                ->select(['id', 'normalized_phone', 'name', 'birth_date'])
                ->orderBy('id')
                ->chunkById(50, function ($customers) use (
                    $campaign, $now, $title, $type, $value, $days, $bodyTemplate, &$couponsCount,
                ): void {
                    foreach ($customers as $customer) {
                        $coupon = Coupon::query()->create([
                            'code' => $this->codes->generateUnique(),
                            'customer_id' => $customer->id,
                            'source' => self::SOURCE,
                            'label' => $title,
                            'source_order_id' => null,
                            'type' => $type,
                            'value' => $value,
                            'minimum_subtotal' => null,
                            'starts_at' => $now,
                            'ends_at' => $now->copy()->addDays($days),
                            'is_active' => true,
                            'stacking_policy' => 'exclusive',
                            'cancellation_behavior' => 'release_on_cancel',
                            'refund_behavior' => 'restore_eligibility',
                            'max_redemptions' => 1,
                            'max_redemptions_per_customer' => 1,
                            'allowed_category_ids' => null,
                            'allowed_menu_item_ids' => null,
                            'allowed_customer_segments' => null,
                            'version' => 1,
                        ]);

                        SmsMessage::query()->create([
                            'sms_campaign_id' => $campaign->id,
                            'customer_id' => $customer->id,
                            'order_id' => null,
                            'coupon_id' => $coupon->id,
                            'normalized_phone' => $customer->normalized_phone,
                            'body' => $this->renderMessage($bodyTemplate, $customer, $coupon, $title, $days),
                            'status' => SmsMessageStatus::Pending,
                        ]);

                        $couponsCount++;
                    }
                });

            $this->auditLogger->record(
                action: 'discount_campaign.created',
                resourceType: 'sms_campaign',
                resourceId: (string) $campaign->id,
                after: [
                    'title' => $title,
                    'type' => $type->value,
                    'value' => $value,
                    'valid_days' => $days,
                    'recipients' => $count,
                    'target' => $data['target'],
                ],
                actor: $actor,
            );

            return [$campaign, $couponsCount];
        });

        ProcessSmsCampaignJob::dispatch($campaign->id);

        return [
            'campaign' => $campaign->fresh() ?? $campaign,
            'coupons_count' => $couponsCount,
        ];
    }

    public function renderMessage(
        string $template,
        Customer $customer,
        Coupon $coupon,
        string $title,
        int $days,
    ): string {
        $name = trim((string) $customer->name);
        if ($name === '') {
            $name = 'مشتری';
        }

        $expiresAt = $coupon->ends_at?->copy()->setTimezone(config('otragh.timezone', 'Asia/Tehran'))->format('Y/m/d') ?? '';
        $expiresAt = PersianDigits::fromWestern($expiresAt);
        $percent = $coupon->type === CouponType::Percent ? PersianDigits::integer((int) $coupon->value) : '';
        $amount = $coupon->type === CouponType::Fixed ? PersianDigits::tomanAmount((int) $coupon->value) : '';
        $daysFa = PersianDigits::integer($days);

        return str_replace(
            [
                '{نام}', '{کد}', '{درصد}', '{مبلغ}', '{روز}', '{اعتبار_تا}', '{مناسبت}',
                '#NAME#', '#CODE#', '#PERCENT#', '#AMOUNT#', '#DAYS#', '#DATE#', '#TITLE#',
            ],
            [
                $name, $coupon->code, $percent, $amount, $daysFa, $expiresAt, $title,
                $name, $coupon->code, $percent, $amount, $daysFa, $expiresAt, $title,
            ],
            $template,
        );
    }
}
