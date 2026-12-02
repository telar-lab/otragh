<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\Dashboard\DashboardService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class DashboardController extends Controller
{
    public function show(Request $request, DashboardService $dashboard): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);

        $request->validate([
            'range' => ['sometimes', 'nullable', 'string', 'in:today,yesterday,7d,30d,custom,all'],
            'from' => ['sometimes', 'nullable', 'date'],
            'to' => ['sometimes', 'nullable', 'date', 'after_or_equal:from'],
        ]);

        return ApiResponse::success($dashboard->summarize(
            $request->query('range'),
            $request->query('from'),
            $request->query('to'),
        ));
    }
}
