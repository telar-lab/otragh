<?php

namespace App\Services\Payment;

use Illuminate\Support\Carbon;

interface PaymentProvider
{
    /**
     * @return array{authority: string, redirect_url: string, expires_at: ?Carbon}
     */
    public function requestPayment(int $amountTomans, string $description, string $callbackUrl, ?string $mobile = null): array;

    /**
     * @return array{ok: bool, already_verified: bool, ref_id: ?string, card_pan: ?string, code: int}
     */
    public function verifyPayment(string $authority, int $amountTomans): array;
}
