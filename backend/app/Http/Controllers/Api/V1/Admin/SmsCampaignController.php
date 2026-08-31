<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CancelSmsCampaignRequest;
use App\Http\Requests\Admin\StoreSmsCampaignRequest;
use App\Http\Resources\SmsCampaignResource;
use App\Http\Resources\SmsMessageResource;
use App\Models\SmsCampaign;
use App\Models\SmsMessage;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Sms\SmsCampaignService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class SmsCampaignController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', SmsCampaign::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = SmsCampaign::query()->orderByDesc('id');

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        if ($request->filled('segment')) {
            $query->where('segment', $request->query('segment'));
        }

        if ($request->filled('from')) {
            $query->where('created_at', '>=', $request->query('from'));
        }

        if ($request->filled('to')) {
            $query->where('created_at', '<=', $request->query('to'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            SmsCampaignResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(
        StoreSmsCampaignRequest $request,
        SmsCampaignService $campaigns,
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
            'admin.sms.campaigns.store',
            $request->validated(),
            $request->user(),
            function () use ($request, $campaigns): JsonResponse {
                $campaign = $campaigns->create($request->validated(), $request->user());

                return ApiResponse::success(SmsCampaignResource::make($campaign)->resolve(), status: 201);
            },
        );
    }

    public function show(SmsCampaign $campaign): JsonResponse
    {
        $this->authorize('view', $campaign);

        return ApiResponse::success(SmsCampaignResource::make($campaign)->resolve());
    }

    public function cancel(
        CancelSmsCampaignRequest $request,
        SmsCampaign $campaign,
        SmsCampaignService $campaigns,
    ): JsonResponse {
        $updated = $campaigns->cancel($campaign, $request->validated('reason'), $request->user());

        return ApiResponse::success(SmsCampaignResource::make($updated)->resolve());
    }

    public function messages(Request $request): JsonResponse
    {
        $this->authorize('viewAny', SmsCampaign::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = SmsMessage::query()->orderByDesc('id');

        if ($request->filled('campaign_id')) {
            $query->where('sms_campaign_id', (int) $request->query('campaign_id'));
        }

        if ($request->filled('customer_id')) {
            $query->where('customer_id', (int) $request->query('customer_id'));
        }

        if ($request->filled('order_id')) {
            $query->where('order_id', (int) $request->query('order_id'));
        }

        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            SmsMessageResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }
}
