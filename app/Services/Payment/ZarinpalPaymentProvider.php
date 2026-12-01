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

    public function __construct(
        private readonly string $merchantId,
        private readonly bool $sandbox,
    ) {}

    public function requestPayment(int $amountTomans, string $description, string $callbackUrl, ?string $mobile = null): array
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

        $data = $this->post($this->sandbox ? self::SANDBOX_REQUEST_URL : self::LIVE_REQUEST_URL, $payload);
        $code = (int) ($data['code'] ?? 0);
        $authority = (string) ($data['authority'] ?? '');

        if ($code !== 100 || $authority === '') {
            throw new RuntimeException('Zarinpal payment request failed with code '.$code.'.');
        }

        return [
            'authority' => $authority,
            'redirect_url' => ($this->sandbox ? self::SANDBOX_STARTPAY_URL : self::LIVE_STARTPAY_URL).$authority,
            'expires_at' => null,
        ];
    }

    public function verifyPayment(string $authority, int $amountTomans): array
    {
        $data = $this->post($this->sandbox ? self::SANDBOX_VERIFY_URL : self::LIVE_VERIFY_URL, [
            'merchant_id' => $this->merchantId,
            'amount' => $amountTomans,
            'authority' => $authority,
        ]);

        $code = (int) ($data['code'] ?? 0);

        return [
            'ok' => in_array($code, [100, 101], true),
            'already_verified' => $code === 101,
            'ref_id' => isset($data['ref_id']) ? (string) $data['ref_id'] : null,
            'card_pan' => isset($data['card_pan']) ? (string) $data['card_pan'] : null,
            'code' => $code,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function post(string $url, array $payload): array
    {
        if ($this->merchantId === '') {
            throw new RuntimeException('Zarinpal merchant_id is not configured.');
        }

        try {
            $response = Http::acceptJson()->asJson()->timeout(20)->post($url, $payload);
        } catch (ConnectionException $e) {
            throw new RuntimeException('Zarinpal request failed to connect.', previous: $e);
        }

        if (! $response->successful()) {
            throw new RuntimeException('Zarinpal request failed with HTTP '.$response->status().'.');
        }

        $data = $response->json('data');

        return is_array($data) ? $data : [];
    }
}
