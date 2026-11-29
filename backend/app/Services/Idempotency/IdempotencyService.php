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
        bool $atomic = false,
    ): JsonResponse {
        $requestHash = hash('sha256', json_encode($requestPayload, JSON_THROW_ON_ERROR));

        if ($atomic) {
            return $this->runAtomically($key, $route, $requestHash, $user, $callback, $ttlHours);
        }

        // Preserve the non-transactional callback path for operations that perform
        // external I/O (for example, payment-provider requests or synchronous SMS).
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
            try {
                $this->storeResponse($key, $route, $requestHash, $user, $response, $ttlHours);
            } catch (QueryException $exception) {
                // A concurrent request may have stored the same key while this callback
                // ran. Replay the winner when present; otherwise preserve the DB error.
                $existing = IdempotencyKey::query()
                    ->where('key', $key)
                    ->first();

                if ($existing === null) {
                    throw $exception;
                }

                return $this->replay($existing, $route, $requestHash, $user);
            }
        }

        return $response;
    }

    private function runAtomically(
        string $key,
        string $route,
        string $requestHash,
        ?User $user,
        Closure $callback,
        int $ttlHours,
    ): JsonResponse {
        try {
            // Use only when the callback's effects are database-local. If response
            // persistence fails, all business writes roll back with this transaction.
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
                    $this->storeResponse($key, $route, $requestHash, $user, $response, $ttlHours);
                }

                return $response;
            });
        } catch (QueryException $exception) {
            // On a unique-key race, the losing transaction (including its business
            // writes) has rolled back. Read the winner's committed response and replay it.
            $existing = IdempotencyKey::query()
                ->where('key', $key)
                ->first();

            if ($existing === null) {
                throw $exception;
            }

            return $this->replay($existing, $route, $requestHash, $user);
        }
    }

    private function storeResponse(
        string $key,
        string $route,
        string $requestHash,
        ?User $user,
        JsonResponse $response,
        int $ttlHours,
    ): void {
        DB::transaction(function () use ($key, $route, $requestHash, $user, $response, $ttlHours): void {
            IdempotencyKey::query()->create([
                'key' => $key,
                'user_id' => $user?->id,
                'route' => $route,
                'request_hash' => $requestHash,
                'response_status' => $response->getStatusCode(),
                'response_body' => $response->getData(true),
                'created_at' => Carbon::now('UTC'),
                'expires_at' => Carbon::now('UTC')->addHours($ttlHours),
            ]);
        });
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
