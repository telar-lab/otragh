<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\PublishLegalDocumentRequest;
use App\Http\Requests\Admin\StoreLegalDocumentRequest;
use App\Http\Requests\Admin\UpdateLegalDocumentRequest;
use App\Http\Resources\LegalDocumentResource;
use App\Models\LegalDocument;
use App\Services\Idempotency\IdempotencyService;
use App\Services\Legal\LegalDocumentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class LegalDocumentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', LegalDocument::class);

        $perPage = min(max((int) $request->query('per_page', 25), 1), 100);
        $query = LegalDocument::query()->orderByDesc('id');

        if ($request->filled('type')) {
            $query->where('type', $request->query('type'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->query('status'));
        }

        $paginator = $query->paginate($perPage);

        return ApiResponse::success(
            LegalDocumentResource::collection($paginator->items())->resolve(),
            [
                'page' => $paginator->currentPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'last_page' => $paginator->lastPage(),
            ],
        );
    }

    public function store(StoreLegalDocumentRequest $request, LegalDocumentService $legal): JsonResponse
    {
        $document = $legal->createDraft($request->validated(), $request->user());

        return ApiResponse::success(LegalDocumentResource::make($document)->resolve(), status: 201);
    }

    public function update(
        UpdateLegalDocumentRequest $request,
        LegalDocument $document,
        LegalDocumentService $legal,
    ): JsonResponse {
        $document = $legal->updateDraft($document, $request->validated(), $request->user());

        return ApiResponse::success(LegalDocumentResource::make($document)->resolve());
    }

    public function publish(
        PublishLegalDocumentRequest $request,
        LegalDocument $document,
        LegalDocumentService $legal,
        IdempotencyService $idempotency,
    ): JsonResponse {
        $key = $request->header('Idempotency-Key');
        if (! is_string($key) || $key === '') {
            return ApiResponse::error('Idempotency-Key header is required.', 'VALIDATION_FAILED', 422);
        }

        return $idempotency->run(
            key: $key,
            route: 'POST /api/v1/admin/legal/documents/'.$document->id.'/publish',
            requestPayload: ['document_id' => $document->id, 'confirm' => true],
            user: $request->user(),
            callback: function () use ($legal, $document, $request): JsonResponse {
                $published = $legal->publish($document, $request->user());

                return ApiResponse::success(LegalDocumentResource::make($published)->resolve());
            },
        );
    }
}
