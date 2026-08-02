<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LegalDocumentType;
use App\Http\Controllers\Controller;
use App\Http\Resources\LegalDocumentResource;
use App\Services\Legal\LegalDocumentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class LegalDocumentController extends Controller
{
    public function current(string $type, LegalDocumentService $legal): JsonResponse
    {
        $documentType = LegalDocumentType::tryFrom($type);
        if ($documentType === null) {
            throw new NotFoundHttpException('Unknown legal document type.');
        }

        $document = $legal->current($documentType);
        if ($document === null) {
            throw new NotFoundHttpException('No published document for this type.');
        }

        return ApiResponse::success(LegalDocumentResource::make($document)->resolve());
    }
}
