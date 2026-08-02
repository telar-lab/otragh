<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\StoreCustomerAddressRequest;
use App\Http\Requests\Customer\UpdateCustomerAddressRequest;
use App\Http\Resources\CustomerAddressResource;
use App\Models\CustomerAddress;
use App\Models\User;
use App\Services\Customer\CustomerAddressService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CustomerAddressController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', CustomerAddress::class);

        $customer = $this->customer($request);
        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $paginator = $customer->addresses()
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->paginate($perPage);

        return ApiResponse::success(
            CustomerAddressResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(
        StoreCustomerAddressRequest $request,
        CustomerAddressService $addresses,
    ): JsonResponse {
        $customer = $this->customer($request);
        $address = $addresses->create($customer, $request->validated(), $this->authenticatedUser($request));

        return ApiResponse::success(CustomerAddressResource::make($address)->resolve(), status: 201);
    }

    public function show(Request $request, CustomerAddress $address): JsonResponse
    {
        $this->authorize('view', $address);

        return ApiResponse::success(CustomerAddressResource::make($address)->resolve());
    }

    public function update(
        UpdateCustomerAddressRequest $request,
        CustomerAddress $address,
        CustomerAddressService $addresses,
    ): JsonResponse {
        $address = $addresses->update($address, $request->validated(), $this->authenticatedUser($request));

        return ApiResponse::success(CustomerAddressResource::make($address)->resolve());
    }

    public function destroy(Request $request, CustomerAddress $address, CustomerAddressService $addresses): JsonResponse
    {
        $this->authorize('delete', $address);
        $addresses->delete($address, $this->authenticatedUser($request));

        return ApiResponse::success(['deleted' => true]);
    }

    private function customer(Request $request)
    {
        $user = $this->authenticatedUser($request);
        $customer = $user->customer;

        if ($customer === null) {
            abort(403);
        }

        return $customer;
    }

    private function authenticatedUser(Request $request): User
    {
        $user = $request->user();
        if (! $user instanceof User) {
            abort(401);
        }

        return $user;
    }
}
