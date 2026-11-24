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
            orderId: 'T-1001',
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

    public function test_request_payment_sends_the_order_number_as_order_id_and_keeps_the_description(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/request' => Http::response(['result' => 100, 'trackId' => 159634451]),
        ]);

        (new ZibalPaymentProvider(merchantId: 'zibal'))->requestPayment(
            amountTomans: 50000,
            orderId: 'T-1001',
            description: 'سفارش T-1001 — پیک',
            callbackUrl: 'https://dev.otragh3.ir/api/v1/payments/zibal/callback',
        );

        Http::assertSent(function (Request $request): bool {
            return $request->url() === 'https://gateway.zibal.ir/v1/request'
                && $request['orderId'] === 'T-1001'
                && $request['description'] === 'سفارش T-1001 — پیک';
        });
    }

    public function test_request_payment_rejects_a_fractional_result_code(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/request' => Http::response(['result' => 100.5, 'trackId' => 159634451]),
        ]);

        $this->expectExceptionMessage('Zibal payment request failed with result 0.');

        (new ZibalPaymentProvider(merchantId: 'zibal'))->requestPayment(
            amountTomans: 50000,
            orderId: 'T-1001',
            description: 'سفارش T-1001',
            callbackUrl: 'https://dev.otragh3.ir/api/v1/payments/zibal/callback',
        );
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
        $this->assertSame('paid', $paid['state']);
        $this->assertSame('REF-1', $paid['ref_id']);
        $this->assertSame('6037****1234', $paid['card_pan']);

        $tampered = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($tampered['ok']);
        // An amount mismatch is a financial discrepancy, not a failed payment.
        $this->assertSame('review_required', $tampered['state']);
        $this->assertNotSame('unpaid', $tampered['state']);

        $unpaidStatus = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($unpaidStatus['ok']);
        $this->assertNotSame('paid', $unpaidStatus['state']);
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
        $this->assertSame('paid', $result['state']);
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
        $this->assertSame('unknown', $fresh['state']);

        $alreadyVerified = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($alreadyVerified['ok']);
        $this->assertFalse($alreadyVerified['already_verified']);
        $this->assertSame('unknown', $alreadyVerified['state']);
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
        $this->assertSame('unknown', $result['state']);
    }

    public function test_verify_accepts_digit_only_numeric_strings_from_the_gateway(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => '100',
                'amount' => '500000',
                'status' => '1',
                'refNumber' => 'REF-STRING',
            ]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('159634451', 50000);

        $this->assertTrue($result['ok']);
        $this->assertSame('paid', $result['state']);
    }

    public function test_verify_treats_fractional_or_malformed_payload_values_as_inconclusive(): void
    {
        Http::fake([
            // Raw bodies keep the decimal literal intact, so the adapter sees a real float.
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push('{"result": 100, "amount": 500000.75, "status": 1}')
                ->push('{"result": 100, "amount": 500000, "status": 1.0}')
                ->push('{"result": 100, "amount": "500000.5", "status": 1}')
                ->push('{"result": 100, "amount": true, "status": 1}')
                ->push('{"result": 100, "amount": "500000", "status": "1e0"}'),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        foreach ([1, 2, 3, 4, 5] as $attempt) {
            $result = $provider->verifyPayment('159634451', 50000);
            $this->assertFalse($result['ok'], 'Attempt '.$attempt.' must not settle.');
            $this->assertSame('unknown', $result['state'], 'Attempt '.$attempt.' must stay inconclusive.');
        }
    }

    public function test_verify_marks_the_documented_failed_transaction_result_as_unpaid(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response(['result' => 202, 'message' => 'transaction failed']),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('159634451', 50000);

        $this->assertFalse($result['ok']);
        $this->assertSame('unpaid', $result['state']);
    }

    /**
     * Zibal's verify result 202 means "the order was not paid or the transaction failed" and
     * its own documentation points at the status table for the reason, which includes the
     * refund/reversal states. A refunded transaction must never be failed automatically.
     */
    public function test_verify_result_202_with_status_15_refunded_requires_review(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 202,
                'status' => 15,
                'amount' => 500000,
                'message' => 'transaction failed',
            ]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('159634451', 50000);

        $this->assertFalse($result['ok']);
        $this->assertSame('review_required', $result['state']);
        $this->assertNotSame('paid', $result['state']);
        $this->assertNotSame('unpaid', $result['state']);
        $this->assertSame(15, $result['status']);
    }

    public function test_verify_result_202_with_status_16_refund_in_progress_requires_review(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 202,
                'status' => 16,
                'amount' => 500000,
                'message' => 'transaction failed',
            ]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('159634451', 50000);

        $this->assertFalse($result['ok']);
        $this->assertSame('review_required', $result['state']);
        $this->assertNotSame('paid', $result['state']);
        $this->assertNotSame('unpaid', $result['state']);
        $this->assertSame(16, $result['status']);
    }

    public function test_verify_result_202_with_status_18_reversed_requires_review(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::response([
                'result' => 202,
                'status' => 18,
                'amount' => 500000,
                'message' => 'transaction failed',
            ]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->verifyPayment('159634451', 50000);

        $this->assertFalse($result['ok']);
        $this->assertSame('review_required', $result['state']);
        $this->assertNotSame('paid', $result['state']);
        $this->assertNotSame('unpaid', $result['state']);
        $this->assertSame(18, $result['status']);
    }

    public function test_verify_result_202_with_a_documented_decline_status_stays_unpaid(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 202, 'status' => 3, 'message' => 'transaction failed'])
                ->push(['result' => 202, 'status' => 6, 'message' => 'transaction failed'])
                ->push(['result' => 202, 'status' => 12, 'message' => 'transaction failed']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        // Documented decline statuses keep their existing definitive-failure behaviour.
        foreach ([3, 6, 12] as $status) {
            $result = $provider->verifyPayment('159634451', 50000);
            $this->assertFalse($result['ok']);
            $this->assertSame('unpaid', $result['state'], 'Status '.$status.' must stay a definitive failure.');
        }
    }

    public function test_verify_result_202_with_a_configuration_or_contradictory_status_stays_inconclusive(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 202, 'status' => 21, 'message' => 'transaction failed'])
                ->push(['result' => 202, 'status' => -2, 'message' => 'transaction failed'])
                ->push(['result' => 202, 'status' => -1, 'message' => 'transaction failed'])
                ->push(['result' => 202, 'status' => 1, 'message' => 'transaction failed']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        // 21 is a configuration error; -2/-1 and a "paid" status contradicting result 202
        // say nothing definitive, so they stay reconcilable instead of failing the payment.
        foreach ([21, -2, -1, 1] as $status) {
            $result = $provider->verifyPayment('159634451', 50000);
            $this->assertFalse($result['ok']);
            $this->assertSame('unknown', $result['state'], 'Status '.$status.' must stay inconclusive.');
        }
    }

    public function test_verify_success_shaped_result_with_a_refund_status_requires_review(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 100, 'status' => 15, 'amount' => 500000, 'refNumber' => 'REF-15'])
                ->push(['result' => 201, 'status' => 16, 'amount' => 500000, 'refNumber' => 'REF-16'])
                ->push(['result' => 100, 'status' => 18, 'amount' => 500000, 'refNumber' => 'REF-18']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        // A refund can also surface on a success-shaped result with a matching amount.
        foreach ([15, 16, 18] as $status) {
            $result = $provider->verifyPayment('159634451', 50000);
            $this->assertFalse($result['ok'], 'Status '.$status.' must not settle.');
            $this->assertSame('review_required', $result['state'], 'Status '.$status.' must need review.');
        }
    }

    public function test_verify_keeps_merchant_configuration_errors_inconclusive(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 104, 'message' => 'invalid merchant'])
                ->push(['result' => 115, 'message' => 'ip not registered'])
                ->push(['result' => 203, 'message' => 'trackId not found'])
                ->push(['message' => 'no result field']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        foreach ([1, 2, 3, 4] as $attempt) {
            $result = $provider->verifyPayment('159634451', 50000);
            $this->assertFalse($result['ok'], 'Attempt '.$attempt.' must not settle.');
            $this->assertSame('unknown', $result['state'], 'Attempt '.$attempt.' must stay inconclusive.');
        }
    }

    public function test_inquiry_maps_paid_but_unverified_status_to_verify_required(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response([
                'result' => 100,
                'status' => 2,
                'amount' => 500000,
                'refNumber' => 'REF-INQUIRY',
            ]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->inquiryPayment('159634451');

        $this->assertTrue($result['supported']);
        $this->assertSame('verify_required', $result['state']);
        $this->assertSame(2, $result['status']);
        $this->assertSame(500000, $result['amount']);

        Http::assertSent(fn (Request $request): bool => $request->url() === 'https://gateway.zibal.ir/v1/inquiry'
            && $request['trackId'] === 159634451);
    }

    public function test_inquiry_classifies_every_documented_status(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::sequence()
                ->push(['result' => 100, 'status' => 1])
                ->push(['result' => 100, 'status' => 2])
                ->push(['result' => 100, 'status' => -1])
                ->push(['result' => 100, 'status' => -2])
                ->push(['result' => 100, 'status' => 3])
                ->push(['result' => 100, 'status' => 12])
                ->push(['result' => 203, 'status' => 1])
                ->push(['result' => 100]),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        $this->assertSame('paid', $provider->inquiryPayment('1')['state']);
        $this->assertSame('verify_required', $provider->inquiryPayment('1')['state']);
        $this->assertSame('pending', $provider->inquiryPayment('1')['state']);
        $this->assertSame('unknown', $provider->inquiryPayment('1')['state']);
        $this->assertSame('failed', $provider->inquiryPayment('1')['state']);
        $this->assertSame('failed', $provider->inquiryPayment('1')['state']);
        $this->assertSame('unknown', $provider->inquiryPayment('1')['state']);
        $this->assertSame('unknown', $provider->inquiryPayment('1')['state']);
    }

    public function test_inquiry_treats_fractional_status_as_inconclusive(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response('{"result": 100, "status": 2.0, "amount": 500000}'),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->inquiryPayment('159634451');

        $this->assertSame('unknown', $result['state']);
        $this->assertNull($result['status']);
    }

    public function test_inquiry_refund_and_reversal_statuses_require_review_instead_of_failing(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::sequence()
                ->push(['result' => 100, 'status' => 15, 'amount' => 500000])
                ->push(['result' => 100, 'status' => 16, 'amount' => 500000])
                ->push(['result' => 100, 'status' => 18, 'amount' => 500000]),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        // 15 refunded, 16 refund in progress and 18 reversed all mean money already
        // moved: the payment needs a financial review instead of an automatic failure.
        foreach ([15, 16, 18] as $status) {
            $result = $provider->inquiryPayment('159634451');
            $this->assertSame($status, $result['status']);
            $this->assertSame('review_required', $result['state'], 'Status '.$status.' must need review.');
            $this->assertNotSame('paid', $result['state'], 'Status '.$status.' must not settle.');
        }
    }

    public function test_inquiry_invalid_merchant_status_stays_inconclusive(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/inquiry' => Http::response(['result' => 100, 'status' => 21]),
        ]);

        $result = (new ZibalPaymentProvider(merchantId: 'zibal'))->inquiryPayment('159634451');

        // 21 is "invalid merchant": a configuration error, not a payment decision.
        $this->assertSame('unknown', $result['state']);
        $this->assertNotSame('paid', $result['state']);
    }

    public function test_verify_amount_mismatch_requires_review_instead_of_failing_the_payment(): void
    {
        Http::fake([
            'gateway.zibal.ir/v1/verify' => Http::sequence()
                ->push(['result' => 100, 'amount' => 400000, 'status' => 1, 'refNumber' => 'REF-LOW'])
                ->push(['result' => 100, 'amount' => 600000, 'status' => 1, 'refNumber' => 'REF-HIGH'])
                ->push(['result' => 201, 'status' => 1, 'refNumber' => 'REF-NO-AMOUNT']),
        ]);

        $provider = new ZibalPaymentProvider(merchantId: 'zibal');

        foreach (['less' => 400000, 'more' => 600000] as $label => $amount) {
            $result = $provider->verifyPayment('159634451', 50000);
            $this->assertFalse($result['ok'], 'A '.$label.' amount must not settle.');
            $this->assertSame('review_required', $result['state'], 'A '.$label.' amount needs review, not a failure.');
            $this->assertSame($amount, $result['amount']);
            $this->assertSame(500000, $result['expected_amount']);
        }

        // A missing or invalid amount stays inconclusive rather than becoming a failure.
        $missing = $provider->verifyPayment('159634451', 50000);
        $this->assertFalse($missing['ok']);
        $this->assertSame('unknown', $missing['state']);
    }

    public function test_request_payment_without_a_merchant_id_fails_closed(): void
    {
        $this->expectExceptionMessage('Zibal merchant id is not configured.');

        (new ZibalPaymentProvider(merchantId: ''))->requestPayment(1000, 'T-1', 'x', 'https://example.test/cb');
    }
}
