<?php

namespace App\Services\Payment;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Zibal (gateway.zibal.ir) v1 REST adapter.
 *
 * Otragh stores money amounts in Toman; Zibal expects Rial, so every outbound amount is
 * multiplied by 10 exactly once, inside this adapter. Verification never trusts redirect
 * query parameters: the server calls /v1/verify and checks the reported amount itself.
 */
final class ZibalPaymentProvider implements PaymentProvider
{
    private const REQUEST_URL = 'https://gateway.zibal.ir/v1/request';

    private const VERIFY_URL = 'https://gateway.zibal.ir/v1/verify';

    private const START_URL = 'https://gateway.zibal.ir/start/';

    public function __construct(
        private readonly string $merchantId,
    ) {}

    public function requestPayment(int $amountTomans, string $description, string $callbackUrl, ?string $mobile = null): array
    {
        $payload = [
            'merchant' => $this->merchantId,
            'amount' => $amountTomans * 10,
            'callbackUrl' => $callbackUrl,
            'description' => $description,
            'orderId' => $description,
        ];

        if ($mobile !== null && $mobile !== '') {
            $payload['mobile'] = $mobile;
        }

        $data = $this->post(self::REQUEST_URL, $payload);
        $result = (int) ($data['result'] ?? 0);
        $trackId = isset($data['trackId']) ? (string) $data['trackId'] : '';

        if ($result !== 100 || $trackId === '') {
            throw new RuntimeException('Zibal payment request failed with result '.$result.'.');
        }

        return [
            'authority' => $trackId,
            'redirect_url' => self::START_URL.$trackId,
            'expires_at' => null,
        ];
    }

    public function verifyPayment(string $authority, int $amountTomans): array
    {
        $data = $this->post(self::VERIFY_URL, [
            'merchant' => $this->merchantId,
            'trackId' => $authority,
        ]);

        $result = (int) ($data['result'] ?? 0);
        $reportedAmount = array_key_exists('amount', $data) ? (int) $data['amount'] : null;
        $reportedStatus = array_key_exists('status', $data) ? (int) $data['status'] : null;

        // 100 = freshly verified, 201 = already verified. Both are only accepted when the
        // gateway-reported Rial amount matches this payment exactly (tamper guard) and, when
        // Zibal returns a transaction status, that status is the paid state (1).
        $ok = in_array($result, [100, 201], true)
            && $reportedAmount !== null
            && $reportedAmount === $amountTomans * 10
            && ($reportedStatus === null || $reportedStatus === 1);

        return [
            'ok' => $ok,
            'already_verified' => $result === 201,
            'ref_id' => isset($data['refNumber']) ? (string) $data['refNumber'] : null,
            'card_pan' => isset($data['cardNumber']) ? (string) $data['cardNumber'] : null,
            'code' => $result,
        ];
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    private function post(string $url, array $payload): array
    {
        if (trim($this->merchantId) === '') {
            throw new RuntimeException('Zibal merchant id is not configured.');
        }

        try {
            $response = Http::acceptJson()->asJson()->timeout(20)->post($url, $payload);
        } catch (ConnectionException $e) {
            throw new RuntimeException('Zibal request failed to connect.', previous: $e);
        }

        if (! $response->successful()) {
            throw new RuntimeException('Zibal request failed with HTTP '.$response->status().'.');
        }

        $data = $response->json();

        return is_array($data) ? $data : [];
    }
}
