<?php

namespace App\Services\Idempotency;

use App\Models\IdempotencyKey;
use App\Models\User;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpException;

final class IdempotencyService
{
    public function run(
        string $key,
        string $route,
        array $requestPayload,
        ?User $user,
        Closure $callback,
        int $ttlHours = 24,
    ): JsonResponse {
        $requestHash = hash('sha256', json_encode($requestPayload, JSON_THROW_ON_ERROR));

        $existing = IdempotencyKey::query()
            ->where('key', $key)
            ->where('route', $route)
            ->first();

        if ($existing !== null) {
            if ($existing->request_hash !== $requestHash) {
                throw new HttpException(409, 'Idempotency key reused with a different payload.');
            }

            return response()->json($existing->response_body, $existing->response_status);
        }

        /** @var JsonResponse $response */
        $response = $callback();
        $status = $response->getStatusCode();
        $body = $response->getData(true);

        if ($status >= 200 && $status < 300) {
            DB::transaction(function () use ($key, $route, $requestHash, $user, $status, $body, $ttlHours): void {
                IdempotencyKey::query()->create([
                    'key' => $key,
                    'user_id' => $user?->id,
                    'route' => $route,
                    'request_hash' => $requestHash,
                    'response_status' => $status,
                    'response_body' => $body,
                    'created_at' => Carbon::now('UTC'),
                    'expires_at' => Carbon::now('UTC')->addHours($ttlHours),
                ]);
            });
        }

        return $response;
    }
}
