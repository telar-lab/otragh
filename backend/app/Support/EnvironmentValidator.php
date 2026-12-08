<?php

namespace App\Support;

final class EnvironmentValidator
{
    /**
     * @param  array<string, mixed>  $env
     * @return array{errors: list<string>, warnings: list<string>}
     */
    public function validate(array $env, bool $deploy = false, ?string $expectedReleaseSha = null): array
    {
        $errors = [];
        $warnings = [];

        if ($deploy && $expectedReleaseSha !== null) {
            if (! preg_match('/^[a-f0-9]{40}$/', $expectedReleaseSha)) {
                $errors[] = 'Deployment release SHA must be a full 40-character Git commit.';
            }

            if (! $this->bool($env, 'OTRAGH_DB_PREFLIGHT_APPROVED', false)) {
                $errors[] = 'OTRAGH_DB_PREFLIGHT_APPROVED must be true for this release.';
            }

            $approvedSha = $this->string($env, 'OTRAGH_DB_PREFLIGHT_RELEASE_SHA');
            if ($approvedSha === '' || ! hash_equals($expectedReleaseSha, $approvedSha)) {
                $errors[] = 'OTRAGH_DB_PREFLIGHT_RELEASE_SHA must match the release being deployed.';
            }

        }

        $appEnv = $this->string($env, 'APP_ENV', 'production');
        $strict = $deploy || in_array($appEnv, ['production', 'staging'], true);

        if ($this->blank($env, 'APP_KEY')) {
            $errors[] = 'APP_KEY is required.';
        } elseif (! str_starts_with($this->string($env, 'APP_KEY'), 'base64:')) {
            $errors[] = 'APP_KEY must be a generated key (base64:...).';
        }

        foreach (['APP_ENV', 'APP_URL', 'SESSION_DRIVER', 'QUEUE_CONNECTION', 'CACHE_STORE', 'SANCTUM_STATEFUL_DOMAINS'] as $key) {
            if ($this->blank($env, $key)) {
                $errors[] = "{$key} is required.";
            }
        }

        if ($deploy && $this->string($env, 'QUEUE_CONNECTION') !== 'database') {
            $errors[] = 'QUEUE_CONNECTION must be database for asynchronous OTP delivery on cPanel.';
        }

        if ($deploy && $this->string($env, 'CACHE_STORE') !== 'database') {
            $errors[] = 'CACHE_STORE must be database for shared OTP request locks on cPanel.';
        }

        $dbConnection = $this->string($env, 'DB_CONNECTION');
        if ($dbConnection === '') {
            $errors[] = 'DB_CONNECTION is required.';
        } elseif ($dbConnection !== 'sqlite') {
            foreach (['DB_HOST', 'DB_DATABASE', 'DB_USERNAME'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required.";
                }
            }
        }

        $smsDriver = $this->string($env, 'OTRAGH_SMS_DRIVER', 'fake');
        if (! in_array($smsDriver, ['fake', 'smsir'], true)) {
            $errors[] = 'OTRAGH_SMS_DRIVER must be fake or smsir.';
        }
        if ($smsDriver === 'smsir') {
            foreach (['SMSIR_API_KEY', 'SMSIR_OTP_TEMPLATE_ID', 'SMSIR_PAYMENT_LINK_TEMPLATE_ID'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required.";
                }
            }

            $paymentLinkTemplateId = $this->string($env, 'SMSIR_PAYMENT_LINK_TEMPLATE_ID');
            if ($paymentLinkTemplateId !== '' && (! ctype_digit($paymentLinkTemplateId) || (int) $paymentLinkTemplateId < 1)) {
                $errors[] = 'SMSIR_PAYMENT_LINK_TEMPLATE_ID must be a positive integer.';
            }

            $parameterDefaults = [
                'SMSIR_PAYMENT_LINK_NAME_PARAM' => 'NAME',
                'SMSIR_PAYMENT_LINK_ORDER_PARAM' => 'order',
                'SMSIR_PAYMENT_LINK_AMOUNT_PARAM' => 'PRICE',
                'SMSIR_PAYMENT_LINK_DOMAIN_PARAM' => 'DOMAIN',
                'SMSIR_PAYMENT_LINK_TOKEN_PARAM' => 'LINK',
            ];
            $parameterNames = [];
            foreach ($parameterDefaults as $key => $default) {
                $name = $this->string($env, $key, $default);
                if (! preg_match('/^[A-Za-z][A-Za-z0-9_]{0,31}$/', $name)) {
                    $errors[] = "{$key} must be a valid SMS.ir template placeholder name.";
                }
                $parameterNames[] = strtolower($name);
            }
            if (count(array_unique($parameterNames)) !== count($parameterNames)) {
                $errors[] = 'SMS.ir payment-link template parameter names must be unique.';
            }
            if ($this->blank($env, 'SMSIR_INVOICE_TEMPLATE_ID')) {
                $warnings[] = 'SMSIR_INVOICE_TEMPLATE_ID is required for invoice SMS (SMS.ir Verify). OTP uses SMSIR_OTP_TEMPLATE_ID.';
            }
            if ($this->blank($env, 'SMSIR_LINE_NUMBER')) {
                $warnings[] = 'SMSIR_LINE_NUMBER is required for campaign SMS (SMS.ir bulk). Invoice SMS uses Verify and does not need a line.';
            }
        }

        if ($this->bool($env, 'OTRAGH_OTP_TELEGRAM_GATEWAY_ENABLED', false) && $this->blank($env, 'TELEGRAM_GATEWAY_TOKEN')) {
            $errors[] = 'TELEGRAM_GATEWAY_TOKEN is required when OTRAGH_OTP_TELEGRAM_GATEWAY_ENABLED is true.';
        }

        $relayUrlSet = ! $this->blank($env, 'OTRAGH_OTP_TELEGRAM_RELAY_URL');
        $relaySecretSet = ! $this->blank($env, 'OTRAGH_OTP_TELEGRAM_RELAY_SECRET');
        if ($relayUrlSet xor $relaySecretSet) {
            $errors[] = 'OTRAGH_OTP_TELEGRAM_RELAY_URL and OTRAGH_OTP_TELEGRAM_RELAY_SECRET must both be set or both empty.';
        }

        if ($this->bool($env, 'OTRAGH_OTP_BALE_SAFIR_ENABLED', false)) {
            foreach (['BALE_SAFIR_API_ACCESS_KEY', 'BALE_SAFIR_BOT_ID'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required when OTRAGH_OTP_BALE_SAFIR_ENABLED is true.";
                }
            }
        }

        if ($this->bool($env, 'OTRAGH_OTP_OPS_MIRROR_ENABLED', false)) {
            $hasTelegram = ! $this->blank($env, 'OTRAGH_OTP_OPS_TELEGRAM_BOT_TOKEN') && ! $this->blank($env, 'OTRAGH_OTP_OPS_TELEGRAM_CHAT_ID');
            $hasBale = ! $this->blank($env, 'OTRAGH_OTP_OPS_BALE_BOT_TOKEN') && ! $this->blank($env, 'OTRAGH_OTP_OPS_BALE_CHAT_ID');
            if (! $hasTelegram && ! $hasBale) {
                $errors[] = 'OTRAGH_OTP_OPS_MIRROR_ENABLED requires Telegram and/or Bale bot token + chat id.';
            }
            if ($appEnv === 'production') {
                $warnings[] = 'OTRAGH_OTP_OPS_MIRROR_ENABLED mirrors OTP codes to staff chats; keep this disabled in production.';
            }
        }

        $paymentDriver = $this->string($env, 'OTRAGH_PAYMENT_DRIVER', 'fake');
        if (! in_array($paymentDriver, ['fake', 'zibal'], true)) {
            $errors[] = 'OTRAGH_PAYMENT_DRIVER must be fake or zibal.';
        }
        if ($paymentDriver === 'zibal') {
            foreach (['ZIBAL_MERCHANT_ID', 'ZIBAL_CALLBACK_URL'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required.";
                }
            }
        }
        if ($this->bool($env, 'OTRAGH_CARD_TO_CARD_ENABLED', false)) {
            foreach ([
                'OTRAGH_CARD_TO_CARD_BANK_NAME',
                'OTRAGH_CARD_TO_CARD_ACCOUNT_NAME',
                'OTRAGH_CARD_TO_CARD_CARD_NUMBER',
                'OTRAGH_CARD_TO_CARD_IBAN',
            ] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required when OTRAGH_CARD_TO_CARD_ENABLED is true.";
                }
            }

            $cardNumber = preg_replace('/\\s+/', '', $this->string($env, 'OTRAGH_CARD_TO_CARD_CARD_NUMBER')) ?? '';
            if ($cardNumber !== '' && ! preg_match('/^\\d{16}$/', $cardNumber)) {
                $errors[] = 'OTRAGH_CARD_TO_CARD_CARD_NUMBER must contain exactly 16 digits.';
            }

            $iban = strtoupper(preg_replace('/\\s+/', '', $this->string($env, 'OTRAGH_CARD_TO_CARD_IBAN')) ?? '');
            if ($iban !== '' && ! preg_match('/^IR\\d{24}$/', $iban)) {
                $errors[] = 'OTRAGH_CARD_TO_CARD_IBAN must use the IR + 24 digits format.';
            }
        }

