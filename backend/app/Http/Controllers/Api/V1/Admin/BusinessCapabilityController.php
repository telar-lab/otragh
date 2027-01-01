<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Authorization\AdminPermission;
use App\Authorization\AdminRole;
use App\Http\Controllers\Controller;
use App\Models\BusinessMembership;
use App\Models\StaffRole;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class BusinessCapabilityController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $membership = $request->attributes->get('business_membership');
        if (! $membership instanceof BusinessMembership) {
            abort(403);
        }

        $knownRoles = $membership->roles
            ->filter(static fn (StaffRole $role): bool => AdminRole::tryFrom($role->key) !== null)
            ->sortBy('key')
            ->values();

        $permissions = $knownRoles
            ->flatMap(static fn (StaffRole $role) => $role->permissions->pluck('key'))
            ->filter(static fn ($key): bool => is_string($key) && AdminPermission::tryFrom($key) !== null)
            ->unique()
            ->sort()
            ->values()
            ->all();

        return ApiResponse::success([
            'version' => 1,
            'business_id' => (int) $membership->business_id,
            'roles' => $knownRoles->pluck('key')->all(),
            'permissions' => $permissions,
        ]);
    }
}
