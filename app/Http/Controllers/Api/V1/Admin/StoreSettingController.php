<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateStoreSettingsRequest;
use App\Http\Resources\StoreSettingResource;
use App\Models\StoreSetting;
use App\Services\Store\StoreSettingsService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class StoreSettingController extends Controller
{
    public function show(StoreSettingsService $settingsService): JsonResponse
    {
        $this->authorize('viewAdmin', StoreSetting::class);

        return ApiResponse::success(
            StoreSettingResource::make($settingsService->current())->resolve(),
        );
    }

    public function update(
        UpdateStoreSettingsRequest $request,
        StoreSettingsService $settingsService,
    ): JsonResponse {
        $settings = $settingsService->current();
        $this->authorize('update', $settings);

        $settings = $settingsService->update($request->validated(), $request->user());

        return ApiResponse::success(StoreSettingResource::make($settings)->resolve());
    }
}
