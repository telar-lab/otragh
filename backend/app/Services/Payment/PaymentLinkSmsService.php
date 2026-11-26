<?php

namespace App\Services\Payment;

use App\Enums\SmsMessageStatus;
use App\Models\PaymentLink;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Sms\SmsProvider;
use App\Support\PersianDigits;
use App\Support\WebOtpOrigin;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

final class PaymentLinkSmsService
{
    private const MAX_SENDS = 3;

    public function __construct(
        private readonly SmsProvider $provider,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @return array{sms_status: string, message: string}
     */
    public function send(PaymentLink $link, User $actor, bool $isResend = false): array
    {
        $link->loadMissing(['order.customer']);
        $order = $link->order;
        $customer = $order?->customer;
        if ($customer === null || trim((string) $customer->normalized_phone) === '') {
            throw ValidationException::withMessages([
                'sms' => ['شماره موبایل معتبر برای مشتری ثبت نشده است.'],
            ]);
        }

        $templateId = (int) config('services.smsir.payment_link_template_id', 0);
        if ($templateId <= 0) {
            throw ValidationException::withMessages([
                'sms' => ['قالب اختصاصی لینک پرداخت در SMS.ir تنظیم نشده است. ابتدا قالب دارای پارامتر LINK را ایجاد و شناسه آن را در SMSIR_PAYMENT_LINK_TEMPLATE_ID قرار دهید.'],
            ]);
        }

        $locked = DB::transaction(function () use ($link, $actor, $isResend): PaymentLink {
            $current = PaymentLink::query()->whereKey($link->id)->lockForUpdate()->firstOrFail();
            if ($current->status !== 'active' || $current->expires_at->isPast()) {
                throw ValidationException::withMessages([
                    'payment_link' => ['این لینک پرداخت فعال نیست یا منقضی شده است.'],
                ]);
            }

            if ($current->sms_count >= self::MAX_SENDS) {
                throw ValidationException::withMessages([
                    'sms' => ['سقف سه نوبت ارسال پیامک برای این لینک پرداخت تکمیل شده است.'],
                ]);
            }

            if ($isResend) {
                $key = 'payment-link-resend:'.$current->id;
                if (RateLimiter::tooManyAttempts($key, 1)) {
                    throw ValidationException::withMessages([
                        'sms' => ['برای ارسال مجدد پیامک کمی صبر کنید.'],
                    ]);
                }
                RateLimiter::hit($key, 60);
            }

            $current->increment('sms_count');

            return $current->fresh();
        });

        $token = Crypt::decryptString((string) $locked->token_encrypted);
        $domain = WebOtpOrigin::host(
            (string) config('otragh.otp.webotp_origin'),
            (string) config('app.url'),
        );

        $message = SmsMessage::query()->create([
            'sms_campaign_id' => null,
            'customer_id' => $customer->id,
            'order_id' => $order->id,
            'payment_link_id' => $locked->id,
            'normalized_phone' => $customer->normalized_phone,
            'body' => 'Payment link SMS for invoice '.$order->order_number,
            'status' => SmsMessageStatus::Pending,
        ]);

        try {
            $result = $this->provider->sendVerify(
                $customer->normalized_phone,
                $templateId,
                [
                    ['name' => 'NAME', 'value' => $this->clip((string) ($customer->name ?: 'مشتری'))],
                    ['name' => 'PRICE', 'value' => $this->clip((string) $order->order_number)],
                    ['name' => 'CODE', 'value' => $this->clip(PersianDigits::tomanAmount((int) $locked->payable_amount))],
                    ['name' => 'LINK', 'value' => $token],
                    ['name' => 'DOMAIN', 'value' => $this->clip($domain)],
                ],
            );
        } catch (Throwable $e) {
            $message->forceFill([
                'status' => SmsMessageStatus::Failed,
                'failure_reason' => substr($e->getMessage(), 0, 500),
            ])->save();

            throw new RuntimeException('ارسال پیامک لینک پرداخت ناموفق بود: '.$e->getMessage(), previous: $e);
        }

        $message->forceFill([
            'status' => SmsMessageStatus::Sent,
            'provider_message_id' => $result['provider_message_id'],
            'cost' => $result['cost'],
            'sent_at' => Carbon::now('UTC'),
            'failure_reason' => null,
        ])->save();

        $locked->forceFill(['sms_sent_at' => Carbon::now('UTC')])->save();

        $this->auditLogger->record(
            action: $isResend ? 'payment_link.sms_resent' : 'payment_link.sms_sent',
            resourceType: 'payment_link',
            resourceId: (string) $locked->id,
            after: ['sms_count' => $locked->sms_count, 'sms_message_id' => $message->id],
            actor: $actor,
        );

        return [
            'sms_status' => 'sent',
            'message' => 'پیامک لینک پرداخت با موفقیت ارسال شد.',
        ];
    }

    private function clip(string $value): string
    {
        $value = trim($value);

        return mb_strlen($value, 'UTF-8') <= 25
            ? $value
            : mb_substr($value, 0, 22, 'UTF-8').'...';
    }
}
