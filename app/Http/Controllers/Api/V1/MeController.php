<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\MeUpdateRequest;
use App\Http\Resources\CustomerResource;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class MeController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $this->authenticatedUser($request)->load(['customer.addresses']);

        return ApiResponse::success([
            'user' => UserResource::make($user),
            'role' => $user->role->value,
            'customer' => $user->customer ? CustomerResource::make($user->customer) : null,
        ]);
    }

    public function update(MeUpdateRequest $request): JsonResponse
    {
        $user = $this->authenticatedUser($request);
        $validated = $request->validated();

        if (isset($validated['name'])) {
            $user->name = $validated['name'];
        }

        if (isset($validated['birth_date']) && $user->customer !== null) {
            $user->customer->birth_date = $validated['birth_date'];
            $user->customer->save();
        }

        $user->save();

        $fresh = $user->fresh()->load(['customer.addresses']);

        return ApiResponse::success([
            'user' => UserResource::make($fresh),
            'customer' => $fresh->customer ? CustomerResource::make($fresh->customer) : null,
        ]);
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
