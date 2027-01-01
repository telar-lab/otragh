<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Services\Customer\CustomerStatementService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

final class CustomerStatementController extends Controller
{
    public function show(
        Request $request,
        Customer $customer,
        CustomerStatementService $statements,
    ): JsonResponse {
        $this->authorize('view', $customer);

        $validated = $request->validate([
            'from' => ['sometimes', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'date_format:Y-m-d'],
            'event_type' => ['sometimes', Rule::in(CustomerStatementService::EVENT_TYPES)],
            'status' => ['sometimes', Rule::in(CustomerStatementService::STATUSES)],
            'document' => ['sometimes', 'string', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $result = $statements->statement($customer, $validated);

        return ApiResponse::success($result['data'], $result['meta']);
    }
}
