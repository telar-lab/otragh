<?php

namespace App\Http\Resources;

use App\Models\LegalDocument;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin LegalDocument */
class LegalDocumentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'version' => $this->version,
            'title' => $this->title,
            'body' => $this->body,
            'status' => $this->status->value,
            'content_hash' => $this->content_hash,
            'effective_at' => $this->effective_at?->toIso8601String(),
            'published_at' => $this->published_at?->toIso8601String(),
            'edit_version' => $this->edit_version,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
