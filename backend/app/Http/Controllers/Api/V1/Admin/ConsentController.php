<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\CustomerConsent;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class ConsentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()?->isAdmin()) {
            abort(403);
        }

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = CustomerConsent::query()->orderByDesc('id');

        if ($request->filled('customer_id')) {
            $query->where('customer_id', $request->query('customer_id'));
        }
        if ($request->filled('document_type')) {
            $query->where('document_type', $request->query('document_type'));
        }

        $paginator = $query->paginate($perPage);
        $rows = $paginator->getCollection()->map(static function (CustomerConsent $consent): array {
            return [
                'id' => $consent->id,
                'customer_id' => $consent->customer_id,
                'document_type' => $consent->document_type->value,
                'document_version' => $consent->document_version,
                'content_hash' => $consent->content_hash,
                'accepted_at' => $consent->accepted_at->toIso8601String(),
                'source' => $consent->source->value,
                'order_id' => $consent->order_id,
                'withdrawn_at' => $consent->withdrawn_at?->toIso8601String(),
                'withdrawal_source' => $consent->withdrawal_source,
                'withdrawal_ip_address' => $consent->withdrawal_ip_address,
                'withdrawal_user_agent' => $consent->withdrawal_user_agent,
            ];
        })->values()->all();

        return ApiResponse::success(
            $rows,
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }
}
