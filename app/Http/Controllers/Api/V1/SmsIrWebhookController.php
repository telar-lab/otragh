<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\SmsMessageStatus;
use App\Http\Controllers\Controller;
use App\Models\SmsMessage;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class SmsIrWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $secret = config('services.smsir.webhook_secret');
        if (is_string($secret) && $secret !== '') {
            $provided = $request->header('X-Smsir-Signature') ?? $request->header('X-Webhook-Secret');
            if (! is_string($provided) || ! hash_equals($secret, $provided)) {
                return ApiResponse::error('Invalid webhook signature.', 'FORBIDDEN', 403);
            }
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

        return ApiResponse::success(['accepted' => true]);
    }
}
