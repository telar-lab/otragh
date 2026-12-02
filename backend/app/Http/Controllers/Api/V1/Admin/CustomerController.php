<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ArchiveCustomerRequest;
use App\Http\Requests\Admin\MergeCustomerRequest;
use App\Http\Requests\Admin\StoreCustomerRequest;
use App\Http\Requests\Admin\UpdateCustomerRequest;
use App\Http\Resources\Admin\CustomerResource;
use App\Http\Resources\AdminOrderResource;
use App\Models\Customer;
use App\Services\Customer\AdminCustomerService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CustomerController extends Controller
{
    public function index(Request $request, AdminCustomerService $customers): JsonResponse
    {
        $this->authorize('viewAny', Customer::class);

        $request->validate([
            'search' => ['sometimes', 'string', 'max:100'],
        ]);

        $paginator = $customers->list($request->query());

        return ApiResponse::success(
            CustomerResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(StoreCustomerRequest $request, AdminCustomerService $customers): JsonResponse
    {
        $customer = $customers->create($request->validated(), $request->user());

        return ApiResponse::success(CustomerResource::make($customer)->resolve(), status: 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        $this->authorize('view', $customer);

        $customer->load('addresses');

        return ApiResponse::success(CustomerResource::make($customer)->resolve());
    }

    public function update(UpdateCustomerRequest $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $updated = $customers->update($customer, $request->validated(), $request->user());

        return ApiResponse::success(CustomerResource::make($updated)->resolve());
    }

    public function destroy(ArchiveCustomerRequest $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $archived = $customers->archive($customer, $request->validated(), $request->user());

        return ApiResponse::success([
            'archived' => true,
            'customer' => CustomerResource::make($archived)->resolve(),
        ]);
    }

    public function merge(MergeCustomerRequest $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $target = $customers->merge($customer, $request->validated(), $request->user());

        return ApiResponse::success([
            'merged' => true,
            'customer' => CustomerResource::make($target)->resolve(),
        ]);
    }

    public function orders(Request $request, Customer $customer, AdminCustomerService $customers): JsonResponse
    {
        $this->authorize('view', $customer);

        $paginator = $customers->ordersFor($customer, $request->query());

        return ApiResponse::success(
            AdminOrderResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }
}
