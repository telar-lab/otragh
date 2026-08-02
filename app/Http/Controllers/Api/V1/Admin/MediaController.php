<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Services\Audit\AuditLogger;
use App\Services\Media\MediaUploader;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

final class MediaController extends Controller
{
    public function store(
        StoreMediaRequest $request,
        MediaUploader $uploader,
        AuditLogger $auditLogger,
    ): JsonResponse {
        $media = $uploader->store(
            file: $request->file('file'),
            actor: $request->user(),
            altText: $request->validated('alt_text'),
        );

        $auditLogger->record(
            action: 'media.uploaded',
            resourceType: 'media',
            resourceId: (string) $media->id,
            after: $media->toArray(),
            actor: $request->user(),
        );

        return ApiResponse::success(MediaResource::make($media)->resolve(), status: 201);
    }

    public function destroy(Media $media, MediaUploader $uploader, AuditLogger $auditLogger): JsonResponse
    {
        $this->authorize('delete', $media);

        if ($media->isReferenced()) {
            return ApiResponse::error('Media is still referenced by menu items.', 'MEDIA_IN_USE', 422);
        }

        $before = $media->toArray();
        $uploader->delete($media);

        $auditLogger->record(
            action: 'media.deleted',
            resourceType: 'media',
            resourceId: (string) ($before['id'] ?? ''),
            before: $before,
            actor: request()->user(),
        );

        return ApiResponse::success(['deleted' => true]);
    }
}
