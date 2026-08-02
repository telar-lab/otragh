<?php

namespace App\Models;

use App\Enums\LegalDocumentStatus;
use App\Enums\LegalDocumentType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * @property int $id
 * @property LegalDocumentType $type
 * @property int $version
 * @property string $title
 * @property string $body
 * @property LegalDocumentStatus $status
 * @property string|null $content_hash
 * @property Carbon|null $effective_at
 * @property Carbon|null $published_at
 * @property int $edit_version
 * @property int|null $created_by_user_id
 * @property int|null $published_by_user_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class LegalDocument extends Model
{
    protected $fillable = [
        'type',
        'version',
        'title',
        'body',
        'status',
        'content_hash',
        'effective_at',
        'published_at',
        'edit_version',
        'created_by_user_id',
        'published_by_user_id',
    ];

    protected function casts(): array
    {
        return [
            'type' => LegalDocumentType::class,
            'status' => LegalDocumentStatus::class,
            'version' => 'integer',
            'edit_version' => 'integer',
            'effective_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by_user_id');
    }

    /** @return BelongsTo<User, $this> */
    public function publishedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by_user_id');
    }

    public function isPublished(): bool
    {
        return $this->status === LegalDocumentStatus::Published;
    }

    public function assertEditVersion(?int $expected): void
    {
        if ($expected === null) {
            throw new HttpException(422, 'Version is required for this update.');
        }

        if ((int) $this->edit_version !== $expected) {
            throw new HttpException(409, 'Resource version conflict.');
        }
    }

    public function bumpEditVersion(): void
    {
        $this->edit_version = (int) $this->edit_version + 1;
    }
}
