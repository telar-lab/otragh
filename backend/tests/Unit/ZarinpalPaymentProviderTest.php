<?php

namespace Tests\Unit;

use App\Services\Payment\ZarinpalPaymentProvider;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ZarinpalPaymentProviderTest extends TestCase
{
    private const VERIFY_URL = 'https://sandbox.zarinpal.com/pg/v4/payment/verify.json';

    public function test_fresh_and_repeated_verification_are_paid(): void
    {
        Http::fake([
            self::VERIFY_URL => Http::sequence()
                ->push(['data' => ['code' => 100, 'ref_id' => 'ZP-1', 'card_pan' => '6037****1111'], 'errors' => []])
                ->push(['data' => ['code' => 101, 'ref_id' => 'ZP-1'], 'errors' => []]),
        ]);

        $provider = new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true);

        $fresh = $provider->verifyPayment('A-1', 50000);
        $this->assertTrue($fresh['ok']);
        $this->assertSame('paid', $fresh['state']);
        $this->assertFalse($fresh['already_verified']);
        $this->assertSame('ZP-1', $fresh['ref_id']);
        $this->assertSame('6037****1111', $fresh['card_pan']);

        $repeated = $provider->verifyPayment('A-1', 50000);
        $this->assertTrue($repeated['ok']);
        $this->assertSame('paid', $repeated['state']);
        $this->assertTrue($repeated['already_verified']);
    }

    public function test_definitive_failure_codes_are_unpaid(): void
    {
        Http::fake([
            self::VERIFY_URL => Http::sequence()
                ->push(['data' => ['code' => -51, 'message' => 'payment failed']], 422)
                ->push(['data' => ['code' => -50, 'message' => 'amount mismatch']], 422),
        ]);

        $provider = new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true);

        foreach ([1, 2] as $attempt) {
            $result = $provider->verifyPayment('A-1', 50000);
            $this->assertFalse($result['ok'], 'Attempt '.$attempt.' must not settle.');
            $this->assertSame('unpaid', $result['state']);
        }
    }

    public function test_amount_mismatch_reported_in_the_errors_envelope_is_unpaid(): void
    {
        Http::fake([
            self::VERIFY_URL => Http::response([
                'data' => [],
                'errors' => ['code' => -50, 'message' => 'amount mismatch'],
            ], 422),
        ]);

        $result = (new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true))->verifyPayment('A-1', 50000);

        $this->assertFalse($result['ok']);
        $this->assertSame('unpaid', $result['state']);
    }

    public function test_validation_merchant_and_authority_errors_stay_inconclusive(): void
    {
        $codes = [-9, -10, -11, -12, -15, -16, -17, -54];

        Http::fake([
            self::VERIFY_URL => Http::sequence()
                ->push(['data' => ['code' => -9], 'errors' => []], 422)
                ->push(['data' => ['code' => -10], 'errors' => []], 422)
                ->push(['data' => ['code' => -11], 'errors' => []], 422)
                ->push(['data' => ['code' => -12], 'errors' => []], 422)
                ->push(['data' => ['code' => -15], 'errors' => []], 422)
                ->push(['data' => ['code' => -16], 'errors' => []], 422)
                ->push(['data' => ['code' => -17], 'errors' => []], 422)
                ->push(['data' => ['code' => -54], 'errors' => []], 422),
        ]);

        $provider = new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true);

        foreach ($codes as $index => $code) {
            $result = $provider->verifyPayment('A-1', 50000);
            $this->assertFalse($result['ok'], 'Code '.$code.' must not settle.');
            $this->assertSame('unknown', $result['state'], 'Code '.$code.' is not a definitive failure.');
            $this->assertSame($code, $result['code'], 'Code '.$code.' must be reported as-is.');
        }
    }

    public function test_temporary_and_malformed_codes_stay_inconclusive(): void
    {
        Http::fake([
            self::VERIFY_URL => Http::sequence()
                ->push(['data' => ['code' => -52], 'errors' => []])
                ->push(['data' => ['code' => '-53'], 'errors' => []])
                ->push('{"data": {"code": 100.0}, "errors": []}')
                ->push(['data' => ['code' => 'abc'], 'errors' => []])
                ->push(['data' => [], 'errors' => []]),
        ]);

        $provider = new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true);

        foreach ([1, 2, 3, 4, 5] as $attempt) {
            $result = $provider->verifyPayment('A-1', 50000);
            $this->assertFalse($result['ok'], 'Attempt '.$attempt.' must not settle.');
            $this->assertSame('unknown', $result['state'], 'Attempt '.$attempt.' must stay inconclusive.');
        }
    }

    public function test_provider_outage_raises_so_the_payment_stays_pending(): void
    {
        Http::fake([
            self::VERIFY_URL => Http::response(['errors' => ['code' => -52]], 500),
        ]);

        $this->expectExceptionMessage('Zarinpal verify failed with HTTP 500.');

        (new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true))->verifyPayment('A-1', 50000);
    }

    public function test_inquiry_is_not_supported_and_never_settles(): void
    {
        $result = (new ZarinpalPaymentProvider(merchantId: 'merchant', sandbox: true))->inquiryPayment('A-1');

        $this->assertFalse($result['supported']);
        $this->assertFalse($result['ok']);
        $this->assertSame('unknown', $result['state']);
        $this->assertNull($result['status']);
        $this->assertNull($result['amount']);
    }
}
