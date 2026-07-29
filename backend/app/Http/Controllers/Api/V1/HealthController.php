<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

final class HealthController extends Controller
{
    public function ready(): JsonResponse
    {
        $checks = [
            'database' => $this->checkDatabase(),
            'cache' => $this->checkCache(),
            'queue' => $this->checkQueue(),
            'storage' => $this->checkStorage(),
        ];

        $healthy = collect($checks)->every(static fn (array $check): bool => $check['ok']);

        return ApiResponse::success([
            'status' => $healthy ? 'ready' : 'degraded',
            'checks' => $checks,
        ], status: $healthy ? 200 : 503);
    }

    private function checkDatabase(): array
    {
        try {
            DB::select('select 1 as ok');

            return ['ok' => true];
        } catch (\Throwable $exception) {
            return ['ok' => false, 'message' => 'Database connection failed.'];
        }
    }

    private function checkCache(): array
    {
        try {
            cache()->put('health:ready', '1', 30);
            $value = cache()->get('health:ready');

            return ['ok' => $value === '1'];
        } catch (\Throwable $exception) {
            return ['ok' => false, 'message' => 'Cache check failed.'];
        }
    }

    private function checkQueue(): array
    {
        try {
            $connection = config('queue.default');
            $size = Queue::connection($connection)->size();

            return [
                'ok' => true,
                'connection' => $connection,
                'pending_jobs' => $size,
            ];
        } catch (\Throwable $exception) {
            return ['ok' => false, 'message' => 'Queue check failed.'];
        }
    }

    private function checkStorage(): array
    {
        try {
            Storage::disk('local')->put('health/ready.txt', '1');
            $exists = Storage::disk('local')->exists('health/ready.txt');
            Storage::disk('local')->delete('health/ready.txt');

            return ['ok' => $exists];
        } catch (\Throwable $exception) {
            return ['ok' => false, 'message' => 'Storage check failed.'];
        }
    }
}
