<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ClubVoucherStatus;
use App\Http\Controllers\Controller;
use App\Models\ClubOffer;
use App\Models\ClubQrCode;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Models\Customer;
use App\Models\User;
use App\Services\Club\ClubEnrollmentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ClubPublicController extends Controller
{
    public function config(): JsonResponse
    {
        $settings = ClubSetting::current();
        $welcome = ClubOffer::activeBySlug('welcome');
        $birthday = ClubOffer::activeBySlug('birthday');

        return ApiResponse::success([
            'enabled' => $settings->is_enabled,
            'welcome' => $welcome === null ? null : $this->offerPayload($welcome),
            'birthday' => $birthday === null ? null : $this->offerPayload($birthday),
            'review_request_enabled' => $settings->review_request_enabled,
            'menu_assistant_enabled' => $settings->menu_assistant_enabled,
            'menu_assistant_mode' => $settings->menu_assistant_mode,
        ]);
    }

    public function qr(string $token): JsonResponse
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled) {
            abort(404);
        }

        /** @var ClubQrCode|null $qr */
        $qr = ClubQrCode::query()->where('token', $token)->where('is_active', true)->first();
        if ($qr === null) {
            abort(404);
        }

        $welcome = ClubOffer::activeBySlug('welcome');

        return ApiResponse::success([
            'label' => $qr->label,
            'kind' => $qr->kind->value,
            'table_number' => $qr->table_number,
            'welcome' => $welcome === null ? null : $this->offerPayload($welcome),
            'enabled' => true,
        ]);
    }

    public function enroll(Request $request, ClubEnrollmentService $enrollment): JsonResponse
    {
        $validated = $request->validate([
            'qr_token' => ['nullable', 'string', 'max:40'],
            'ref_token' => ['nullable', 'string', 'max:40'],
        ]);

        $customer = $this->customer($request);
        $result = $enrollment->enroll(
            $customer,
            $validated['qr_token'] ?? null,
            $validated['ref_token'] ?? null,
        );

        $voucher = $result['voucher'];

        return ApiResponse::success([
            'voucher' => $voucher === null ? null : $this->voucherPayload($voucher),
            'referral_status' => $result['referral']?->status->value,
            'referral_token' => $result['referral_token'],
            'table_number' => $result['qr']?->table_number,
        ], status: 201);
    }

    public function me(Request $request, ClubEnrollmentService $enrollment): JsonResponse
    {
        $customer = $this->customer($request);
        $settings = ClubSetting::current();
        $referralToken = $enrollment->ensureReferralToken($customer);

        $vouchers = ClubVoucher::query()
            ->where('customer_id', $customer->id)
            ->orderByDesc('id')
            ->limit(20)
            ->get();

        return ApiResponse::success([
            'enabled' => $settings->is_enabled,
            'referral_token' => $referralToken,
            'referral_url' => url('/c/'.$referralToken),
            'birth_date' => $customer->birth_date?->toDateString(),
            'sms_marketing' => [
                'consent_at' => $customer->sms_marketing_consent_at?->toIso8601String(),
                'opt_out_at' => $customer->sms_marketing_opt_out_at?->toIso8601String(),
            ],
            'vouchers' => $vouchers->map(fn (ClubVoucher $voucher): array => $this->voucherPayload($voucher))->all(),
        ]);
    }

    public function consent(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'accepted' => ['required', 'boolean'],
        ]);

        $customer = $this->customer($request);

        if ($validated['accepted']) {
            $customer->forceFill([
                'sms_marketing_consent_at' => now('UTC'),
                'sms_marketing_opt_out_at' => null,
                'sms_marketing_consent_source' => 'club',
            ])->save();
        } else {
            $customer->forceFill([
                'sms_marketing_opt_out_at' => now('UTC'),
                'sms_marketing_consent_source' => 'club',
            ])->save();
        }

        return ApiResponse::success([
            'consent_at' => $customer->sms_marketing_consent_at?->toIso8601String(),
            'opt_out_at' => $customer->sms_marketing_opt_out_at?->toIso8601String(),
        ]);
    }

    public function birthDate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'birth_date' => ['required', 'date_format:Y-m-d', 'before:today'],
        ]);

        $customer = $this->customer($request);
        if ($customer->birth_date !== null) {
            return ApiResponse::success(['birth_date' => $customer->birth_date->toDateString()]);
        }

        $customer->forceFill(['birth_date' => $validated['birth_date']])->save();

        return ApiResponse::success(['birth_date' => $customer->birth_date?->toDateString()]);
    }

    /**
     * @return array<string, mixed>
     */
    private function offerPayload(ClubOffer $offer): array
    {
        return [
            'slug' => $offer->slug,
            'title' => $offer->title,
            'description' => $offer->description,
            'type' => $offer->type,
            'value' => $offer->value,
            'min_subtotal' => $offer->min_subtotal,
            'expires_days' => $offer->expires_days,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function voucherPayload(ClubVoucher $voucher): array
    {
        $effectiveStatus = $voucher->status;
        if ($effectiveStatus === ClubVoucherStatus::Issued && $voucher->expires_at->isPast()) {
            $effectiveStatus = ClubVoucherStatus::Expired;
        }

        return [
            'code' => $voucher->public_code,
            'source' => $voucher->source->value,
            'status' => $effectiveStatus->value,
            'expires_at' => $voucher->expires_at->toIso8601String(),
            'used_at' => $voucher->used_at?->toIso8601String(),
        ];
    }

    private function customer(Request $request): Customer
    {
        $user = $request->user();
        if (! $user instanceof User) {
            abort(401);
        }

        $customer = $user->customer;
        if ($customer === null || $customer->isArchived()) {
            abort(403);
        }

        return $customer;
    }
}
