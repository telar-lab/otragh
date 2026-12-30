<?php

namespace App\Models;

use App\Enums\CustomerGender;
use App\Support\CustomerSearchNormalizer;
use App\Support\EnforcesOptimisticLock;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property int $id
 * @property int|null $user_id
 * @property string $normalized_phone
 * @property string|null $search_name
 * @property string|null $search_phone
 * @property string|null $search_codes
 * @property string $membership_code
 * @property string $customer_code
 * @property bool $customer_code_is_manual
 * @property string|null $name
 * @property Carbon|null $birth_date
 * @property CustomerGender|null $gender
 * @property bool $created_by_admin
 * @property Carbon|null $claimed_at
 * @property int $total_orders
 * @property int $total_spent
 * @property string|null $notes
 * @property string $customer_source
 * @property string|null $referral_token
 * @property Carbon|null $sms_marketing_consent_at
 * @property Carbon|null $sms_marketing_opt_out_at
 * @property string|null $sms_marketing_consent_source
 * @property int $version
 * @property Carbon|null $archived_at
 * @property-read User|null $user
 * @property-read Collection<int, CustomerAddress> $addresses
 * @property-read Collection<int, Order> $orders
 */
class Customer extends Model
{
    use EnforcesOptimisticLock;
    use HasFactory;

    protected $fillable = [
        'business_id',
        'user_id',
        'normalized_phone',
        'membership_code',
        'customer_code',
        'customer_code_is_manual',
        'name',
        'birth_date',
        'gender',
        'created_by_admin',
        'claimed_at',
        'total_orders',
        'total_spent',
        'notes',
        'customer_source',
        'referral_token',
        'sms_marketing_consent_at',
        'sms_marketing_opt_out_at',
        'sms_marketing_consent_source',
        'version',
        'archived_at',
    ];

    protected static function booted(): void
    {
        static::saving(function (Customer $customer): void {
            $customer->search_name = mb_substr(CustomerSearchNormalizer::text($customer->name), 0, 255);
            $customer->search_phone = mb_substr(CustomerSearchNormalizer::phone($customer->normalized_phone), 0, 20);
            $customer->search_codes = mb_substr(
                CustomerSearchNormalizer::codes($customer->membership_code, $customer->customer_code),
                0,
                128,
            );
        });

        static::creating(function (Customer $customer): void {
            if ($customer->referral_token === null || $customer->referral_token === '') {
                $customer->referral_token = Str::random(24);
            }
        });
    }

    protected function casts(): array
    {
        return [
            'birth_date' => 'date',
            'gender' => CustomerGender::class,
            'customer_code_is_manual' => 'boolean',
            'created_by_admin' => 'boolean',
            'claimed_at' => 'datetime',
            'sms_marketing_consent_at' => 'datetime',
            'sms_marketing_opt_out_at' => 'datetime',
            'archived_at' => 'datetime',
            'total_orders' => 'integer',
            'total_spent' => 'integer',
            'version' => 'integer',
        ];
    }

    public function business(): BelongsTo
    {
        return $this->belongsTo(Business::class);
    }

    /**
     * Restrict customer records to an explicit business. Legacy rows with a
     * null business_id are intentionally excluded.
     *
     * @param  Builder<Customer>  $query
     * @return Builder<Customer>
     */
    public function scopeForBusiness(Builder $query, int $businessId): Builder
    {
        return $query->where('business_id', $businessId);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** @return HasMany<CustomerAddress, $this> */
    public function addresses(): HasMany
    {
        return $this->hasMany(CustomerAddress::class);
    }

    /** @return HasMany<CustomerConsent, $this> */
    public function consents(): HasMany
    {
        return $this->hasMany(CustomerConsent::class);
    }

    /** @return HasMany<Order, $this> */
    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    /** @return HasMany<ClubVoucher, $this> */
    public function clubVouchers(): HasMany
    {
        return $this->hasMany(ClubVoucher::class);
    }

    public function isClaimed(): bool
    {
        return $this->claimed_at !== null && $this->user_id !== null;
    }

    public function isArchived(): bool
    {
        return $this->archived_at !== null;
    }

    /**
     * Resolve implicit route bindings by numeric id, membership_code, or customer_code,
     * so admin routes can accept any of the three identifiers interchangeably.
     */
    public function resolveRouteBinding($value, $field = null): ?Customer
    {
        if ($field !== null) {
            $resolved = parent::resolveRouteBinding($value, $field);

            return $resolved instanceof Customer ? $resolved : null;
        }

        if (is_numeric($value)) {
            $byId = $this->newQuery()->whereKey($value)->first();
            if ($byId instanceof Customer) {
                return $byId;
            }
        }

        $matched = $this->newQuery()
            ->where('membership_code', $value)
            ->orWhere('customer_code', $value)
            ->first();

        return $matched instanceof Customer ? $matched : null;
    }
}
