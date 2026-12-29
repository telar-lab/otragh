<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\SmsMessageStatus;
use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\SmsMessage;
use App\Services\Legal\MarketingConsentService;
use App\Support\PhoneNormalizer;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SmsIrWebhookController extends Controller
{
    public function __invoke(Request $request, MarketingConsentService $consents): JsonResponse
    {
        $secret = config('services.smsir.webhook_secret');
        if (! is_string($secret) || $secret === '') {
            return ApiResponse::error('SMS.ir webhook authentication is not configured.', 'WEBHOOK_AUTH_NOT_CONFIGURED', 503);
        }

        $provided = $request->header('X-Smsir-Signature') ?? $request->header('X-Webhook-Secret');
        if (! is_string($provided) || ! hash_equals($secret, $provided)) {
            return ApiResponse::error('Invalid webhook signature.', 'FORBIDDEN', 403);
        }

        $messageId = $request->input('messageId') ?? $request->input('message_id');
        $status = strtolower((string) ($request->input('status') ?? ''));

        if ($messageId !== null && $messageId !== '') {
            $message = SmsMessage::query()->where('provider_message_id', (string) $messageId)->first();
            if ($message !== null) {
                $mapped = match ($status) {
                    'delivered', 'deliver', '1', 'success' => SmsMessageStatus::Delivered,
                    'failed', 'undelivered', '0' => SmsMessageStatus::Failed,
                    default => null,
                };

                if ($mapped !== null) {
                    $message->forceFill([
                        'status' => $mapped,
                        'delivered_at' => $mapped === SmsMessageStatus::Delivered ? now('UTC') : $message->delivered_at,
                        'failure_reason' => $mapped === SmsMessageStatus::Failed
                            ? (string) ($request->input('description') ?? $request->input('reason') ?? 'provider_failed')
                            : $message->failure_reason,
                    ])->save();
                }
            }
        }

        $incomingText = trim((string) ($request->input('message') ?? $request->input('text') ?? $request->input('body') ?? ''));
        $incomingPhone = (string) ($request->input('mobile') ?? $request->input('phone') ?? $request->input('number') ?? '');
        $normalizedText = mb_strtolower(str_replace([" ", "\\u{200c}", "\\u{200f}"], '', $incomingText), 'UTF-8');
        $optOutKeywords = ['لغو', 'لغو11', '11', 'stop', 'unsubscribe', 'لغواشتراک', 'لغوپیامک', 'لغوتبلیغات'];

        if ($incomingPhone !== '' && in_array($normalizedText, $optOutKeywords, true)) {
            $normalized = PhoneNormalizer::normalize($incomingPhone);
            if (is_string($normalized) && $normalized !== '') {
                $customers = Customer::query()
                    ->where('normalized_phone', $normalized)
                    ->whereNull('archived_at')
                    ->get();

                foreach ($customers as $customer) {
                    $consents->withdraw($customer, $request, 'sms_keyword');
                }
            }
        }

        return ApiResponse::success(['accepted' => true]);
    }
}
