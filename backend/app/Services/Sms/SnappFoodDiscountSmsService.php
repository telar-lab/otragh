<?php

namespace App\Services\Sms;

use App\Enums\SmsMessageStatus;
use App\Jobs\SendSnappFoodDiscountSmsJob;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\SmsMessage;
use App\Services\Coupon\SnappFoodDiscountService;
use App\Support\PersianDigits;
use App\Support\WebOtpOrigin;
use Illuminate\Database\QueryException;
use Illuminate\Validation\ValidationException;
use RuntimeException;

final class SnappFoodDiscountSmsService
{
    private const VERIFY_VALUE_MAX_CHARS = 25;

    public function __construct(
        private readonly SnappFoodDiscountService $discounts,
    ) {}

    public function queueForOrder(Order $order): SmsMessage
    {
        $this->assertVerifyTemplateConfigured();

        $coupon = $this->discounts->forOrder($order);
        if ($coupon === null) {
            throw ValidationException::withMessages([
                'sms' => ['این سفارش کد تخفیف اسنپ‌فود ندارد.'],
            ]);
        }

        if (! $coupon->is_active || $coupon->archived_at !== null || ($coupon->ends_at !== null && $coupon->ends_at->isPast())) {
            throw ValidationException::withMessages([
                'sms' => ['اعتبار این کد تخفیف به پایان رسیده یا با کد جدیدتری جایگزین شده است.'],
            ]);
        }

        $existing = SmsMessage::query()->where('coupon_id', $coupon->id)->first();
        if ($existing !== null) {
            if (in_array($existing->status, [SmsMessageStatus::Sent, SmsMessageStatus::Delivered], true)) {
                return $existing;
            }

            if ($existing->status === SmsMessageStatus::Pending) {
                SendSnappFoodDiscountSmsJob::dispatchSync($existing->id);

                return $existing->fresh() ?? $existing;
            }

            $order->loadMissing('customer');
            $existing->forceFill([
                'body' => $this->composeBody($order, $coupon),
                'status' => SmsMessageStatus::Pending,
                'failure_reason' => null,
                'provider_message_id' => null,
                'sent_at' => null,
            ])->save();
            SendSnappFoodDiscountSmsJob::dispatchSync($existing->id);

            return $existing->fresh() ?? $existing;
        }

        $order->loadMissing('customer');
        $customer = $order->customer;
        if ($customer === null || $customer->normalized_phone === '') {
            throw new RuntimeException('SnappFood discount SMS requires a customer phone number.');
        }

        try {
            $message = SmsMessage::query()->create([
                'sms_campaign_id' => null,
                'customer_id' => $customer->id,
                'order_id' => null,
                'coupon_id' => $coupon->id,
                'normalized_phone' => $customer->normalized_phone,
                'body' => $this->composeBody($order, $coupon),
                'status' => SmsMessageStatus::Pending,
            ]);
        } catch (QueryException $e) {
            $raced = SmsMessage::query()->where('coupon_id', $coupon->id)->first();
            if ($raced !== null) {
                return $raced;
            }

            throw $e;
        }

        SendSnappFoodDiscountSmsJob::dispatchSync($message->id);

        return $message->fresh() ?? $message;
    }

    /**
     * @return list<array{name: string, value: string}>
     */
    public function verifyParameters(Order $order, Coupon $coupon): array
    {
        $order->loadMissing('customer');
        $name = trim((string) ($order->customer->name ?? ''));
        if ($name === '') {
            $name = 'مشتری';
        }

        $days = 7;
        if ($coupon->starts_at !== null && $coupon->ends_at !== null) {
            $days = max(1, (int) round($coupon->starts_at->diffInDays($coupon->ends_at)));
        }

        $domain = WebOtpOrigin::host(
            (string) config('otragh.otp.webotp_origin'),
            (string) config('app.url'),
        );

        $parameters = [
            ['name' => 'NAME', 'value' => $this->clipVerifyValue($name)],
            ['name' => 'CODE', 'value' => $this->clipVerifyValue($coupon->code)],
            ['name' => 'PERCENT', 'value' => PersianDigits::integer((int) $coupon->value)],
            ['name' => 'DAYS', 'value' => PersianDigits::integer($days)],
        ];

        if ($domain !== '') {
            $parameters[] = ['name' => 'DOMAIN', 'value' => $this->clipVerifyValue($domain)];
        }

        return $parameters;
    }

    public function composeBody(Order $order, Coupon $coupon): string
    {
        $params = [];
        foreach ($this->verifyParameters($order, $coupon) as $row) {
            $params[$row['name']] = $row['value'];
        }

        $domain = $params['DOMAIN'] ?? '';
        $siteLine = $domain !== '' ? 'سفارش آنلاین: https://'.$domain : 'سفارش آنلاین از سایت اتراق';

        return implode("\n", [
            'مرغ بریان اتراق',
            $params['NAME'].' عزیز، بابت سفارش شما از اسنپ‌فود',
            'کد تخفیف '.$params['CODE'].' برای خرید بعدی فعال شد',
            $params['PERCENT'].' درصد تخفیف تا '.$params['DAYS'].' روز',
            $siteLine,
            'یا حضوری/تلفنی همین کد را اعلام کنید',
            '۰۹۱۱۷۴۰۰۲۸۱',
        ]);
    }

    private function assertVerifyTemplateConfigured(): void
    {
        if (config('otragh.sms.driver') !== 'smsir') {
            return;
        }

        $templateId = trim((string) config('services.smsir.snappfood_template_id'));
        if ($templateId === '' || (int) $templateId <= 0) {
            throw ValidationException::withMessages([
                'sms' => ['ارسال پیامک کد تخفیف اسنپ‌فود نیاز به قالب Verify در SMS.ir دارد. SMSIR_SNAPPFOOD_TEMPLATE_ID را در محیط سرور تنظیم کنید.'],
            ]);
        }
    }

    private function clipVerifyValue(string $value): string
    {
        if (mb_strlen($value, 'UTF-8') <= self::VERIFY_VALUE_MAX_CHARS) {
            return $value;
        }

        return mb_substr($value, 0, self::VERIFY_VALUE_MAX_CHARS - 3, 'UTF-8').'...';
    }
}
