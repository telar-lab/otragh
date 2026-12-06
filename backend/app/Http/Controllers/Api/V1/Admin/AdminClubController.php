<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\ClubVoucherStatus;
use App\Http\Controllers\Controller;
use App\Models\ClubOffer;
use App\Models\ClubQrCode;
use App\Models\ClubReferral;
use App\Models\ClubReviewRequest;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use App\Services\Club\ClubReferralService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class AdminClubController extends Controller
{
    public function settings(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        return ApiResponse::success($this->settingsPayload(ClubSetting::current()));
    }

    public function updateSettings(Request $request, AuditLogger $auditLogger): JsonResponse
    {
        $this->guardAdmin($request);

        $settings = ClubSetting::current();
        $settings->assertVersion($request->integer('version'));

        $validated = $request->validate([
            'is_enabled' => ['sometimes', 'boolean'],
            'welcome_offer_enabled' => ['sometimes', 'boolean'],
            'birthday_offer_enabled' => ['sometimes', 'boolean'],
            'birthday_reminder_days_before' => ['sometimes', 'integer', 'min:0', 'max:30'],
            'referral_enabled' => ['sometimes', 'boolean'],
            'referral_max_per_customer' => ['sometimes', 'integer', 'min:1', 'max:500'],
            'referral_qualify_on' => ['sometimes', Rule::in(['paid', 'completed'])],
            'review_request_enabled' => ['sometimes', 'boolean'],
            'review_request_delay_minutes' => ['sometimes', 'integer', 'min:0', 'max:10080'],
            'google_review_url' => ['sometimes', 'nullable', 'url', 'max:512'],
            'google_min_stars_for_redirect' => ['sometimes', 'integer', 'min:1', 'max:5'],
            'menu_assistant_enabled' => ['sometimes', 'boolean'],
            'menu_assistant_mode' => ['sometimes', Rule::in(['rules', 'llm'])],
        ]);

        $before = $settings->only(array_keys($validated));
        $settings->fill($validated);
        $settings->bumpVersion();
        $settings->save();

        $auditLogger->record(
            action: 'club.settings.update',
            resourceType: 'club_settings',
            resourceId: (string) $settings->id,
            before: $before,
            after: $validated,
            actor: $request->user(),
        );

        return ApiResponse::success($this->settingsPayload($settings->fresh()));
    }

    public function offers(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        $offers = ClubOffer::query()->orderBy('id')->get();

        return ApiResponse::success($offers->map(fn (ClubOffer $offer): array => [
            'id' => $offer->id,
            'slug' => $offer->slug,
            'title' => $offer->title,
            'description' => $offer->description,
            'type' => $offer->type,
            'value' => $offer->value,
            'min_subtotal' => $offer->min_subtotal,
            'expires_days' => $offer->expires_days,
            'is_active' => $offer->is_active,
            'version' => $offer->version,
        ])->all());
    }

    public function updateOffer(Request $request, ClubOffer $offer, AuditLogger $auditLogger): JsonResponse
    {
        $this->guardAdmin($request);
        $offer->assertVersion($request->integer('version'));

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:120'],
            'description' => ['sometimes', 'nullable', 'string', 'max:255'],
            'type' => ['sometimes', Rule::in(['percent', 'fixed', 'free_delivery'])],
            'value' => ['sometimes', 'integer', 'min:0', 'max:100000000'],
            'min_subtotal' => ['sometimes', 'nullable', 'integer', 'min:0'],
            'expires_days' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $before = $offer->only(array_keys($validated));
        $offer->fill($validated);
        $offer->bumpVersion();
        $offer->save();

        $auditLogger->record(
            action: 'club.offer.update',
            resourceType: 'club_offer',
            resourceId: (string) $offer->id,
            before: $before,
            after: $validated,
            actor: $request->user(),
        );

        return ApiResponse::success([
            'id' => $offer->id,
            'slug' => $offer->slug,
            'title' => $offer->title,
            'type' => $offer->type,
            'value' => $offer->value,
            'min_subtotal' => $offer->min_subtotal,
            'expires_days' => $offer->expires_days,
            'is_active' => $offer->is_active,
            'version' => $offer->version,
        ]);
    }

    public function qrCodes(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        $perPage = min(max((int) $request->query('per_page', 50), 1), 100);
        $paginator = ClubQrCode::query()->orderByDesc('id')->paginate($perPage);

        return ApiResponse::success(
            collect($paginator->items())->map(fn (ClubQrCode $qr): array => [
                'id' => $qr->id,
                'token' => $qr->token,
                'label' => $qr->label,
                'kind' => $qr->kind->value,
                'table_number' => $qr->table_number,
                'is_active' => $qr->is_active,
                'url' => url('/c/'.$qr->token),
                'version' => $qr->version,
            ])->all(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function storeQrCode(Request $request, AuditLogger $auditLogger): JsonResponse
    {
        $this->guardAdmin($request);

        $validated = $request->validate([
            'label' => ['required', 'string', 'max:80'],
            'kind' => ['required', Rule::in(['table', 'takeaway', 'poster'])],
            'table_number' => ['nullable', 'string', 'max:16'],
        ]);

        /** @var ClubQrCode $qr */
        $qr = ClubQrCode::query()->create([
            ...$validated,
            'token' => ClubQrCode::generateToken(),
            'is_active' => true,
            'created_by_user_id' => $request->user()?->getAuthIdentifier(),
            'version' => 1,
        ]);

        $auditLogger->record(
            action: 'club.qr.create',
            resourceType: 'club_qr_code',
            resourceId: (string) $qr->id,
            after: ['label' => $qr->label, 'kind' => $qr->kind->value],
            actor: $request->user(),
        );

        return ApiResponse::success([
            'id' => $qr->id,
            'token' => $qr->token,
            'label' => $qr->label,
            'kind' => $qr->kind->value,
            'table_number' => $qr->table_number,
            'is_active' => $qr->is_active,
            'url' => url('/c/'.$qr->token),
            'version' => $qr->version,
        ], status: 201);
    }

    public function updateQrCode(Request $request, ClubQrCode $qrCode, AuditLogger $auditLogger): JsonResponse
    {
        $this->guardAdmin($request);
        $qrCode->assertVersion($request->integer('version'));

        $validated = $request->validate([
            'label' => ['sometimes', 'string', 'max:80'],
            'table_number' => ['sometimes', 'nullable', 'string', 'max:16'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $before = $qrCode->only(array_keys($validated));
        $qrCode->fill($validated);
        $qrCode->bumpVersion();
        $qrCode->save();

        $auditLogger->record(
            action: 'club.qr.update',
            resourceType: 'club_qr_code',
            resourceId: (string) $qrCode->id,
            before: $before,
            after: $validated,
            actor: $request->user(),
        );

        return ApiResponse::success([
            'id' => $qrCode->id,
            'token' => $qrCode->token,
            'label' => $qrCode->label,
            'is_active' => $qrCode->is_active,
            'version' => $qrCode->version,
        ]);
    }

    public function vouchers(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = ClubVoucher::query()->with('customer:id,name,normalized_phone')->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', (int) $request->query('customer_id'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            collect($paginator->items())->map(fn (ClubVoucher $voucher): array => [
                'id' => $voucher->id,
                'code' => $voucher->public_code,
                'customer' => $voucher->customer?->only(['id', 'name', 'normalized_phone']),
                'source' => $voucher->source->value,
                'status' => $voucher->status->value,
                'expires_at' => $voucher->expires_at->toIso8601String(),
                'used_at' => $voucher->used_at?->toIso8601String(),
            ])->all(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function revokeVoucher(Request $request, ClubVoucher $voucher, AuditLogger $auditLogger): JsonResponse
    {
        $this->guardAdmin($request);

        if ($voucher->status !== ClubVoucherStatus::Issued) {
            return ApiResponse::error('Only issued vouchers can be revoked.', 'voucher_not_revocable', 422);
        }

        $voucher->forceFill([
            'status' => ClubVoucherStatus::Revoked,
            'issued_reason' => trim((string) $voucher->issued_reason.' | revoked: '.$request->input('reason', '')),
        ])->save();

        $auditLogger->record(
            action: 'club.voucher.revoke',
            resourceType: 'club_voucher',
            resourceId: (string) $voucher->id,
            after: ['reason' => $request->input('reason')],
            actor: $request->user(),
        );

        return ApiResponse::success([
            'id' => $voucher->id,
            'status' => $voucher->status->value,
        ]);
    }

    public function stats(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        $since = now('UTC')->subDays(7);

        return ApiResponse::success([
            'scans_7d' => DB::table('club_visits')->where('created_at', '>=', $since)->count(),
            'enrollments_total' => DB::table('club_visits')->whereNotNull('enrolled_at')->count(),
            'vouchers' => [
                'issued' => ClubVoucher::query()->where('status', ClubVoucherStatus::Issued->value)->count(),
                'used' => ClubVoucher::query()->where('status', ClubVoucherStatus::Used->value)->count(),
                'revoked' => ClubVoucher::query()->where('status', ClubVoucherStatus::Revoked->value)->count(),
            ],
            'referrals' => [
                'pending' => ClubReferral::query()->where('status', 'pending')->count(),
                'rewarded' => ClubReferral::query()->where('status', 'rewarded')->count(),
                'rejected' => ClubReferral::query()->where('status', 'rejected')->count(),
            ],
            'reviews' => [
                'sent' => ClubReviewRequest::query()->whereNotNull('sent_at')->count(),
                'answered' => ClubReviewRequest::query()->whereNotNull('answered_at')->count(),
                'average_rating' => round((float) ClubReviewRequest::query()->whereNotNull('rating')->avg('rating'), 2),
                'google_redirects' => ClubReviewRequest::query()->whereNotNull('redirected_to_google_at')->count(),
            ],
        ]);
    }

    public function referrals(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = ClubReferral::query()
            ->with([
                'referrer:id,name,normalized_phone',
                'referee:id,name,normalized_phone',
            ])
            ->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            collect($paginator->items())->map(fn (ClubReferral $referral): array => [
                'id' => $referral->id,
                'status' => $referral->status->value,
                'referrer' => $referral->referrer?->only(['id', 'name', 'normalized_phone']),
                'referee' => $referral->referee?->only(['id', 'name', 'normalized_phone']),
                'qualified_at' => $referral->qualified_at?->toIso8601String(),
                'rejected_reason' => $referral->rejected_reason,
                'referrer_voucher_id' => $referral->referrer_voucher_id,
                'referee_voucher_id' => $referral->referee_voucher_id,
                'created_at' => $referral->created_at?->toIso8601String(),
            ])->all(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function qualifyReferral(Request $request, ClubReferral $referral, ClubReferralService $service): JsonResponse
    {
        $this->guardAdmin($request);

        if ($referral->status->value === 'rejected') {
            return ApiResponse::error('A rejected referral cannot be qualified.', 'referral_rejected', 422);
        }

        if ($referral->status->value === 'pending') {
            $referral->forceFill([
                'status' => 'qualified',
                'qualified_at' => now('UTC'),
            ])->save();
        }

        $rewarded = $service->reward($referral, $request->user());

        return ApiResponse::success([
            'id' => $rewarded->id,
            'status' => $rewarded->status->value,
            'referrer_voucher_id' => $rewarded->referrer_voucher_id,
            'referee_voucher_id' => $rewarded->referee_voucher_id,
        ]);
    }

    public function rejectReferral(Request $request, ClubReferral $referral, ClubReferralService $service): JsonResponse
    {
        $this->guardAdmin($request);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        try {
            $rejected = $service->reject($referral, (string) $validated['reason'], $request->user());
        } catch (ValidationException $exception) {
            return ApiResponse::error('A rewarded referral cannot be rejected.', 'referral_rewarded', 422);
        }

        return ApiResponse::success([
            'id' => $rejected->id,
            'status' => $rejected->status->value,
            'rejected_reason' => $rejected->rejected_reason,
        ]);
    }

    public function reviewRequests(Request $request): JsonResponse
    {
        $this->guardAdmin($request);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = ClubReviewRequest::query()
            ->with(['order:id,order_number', 'customer:id,name'])
            ->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', (string) $request->query('status'));
        }

        if ($request->filled('max_rating')) {
            $query->whereNotNull('rating')->where('rating', '<=', (int) $request->query('max_rating'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            collect($paginator->items())->map(fn (ClubReviewRequest $review): array => [
                'id' => $review->id,
                'order_number' => $review->order?->order_number,
                'customer_name' => $review->customer?->name,
                'status' => $review->status,
                'rating' => $review->rating,
                'comment' => $review->comment,
                'sent_at' => $review->sent_at?->toIso8601String(),
                'answered_at' => $review->answered_at?->toIso8601String(),
                'redirected_to_google_at' => $review->redirected_to_google_at?->toIso8601String(),
            ])->all(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function settingsPayload(ClubSetting $settings): array
    {
        return [
            'id' => $settings->id,
            'is_enabled' => $settings->is_enabled,
            'welcome_offer_enabled' => $settings->welcome_offer_enabled,
            'birthday_offer_enabled' => $settings->birthday_offer_enabled,
            'birthday_reminder_days_before' => $settings->birthday_reminder_days_before,
            'referral_enabled' => $settings->referral_enabled,
            'referral_max_per_customer' => $settings->referral_max_per_customer,
            'referral_qualify_on' => $settings->referral_qualify_on,
            'review_request_enabled' => $settings->review_request_enabled,
            'review_request_delay_minutes' => $settings->review_request_delay_minutes,
            'google_review_url' => $settings->google_review_url,
            'google_min_stars_for_redirect' => $settings->google_min_stars_for_redirect,
            'menu_assistant_enabled' => $settings->menu_assistant_enabled,
            'menu_assistant_mode' => $settings->menu_assistant_mode,
            'version' => $settings->version,
        ];
    }

    private function guardAdmin(Request $request): void
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->isAdmin(), 403);
    }
}
