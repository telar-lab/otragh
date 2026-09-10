<?php

namespace Tests\Unit;

use App\Services\Sms\SmsIrProvider;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class SmsIrProviderTest extends TestCase
{
    public function test_sends_verify_otp_via_sms_ir(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/verify' => Http::response([
                'status' => 1,
                'message' => 'Successful',
                'data' => ['messageId' => 123, 'cost' => 1],
            ], 200),
        ]);

        $provider = new SmsIrProvider('test-api-key', '100000', 'CODE', null, 'dev.otragh3.ir');
        $provider->sendOtp('09120001111', '654321', 'login');

        Http::assertSent(function ($request) {
            return $request->url() === 'https://api.sms.ir/v1/send/verify'
                && $request->hasHeader('x-api-key', 'test-api-key')
                && $request['mobile'] === '09120001111'
                && $request['templateId'] === 100000
                && $request['parameters'][0]['name'] === 'CODE'
                && $request['parameters'][0]['value'] === '654321'
                && $request['parameters'][1]['name'] === 'DOMAIN'
                && $request['parameters'][1]['value'] === 'dev.otragh3.ir';
        });
    }

    public function test_throws_when_credentials_missing(): void
    {
        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('SMS.ir credentials are not configured.');

        (new SmsIrProvider(null, null))->sendOtp('09120001111', '123456', 'login');
    }

    public function test_throws_when_provider_rejects(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/verify' => Http::response([
                'status' => 0,
                'message' => 'Rejected',
            ], 200),
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('SMS.ir OTP delivery rejected by provider: Rejected');

        (new SmsIrProvider('key', '1'))->sendOtp('09120001111', '123456', 'login');
    }

    public function test_throws_with_provider_message_on_http_error(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/verify' => Http::response([
                'status' => 0,
                'message' => 'Invalid template',
            ], 400),
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('SMS.ir OTP delivery failed with HTTP 400: Invalid template');

        (new SmsIrProvider('key', '1'))->sendOtp('09120001111', '123456', 'login');
    }

    public function test_sends_invoice_via_verify_without_polling_delivery(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/verify' => Http::response([
                'status' => 1,
                'message' => 'موفق',
                'data' => ['messageId' => 89545112, 'cost' => 1.0],
            ], 200),
        ]);

        $provider = new SmsIrProvider('test-api-key', '100000', 'CODE', '30004007500085');
        $result = $provider->sendVerify('09120001111', 617617, [
            ['name' => 'NAME', 'value' => 'علی'],
            ['name' => 'TOKEN', 'value' => 'مرغ بریان ×2'],
            ['name' => 'CODE', 'value' => '۷۴۰,۰۰۰'],
            ['name' => 'PRICE', 'value' => 'INV-1'],
        ]);

        $this->assertSame('89545112', $result['provider_message_id']);
        $this->assertSame(1.0, $result['cost']);
        Http::assertSent(function ($request) {
            return $request->url() === 'https://api.sms.ir/v1/send/verify'
                && $request['templateId'] === 617617
                && $request['parameters'][0]['name'] === 'NAME'
                && $request['parameters'][1]['name'] === 'TOKEN'
                && $request['parameters'][2]['name'] === 'CODE'
                && $request['parameters'][3]['name'] === 'PRICE';
        });
        Http::assertNotSent(function ($request) {
            return str_contains($request->url(), '/v1/send/bulk')
                || preg_match('#/v1/send/\d+#', $request->url()) === 1;
        });
    }

    public function test_bulk_send_strips_non_digits_from_line_number(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/bulk' => Http::response([
                'status' => 1,
                'message' => 'موفق',
                'data' => ['messageIds' => [99], 'packId' => 'pack-1', 'cost' => 1.0],
            ], 200),
            'https://api.sms.ir/v1/send/99' => Http::response([
                'status' => 1,
                'message' => 'موفق',
                'data' => ['messageId' => 99, 'deliveryState' => 1, 'cost' => 1.0],
            ], 200),
        ]);

        $provider = new SmsIrProvider('test-api-key', '100000', 'CODE', ' 30004007500085 ');
        $result = $provider->sendTransactional('09120001111', 'invoice');

        $this->assertSame('99', $result['provider_message_id']);
        Http::assertSent(function ($request) {
            return $request->url() === 'https://api.sms.ir/v1/send/bulk'
                && $request['lineNumber'] === 30004007500085
                && $request['mobiles'] === ['09120001111'];
        });
    }

    public function test_bulk_send_rejects_blacklist_message_id_zero(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/bulk' => Http::response([
                'status' => 1,
                'message' => 'موفق',
                'data' => ['messageIds' => [0], 'cost' => 0],
            ], 200),
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('messageIds=0');

        (new SmsIrProvider('key', '1', 'CODE', '30004007500085'))
            ->sendTransactional('09120001111', 'invoice');
    }

    public function test_bulk_send_rejects_delivery_state_blacklist(): void
    {
        Http::fake([
            'https://api.sms.ir/v1/send/bulk' => Http::response([
                'status' => 1,
                'message' => 'موفق',
                'data' => ['messageIds' => [705090137], 'cost' => 5],
            ], 200),
            'https://api.sms.ir/v1/send/705090137' => Http::response([
                'status' => 1,
                'message' => 'موفق',
                'data' => ['messageId' => 705090137, 'deliveryState' => 7],
            ], 200),
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('لیست سیاه');

        (new SmsIrProvider('key', '1', 'CODE', '30004007500085'))
            ->sendTransactional('09120001111', 'invoice');
    }
}
