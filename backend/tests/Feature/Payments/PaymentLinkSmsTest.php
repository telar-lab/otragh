<?php

namespace Tests\Feature\Payments;

use App\Enums\SmsMessageStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\PaymentLinkSmsMessage;
use App\Models\SalesChannel;
use App\Models\SmsMessage;
use App\Models\User;
use App\Services\Payment\PaymentLinkService;
use App\Services\Payment\PaymentLinkSmsService;
use App\Services\Sms\SmsProvider;
use Database\Seeders\SalesChannelSeeder;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Mockery;
use Tests\ApiTestCase;

class PaymentLinkSmsTest extends ApiTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SalesChannelSeeder::class);
        config([
            'services.smsir.payment_link_template_id' => 9876,
            'app.url' => 'https://dev.otragh3.ir',
            'otragh.otp.webotp_origin' => 'https://dev.otragh3.ir',
        ]);
    }

    public function test_payment_link_sms_uses_dedicated_verify_template_and_does_not_persist_the_raw_token(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $created = app(PaymentLinkService::class)->create($order, $admin, 24);
        $link = $created['link'];
        $token = $created['token'];

        $provider = Mockery::mock(SmsProvider::class);
        $provider->shouldReceive('sendVerify')->once()->withArgs(function ($phone, $templateId, $parameters) use ($order, $token): bool {
            $values = collect($parameters)->pluck('value', 'name')->all();

            return $phone === $order->customer->normalized_phone
                && $templateId === 9876
                && ($values['LINK'] ?? null) === $token
                && ($values['order'] ?? null) === $order->order_number
                && ($values['PRICE'] ?? null) === '۲۵,۰۰۰'
                && ($values['DOMAIN'] ?? null) === 'dev.otragh3.ir';
        })->andReturn(['provider_message_id' => 'payment-link-sms-1', 'cost' => 1.25]);
        $this->app->instance(SmsProvider::class, $provider);

        $response = $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/payment-links/{$link->id}/resend");

        $response->assertOk()
            ->assertJsonPath('data.sms_status', 'sent');

        $sms = PaymentLinkSmsMessage::query()->where('payment_link_id', $link->id)->firstOrFail();
        $this->assertSame(SmsMessageStatus::Sent, $sms->status);
        $this->assertSame('payment-link-sms-1', $sms->provider_message_id);
        $this->assertStringNotContainsString($token, (string) $sms->body);
        $this->assertDatabaseHas('payment_links', [
            'id' => $link->id,
            'sms_count' => 1,
        ]);
    }

    public function test_payment_link_sms_uses_exact_configured_placeholder_names_and_respects_provider_value_limit(): void
    {
        config([
            'services.smsir.payment_link_parameters' => [
                'name' => 'NAME',
                'order_number' => 'OTP',
                'amount' => 'AMOUNT',
                'domain' => 'HOST',
                'link' => 'URL',
            ],
        ]);

        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $order->customer->forceFill(['name' => str_repeat('م', 30)])->save();
        $created = app(PaymentLinkService::class)->create($order, $admin, 24);
        $link = $created['link'];
        $token = $created['token'];

        $provider = Mockery::mock(SmsProvider::class);
        $provider->shouldReceive('sendVerify')->once()->withArgs(function ($phone, $templateId, $parameters) use ($token): bool {
            $values = collect($parameters)->pluck('value', 'name')->all();

            return array_keys($values) === ['NAME', 'OTP', 'AMOUNT', 'HOST', 'URL']
                && ($values['URL'] ?? null) === $token
                && collect($values)->every(static fn (string $value): bool => mb_strlen($value, 'UTF-8') <= 25);
        })->andReturn(['provider_message_id' => 'payment-link-sms-custom', 'cost' => 1.0]);
        $this->app->instance(SmsProvider::class, $provider);

        $result = app(PaymentLinkSmsService::class)->send($link, $admin);

        $this->assertSame('sent', $result['sms_status']);
    }

    public function test_payment_link_sms_requires_a_dedicated_template_without_consuming_the_send_quota(): void
    {
        config(['services.smsir.payment_link_template_id' => null]);
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $link = app(PaymentLinkService::class)->create($order, $admin, 24)['link'];

        $response = $this->actingAs($admin)->withHeaders([
            ...$this->sessionHeaders(),
            'Idempotency-Key' => (string) Str::uuid(),
        ])->postJson("/api/v1/admin/payment-links/{$link->id}/resend");

        $response->assertUnprocessable()
            ->assertJsonPath('code', 'VALIDATION_FAILED');
        $this->assertDatabaseHas('payment_links', ['id' => $link->id, 'sms_count' => 0]);
        $this->assertSame(0, SmsMessage::query()->where('order_id', $order->id)->count());
    }

    public function test_payment_link_sms_is_rejected_when_invoice_is_no_longer_online_payable(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $link = app(PaymentLinkService::class)->create($order, $admin, 24)['link'];
        $order->forceFill(['payment_method' => 'cash'])->save();

        $provider = Mockery::mock(SmsProvider::class);
        $provider->shouldReceive('sendVerify')->never();
        $this->app->instance(SmsProvider::class, $provider);

        try {
            app(PaymentLinkSmsService::class)->send($link, $admin);
            $this->fail('A payment link SMS must not be sent for an invoice that is no longer online-payable.');
        } catch (ValidationException) {
            // Expected: the invoice changed after the payment link was created.
        }

        $this->assertDatabaseHas('payment_links', ['id' => $link->id, 'sms_count' => 0]);
        $this->assertDatabaseMissing('payment_link_sms_messages', ['payment_link_id' => $link->id]);
    }

    public function test_payment_link_sms_is_capped_at_three_attempts(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $link = app(PaymentLinkService::class)->create($order, $admin, 24)['link'];

        $provider = Mockery::mock(SmsProvider::class);
        $provider->shouldReceive('sendVerify')->times(3)
            ->andReturn(['provider_message_id' => 'payment-link-sms', 'cost' => 0.0]);
        $this->app->instance(SmsProvider::class, $provider);

        $service = app(PaymentLinkSmsService::class);
        $service->send($link, $admin);
        RateLimiter::clear('payment-link-resend:'.$link->id);
        $service->send($link, $admin, true);
        RateLimiter::clear('payment-link-resend:'.$link->id);
        $service->send($link, $admin, true);

        $this->expectException(ValidationException::class);
        $service->send($link, $admin, true);
    }

    public function test_admin_can_retrieve_an_existing_link_url_without_storing_the_raw_token(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $created = app(PaymentLinkService::class)->create($order, $admin, 24);
        $token = $created['token'];

        $response = $this->actingAs($admin)->withHeaders($this->sessionHeaders())
            ->getJson("/api/v1/admin/orders/{$order->id}/payment-links");

        $response->assertOk();
        $this->assertSame(
            'https://dev.otragh3.ir/pay/'.$token,
            $response->json('data.links.0.url'),
        );
        $this->assertDatabaseMissing('payment_links', ['token_encrypted' => $token]);
    }

    public function test_payment_link_sms_is_rejected_for_snappfood_invoice_even_if_a_legacy_link_exists(): void
    {
        $admin = User::factory()->admin()->create();
        $order = $this->createUnpaidOrder();
        $link = app(PaymentLinkService::class)->create($order, $admin, 24)['link'];
        $order->forceFill(['is_snappfood' => true])->save();

        $provider = Mockery::mock(SmsProvider::class);
        $provider->shouldReceive('sendVerify')->never();
        $this->app->instance(SmsProvider::class, $provider);

        try {
            app(PaymentLinkSmsService::class)->send($link, $admin);
            $this->fail('A payment-link SMS must never be sent for a Snappfood invoice.');
        } catch (ValidationException) {
            // Expected: Snappfood payments are handled by Snappfood, not Otragh.
        }

        $this->assertSame(0, PaymentLinkSmsMessage::query()->where('payment_link_id', $link->id)->count());
        $this->assertDatabaseHas('payment_links', ['id' => $link->id, 'sms_count' => 0]);
    }

    private function createUnpaidOrder(): Order
    {
        $customer = Customer::factory()->create([
            'name' => 'مشتری تست',
            'normalized_phone' => '09121110010',
        ]);
        $channelId = SalesChannel::query()->where('code', 'storefront')->value('id');

        return Order::query()->create([
            'order_number' => 'T-SMS-LINK-'.$customer->id,
            'customer_id' => $customer->id,
            'sales_channel_id' => $channelId,
            'status' => 'pending',
            'order_type' => 'immediate',
            'payment_method' => 'online',
            'subtotal' => 25000,
            'discount_amount' => 0,
            'tax_amount' => 0,
            'delivery_fee' => 0,
            'total_amount' => 25000,
            'delivery_address_snapshot' => [],
            'accepted_terms_version' => 1,
            'accepted_terms_hash' => hash('sha256', 'payment-link-sms-test'),
            'accepted_terms_at' => now('UTC'),
            'version' => 1,
        ]);
    }
}
