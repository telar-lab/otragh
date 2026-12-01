<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

final class ApiResponse
{
    public static function success(mixed $data = null, array $meta = [], int $status = 200): JsonResponse
    {
        $payload = ['data' => $data];

        if ($meta !== []) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status);
    }

    public static function error(
        string $message,
        string $code,
        int $status,
        ?array $errors = null,
        ?string $requestId = null,
        array $headers = [],
    ): JsonResponse {
        $payload = [
            'message' => $message,
            'code' => $code,
            'request_id' => $requestId ?? (app()->bound('request_id') ? app('request_id') : null),
        ];

        if ($errors !== null) {
            $payload['errors'] = $errors;
        }

        return response()->json($payload, $status, $headers);
    }
}
