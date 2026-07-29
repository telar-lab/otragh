<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class MetaController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return ApiResponse::success([
            'api_version' => config('otragh.api.version'),
            'minimum_frontend_version' => config('otragh.api.minimum_frontend_version'),
            'server_time' => now('UTC')->toIso8601String(),
            'timezone' => config('otragh.timezone'),
            'display_money_unit' => config('otragh.display_money_unit'),
        ]);
    }
}
