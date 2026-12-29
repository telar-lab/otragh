<?php

namespace App\Models;

use App\Enums\ConsentSource;
use App\Enums\LegalDocumentType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $customer_id
 * @property int|null $legal_document_id
 * @property LegalDocumentType $document_type
 * @property int $document_version
 * @property string $content_hash
 * @property Carbon $accepted_at
 * @property string|null $ip_address
 * @property string|null $user_agent
 * @property ConsentSource $source
 * @property Carbon|null $withdrawn_at
 * @property string|null $withdrawal_source
 * @property string|null $withdrawal_ip_address
 * @property string|null $withdrawal_user_agent
 * @property int|null $order_id
 */
class CustomerConsent extends Model
{
    protected $fillable = [
        'customer_id',
        'legal_document_id',
        'document_type',
        'document_version',
        'content_hash',
        'accepted_at',
        'ip_address',
        'user_agent',
        'source',
        'withdrawn_at',
        'withdrawal_source',
        'withdrawal_ip_address',
        'withdrawal_user_agent',
        'order_id',
    ];

    protected function casts(): array
    {
        return [
            'document_type' => LegalDocumentType::class,
            'document_version' => 'integer',
            'accepted_at' => 'datetime',
            'withdrawn_at' => 'datetime',
            'source' => ConsentSource::class,
        ];
    }

    /** @return BelongsTo<Customer, $this> */
    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    /** @return BelongsTo<LegalDocument, $this> */
    public function document(): BelongsTo
    {
        return $this->belongsTo(LegalDocument::class, 'legal_document_id');
    }
}
