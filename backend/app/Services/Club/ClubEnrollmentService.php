<?php

namespace App\Services\Club;

use App\Enums\ClubVoucherSource;
use App\Models\ClubOffer;
use App\Models\ClubQrCode;
use App\Models\ClubReferral;
use App\Models\ClubSetting;
use App\Models\ClubVisit;
use App\Models\ClubVoucher;
use App\Models\Customer;
use App\Services\Audit\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class ClubEnrollmentService
{
    public function __construct(
        private readonly ClubVoucherService $vouchers,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @return array{qr: ?ClubQrCode, voucher: ?ClubVoucher, referral: ?ClubReferral, referral_token: string}
     */
    public function enroll(Customer $customer, ?string $qrToken = null, ?string $refToken = null): array
    {
        $settings = ClubSetting::current();
        if (! $settings->is_enabled) {
            throw ValidationException::withMessages([
                'club' => ['The customer club is not enabled.'],
            ]);
        }

        $qr = null;
        if ($qrToken !== null && $qrToken !== '') {
            /** @var ClubQrCode|null $qr */
            $qr = ClubQrCode::query()->where('token', $qrToken)->where('is_active', true)->first();
        }

        $referrer = null;
        if ($refToken !== null && $refToken !== '') {
            /** @var Customer|null $referrer */
            $referrer = Customer::query()
                ->where('referral_token', $refToken)
                ->whereNull('archived_at')
                ->first();
        }

        $referralToken = $this->ensureReferralToken($customer);

        $result = DB::transaction(function () use ($customer, $qr, $referrer, $settings, $qrToken, $refToken): array {
            $visit = null;
            if ($qr !== null || $referrer !== null) {
                /** @var ClubVisit $visit */
                $visit = ClubVisit::query()->create([
                    'club_qr_code_id' => $qr?->id,
                    'customer_id' => $customer->id,
                    'source' => $qr !== null ? 'qr' : 'referral',
                    'landing_token' => $qrToken ?? $refToken,
                    'ip_hash' => hash('sha256', (string) request()->ip()),
                    'user_agent_hash' => hash('sha256', (string) request()->userAgent()),
                    'enrolled_at' => now('UTC'),
                ]);
            }

            $referral = $this->attachReferral($customer, $referrer, $settings);

            $voucher = null;
            if ($settings->welcome_offer_enabled && $this->vouchers->findIssued($customer, ClubVoucherSource::Welcome) === null) {
                $offer = ClubOffer::activeBySlug('welcome');
                if ($offer !== null) {
                    $voucher = $this->vouchers->issue(
                        $customer,
                        $offer,
                        ClubVoucherSource::Welcome,
                        $visit !== null ? 'club_enrollment' : 'club_enrollment_manual',
                    );
                }
            }

            return ['visit' => $visit, 'voucher' => $voucher, 'referral' => $referral];
        });

        $this->auditLogger->record(
            action: 'club.enrolled',
            resourceType: 'customer',
            resourceId: (string) $customer->id,
            after: [
                'qr_code_id' => $qr?->id,
                'referral_id' => $result['referral']?->id,
                'voucher_id' => $result['voucher']?->id,
            ],
            actor: $customer->user,
        );

        return [
            'qr' => $qr,
            'voucher' => $result['voucher'],
            'referral' => $result['referral'],
            'referral_token' => $referralToken,
        ];
    }

    public function ensureReferralToken(Customer $customer): string
    {
        if (is_string($customer->referral_token) && $customer->referral_token !== '') {
            return $customer->referral_token;
        }

        do {
            $token = Str::random(24);
        } while (Customer::query()->where('referral_token', $token)->exists());

        $customer->forceFill(['referral_token' => $token])->save();

        return $token;
    }

    private function attachReferral(Customer $referee, ?Customer $referrer, ClubSetting $settings): ?ClubReferral
    {
        if ($referrer === null || ! $settings->referral_enabled) {
            return null;
        }

        if ($referrer->id === $referee->id || $referee->total_orders > 0) {
            return null;
        }

        $phoneHash = hash('sha256', $referee->normalized_phone);
        $alreadyReferred = ClubReferral::query()->where('referee_customer_id', $referee->id)->exists()
            || ClubReferral::query()->where('referee_phone_hash', $phoneHash)->exists();

        if ($alreadyReferred) {
            return null;
        }

        $activeCount = ClubReferral::query()
            ->where('referrer_customer_id', $referrer->id)
            ->whereIn('status', ['pending', 'qualified', 'rewarded'])
            ->count();

        if ($activeCount >= $settings->referral_max_per_customer) {
            return null;
        }

        /** @var ClubReferral $referral */
        $referral = ClubReferral::query()->create([
            'referrer_customer_id' => $referrer->id,
            'referee_customer_id' => $referee->id,
            'referee_phone_hash' => $phoneHash,
            'status' => 'pending',
        ]);

        return $referral;
    }
}
