<?php

namespace App\Http\Controllers\Api\V1\Customer;

use App\Http\Controllers\Controller;
use App\Http\Requests\Customer\UpdateCustomerProfileRequest;
use App\Http\Resources\CustomerResource;
use App\Models\User;
use App\Services\Customer\CustomerProfileService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class CustomerProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $customer = $this->customer($request);
        $this->authorize('view', $customer);
        $customer->loadMissing('addresses');

        return ApiResponse::success(CustomerResource::make($customer)->resolve());
    }

    public function update(
        UpdateCustomerProfileRequest $request,
        CustomerProfileService $profiles,
    ): JsonResponse {
        $customer = $this->customer($request);
        $user = $this->authenticatedUser($request);

        $customer = $profiles->updateProfile($customer, $request->validated(), $user);
        $customer->loadMissing('addresses');

        return ApiResponse::success(CustomerResource::make($customer)->resolve());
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
