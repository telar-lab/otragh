<?php

namespace App\Services\Payment;

use Illuminate\Support\Carbon;

/**
 * Deterministic in-memory provider used for local/testing environments so payment
 * flows can be exercised end-to-end without real Zarinpal sandbox credentials.
 */
final class FakePaymentProvider implements PaymentProvider
{
    public function requestPayment(int $amountTomans, string $orderId, string $description, string $callbackUrl, ?string $mobile = null): array
    {
        // Match the callback controller's numeric trackId contract while keeping
        // this deterministic in-memory provider entirely local to the test runtime.
        $authority = (string) random_int(100000000000000000, 999999999999999999);
        $separator = str_contains($callbackUrl, '?') ? '&' : '?';

        return [
            'authority' => $authority,
            'redirect_url' => $callbackUrl.$separator.http_build_query([
                'trackId' => $authority,
                'success' => '1',
                'status' => '2',
            ]),
            'expires_at' => Carbon::now('UTC')->addMinutes(30),
        ];
    }

    public function verifyPayment(string $authority, int $amountTomans): array
    {
        return [
            'ok' => true,
            'already_verified' => false,
            'ref_id' => 'FAKE-'.strtoupper(substr(md5($authority), 0, 10)),
            'card_pan' => '000000******0000',
            'code' => 100,
            'state' => 'paid',
        ];
    }

    public function inquiryPayment(string $authority): array
    {
        return [
            'supported' => false,
            'ok' => false,
            'state' => 'unknown',
            'status' => null,
            'amount' => null,
            'ref_id' => null,
            'code' => 0,
        ];
    }
}
