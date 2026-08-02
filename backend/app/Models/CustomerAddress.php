<?php

namespace App\Models;

use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $customer_id
 * @property string $label
 * @property string $recipient_name
 * @property string $recipient_phone
 * @property string $address_line
 * @property string|null $postal_code
 * @property string|null $latitude
 * @property string|null $longitude
 * @property bool $is_default
 * @property int $version
 * @property-read Customer $customer
 */
class CustomerAddress extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'customer_id',
        'label',
        'recipient_name',
        'recipient_phone',
        'address_line',
        'postal_code',
        'latitude',
        'longitude',
        'is_default',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
            'version' => 'integer',
        ];
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}
