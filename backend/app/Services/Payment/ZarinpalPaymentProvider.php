<?php

namespace App\Services\Payment;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

final class ZarinpalPaymentProvider implements PaymentProvider
{
    private const LIVE_REQUEST_URL = 'https://api.zarinpal.com/pg/v4/payment/request.json';

    private const LIVE_VERIFY_URL = 'https://api.zarinpal.com/pg/v4/payment/verify.json';

    private const LIVE_STARTPAY_URL = 'https://www.zarinpal.com/pg/StartPay/';

    private const SANDBOX_REQUEST_URL = 'https://sandbox.zarinpal.com/pg/v4/payment/request.json';

    private const SANDBOX_VERIFY_URL = 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json';

    private const SANDBOX_STARTPAY_URL = 'https://sandbox.zarinpal.com/pg/StartPay/';

    /** Verification codes that confirm a successful payment (101 = already verified). */
    private const VERIFY_SUCCESS_CODES = [100, 101];

    /**
     * Codes that definitively describe the payment itself: -51 payment unsuccessful and
     * -50 amount mismatch. Everything else (validation -9, merchant/IP -10/-11/-12/-15/-16,
     * callback domain -17, unexpected -52, -53, unknown authority -54, unknown gateway codes)
     * is either a temporary or a configuration error and must stay retrievable.
     */
    private const VERIFY_FAILED_CODES = [-50, -51];

    public function __construct(
        private readonly string $merchantId,
        private readonly bool $sandbox,
    ) {}

    public function requestPayment(int $amountTomans, string $orderId, string $description, string $callbackUrl, ?string $mobile = null): array
    {
        $payload = [
            'merchant_id' => $this->merchantId,
            'amount' => $amountTomans,
            'currency' => 'IRT',
            'description' => $description,
            'callback_url' => $callbackUrl,
        ];

        if ($mobile !== null && $mobile !== '') {
            $payload['metadata'] = ['mobile' => $mobile];
        }

        $response = $this->send($this->sandbox ? self::SANDBOX_REQUEST_URL : self::LIVE_REQUEST_URL, $payload);
        $data = $this->dataOf($response['body']);
        $code = $this->intValue($data['code'] ?? null) ?? $this->errorCodeOf($response['body']);
        $authority = is_string($data['authority'] ?? null) ? $data['authority'] : '';

        if ($code !== 100 || $authority === '') {
            throw new RuntimeException('Zarinpal payment request failed with code '.($code ?? 0).'.');
        }

        return [
            'authority' => $authority,
            'redirect_url' => ($this->sandbox ? self::SANDBOX_STARTPAY_URL : self::LIVE_STARTPAY_URL).$authority,
            'expires_at' => null,
        ];
    }

    public function verifyPayment(string $authority, int $amountTomans): array
    {
        $response = $this->send($this->sandbox ? self::SANDBOX_VERIFY_URL : self::LIVE_VERIFY_URL, [
            'merchant_id' => $this->merchantId,
            'amount' => $amountTomans,
            'authority' => $authority,
        ]);

        // 5xx means the gateway itself is unavailable: the caller must keep the payment
        // pending and retry instead of recording a payment decision.
        if ($response['status'] >= 500) {
            throw new RuntimeException('Zarinpal verify failed with HTTP '.$response['status'].'.');
        }

        $data = $this->dataOf($response['body']);
        $code = $this->intValue($data['code'] ?? null) ?? $this->errorCodeOf($response['body']);
        $state = $this->classifyVerify($code);

        return [
            'ok' => $state === 'paid',
            'already_verified' => $code === 101 && $state === 'paid',
            'ref_id' => isset($data['ref_id']) ? (string) $data['ref_id'] : null,
            'card_pan' => isset($data['card_pan']) ? (string) $data['card_pan'] : null,
            'code' => $code ?? 0,
            'state' => $state,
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

    private function classifyVerify(?int $code): string
    {
        if ($code === null) {
            return 'unknown';
        }

        if (in_array($code, self::VERIFY_SUCCESS_CODES, true)) {
            return 'paid';
        }

        return in_array($code, self::VERIFY_FAILED_CODES, true) ? 'unpaid' : 'unknown';
    }

    /**
     * @param  array<string, mixed>  $body
     * @return array<string, mixed>
     */
    private function dataOf(array $body): array
    {
        $data = $body['data'] ?? null;

        return is_array($data) ? $data : [];
    }

    /**
     * Zarinpal reports validation and gateway errors in an `errors` envelope.
     *
     * @param  array<string, mixed>  $body
     */
    private function errorCodeOf(array $body): ?int
    {
        $errors = $body['errors'] ?? null;

        return is_array($errors) ? $this->intValue($errors['code'] ?? null) : null;
    }

    /**
     * Gateway values are only accepted as plain integers: floats (even 100.0), booleans,
     * arrays and malformed strings must never be coerced into a plausible-looking code.
     */
    private function intValue(mixed $value): ?int
    {
        if (is_int($value)) {
            return $value;
        }

        if (is_string($value) && preg_match('/^-?\d+$/', $value) === 1) {
            return (int) $value;
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{status: int, body: array<string, mixed>}
     */
    private function send(string $url, array $payload): array
    {
        if ($this->merchantId === '') {
            throw new RuntimeException('Zarinpal merchant_id is not configured.');
        }

        try {
            $response = Http::acceptJson()->asJson()->timeout(20)->post($url, $payload);
        } catch (ConnectionException $e) {
            throw new RuntimeException('Zarinpal request failed to connect.', previous: $e);
        }

        $body = $response->json();

        return [
            'status' => $response->status(),
            'body' => is_array($body) ? $body : [],
        ];
    }
}
