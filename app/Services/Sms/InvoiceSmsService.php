<?php

namespace App\Services\Sms;

use App\Enums\PaymentMethod;
use App\Enums\SmsMessageStatus;
use App\Jobs\SendInvoiceSmsJob;
use App\Models\Order;
use App\Models\SmsMessage;
use App\Support\PersianDigits;
use App\Support\WebOtpOrigin;
use Illuminate\Database\QueryException;
use Illuminate\Validation\ValidationException;
use RuntimeException;

final class InvoiceSmsService
{
    /** SMS.ir Verify status 114: each parameter value max 25 characters. Put the clickable invoice URL in the SMS.ir template as https://#DOMAIN#/orders?invoice=#PRICE# — do not send the full URL as a parameter. */
    private const VERIFY_VALUE_MAX_CHARS = 25;

    public function queueForOrder(Order $order): SmsMessage
    {
        $this->assertPaidInvoice($order);
        $this->assertVerifyTemplateConfigured();

        $existing = SmsMessage::query()->where('order_id', $order->id)->first();
        if ($existing !== null) {
            if (in_array($existing->status, [SmsMessageStatus::Sent, SmsMessageStatus::Delivered], true)) {
                return $existing;
            }

            if ($existing->status === SmsMessageStatus::Pending) {
                SendInvoiceSmsJob::dispatchSync($existing->id);

                return $existing->fresh() ?? $existing;
            }

            $order->loadMissing(['items', 'customer']);
            $existing->forceFill([
                'body' => $this->composeBody($order),
                'status' => SmsMessageStatus::Pending,
                'failure_reason' => null,
                'provider_message_id' => null,
                'sent_at' => null,
            ])->save();
            SendInvoiceSmsJob::dispatchSync($existing->id);

            return $existing->fresh() ?? $existing;
        }

        $order->loadMissing(['items', 'customer']);
        $customer = $order->customer;
        if ($customer === null) {
            throw new RuntimeException('Invoice SMS requires a customer phone number.');
        }

        $phone = $customer->normalized_phone;
        if ($phone === '') {
            throw new RuntimeException('Invoice SMS requires a customer phone number.');
        }

        try {
            $message = SmsMessage::query()->create([
                'sms_campaign_id' => null,
                'customer_id' => $customer->id,
                'order_id' => $order->id,
                'normalized_phone' => $phone,
                'body' => $this->composeBody($order),
                'status' => SmsMessageStatus::Pending,
            ]);
        } catch (QueryException $e) {
            $raced = SmsMessage::query()->where('order_id', $order->id)->first();
            if ($raced !== null) {
                return $raced;
            }

            throw $e;
        }

        SendInvoiceSmsJob::dispatchSync($message->id);

        return $message->fresh() ?? $message;
    }

    /**
     * @return list<array{name: string, value: string}>
     */
    public function verifyParameters(Order $order): array
    {
        $order->loadMissing(['items', 'customer']);
        $name = trim((string) ($order->customer->name ?? ''));
        if ($name === '') {
            $name = 'مشتری';
        }

        $customerCode = trim((string) ($order->customer->customer_code ?? ''));
        $domain = WebOtpOrigin::host(
            (string) config('otragh.otp.webotp_origin'),
            (string) config('app.url'),
        );

        $parameters = [
            ['name' => 'NAME', 'value' => $this->clipVerifyValue($name)],
            ['name' => 'TOKEN', 'value' => $this->clipVerifyValue($customerCode)],
            ['name' => 'CODE', 'value' => $this->clipVerifyValue(PersianDigits::tomanAmount((int) $order->total_amount))],
            ['name' => 'PRICE', 'value' => $this->clipVerifyValue((string) $order->order_number)],
        ];

        if ($domain !== '') {
            $parameters[] = ['name' => 'DOMAIN', 'value' => $this->clipVerifyValue($domain)];
        }

        return $parameters;
    }

    public function customerInvoiceUrl(Order $order): string
    {
        return rtrim((string) config('app.url'), '/').'/orders?invoice='.rawurlencode((string) $order->order_number);
    }

    public function composeBody(Order $order): string
    {
        $params = [];
        foreach ($this->verifyParameters($order) as $row) {
            $params[$row['name']] = $row['value'];
        }

        return implode("\n", [
            'مرغ بریان اتراق',
            $params['NAME'].' عزیز..',
            'فاکتور '.$params['PRICE'].' ثبت شد',
            'مبلغ: '.$params['CODE'].' تومان',
            'کد اشتراک '.$params['TOKEN'],
            'جزئیات فاکتور در سایت',
            $this->customerInvoiceUrl($order),
            'بدون کاغذ، برای طبیعت 🌱',
            '۰۹۱۱۷۴۰۰۲۸۱',
        ]);
    }

    private function assertPaidInvoice(Order $order): void
    {
        if (in_array($order->payment_method, [PaymentMethod::Cash, PaymentMethod::Pos, PaymentMethod::CardToCard], true)) {
            return;
        }

        throw ValidationException::withMessages([
            'sms' => ['این قالب پیامک فقط برای فاکتورهای پرداخت‌شده (نقد یا کارت‌خوان) است.'],
        ]);
    }

    private function assertVerifyTemplateConfigured(): void
    {
        if (config('otragh.sms.driver') !== 'smsir') {
            return;
        }

        $templateId = trim((string) config('services.smsir.invoice_template_id'));
        if ($templateId === '' || (int) $templateId <= 0) {
            throw ValidationException::withMessages([
                'sms' => ['ارسال پیامک فاکتور نیاز به قالب Verify در SMS.ir دارد. SMSIR_INVOICE_TEMPLATE_ID را در محیط سرور تنظیم کنید.'],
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
