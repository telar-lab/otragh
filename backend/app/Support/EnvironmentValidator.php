<?php

namespace App\Support;

final class EnvironmentValidator
{
    /**
     * @param  array<string, mixed>  $env
     * @return array{errors: list<string>, warnings: list<string>}
     */
    public function validate(array $env, bool $deploy = false): array
    {
        $errors = [];
        $warnings = [];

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
            foreach (['SMSIR_API_KEY', 'SMSIR_OTP_TEMPLATE_ID'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required.";
                }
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
        if (! in_array($paymentDriver, ['fake', 'zarinpal'], true)) {
            $errors[] = 'OTRAGH_PAYMENT_DRIVER must be fake or zarinpal.';
        }
        if ($paymentDriver === 'zarinpal') {
            foreach (['ZARINPAL_MERCHANT_ID', 'ZARINPAL_CALLBACK_URL'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required.";
                }
            }
        }

        $paymentDriver = $this->string($env, 'OTRAGH_PAYMENT_DRIVER', 'fake');
        if (! in_array($paymentDriver, ['fake', 'zarinpal'], true)) {
            $errors[] = 'OTRAGH_PAYMENT_DRIVER must be fake or zarinpal.';
        }
        if ($paymentDriver === 'zarinpal') {
            foreach (['ZARINPAL_MERCHANT_ID', 'ZARINPAL_CALLBACK_URL'] as $key) {
                if ($this->blank($env, $key)) {
                    $errors[] = "{$key} is required.";
                }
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

            if ($this->blank($env, 'SESSION_DOMAIN')) {
                $errors[] = 'SESSION_DOMAIN must be set for deploy/staging/production.';
            }

            if ($appEnv === 'production') {
                $adminPassword = $this->string($env, 'OTRAGH_ADMIN_PASSWORD');
                if ($adminPassword === '' || $adminPassword === 'change-me-now') {
                    $warnings[] = 'OTRAGH_ADMIN_PASSWORD should be a strong non-default value before production seeding.';
                }
            }
        }

        return ['errors' => $errors, 'warnings' => $warnings];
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
