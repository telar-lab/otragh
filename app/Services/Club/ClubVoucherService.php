<?php

namespace App\Services\Club;

use App\Enums\ClubVoucherSource;
use App\Enums\ClubVoucherStatus;
use App\Models\ClubOffer;
use App\Models\ClubVoucher;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ClubVoucherService
{
    private const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public function __construct(
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * Issue a personal, single-use voucher backed by a private coupon code.
     */
    public function issue(
        Customer $customer,
        ClubOffer $offer,
        ClubVoucherSource $source,
        ?string $reason = null,
        ?User $actor = null,
    ): ClubVoucher {
        if ($customer->isArchived()) {
            throw ValidationException::withMessages([
                'customer' => ['Archived customers cannot receive club vouchers.'],
            ]);
        }

        return DB::transaction(function () use ($customer, $offer, $source, $reason, $actor): ClubVoucher {
            $expiresAt = now('UTC')->addDays(max(1, (int) $offer->expires_days));
            $code = $this->generateUniqueCode();

            $coupon = Coupon::query()->create([
                'code' => $code,
                'type' => $offer->couponType(),
                'value' => $offer->type === 'free_delivery' ? 0 : (int) $offer->value,
                'minimum_subtotal' => $offer->min_subtotal,
                'starts_at' => now('UTC'),
                'ends_at' => $expiresAt,
                'is_active' => true,
                'stacking_policy' => 'exclusive',
                'cancellation_behavior' => 'release_on_cancel',
                'refund_behavior' => 'restore_eligibility',
                'max_redemptions' => 1,
                'max_redemptions_per_customer' => 1,
                'version' => 1,
            ]);

            /** @var ClubVoucher $voucher */
            $voucher = ClubVoucher::query()->create([
                'public_code' => $code,
                'customer_id' => $customer->id,
                'club_offer_id' => $offer->id,
                'coupon_id' => $coupon->id,
                'source' => $source,
                'status' => ClubVoucherStatus::Issued,
                'expires_at' => $expiresAt,
                'issued_reason' => $reason,
            ]);

            $this->auditLogger->record(
                action: 'club.voucher.issued',
                resourceType: 'club_voucher',
                resourceId: (string) $voucher->id,
                after: [
                    'customer_id' => $customer->id,
                    'offer' => $offer->slug,
                    'source' => $source->value,
                ],
                actor: $actor,
            );

            return $voucher;
        });
    }

    public function findIssued(Customer $customer, ClubVoucherSource $source): ?ClubVoucher
    {
        /** @var ClubVoucher|null $voucher */
        $voucher = ClubVoucher::query()
            ->where('customer_id', $customer->id)
            ->where('source', $source->value)
            ->where('status', ClubVoucherStatus::Issued->value)
            ->orderByDesc('id')
            ->first();

        return $voucher;
    }

    private function generateUniqueCode(): string
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $suffix = '';
            for ($i = 0; $i < 8; $i++) {
                $suffix .= self::CODE_ALPHABET[random_int(0, strlen(self::CODE_ALPHABET) - 1)];
            }

            $code = 'CLUB-'.$suffix;

            $taken = Coupon::query()->where('code', $code)->exists()
                || ClubVoucher::query()->where('public_code', $code)->exists();

            if (! $taken) {
                return $code;
            }
        }

        throw ValidationException::withMessages([
            'voucher' => ['Could not allocate a unique voucher code.'],
        ]);
    }
}
