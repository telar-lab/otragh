<?php

namespace App\Services\Sms;

use App\Enums\PaymentMethod;
use App\Enums\SmsMessageStatus;
use App\Jobs\SendInvoiceSmsJob;
use App\Models\Order;
use App\Models\SmsMessage;
use App\Services\Store\StoreSettingsService;
use App\Support\PersianDigits;
use App\Support\PhoneNormalizer;
use Illuminate\Database\QueryException;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;
use RuntimeException;

final class InvoiceSmsService
{
    public function __construct(
        private readonly StoreSettingsService $storeSettings,
    ) {}

    public function queueForOrder(Order $order): SmsMessage
    {
        $this->assertBulkSmsConfigured();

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

    private function assertBulkSmsConfigured(): void
    {
        if (config('otragh.sms.driver') !== 'smsir') {
            return;
        }

        $line = trim((string) config('services.smsir.line_number'));
        if ($line === '') {
            throw ValidationException::withMessages([
                'sms' => ['ارسال پیامک فاکتور نیاز به شماره خط SMS.ir دارد. SMSIR_LINE_NUMBER را در محیط سرور تنظیم کنید.'],
            ]);
        }
    }

    public function composeBody(Order $order): string
    {
        $order->loadMissing(['items', 'customer']);
        $name = trim((string) ($order->customer->name ?? ''));
        if ($name === '') {
            $name = 'مشتری';
        }

        $lines = [];
        foreach ($order->items as $item) {
            $lines[] = '• '.$item->name.' × '.PersianDigits::integer((int) $item->quantity);
        }

        $paid = in_array($order->payment_method, [PaymentMethod::Cash, PaymentMethod::Pos], true);
        $paymentLabel = $paid ? 'پرداخت شد' : 'پرداخت نشد';

        $phone = $this->footerPhone();

        return implode("\n", [
            'مرغ بریان اتراق',
            '',
            $name.' عزیز، فاکتور شما:',
            '',
            ...$lines,
            '',
            'مبلغ: '.PersianDigits::tomanAmount((int) $order->total_amount).' تومان | '.$paymentLabel,
            'فاکتور: '.$order->order_number,
            '',
            'بدون کاغذ، برای طبیعت 🌱',
            'یه بریونی معمولی نیست..',
            $phone,
        ]);
    }

    private function footerPhone(): string
    {
        $raw = (string) $this->storeSettings->current()->phone;
        try {
            $normalized = PhoneNormalizer::normalize($raw);
        } catch (InvalidArgumentException) {
            $normalized = null;
        }

        return PersianDigits::fromWestern($normalized ?? preg_replace('/\D+/', '', $raw) ?? '');
    }
}
