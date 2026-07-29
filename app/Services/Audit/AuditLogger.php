<?php

namespace App\Services\Audit;

use App\Models\AuditLog;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

final class AuditLogger
{
    public function record(
        string $action,
        string $resourceType,
        ?string $resourceId = null,
        ?array $before = null,
        ?array $after = null,
        ?Authenticatable $actor = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'request_id' => app()->bound('request_id') ? app('request_id') : (string) Str::uuid(),
            'actor_user_id' => $actor?->getAuthIdentifier(),
            'action' => $action,
            'resource_type' => $resourceType,
            'resource_id' => $resourceId,
            'before' => $before,
            'after' => $after,
            'ip_address' => request()?->ip(),
            'user_agent' => request()?->userAgent(),
            'created_at' => Carbon::now('UTC'),
        ]);
    }
}
