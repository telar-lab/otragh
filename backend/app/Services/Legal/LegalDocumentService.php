<?php

namespace App\Services\Legal;

use App\Enums\LegalDocumentStatus;
use App\Enums\LegalDocumentType;
use App\Models\LegalDocument;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class LegalDocumentService
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    public function current(LegalDocumentType $type): ?LegalDocument
    {
        return LegalDocument::query()
            ->where('type', $type)
            ->where('status', LegalDocumentStatus::Published)
            ->orderByDesc('version')
            ->first();
    }

    public function createDraft(array $input, User $actor): LegalDocument
    {
        $type = LegalDocumentType::from($input['type']);
        $nextVersion = ((int) LegalDocument::query()->where('type', $type)->max('version')) + 1;

        $document = LegalDocument::query()->create([
            'type' => $type,
            'version' => max(1, $nextVersion),
            'title' => $input['title'],
            'body' => $input['body'],
            'status' => LegalDocumentStatus::Draft,
            'effective_at' => $input['effective_at'] ?? null,
            'edit_version' => 1,
            'created_by_user_id' => $actor->id,
        ]);

        $this->auditLogger->record(
            action: 'legal_document.draft_created',
            resourceType: 'legal_document',
            resourceId: (string) $document->id,
            after: ['type' => $type->value, 'version' => $document->version],
            actor: $actor,
        );

        return $document;
    }

    public function updateDraft(LegalDocument $document, array $input, User $actor): LegalDocument
    {
        if ($document->status !== LegalDocumentStatus::Draft) {
            throw ValidationException::withMessages([
                'document' => ['Published documents are immutable.'],
            ]);
        }

        $document->assertEditVersion($input['version'] ?? null);

        if (isset($input['title'])) {
            $document->title = $input['title'];
        }
        if (isset($input['body'])) {
            $document->body = $input['body'];
        }
        if (array_key_exists('effective_at', $input)) {
            $document->effective_at = $input['effective_at'];
        }

        $document->bumpEditVersion();
        $document->save();

        $this->auditLogger->record(
            action: 'legal_document.draft_updated',
            resourceType: 'legal_document',
            resourceId: (string) $document->id,
            after: ['edit_version' => $document->edit_version],
            actor: $actor,
        );

        return $document->fresh();
    }

    public function publish(LegalDocument $document, User $actor): LegalDocument
    {
        if ($document->status !== LegalDocumentStatus::Draft) {
            throw ValidationException::withMessages([
                'document' => ['Only drafts can be published.'],
            ]);
        }

        return DB::transaction(function () use ($document, $actor): LegalDocument {
            LegalDocument::query()
                ->where('type', $document->type)
                ->where('status', LegalDocumentStatus::Published)
                ->update(['status' => LegalDocumentStatus::Superseded]);

            $document->forceFill([
                'status' => LegalDocumentStatus::Published,
                'content_hash' => hash('sha256', $document->body),
                'published_at' => now('UTC'),
                'effective_at' => $document->effective_at ?? now('UTC'),
                'published_by_user_id' => $actor->id,
            ])->save();

            $this->auditLogger->record(
                action: 'legal_document.published',
                resourceType: 'legal_document',
                resourceId: (string) $document->id,
                after: [
                    'type' => $document->type->value,
                    'version' => $document->version,
                    'content_hash' => $document->content_hash,
                ],
                actor: $actor,
            );

            return $document->fresh();
        });
    }
}
