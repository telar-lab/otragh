<?php

namespace App\Services\Coupon;

use App\Enums\ClubVoucherStatus;
use App\Enums\CouponRedemptionStatus;
use App\Enums\CouponType;
use App\Models\ClubVoucher;
use App\Models\Coupon;
use App\Models\CouponRedemption;
use App\Models\Customer;

final class CouponService
{
    /**
     * @return array{valid: bool, coupon: ?Coupon, discount_amount: int, rejection_reason: ?string, free_delivery: bool}
     */
    public function validate(string $code, int $subtotal, ?Customer $customer = null): array
    {
        $normalized = strtoupper(trim($code));
        $coupon = Coupon::query()->where('code', $normalized)->first();

        if ($coupon === null || ! $coupon->isCurrentlyValid()) {
            return $this->reject('کد تخفیف معتبر نیست.');
        }

        // Club vouchers are personal: the code only works for its owner, once.
        $voucher = ClubVoucher::query()->where('coupon_id', $coupon->id)->first();
        if ($voucher !== null) {
            if ($customer === null || (int) $voucher->customer_id !== (int) $customer->id) {
                return $this->reject('این کد تخفیف مخصوص حساب دیگری است.');
            }

            if ($voucher->status !== ClubVoucherStatus::Issued) {
                return $this->reject('این کد قبلاً استفاده، ابطال یا منقضی شده است.');
            }
        }

        if ($coupon->customer_id !== null) {
            if ($customer === null) {
                return $this->reject('برای استفاده از این کد تخفیف ابتدا وارد حساب خود شوید.');
            }
            if ((int) $coupon->customer_id !== (int) $customer->id) {
                return $this->reject('این کد تخفیف مخصوص مشتری دیگری است.');
            }
        }

        if ($coupon->minimum_subtotal !== null && $subtotal < $coupon->minimum_subtotal) {
            return $this->reject('حداقل مبلغ سفارش برای این کد رعایت نشده است.');
        }

        if ($coupon->max_redemptions !== null) {
            $used = CouponRedemption::query()
                ->where('coupon_id', $coupon->id)
                ->where('status', CouponRedemptionStatus::Applied)
                ->count();
            if ($used >= $coupon->max_redemptions) {
                return $this->reject('سقف استفاده از این کد تکمیل شده است.');
            }
        }

        if ($customer !== null && $coupon->max_redemptions_per_customer !== null) {
            $usedByCustomer = CouponRedemption::query()
                ->where('coupon_id', $coupon->id)
                ->where('customer_id', $customer->id)
                ->where('status', CouponRedemptionStatus::Applied)
                ->count();
            if ($usedByCustomer >= $coupon->max_redemptions_per_customer) {
                return $this->reject('سقف استفاده شما از این کد تکمیل شده است.');
            }
        }

        $discount = $this->computeDiscount($coupon, $subtotal);
        $freeDelivery = $coupon->type === CouponType::FreeDelivery;

        return [
            'valid' => true,
            'coupon' => $coupon,
            'discount_amount' => $discount,
            'rejection_reason' => null,
            'free_delivery' => $freeDelivery,
        ];
    }

    public function computeDiscount(Coupon $coupon, int $subtotal): int
    {
        return match ($coupon->type) {
            CouponType::Percent => (int) intdiv($subtotal * (int) $coupon->value, 100),
            CouponType::Fixed => min((int) $coupon->value, $subtotal),
            CouponType::FreeDelivery => 0,
        };
    }

    /**
     * @return array{valid: bool, coupon: null, discount_amount: int, rejection_reason: string, free_delivery: bool}
     */
    private function reject(string $reason): array
    {
        return [
            'valid' => false,
            'coupon' => null,
            'discount_amount' => 0,
            'rejection_reason' => $reason,
            'free_delivery' => false,
        ];
    }
}