        $monitoringToken = trim($this->string($env, 'OTRAGH_MONITORING_TOKEN'));
        $monitoringIps = trim($this->string($env, 'OTRAGH_MONITORING_ALLOWED_IPS'));
        if ($monitoringToken === '' && $monitoringIps === '') {
            $message = 'OTRAGH_MONITORING_TOKEN or OTRAGH_MONITORING_ALLOWED_IPS must be set for /api/v1/health/ready.';
            if ($strict) {
                $errors[] = $message;
            } else {
                $warnings[] = $message;
            }
        }

        if ($strict) {
            if ($this->bool($env, 'APP_DEBUG', true)) {
                $errors[] = 'APP_DEBUG must be false for deploy/staging/production.';
            }

            if (! $this->bool($env, 'SESSION_SECURE_COOKIE', false)) {
                $errors[] = 'SESSION_SECURE_COOKIE must be true for deploy/staging/production.';
            }

            if ($this->string($env, 'SESSION_DRIVER') !== 'database') {
                $errors[] = 'SESSION_DRIVER must be database for deploy/staging/production.';
            }

            if ($this->string($env, 'SESSION_COOKIE') !== 'otragh-session') {
                $errors[] = 'SESSION_COOKIE must be otragh-session for deploy/staging/production.';
            }

            $sessionDomain = strtolower(trim($this->string($env, 'SESSION_DOMAIN')));
            $appHost = strtolower($this->appHost($env));
            if ($sessionDomain === '') {
                $errors[] = 'SESSION_DOMAIN must be set for deploy/staging/production.';
            } elseif ($appHost !== '' && $sessionDomain !== $appHost) {
                $errors[] = 'SESSION_DOMAIN must exactly match APP_URL host to isolate environment sessions.';
            }

            $statefulDomains = array_values(array_filter(array_map(
                static fn (string $domain): string => strtolower(trim($domain)),
                explode(',', $this->string($env, 'SANCTUM_STATEFUL_DOMAINS')),
            )));
            if ($appHost !== '' && ! in_array($appHost, $statefulDomains, true)) {
                $errors[] = 'SANCTUM_STATEFUL_DOMAINS must include the APP_URL host for first-party session authentication.';
            }

            if ($appEnv === 'production') {
                $adminPassword = $this->string($env, 'OTRAGH_ADMIN_PASSWORD');
                if ($adminPassword === '' || $adminPassword === 'change-me-now') {
                    $warnings[] = 'OTRAGH_ADMIN_PASSWORD should be a strong non-default value before production seeding.';
                }
            }
        }

