<?php

namespace App\Http\Controllers\Api\V1\Payments;

use App\Http\Controllers\Controller;
use App\Models\CardToCardSubmission;
use App\Models\Order;
use App\Models\User;
use App\Services\Payment\CardToCardPaymentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

final class CardToCardPaymentController extends Controller
{
    public function submitPublic(
        Request $request,
        string $token,
        CardToCardPaymentService $payments,
    ): JsonResponse {
        $validated = $request->validate([
            'receipt' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'transfer_reference' => ['required', 'string', 'min:6', 'max:64'],
        ]);

        $idempotencyKey = trim((string) $request->header('Idempotency-Key'));
        if ($idempotencyKey === '' || strlen($idempotencyKey) > 128) {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['A valid Idempotency-Key header is required.'],
            ]);
        }

        $submission = $payments->submit(
            $token,
            $validated['receipt'],
            trim($validated['transfer_reference']),
            $idempotencyKey,
        );

        return ApiResponse::success([
            'submission' => [
                'id' => $submission->id,
                'status' => $submission->status,
                'amount' => $submission->amount,
                'submitted_at' => $submission->submitted_at?->toIso8601String(),
            ],
        ], status: 201);
    }

    public function index(Order $order, CardToCardPaymentService $payments): JsonResponse
    {
        $this->authorize('manage', $order);

        return ApiResponse::success([
            'order_id' => $order->id,
            'submissions' => $payments->adminForOrder($order),
        ]);
    }

    public function review(
        Request $request,
        CardToCardSubmission $submission,
        CardToCardPaymentService $payments,
    ): JsonResponse {
        $this->authorize('manage', $submission->order);
        $validated = $request->validate([
            'decision' => ['required', 'string', 'in:approve,reject'],
            'reason' => ['required', 'string', 'min:10', 'max:500'],
        ]);

        $actor = $request->user();
        if (! $actor instanceof User || ! $actor->isAdmin()) {
            abort(403);
        }

        $reviewed = $payments->review(
            $submission,
            $actor,
            $validated['decision'],
            trim($validated['reason']),
        );

        return ApiResponse::success([
            'submission' => $payments->adminPayload($reviewed->loadMissing('reviewedBy')),
        ]);
    }

    public function receipt(CardToCardSubmission $submission): Response
    {
        $this->authorize('manage', $submission->order);

        abort_unless(Storage::disk('local')->exists($submission->receipt_path), 404);

        return Storage::disk('local')->response(
            $submission->receipt_path,
            'card-to-card-receipt-'.$submission->id,
            [
                'Cache-Control' => 'private, no-store, max-age=0',
                'X-Content-Type-Options' => 'nosniff',
                'Content-Security-Policy' => "default-src 'none'; sandbox",
            ],
            'inline',
        );
    }
}
