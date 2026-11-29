<?php

namespace App\Services\Idempotency;

use App\Models\IdempotencyKey;
use App\Models\User;
use Closure;
use Illuminate\Database\QueryException;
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

        try {
            // Keep the business operation and its replay record in one transaction.
            // If recording the response fails, the business writes are rolled back too.
            return DB::transaction(function () use (
                $key,
                $route,
                $requestHash,
                $user,
                $callback,
                $ttlHours,
            ): JsonResponse {
                $existing = IdempotencyKey::query()
                    ->where('key', $key)
                    ->first();

                if ($existing !== null) {
                    return $this->replay($existing, $route, $requestHash, $user);
                }

                /** @var JsonResponse $response */
                $response = $callback();
                $status = $response->getStatusCode();

                if ($status >= 200 && $status < 300) {
                    IdempotencyKey::query()->create([
                        'key' => $key,
                        'user_id' => $user?->id,
                        'route' => $route,
                        'request_hash' => $requestHash,
                        'response_status' => $status,
                        'response_body' => $response->getData(true),
                        'created_at' => Carbon::now('UTC'),
                        'expires_at' => Carbon::now('UTC')->addHours($ttlHours),
                    ]);
                }

                return $response;
            });
        } catch (QueryException $exception) {
            // Concurrent requests can both pass the initial lookup. The unique key
            // constraint lets only one transaction commit; the loser's business
            // writes roll back, then it replays the winner's committed response.
            $existing = IdempotencyKey::query()
                ->where('key', $key)
                ->first();

            if ($existing === null) {
                throw $exception;
            }

            return $this->replay($existing, $route, $requestHash, $user);
        }
    }

    private function replay(
        IdempotencyKey $existing,
        string $route,
        string $requestHash,
        ?User $user,
    ): JsonResponse {
        if (
            $existing->route !== $route
            || $existing->request_hash !== $requestHash
            || $existing->user_id !== $user?->id
        ) {
            throw new HttpException(409, 'Idempotency key reused with a different request.');
        }

        return response()->json($existing->response_body, $existing->response_status);
    }
}
