<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\Audit\AuditLogger;
use App\Support\ApiResponse;
use App\Support\PhoneNormalizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

final class AccountController extends Controller
{
    public function update(Request $request, AuditLogger $audit): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $user = $request->user();

        $data = $request->validate([
            'version' => ['required', 'integer', 'min:1'],
            'name' => ['sometimes', 'string', 'max:255'],
            'username' => ['sometimes', 'string', 'max:64', 'unique:users,username,'.$user->id],
            'phone' => ['sometimes', 'nullable', 'string', 'max:32'],
            'password' => ['sometimes', 'string', 'min:8', 'max:255'],
            'current_password' => ['required_with:password', 'string'],
        ]);

        $user->assertVersion($data['version']);

        if (isset($data['password'])) {
            if (! Hash::check($data['current_password'], $user->password)) {
                throw ValidationException::withMessages([
                    'current_password' => ['Current password is incorrect.'],
                ]);
            }
            $user->password = $data['password'];
        }

        $before = $user->only(['name', 'username', 'phone', 'version']);

        if (array_key_exists('name', $data)) {
            $user->name = $data['name'];
        }
        if (array_key_exists('username', $data)) {
            $user->username = $data['username'];
        }
        if (array_key_exists('phone', $data)) {
            $user->phone = PhoneNormalizer::normalize($data['phone']) ?? $data['phone'];
        }

        $user->bumpVersion();
        $user->save();

        $audit->record(
            action: 'admin.account.updated',
            resourceType: 'user',
            resourceId: (string) $user->id,
            before: $before,
            after: $user->only(['name', 'username', 'phone', 'version']),
            actor: $user,
        );

        return ApiResponse::success([
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'phone' => $user->phone,
            'version' => $user->version,
        ]);
    }

    public function revokeOtherSessions(Request $request, AuditLogger $audit): JsonResponse
    {
        abort_unless($request->user()?->isAdmin(), 403);
        $user = $request->user();

        $data = $request->validate([
            'current_password' => ['required', 'string'],
        ]);

        if (! Hash::check($data['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Current password is incorrect.'],
            ]);
        }

        $currentId = $request->session()->getId();
        $deleted = DB::table('sessions')
            ->where('user_id', $user->id)
            ->where('id', '!=', $currentId)
            ->delete();

        $audit->record(
            action: 'admin.account.revoke_other_sessions',
            resourceType: 'user',
            resourceId: (string) $user->id,
            after: ['deleted_sessions' => $deleted],
            actor: $user,
        );

        return ApiResponse::success(['revoked' => $deleted]);
    }
}
