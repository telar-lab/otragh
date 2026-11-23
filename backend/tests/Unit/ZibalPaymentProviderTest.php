<?php

namespace Tests\Unit;

use App\Services\Payment\ZibalPaymentProvider;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class ZibalPaymentProviderTest extends TestCase
{
    public function test_request_payment_converts_toman_to_rial_once_and_returns_the_track_id(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/request' => Http::response(['result' => 100, 'trackId' => 159634451]),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');
        $result = $provider->requestPayment(
            amountTomans: 50000,
            description: 'سفارش T-1001',
            callbackUrl: 'https://dev.otragh3.ir/api/v1/payments/zibal/callback',
            mobile: '09121234567',
        );

        $this->assertSame('159634451', $result['authority']);
        $this->assertSame('https://gateway.zibal.ir/start/159634451', $result['redirect_url']);

        Http::assertSent(function (Request $request): bool {
            return $request->url() === 'https://gateway.zibal.ir/v1/request'
                && $request['merchant'] === 'zibal'
                && $request['amount'] === 500000
                && $request['mobile'] === '09121234567';
        });
    }

    public function test_verify_accepts_a_matching_amount_and_rejects_a_tampered_one(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 100, 'amount' => 500000, 'status' => 1, 'refNumber' => 'REF-1', 'cardNumber' => '6037****1234'])
                ->push(['result' => 100, 'amount' => 400000, 'status' => 1, 'refNumber' => 'REF-2'])
                ->push(['result' => 100, 'amount' => 500000, 'status' => 2, 'refNumber' => 'REF-3']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        $paid = $provider->verifyPayment('159634451', 50000);
        $this->assertTrue($paid['ok']);
        $this->assertSame('REF-1', $paid['ref_id']);
        $this->assertSame('6037****1234', $paid['card_pan']);

        $tampered = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($tampered['ok']);

        $unpaidStatus = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($unpaidStatus['ok']);
    }

    public function test_verify_treats_201_as_already_verified(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 201, 'amount' => 100000, 'status' => 1, 'refNumber' => 'REF-3']),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('1', 10000);

        $this->assertTrue($result['ok']);
        $this->assertTrue($result['already_verified']);
        $this->assertSame(201, $result['code']);
    }

    public function test_verify_rejects_successful_results_when_gateway_omits_amount(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 100, 'status' => 1, 'refNumber' => 'REF-NO-AMOUNT'])
                ->push(['result' => 201, 'status' => 1, 'refNumber' => 'REF-ALREADY-NO-AMOUNT']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        $fresh = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($fresh['ok']);
        $this->assertFalse($fresh['already_verified']);

        $alreadyVerified = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($alreadyVerified['ok']);
        $this->assertFalse($alreadyVerified['already_verified']);
    }

    public function test_verify_rejects_successful_result_when_transaction_status_is_missing(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 100,
                'amount' => 500000,
                'refNumber' => 'REF-NO-STATUS',
            ]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('159634451', 50000);

        $this->assertFalse($result['ok']);
    }

    public function test_request_payment_without_a_merchant_id_fails_closed(): void
    {
        $this->expectExceptionMessage('Zibal merchant id is not configured.');

        (new ZibalPaymentProvider(merchantId: ''))->requestPayment(1000, 'x', 'https://example.test/cb');
    }
}
