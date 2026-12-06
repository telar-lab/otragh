<?php

namespace App\Services\Club;

use App\Models\ClubReviewRequest;
use App\Models\ClubSetting;
use App\Models\Customer;
use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class ClubReviewService
{
    /**
     * Schedule one review request per completed order. Safe to call repeatedly.
     */
    public function scheduleForOrder(Order $order): ?ClubReviewRequest
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled || ! $settings->review_request_enabled) {
            return null;
        }

        if ($order->status->value !== 'completed') {
            return null;
        }

        $customer = $order->customer;
        if (! $customer instanceof Customer || $customer->isArchived()) {
            return null;
        }

        /** @var ClubReviewRequest|null $existing */
        $existing = ClubReviewRequest::query()->where('order_id', $order->id)->first();
        if ($existing !== null) {
            return $existing;
        }

        return DB::transaction(function () use ($order, $customer): ClubReviewRequest {
            /** @var ClubReviewRequest $request */
            $request = ClubReviewRequest::query()->create([
                'order_id' => $order->id,
                'customer_id' => $customer->id,
                'token' => $this->uniqueToken(),
                'status' => 'scheduled',
            ]);

            return $request;
        });
    }

    /**
     * @return array{token:string,status:string,sent_at:?string,rating:?int,comment:?string,google_review_url:?string,redirect_recommended:bool}
     */
    public function publicPayload(ClubReviewRequest $request): array
    {
        $settings = ClubSetting::current();
        $answered = $request->rating !== null;
        $threshold = (int) $settings->google_min_stars_for_redirect;

        return [
            'token' => $request->token,
            'status' => $request->status,
            'sent_at' => $request->sent_at?->toIso8601String(),
            'rating' => $request->rating,
            'comment' => $request->comment,
            'google_review_url' => $settings->google_review_url,
            // Google policy: the review link is available to everyone. The flag is
            // only a UX hint to highlight it for satisfied guests, never a gate.
            'redirect_recommended' => $answered && $request->rating >= $threshold,
        ];
    }

    /**
     * @return array{request:ClubReviewRequest,google_review_url:?string,redirect_recommended:bool}
     */
    public function submit(string $token, int $rating, ?string $comment): array
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled || ! $settings->review_request_enabled) {
            abort(404);
        }

        /** @var ClubReviewRequest|null $request */
        $request = ClubReviewRequest::query()->where('token', $token)->first();
        if ($request === null) {
            abort(404);
        }

        if ($request->rating !== null) {
            throw ValidationException::withMessages([
                'rating' => ['This review request has already been answered.'],
            ]);
        }

        $request->forceFill([
            'rating' => $rating,
            'comment' => $comment !== null ? mb_substr($comment, 0, 2000) : null,
            'status' => 'answered',
            'answered_at' => now('UTC'),
        ])->save();

        return [
            'request' => $request,
            'google_review_url' => $settings->google_review_url,
            'redirect_recommended' => $rating >= (int) $settings->google_min_stars_for_redirect,
        ];
    }

    /**
     * @return array{token:string,order_number:string,customer_name:?string,status:string,sent_at:?string,rating:?int,comment:?string,redirected_to_google_at:?string}
     */
    public function adminPayload(ClubReviewRequest $request): array
    {
        $request->loadMissing(['order:id,order_number', 'customer:id,name']);

        return [
            'id' => $request->id,
            'token' => $request->token,
            'order_number' => $request->order?->order_number,
            'customer_name' => $request->customer?->name,
            'status' => $request->status,
            'sent_at' => $request->sent_at?->toIso8601String(),
            'rating' => $request->rating,
            'comment' => $request->comment,
            'redirected_to_google_at' => $request->redirected_to_google_at?->toIso8601String(),
        ];
    }

    public function markSent(ClubReviewRequest $request): void
    {
        $request->forceFill([
            'status' => 'sent',
            'sent_at' => now('UTC'),
        ])->save();
    }

    public function markGoogleRedirect(ClubReviewRequest $request): void
    {
        $request->forceFill([
            'redirected_to_google_at' => now('UTC'),
        ])->save();
    }

    private function uniqueToken(): string
    {
        do {
            $token = Str::random(24);
        } while (ClubReviewRequest::query()->where('token', $token)->exists());

        return $token;
    }
}