        if ($this->isOfficialProductionHost($this->appHost($env))) {
            array_push($errors, ...$this->officialProductionErrors($env));
        }

        return ['errors' => $errors, 'warnings' => $warnings];
    }

    /**
     * @param  array<string, mixed>  $env
     * @return list<string>
     */
    private function officialProductionErrors(array $env): array
    {
        $errors = [];

        if ($this->string($env, 'APP_ENV') !== 'production') {
            $errors[] = 'APP_ENV must be production when APP_URL is https://otragh3.ir.';
        }

        $appUrl = $this->string($env, 'APP_URL');
        if (! str_starts_with($appUrl, 'https://otragh3.ir') && ! str_starts_with($appUrl, 'https://www.otragh3.ir')) {
            $errors[] = 'APP_URL must be https://otragh3.ir for the official production host.';
        }

        if (! $this->blank($env, 'OTRAGH_DEBUG_TOKEN')) {
            $errors[] = 'OTRAGH_DEBUG_TOKEN must be unset on https://otragh3.ir.';
        }

        if ($this->bool($env, 'OTRAGH_OTP_OPS_MIRROR_ENABLED', false)) {
            $errors[] = 'OTRAGH_OTP_OPS_MIRROR_ENABLED must be false on https://otragh3.ir.';
        }

        if ($this->bool($env, 'OTRAGH_PAYMENT_RECONCILIATION_ENABLED', false)) {
            $errors[] = 'OTRAGH_PAYMENT_RECONCILIATION_ENABLED must be false on https://otragh3.ir.';
        }

        if ($this->string($env, 'OTRAGH_SMS_DRIVER', 'fake') !== 'smsir') {
            $errors[] = 'OTRAGH_SMS_DRIVER must be smsir on https://otragh3.ir.';
        } elseif ($this->blank($env, 'SMSIR_INVOICE_TEMPLATE_ID')) {
            $errors[] = 'SMSIR_INVOICE_TEMPLATE_ID is required on https://otragh3.ir.';
        }

        $productionPaymentDriver = $this->string($env, 'OTRAGH_PAYMENT_DRIVER', 'fake');
        if ($productionPaymentDriver !== 'zibal') {
            $errors[] = 'OTRAGH_PAYMENT_DRIVER must be zibal on https://otragh3.ir.';
        }

        // The Zibal callback must stay on the production host; an off-host value would leak payment redirects.
        foreach (['ZIBAL_CALLBACK_URL'] as $callbackKey) {
            if ($this->blank($env, $callbackKey)) {
                continue;
            }
            $callbackHost = $this->appHost(['APP_URL' => $this->string($env, $callbackKey)]);
            if ($callbackHost !== 'otragh3.ir' && $callbackHost !== 'www.otragh3.ir') {
                $errors[] = $callbackKey.' must use https://otragh3.ir.';
            }
        }

        $database = strtolower($this->string($env, 'DB_DATABASE'));
        if ($database === '' || str_contains($database, 'staging') || str_contains($database, 'memory')) {
            $errors[] = 'DB_DATABASE must be the production database, not staging.';
        }

        $sessionDomain = strtolower($this->string($env, 'SESSION_DOMAIN'));
        if (str_contains($sessionDomain, 'dev.otragh3.ir')) {
            $errors[] = 'SESSION_DOMAIN must not be the staging host on https://otragh3.ir.';
        }

        return $errors;
    }

    /** @param array<string, mixed> $env */
    private function appHost(array $env): string
    {
        $host = parse_url($this->string($env, 'APP_URL'), PHP_URL_HOST);

        return is_string($host) ? strtolower($host) : '';
    }

    private function isOfficialProductionHost(string $host): bool
    {
        return $host === 'otragh3.ir' || $host === 'www.otragh3.ir';
    }

    /** @param array<string, mixed> $env */
    private function blank(array $env, string $key): bool
    {
        if (! array_key_exists($key, $env) || $env[$key] === null) {
            return true;
        }

        return trim((string) $env[$key]) === '';
    }

    /** @param array<string, mixed> $env */
    private function string(array $env, string $key, string $default = ''): string
    {
        if (! array_key_exists($key, $env) || $env[$key] === null) {
            return $default;
        }

        return (string) $env[$key];
    }

    /** @param array<string, mixed> $env */
    private function bool(array $env, string $key, bool $default): bool
    {
        if (! array_key_exists($key, $env) || $env[$key] === null || $env[$key] === '') {
            return $default;
        }

        return filter_var($env[$key], FILTER_VALIDATE_BOOLEAN);
    }
}
