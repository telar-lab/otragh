<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Models\PaymentWebhookEvent;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

final class PaymentWebhookController extends Controller
{
    /**
     * Stub receiver for future Zibal webhooks. The active Zibal flow currently
     * uses the browser callback; this endpoint stores no unsupported providers.
     */
    public function __invoke(Request $request, string $provider): JsonResponse
    {
        if ($provider !== 'zibal') {
            return ApiResponse::error('Unsupported payment webhook provider.', 'UNSUPPORTED_PAYMENT_PROVIDER', 404);
        }

        $payload = $request->all();
        $eventId = (string) ($request->header('X-Webhook-Event-Id') ?? $payload['id'] ?? Str::uuid());

        $existing = PaymentWebhookEvent::query()->where('event_id', $eventId)->first();
        if ($existing !== null) {
            return ApiResponse::success(['received' => true, 'duplicate' => true]);
        }

        PaymentWebhookEvent::query()->create([
            'provider' => $provider,
            'event_id' => $eventId,
            'payload' => $payload,
            'created_at' => Carbon::now('UTC'),
        ]);

        return ApiResponse::success(['received' => true, 'duplicate' => false]);
    }
}
