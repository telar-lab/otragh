<?php

namespace App\Services\Club;

use App\Enums\ClubVoucherSource;
use App\Enums\PaymentStatus;
use App\Models\ClubOffer;
use App\Models\ClubReferral;
use App\Models\ClubSetting;
use App\Models\ClubVoucher;
use App\Models\Customer;
use App\Models\Order;
use App\Models\User;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class ClubReferralService
{
    public function __construct(
        private readonly ClubVoucherService $vouchers,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * Qualify a pending referral once the referee's first successful order lands.
     */
    public function qualifyForOrder(Order $order, ?User $actor = null): ?ClubReferral
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled || ! $settings->referral_enabled) {
            return null;
        }

        $customer = $order->customer;
        if (! $customer instanceof Customer) {
            return null;
        }

        /** @var ClubReferral|null $referral */
        $referral = ClubReferral::query()
            ->where('referee_customer_id', $customer->id)
            ->where('status', 'pending')
            ->first();

        if ($referral === null) {
            return null;
        }

        if ($settings->referral_qualify_on === 'completed' && $order->status->value !== 'completed') {
            return null;
        }

        if ($settings->referral_qualify_on === 'paid' && $order->effectivePaymentStatus() !== PaymentStatus::Paid) {
            return null;
        }

        $offer = ClubOffer::activeBySlug('referral_referee');
        if ($offer !== null && $offer->min_subtotal !== null && $order->subtotal < $offer->min_subtotal) {
            return null;
        }

        return DB::transaction(function () use ($referral, $order, $actor): ClubReferral {
            /** @var ClubReferral $locked */
            $locked = ClubReferral::query()->whereKey($referral->id)->lockForUpdate()->firstOrFail();
            if ($locked->status->value !== 'pending') {
                return $locked;
            }

            $locked->forceFill([
                'status' => 'qualified',
                'qualified_order_id' => $order->id,
                'qualified_at' => now('UTC'),
            ])->save();

            return $this->reward($locked, $actor);
        });
    }

    /**
     * Issue both sides' rewards exactly once and move the referral to rewarded.
     */
    public function reward(ClubReferral $referral, ?User $actor = null): ClubReferral
    {
        if ($referral->status->value === 'rewarded') {
            return $referral;
        }

        if ($referral->status->value === 'rejected') {
            throw ValidationException::withMessages([
                'referral' => ['A rejected referral cannot be rewarded.'],
            ]);
        }

        $settings = ClubSetting::current();
        if (! $settings->referral_enabled) {
            return $referral;
        }

        $referrer = Customer::query()->find($referral->referrer_customer_id);
        $referee = Customer::query()->find($referral->referee_customer_id);
        if (! $referrer instanceof Customer || ! $referee instanceof Customer) {
            return $referral;
        }

        $referrerOffer = ClubOffer::activeBySlug('referral_referrer');
        $refereeOffer = ClubOffer::activeBySlug('referral_referee');

        return DB::transaction(function () use ($referral, $referrer, $referee, $referrerOffer, $refereeOffer, $actor): ClubReferral {
            /** @var ClubReferral $locked */
            $locked = ClubReferral::query()->whereKey($referral->id)->lockForUpdate()->firstOrFail();
            if ($locked->status->value === 'rewarded') {
                return $locked;
            }

            $referrerVoucher = null;
            if ($referrerOffer !== null && $locked->referrer_voucher_id === null) {
                $referrerVoucher = $this->vouchers->issue(
                    $referrer,
                    $referrerOffer,
                    ClubVoucherSource::Referral,
                    'referral_referrer:'.$locked->id,
                    $actor,
                );
            }

            $refereeVoucher = null;
            if ($refereeOffer !== null && $locked->referee_voucher_id === null) {
                $refereeVoucher = $this->vouchers->issue(
                    $referee,
                    $refereeOffer,
                    ClubVoucherSource::Referral,
                    'referral_referee:'.$locked->id,
                    $actor,
                );
            }

            $locked->forceFill([
                'status' => 'rewarded',
                'referrer_voucher_id' => $referrerVoucher instanceof ClubVoucher ? $referrerVoucher->id : $locked->referrer_voucher_id,
                'referee_voucher_id' => $refereeVoucher instanceof ClubVoucher ? $refereeVoucher->id : $locked->referee_voucher_id,
            ])->save();

            $this->auditLogger->record(
                action: 'club.referral.rewarded',
                resourceType: 'club_referral',
                resourceId: (string) $locked->id,
                after: [
                    'referrer_customer_id' => $locked->referrer_customer_id,
                    'referee_customer_id' => $locked->referee_customer_id,
                    'referrer_voucher_id' => $locked->referrer_voucher_id,
                    'referee_voucher_id' => $locked->referee_voucher_id,
                ],
                actor: $actor,
            );

            return $locked;
        });
    }

    public function reject(ClubReferral $referral, string $reason, ?User $actor = null): ClubReferral
    {
        if ($referral->status->value === 'rewarded') {
            throw ValidationException::withMessages([
                'referral' => ['A rewarded referral cannot be rejected.'],
            ]);
        }

        $referral->forceFill([
            'status' => 'rejected',
            'rejected_reason' => mb_substr($reason, 0, 255),
        ])->save();

        $this->auditLogger->record(
            action: 'club.referral.rejected',
            resourceType: 'club_referral',
            resourceId: (string) $referral->id,
            after: ['reason' => $referral->rejected_reason],
            actor: $actor,
        );

        return $referral;
    }

    /**
     * @return list<ClubVoucher>
     */
    public function vouchersFor(ClubReferral $referral): array
    {
        $ids = array_values(array_filter([
            $referral->referrer_voucher_id,
            $referral->referee_voucher_id,
        ]));

        if ($ids === []) {
            return [];
        }

        return ClubVoucher::query()->whereIn('id', $ids)->get()->all();
    }
}
