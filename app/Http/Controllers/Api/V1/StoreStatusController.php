<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\Catalog\CatalogCache;
use App\Services\Store\StoreSettingsService;
use App\Support\ApiResponse;
use App\Support\BusinessDate;
use Illuminate\Http\JsonResponse;

final class StoreStatusController extends Controller
{
    public function __invoke(
        StoreSettingsService $settingsService,
        CatalogCache $catalogCache,
    ): JsonResponse {
        $payload = $catalogCache->remember('store.status', function () use ($settingsService): array {
            $settings = $settingsService->current();

            return [
                'is_open' => $settings->is_open && $settings->online_ordering_enabled,
                'working_hours' => $settings->working_hours,
                'message' => $settings->status_message,
                'next_opening_time' => null,
                'server_time' => BusinessDate::nowUtc()->toIso8601String(),
                'business_date' => BusinessDate::today(),
            ];
        });

        return ApiResponse::success($payload);
    }
}
