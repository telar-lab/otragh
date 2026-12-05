<?php

namespace Tests\Unit;

use App\Support\EnvironmentValidator;
use PHPUnit\Framework\TestCase;

class EnvironmentValidatorTest extends TestCase
{
    public function test_local_defaults_pass_with_warning_for_monitoring(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'APP_DEBUG' => 'true',
            'SESSION_SECURE_COOKIE' => 'false',
            'OTRAGH_MONITORING_TOKEN' => '',
            'OTRAGH_MONITORING_ALLOWED_IPS' => '',
        ]));

        $this->assertSame([], $result['errors']);
        $this->assertNotEmpty($result['warnings']);
    }

    public function test_deploy_rules_require_secure_production_settings(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'production',
            'APP_DEBUG' => 'true',
            'SESSION_SECURE_COOKIE' => 'false',
            'SESSION_DOMAIN' => '',
            'OTRAGH_MONITORING_TOKEN' => '',
        ]), deploy: true);

        $this->assertContains('APP_DEBUG must be false for deploy/staging/production.', $result['errors']);
        $this->assertContains('SESSION_SECURE_COOKIE must be true for deploy/staging/production.', $result['errors']);
        $this->assertContains('SESSION_DOMAIN must be set for deploy/staging/production.', $result['errors']);
        $this->assertContains(
            'OTRAGH_MONITORING_TOKEN or OTRAGH_MONITORING_ALLOWED_IPS must be set for /api/v1/health/ready.',
            $result['errors'],
        );
    }

    public function test_smsir_driver_requires_credentials(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_SMS_DRIVER' => 'smsir',
            'SMSIR_API_KEY' => '',
            'SMSIR_OTP_TEMPLATE_ID' => '',
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => '',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains('SMSIR_API_KEY is required.', $result['errors']);
        $this->assertContains('SMSIR_OTP_TEMPLATE_ID is required.', $result['errors']);
        $this->assertContains('SMSIR_PAYMENT_LINK_TEMPLATE_ID is required.', $result['errors']);
        $this->assertContains(
            'SMSIR_INVOICE_TEMPLATE_ID is required for invoice SMS (SMS.ir Verify). OTP uses SMSIR_OTP_TEMPLATE_ID.',
            $result['warnings'],
        );
        $this->assertContains(
            'SMSIR_LINE_NUMBER is required for campaign SMS (SMS.ir bulk). Invoice SMS uses Verify and does not need a line.',
            $result['warnings'],
        );
    }

    public function test_smsir_payment_link_template_id_must_be_numeric(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_SMS_DRIVER' => 'smsir',
            'SMSIR_API_KEY' => 'key',
            'SMSIR_OTP_TEMPLATE_ID' => '1',
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => 'not-a-number',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains('SMSIR_PAYMENT_LINK_TEMPLATE_ID must be a positive integer.', $result['errors']);
    }

    public function test_smsir_payment_link_placeholder_names_must_be_unique_and_valid(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_SMS_DRIVER' => 'smsir',
            'SMSIR_API_KEY' => 'key',
            'SMSIR_OTP_TEMPLATE_ID' => '1',
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => 'test-template-id',
            'SMSIR_PAYMENT_LINK_NAME_PARAM' => 'SAME',
            'SMSIR_PAYMENT_LINK_ORDER_PARAM' => 'SAME',
            'SMSIR_PAYMENT_LINK_AMOUNT_PARAM' => 'AMOUNT',
            'SMSIR_PAYMENT_LINK_DOMAIN_PARAM' => 'DOMAIN',
            'SMSIR_PAYMENT_LINK_TOKEN_PARAM' => 'LINK',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains('SMS.ir payment-link template parameter names must be unique.', $result['errors']);
    }

    public function test_telegram_gateway_enabled_requires_token(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_OTP_TELEGRAM_GATEWAY_ENABLED' => 'true',
            'TELEGRAM_GATEWAY_TOKEN' => '',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains(
            'TELEGRAM_GATEWAY_TOKEN is required when OTRAGH_OTP_TELEGRAM_GATEWAY_ENABLED is true.',
            $result['errors'],
        );
    }

    public function test_telegram_relay_url_and_secret_must_be_paired(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_OTP_TELEGRAM_RELAY_URL' => 'https://relay.example.test',
            'OTRAGH_OTP_TELEGRAM_RELAY_SECRET' => '',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains(
            'OTRAGH_OTP_TELEGRAM_RELAY_URL and OTRAGH_OTP_TELEGRAM_RELAY_SECRET must both be set or both empty.',
            $result['errors'],
        );
    }

    public function test_valid_deploy_config_passes(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
            'OTRAGH_SMS_DRIVER' => 'fake',
        ]), deploy: true);

        $this->assertSame([], $result['errors']);
    }

    public function test_deploy_requires_database_queue_and_cache_for_otp_safety(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'QUEUE_CONNECTION' => 'sync',
            'CACHE_STORE' => 'array',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains('QUEUE_CONNECTION must be database for asynchronous OTP delivery on cPanel.', $result['errors']);
        $this->assertContains('CACHE_STORE must be database for shared OTP request locks on cPanel.', $result['errors']);
    }

    public function test_deploy_requires_release_scoped_approval_and_exact_sha(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => '127.0.0.1',
            'DB_DATABASE' => 'otragh_staging',
            'DB_USERNAME' => 'otragh',
            'OTRAGH_DB_PREFLIGHT_APPROVED' => 'false',
            'OTRAGH_DB_PREFLIGHT_RELEASE_SHA' => str_repeat('a', 40),
        ]), true, str_repeat('b', 40));

        $this->assertContains('OTRAGH_DB_PREFLIGHT_APPROVED must be true for this release.', $result['errors']);
        $this->assertContains('OTRAGH_DB_PREFLIGHT_RELEASE_SHA must match the release being deployed.', $result['errors']);
        $this->assertSame([], array_values(array_filter(
            $result['errors'],
            static fn (string $error): bool => str_contains($error, 'OTRAGH_DB_PREFLIGHT_Q'),
        )));
    }

    public function test_deploy_accepts_exact_release_approval_without_undefined_q1_q6_fields(): void
    {
        $releaseSha = str_repeat('c', 40);
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => '127.0.0.1',
            'DB_DATABASE' => 'otragh_staging',
            'DB_USERNAME' => 'otragh',
            'OTRAGH_DB_PREFLIGHT_APPROVED' => 'true',
            'OTRAGH_DB_PREFLIGHT_RELEASE_SHA' => $releaseSha,
        ]), true, $releaseSha);

        $this->assertSame([], $result['errors']);
    }

    public function test_official_production_host_rejects_staging_services(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'production',
            'APP_URL' => 'https://otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => 'localhost',
            'DB_DATABASE' => 'ybvjnaiu_otragh_staging',
            'DB_USERNAME' => 'user',
            'OTRAGH_SMS_DRIVER' => 'fake',
            'OTRAGH_PAYMENT_DRIVER' => 'fake',
            'OTRAGH_DEBUG_TOKEN' => 'secret',
            'OTRAGH_OTP_OPS_MIRROR_ENABLED' => 'false',
            'ZIBAL_CALLBACK_URL' => 'https://dev.otragh3.ir/api/v1/payments/zibal/callback',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains('OTRAGH_DEBUG_TOKEN must be unset on https://otragh3.ir.', $result['errors']);
        $this->assertContains('DB_DATABASE must be the production database, not staging.', $result['errors']);
        $this->assertContains('OTRAGH_SMS_DRIVER must be smsir on https://otragh3.ir.', $result['errors']);
        $this->assertContains('OTRAGH_PAYMENT_DRIVER must be zibal on https://otragh3.ir.', $result['errors']);
        $this->assertContains('ZIBAL_CALLBACK_URL must use https://otragh3.ir.', $result['errors']);
        $this->assertContains('SESSION_DOMAIN must not be the staging host on https://otragh3.ir.', $result['errors']);
    }

    public function test_official_production_host_rejects_automatic_payment_reconciliation(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'production',
            'APP_URL' => 'https://otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'otragh3.ir',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => 'localhost',
            'DB_DATABASE' => 'ybvjnaiu_otragh_prod',
            'DB_USERNAME' => 'user',
            'OTRAGH_SMS_DRIVER' => 'smsir',
            'SMSIR_API_KEY' => 'key',
            'SMSIR_OTP_TEMPLATE_ID' => '1',
            'SMSIR_INVOICE_TEMPLATE_ID' => '2',
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => '3',
            'OTRAGH_PAYMENT_DRIVER' => 'zibal',
            'ZIBAL_MERCHANT_ID' => 'merchant',
            'ZIBAL_CALLBACK_URL' => 'https://otragh3.ir/api/v1/payments/zibal/callback',
            'OTRAGH_DEBUG_TOKEN' => '',
            'OTRAGH_OTP_OPS_MIRROR_ENABLED' => 'false',
            'OTRAGH_PAYMENT_RECONCILIATION_ENABLED' => 'true',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains(
            'OTRAGH_PAYMENT_RECONCILIATION_ENABLED must be false on https://otragh3.ir.',
            $result['errors'],
        );
    }

    public function test_official_production_host_accepts_live_config(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'production',
            'APP_URL' => 'https://otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'otragh3.ir',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => 'localhost',
            'DB_DATABASE' => 'ybvjnaiu_otragh_prod',
            'DB_USERNAME' => 'user',
            'OTRAGH_SMS_DRIVER' => 'smsir',
            'SMSIR_API_KEY' => 'key',
            'SMSIR_OTP_TEMPLATE_ID' => '1',
            'SMSIR_INVOICE_TEMPLATE_ID' => '2',
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => '3',
            'OTRAGH_PAYMENT_DRIVER' => 'zibal',
            'ZIBAL_MERCHANT_ID' => 'merchant',
            'ZIBAL_CALLBACK_URL' => 'https://otragh3.ir/api/v1/payments/zibal/callback',
            'OTRAGH_DEBUG_TOKEN' => '',
            'OTRAGH_OTP_OPS_MIRROR_ENABLED' => 'false',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertSame([], $result['errors']);
    }

    public function test_official_production_host_accepts_zibal_as_the_active_gateway(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'production',
            'APP_URL' => 'https://otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'otragh3.ir',
            'DB_CONNECTION' => 'mysql',
            'DB_HOST' => 'localhost',
            'DB_DATABASE' => 'ybvjnaiu_otragh_prod',
            'DB_USERNAME' => 'user',
            'OTRAGH_SMS_DRIVER' => 'smsir',
            'SMSIR_API_KEY' => 'key',
            'SMSIR_OTP_TEMPLATE_ID' => '1',
            'SMSIR_INVOICE_TEMPLATE_ID' => '2',
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => '3',
            'OTRAGH_PAYMENT_DRIVER' => 'zibal',
            'ZIBAL_MERCHANT_ID' => 'merchant',
            'ZIBAL_CALLBACK_URL' => 'https://otragh3.ir/api/v1/payments/zibal/callback',
            'OTRAGH_DEBUG_TOKEN' => '',
            'OTRAGH_OTP_OPS_MIRROR_ENABLED' => 'false',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertSame([], $result['errors']);
    }

    public function test_zibal_driver_requires_merchant_and_callback(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_PAYMENT_DRIVER' => 'zibal',
            'ZIBAL_MERCHANT_ID' => '',
            'ZIBAL_CALLBACK_URL' => '',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains('ZIBAL_MERCHANT_ID is required.', $result['errors']);
        $this->assertContains('ZIBAL_CALLBACK_URL is required.', $result['errors']);
    }

    public function test_enabled_card_to_card_requires_complete_valid_bank_details(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_PAYMENT_DRIVER' => 'fake',
            'OTRAGH_CARD_TO_CARD_ENABLED' => 'true',
            'OTRAGH_CARD_TO_CARD_BANK_NAME' => 'Test Bank',
            'OTRAGH_CARD_TO_CARD_ACCOUNT_NAME' => 'Test Store',
            'OTRAGH_CARD_TO_CARD_CARD_NUMBER' => '1234',
            'OTRAGH_CARD_TO_CARD_IBAN' => 'IR123',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains('OTRAGH_CARD_TO_CARD_CARD_NUMBER must contain exactly 16 digits.', $result['errors']);
        $this->assertContains('OTRAGH_CARD_TO_CARD_IBAN must use the IR + 24 digits format.', $result['errors']);
    }

    public function test_zarinpal_driver_is_rejected_as_unsupported(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'local',
            'OTRAGH_PAYMENT_DRIVER' => 'zarinpal',
            'OTRAGH_MONITORING_TOKEN' => 'token',
        ]));

        $this->assertContains('OTRAGH_PAYMENT_DRIVER must be fake or zibal.', $result['errors']);
    }

    public function test_staging_host_is_not_subject_to_official_production_rules(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'OTRAGH_SMS_DRIVER' => 'fake',
            'OTRAGH_PAYMENT_DRIVER' => 'fake',
            'OTRAGH_DEBUG_TOKEN' => 'staging-token',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertSame([], $result['errors']);
    }

    public function test_deploy_rejects_a_session_cookie_name_that_differs_from_the_product_name(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_COOKIE' => 'laravel-session',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains(
            'SESSION_COOKIE must be otragh-session for deploy/staging/production.',
            $result['errors'],
        );
    }

    public function test_deploy_requires_database_backed_sessions(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_DRIVER' => 'file',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains('SESSION_DRIVER must be database for deploy/staging/production.', $result['errors']);
    }

    public function test_deploy_requires_host_scoped_session_domain(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'otragh3.ir',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains('SESSION_DOMAIN must exactly match APP_URL host to isolate environment sessions.', $result['errors']);
    }

    public function test_deploy_requires_sanctum_stateful_domains_to_include_app_host(): void
    {
        $result = (new EnvironmentValidator)->validate($this->baseEnv([
            'APP_ENV' => 'staging',
            'APP_URL' => 'https://dev.otragh3.ir',
            'APP_DEBUG' => 'false',
            'SESSION_SECURE_COOKIE' => 'true',
            'SESSION_DOMAIN' => 'dev.otragh3.ir',
            'SANCTUM_STATEFUL_DOMAINS' => 'localhost,otragh3.ir',
            'OTRAGH_MONITORING_TOKEN' => 'monitor-token',
        ]), deploy: true);

        $this->assertContains('SANCTUM_STATEFUL_DOMAINS must include the APP_URL host for first-party session authentication.', $result['errors']);
    }

    /** @param array<string, mixed> $overrides
     * @return array<string, mixed>
     */
    private function baseEnv(array $overrides = []): array
    {
        return array_merge([
            'APP_KEY' => 'base64:'.base64_encode(str_repeat('a', 32)),
            'APP_ENV' => 'local',
            'APP_URL' => 'http://localhost:8000',
            'APP_DEBUG' => 'true',
            'DB_CONNECTION' => 'sqlite',
            'DB_HOST' => '',
            'DB_DATABASE' => ':memory:',
            'DB_USERNAME' => '',
            'SESSION_DRIVER' => 'database',
            'SESSION_COOKIE' => 'otragh-session',
            'SESSION_SECURE_COOKIE' => 'false',
            'SESSION_DOMAIN' => null,
            'QUEUE_CONNECTION' => 'database',
            'CACHE_STORE' => 'database',
            'SANCTUM_STATEFUL_DOMAINS' => 'localhost,dev.otragh3.ir,otragh3.ir',
            'OTRAGH_SMS_DRIVER' => 'fake',
            'SMSIR_API_KEY' => '',
            'SMSIR_OTP_TEMPLATE_ID' => '',
            'OTRAGH_MONITORING_TOKEN' => 'token',
            'OTRAGH_MONITORING_ALLOWED_IPS' => '',
            'OTRAGH_ADMIN_PASSWORD' => 'secret',
        ], $overrides);
    }
}
