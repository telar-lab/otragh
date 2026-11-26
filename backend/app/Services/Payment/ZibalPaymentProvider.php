<?php

namespace App\Services\Payment;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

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

    private const INQUIRY_URL = 'https://gateway.zibal.ir/v1/inquiry';

    private const START_URL = 'https://gateway.zibal.ir/start/';

    /** Zibal verify results that confirm a successful payment (100 fresh, 201 repeated). */
    private const VERIFY_SUCCESS_RESULTS = [100, 201];

    /** Zibal verify result 202: the order is still unpaid or the transaction failed. */
    private const VERIFY_FAILED_RESULT = 202;

    /**
     * Zibal status values that definitively end a payment attempt without payment:
     * 3 cancelled by the payer and 4-12 the documented decline answers.
     *
     * -1 (awaiting), 2 (paid but not verified) and -2 (internal error) are not a final
     * decision. Refund/reversal states (15, 16, 18) and 21 (invalid merchant) are excluded
     * too: money may already have moved, or the merchant configuration is wrong, so they
     * must stay reviewable instead of failing the payment.
     */
    private const TERMINAL_FAILURE_STATUSES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

    /**
     * Zibal refund states: 15 refunded, 16 refund in progress, 18 reversed. The payment was
     * taken and then returned, so it needs a financial review: it is neither a success nor
     * a definitive failure.
     */
    private const REVIEW_REQUIRED_STATUSES = [15, 16, 18];

    /** Zibal status 21: the merchant is invalid, a configuration error, not a payment result. */
    private const INVALID_MERCHANT_STATUS = 21;

    public function __construct(
        private readonly string $merchantId,
    ) {}

    public function requestPayment(int $amountTomans, string $orderId, string $description, string $callbackUrl, ?string $mobile = null): array
    {
        $payload = [
            'merchant' => $this->merchantId,
            'amount' => $amountTomans * 10,
            'callbackUrl' => $callbackUrl,
            'orderId' => $orderId,
            'description' => $description,
        ];

        if ($mobile !== null && $mobile !== '') {
            $payload['mobile'] = $mobile;
        }

        $data = $this->post(self::REQUEST_URL, $payload);
        $result = $this->intValue($data['result'] ?? null);
        $trackId = $this->intValue($data['trackId'] ?? null);

        if ($result !== 100 || $trackId === null) {
            throw new PaymentProviderException('Zibal payment request returned an inconclusive result code '.($result ?? 0).'.');
        }

        return [
            'authority' => (string) $trackId,
            'redirect_url' => self::START_URL.$trackId,
            'expires_at' => null,
        ];
    }

    public function verifyPayment(string $authority, int $amountTomans): array
    {
        $data = $this->post(self::VERIFY_URL, [
            'merchant' => $this->merchantId,
            'trackId' => $this->trackId($authority),
        ]);

        $result = $this->intValue($data['result'] ?? null);
        $reportedAmount = $this->intValue($data['amount'] ?? null);
        $reportedStatus = $this->intValue($data['status'] ?? null);
        $expectedAmount = $amountTomans * 10;
        $state = $this->classifyVerify($result, $reportedAmount, $reportedStatus, $expectedAmount);

        return [
            'ok' => $state === 'paid',
            'already_verified' => $result === 201 && $state === 'paid',
            'ref_id' => isset($data['refNumber']) ? (string) $data['refNumber'] : null,
            'card_pan' => isset($data['cardNumber']) ? (string) $data['cardNumber'] : null,
            'code' => $result ?? 0,
            'state' => $state,
            // Kept so an amount discrepancy or a refund state stays reviewable after the
            // payment is stored.
            'status' => $reportedStatus,
            'amount' => $reportedAmount,
            'expected_amount' => $expectedAmount,
        ];
    }

    public function inquiryPayment(string $authority): array
    {
        $data = $this->post(self::INQUIRY_URL, [
            'merchant' => $this->merchantId,
            'trackId' => $this->trackId($authority),
        ]);

        $result = $this->intValue($data['result'] ?? null);
        $reportedStatus = $this->intValue($data['status'] ?? null);

        return [
            'supported' => true,
            'ok' => $result === 100,
            'state' => $this->classifyInquiry($result, $reportedStatus),
            'status' => $reportedStatus,
            'amount' => $this->intValue($data['amount'] ?? null),
            'ref_id' => isset($data['refNumber']) ? (string) $data['refNumber'] : null,
            'code' => $result ?? 0,
        ];
    }

    /**
     * A payment is only settled on a fresh (100) or repeated (201) verification whose
     * reported Rial amount matches this payment exactly and whose status is paid/verified.
     *
     * Result 202 is the documented "order was not paid or the transaction failed" answer.
     * Zibal's own schema returns `status` alongside it and points at the status table for the
     * reason, so the status decides how final that answer is (see classifyFailedVerify).
     * Merchant/IP/trackId errors (102-115, 203) say nothing about the payment itself, so they
     * stay inconclusive instead of failing a payable session.
     *
     * An amount discrepancy is a financial inconsistency, not a failed payment: it returns
     * `review_required` so the payment stays open for reconciliation and manual review
     * instead of being failed (or settled) automatically. Refund states are treated the same
     * way; only the documented decline statuses become `unpaid`.
     */
    private function classifyVerify(?int $result, ?int $amountRial, ?int $status, int $expectedRial): string
    {
        if ($result === null) {
            return 'unknown';
        }

        if (! in_array($result, self::VERIFY_SUCCESS_RESULTS, true)) {
            return $result === self::VERIFY_FAILED_RESULT
                ? $this->classifyFailedVerify($status)
                : 'unknown';
        }

        if ($amountRial === null || $status === null) {
            return 'unknown';
        }

        if ($amountRial !== $expectedRial) {
            return 'review_required';
        }

        if ($status === 1) {
            return 'paid';
        }

        if (in_array($status, self::REVIEW_REQUIRED_STATUSES, true)) {
            return 'review_required';
        }

        return in_array($status, self::TERMINAL_FAILURE_STATUSES, true) ? 'unpaid' : 'unknown';
    }

    /**
     * Zibal documents verify result 202 as "the order was not paid or the transaction failed"
     * and directs callers to its status table for the reason; the verified OpenAPI schema
     * returns `status` with every verify answer. The status therefore decides how final the
     * 202 is:
     *
     * - 15/16/18 (refunded, refund in progress, reversed): money moved and was returned, so
     *   the payment needs a financial review instead of being failed automatically;
     * - 21 (invalid merchant) and -2 (internal error): configuration/infrastructure answers,
     *   not payment decisions, so they stay inconclusive;
     * - 3-12: the documented decline statuses, a definitive failure;
     * - anything else (-1 awaiting payment, 1/2 contradicting result 202, undocumented
     *   values) is inconclusive and stays reconcilable.
     *
     * A 202 without any status keeps its documented meaning as a failed transaction, which is
     * what a live capture of an unpaid session returns (result + message only).
     */
    private function classifyFailedVerify(?int $status): string
    {
        if ($status === null) {
            return 'unpaid';
        }

        if (in_array($status, self::REVIEW_REQUIRED_STATUSES, true)) {
            return 'review_required';
        }

        if ($status === self::INVALID_MERCHANT_STATUS || $status === -2) {
            return 'unknown';
        }

        return in_array($status, self::TERMINAL_FAILURE_STATUSES, true) ? 'unpaid' : 'unknown';
    }

    /**
     * Inquiry never settles a payment: `paid` and `verify_required` only mean the server
     * must run /v1/verify. Status 2 is "paid but not verified", which a verify call finalises.
     *
     * Refund/reversal states return `review_required` (never `failed`, never settled), and
     * 21 (invalid merchant) is a configuration error that stays `unknown`.
     */
    private function classifyInquiry(?int $result, ?int $status): string
    {
        if ($result !== 100 || $status === null) {
            return 'unknown';
        }

        if ($status === 1) {
            return 'paid';
        }

        if ($status === 2) {
            return 'verify_required';
        }

        if ($status === -1) {
            return 'pending';
        }

        if ($status === self::INVALID_MERCHANT_STATUS) {
            return 'unknown';
        }

        if (in_array($status, self::REVIEW_REQUIRED_STATUSES, true)) {
            return 'review_required';
        }

        return in_array($status, self::TERMINAL_FAILURE_STATUSES, true) ? 'failed' : 'unknown';
    }

    /**
     * Zibal documents trackId as an int64; numeric authorities are sent as integers.
     */
    private function trackId(string $authority): int|string
    {
        return ctype_digit($authority) ? (int) $authority : $authority;
    }

    /**
     * Gateway values are only accepted as plain integers: floats (even 100.0), booleans,
     * arrays and malformed strings must never be coerced into a plausible-looking number.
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
     * @return array<string, mixed>
     */
    private function post(string $url, array $payload): array
    {
        if (trim($this->merchantId) === '') {
            throw new PaymentProviderException('Zibal merchant id is not configured.');
        }

        try {
            $response = Http::acceptJson()->asJson()->timeout(20)->post($url, $payload);
        } catch (ConnectionException $e) {
            throw new PaymentProviderException('Zibal request failed to connect.', previous: $e);
        }

        if (! $response->successful()) {
            throw new PaymentProviderException('Zibal request failed with HTTP '.$response->status().'.');
        }

        $data = $response->json();

        return is_array($data) ? $data : [];
    }
}
