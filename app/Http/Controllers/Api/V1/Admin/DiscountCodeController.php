<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LaunchDiscountCampaignRequest;
use App\Http\Requests\Admin\PreviewDiscountCampaignRequest;
use App\Http\Requests\Admin\StoreMarketingTemplateRequest;
use App\Http\Requests\Admin\UpdateMarketingTemplateRequest;
use App\Http\Resources\MarketingTemplateResource;
use App\Http\Resources\SmsCampaignResource;
use App\Http\Resources\SnappFoodDiscountResource;
use App\Models\Coupon;
use App\Models\MarketingTemplate;
use App\Services\Audit\AuditLogger;
use App\Services\Coupon\CouponCampaignService;
use App\Services\Coupon\SnappFoodDiscountService;
use App\Services\Idempotency\IdempotencyService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class DiscountCodeController extends Controller
{
    public function index(Request $request, SnappFoodDiscountService $discounts): JsonResponse
    {
        $this->authorize('viewAny', Coupon::class);

        $paginator = $discounts->list($request->query());

        return ApiResponse::success(
            SnappFoodDiscountResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function preview(
        PreviewDiscountCampaignRequest $request,
        CouponCampaignService $campaigns,
    ): JsonResponse {
        return ApiResponse::success(
            $campaigns->preview($request->validated('target')),
        );
    }

    public function launch(
        LaunchDiscountCampaignRequest $request,
        CouponCampaignService $campaigns,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $key = $request->header('Idempotency-Key');
        if ($key === null || $key === '') {
            throw ValidationException::withMessages([
                'Idempotency-Key' => ['Idempotency-Key header is required.'],
            ]);
        }

        return $idempotency->run(
            $key,
            'admin.discount-codes.campaigns.store',
            $request->validated(),
            $request->user(),
            function () use ($request, $campaigns): JsonResponse {
                $result = $campaigns->launch($request->validated(), $request->user());

                return ApiResponse::success([
                    'campaign' => SmsCampaignResource::make($result['campaign'])->resolve(),
                    'coupons_count' => $result['coupons_count'],
                ], status: 201);
            },
        );
    }

    public function templates(): JsonResponse
    {
        $this->authorize('viewAny', Coupon::class);

        $templates = MarketingTemplate::query()
            ->orderByDesc('is_builtin')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return ApiResponse::success(
            MarketingTemplateResource::collection($templates)->resolve(),
        );
    }

    public function storeTemplate(
        StoreMarketingTemplateRequest $request,
        AuditLogger $audit,
    ): JsonResponse {
        $data = $request->validated();
        $template = MarketingTemplate::query()->create([
            'title' => trim((string) $data['title']),
            'message' => (string) $data['message'],
            'mode' => (string) ($data['mode'] ?? 'coupon'),
            'discount_type' => $data['discount_type'] ?? null,
            'discount_value' => $data['discount_value'] ?? null,
            'valid_days' => $data['valid_days'] ?? null,
            'segment' => $data['segment'] ?? 'all',
            'is_builtin' => false,
            'sort_order' => (int) MarketingTemplate::query()->max('sort_order') + 10,
            'created_by_user_id' => $request->user()?->id,
        ]);

        $audit->record(
            action: 'marketing_template.created',
            resourceType: 'marketing_template',
            resourceId: (string) $template->id,
            after: ['title' => $template->title, 'mode' => $template->mode],
            actor: $request->user(),
        );

        return ApiResponse::success(MarketingTemplateResource::make($template)->resolve(), status: 201);
    }

    public function updateTemplate(
        UpdateMarketingTemplateRequest $request,
        MarketingTemplate $template,
        AuditLogger $audit,
    ): JsonResponse {
        $data = $request->validated();
        if (isset($data['title'])) {
            $data['title'] = trim((string) $data['title']);
        }
        $template->fill($data);
        if (! $template->is_builtin) {
            $template->sort_order = $template->sort_order ?: 1000;
        }
        $template->save();

        $audit->record(
            action: 'marketing_template.updated',
            resourceType: 'marketing_template',
            resourceId: (string) $template->id,
            after: ['title' => $template->title, 'mode' => $template->mode],
            actor: $request->user(),
        );

        return ApiResponse::success(MarketingTemplateResource::make($template->fresh())->resolve());
    }

    public function destroyTemplate(
        MarketingTemplate $template,
        AuditLogger $audit,
        Request $request,
    ): JsonResponse {
        $this->authorize('create', Coupon::class);

        if ($template->is_builtin) {
            throw ValidationException::withMessages([
                'template' => ['قالب‌های پیش‌فرض قابل حذف نیستند؛ می‌توانید متن آن‌ها را ویرایش کنید.'],
            ]);
        }

        $templateId = $template->id;
        $title = $template->title;
        $template->delete();

        $audit->record(
            action: 'marketing_template.deleted',
            resourceType: 'marketing_template',
            resourceId: (string) $templateId,
            before: ['title' => $title],
            actor: $request->user(),
        );

        return ApiResponse::success(['deleted' => true]);
    }
}
