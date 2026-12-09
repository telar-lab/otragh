<?php

namespace App\Services\Payment;

use App\Enums\OrderStatus;
use App\Enums\PaymentMethod;
use App\Enums\PaymentStatus;
use App\Enums\SmsMessageStatus;
use App\Models\Order;
use App\Models\PaymentLink;
use App\Models\PaymentLinkSmsMessage;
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
        $parameterNames = $this->parameterNames();

        $locked = DB::transaction(function () use ($link, $isResend): PaymentLink {
            $order = Order::query()->whereKey($link->order_id)->lockForUpdate()->firstOrFail();
            $current = PaymentLink::query()->whereKey($link->id)->lockForUpdate()->firstOrFail();

            if (
                $order->is_snappfood
                || ! in_array($order->payment_method, [PaymentMethod::Online, PaymentMethod::CardToCard], true)
                || in_array($order->status, [OrderStatus::Cancelled, OrderStatus::Voided], true)
                || (int) $order->total_amount !== (int) $current->invoice_amount_snapshot
                || (int) $current->payable_amount !== (int) $order->total_amount
                || $order->payments()->where('status', PaymentStatus::Paid)->exists()
            ) {
                throw ValidationException::withMessages([
                    'payment_link' => ['وضعیت یا مبلغ فاکتور تغییر کرده است؛ امکان ارسال پیامک این لینک وجود ندارد.'],
                ]);
            }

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

        $message = PaymentLinkSmsMessage::query()->create([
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
                $this->buildTemplateParameters(
                    name: (string) ($customer->name ?: 'مشتری'),
                    price: PersianDigits::tomanAmount((int) $locked->payable_amount),
                    orderNumber: (string) $order->order_number,
                    token: $token,
                    domain: $domain,
                    parameterNames: $parameterNames,
                ),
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

    /**
     * @return array{name: string, order_number: string, amount: string, domain: string, link: string}
     */
    private function parameterNames(): array
    {
        $configuredNames = (array) config('services.smsir.payment_link_parameters', []);
        $keys = ['name', 'order_number', 'amount', 'domain', 'link'];
        $names = [];
        foreach ($keys as $key) {
            $parameterName = trim((string) ($configuredNames[$key] ?? ''));
            if (! preg_match('/^[A-Za-z][A-Za-z0-9_]{0,31}$/', $parameterName)) {
                throw ValidationException::withMessages([
                    'sms' => ['نام پارامترهای قالب SMS.ir معتبر نیست؛ آن‌ها باید دقیقاً با placeholderهای قالب یکسان باشند.'],
                ]);
            }
            $names[$key] = $parameterName;
        }

        if (count(array_unique(array_map('strtolower', $names))) !== count($keys)) {
            throw ValidationException::withMessages([
                'sms' => ['نام پارامترهای قالب SMS.ir باید یکتا باشد.'],
            ]);
        }

        return $names;
    }

    /**
     * @param  array{name: string, order_number: string, amount: string, domain: string, link: string}  $parameterNames
     * @return list<array{name: string, value: string}>
     */
    private function buildTemplateParameters(
        string $name,
        string $price,
        string $orderNumber,
        string $token,
        string $domain,
        array $parameterNames,
    ): array {
        $keys = ['name', 'order_number', 'amount', 'domain', 'link'];
        $names = $parameterNames;

        if (mb_strlen($token, 'UTF-8') > 25) {
            throw new RuntimeException('Payment-link token exceeds the SMS.ir Verify parameter limit.');
        }

        $values = [
            'name' => $this->clip($name),
            'order_number' => $this->clip($orderNumber),
            'amount' => $this->clip($price),
            'domain' => $this->clip($domain),
            'link' => $token,
        ];

        $parameters = [];
        foreach ($keys as $key) {
            $parameters[] = ['name' => $names[$key], 'value' => $values[$key]];
        }

        return $parameters;
    }

    private function clip(string $value): string
    {
        $value = trim($value);

        return mb_strlen($value, 'UTF-8') <= 25
            ? $value
            : mb_substr($value, 0, 22, 'UTF-8').'...';
    }
}
