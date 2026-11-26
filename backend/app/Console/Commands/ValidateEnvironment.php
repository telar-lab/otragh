<?php

namespace App\Console\Commands;

use App\Support\EnvironmentValidator;
use Illuminate\Console\Command;

final class ValidateEnvironment extends Command
{
    protected $signature = 'otragh:validate-environment
                            {--deploy : Apply staging/production deploy rules from CPANEL_BACKEND.md}
                            {--release-sha= : Require a database preflight approved for this exact release SHA}';

    protected $description = 'Validate required Otragh environment configuration';

    public function handle(EnvironmentValidator $validator): int
    {
        $connection = (string) config('database.default');
        $db = config("database.connections.{$connection}", []);

        $env = [
            'APP_KEY' => config('app.key'),
            'APP_ENV' => config('app.env'),
            'APP_URL' => config('app.url'),
            'APP_DEBUG' => config('app.debug') ? 'true' : 'false',
            'DB_CONNECTION' => $connection,
            'DB_HOST' => $db['host'] ?? null,
            'DB_DATABASE' => $db['database'] ?? null,
            'DB_USERNAME' => $db['username'] ?? null,
            'SESSION_DRIVER' => config('session.driver'),
            'SESSION_SECURE_COOKIE' => config('session.secure') ? 'true' : 'false',
            'SESSION_DOMAIN' => config('session.domain'),
            'QUEUE_CONNECTION' => config('queue.default'),
            'CACHE_STORE' => config('cache.default'),
            'SANCTUM_STATEFUL_DOMAINS' => implode(',', config('sanctum.stateful', [])),
            'OTRAGH_SMS_DRIVER' => config('otragh.sms.driver'),
            'SMSIR_API_KEY' => config('services.smsir.api_key'),
            'SMSIR_OTP_TEMPLATE_ID' => config('services.smsir.template_id'),
            'SMSIR_INVOICE_TEMPLATE_ID' => config('services.smsir.invoice_template_id'),
            'SMSIR_PAYMENT_LINK_TEMPLATE_ID' => config('services.smsir.payment_link_template_id'),
            'SMSIR_PAYMENT_LINK_NAME_PARAM' => config('services.smsir.payment_link_parameters.name'),
            'SMSIR_PAYMENT_LINK_ORDER_PARAM' => config('services.smsir.payment_link_parameters.order_number'),
            'SMSIR_PAYMENT_LINK_AMOUNT_PARAM' => config('services.smsir.payment_link_parameters.amount'),
            'SMSIR_PAYMENT_LINK_DOMAIN_PARAM' => config('services.smsir.payment_link_parameters.domain'),
            'SMSIR_PAYMENT_LINK_TOKEN_PARAM' => config('services.smsir.payment_link_parameters.link'),
            'SMSIR_LINE_NUMBER' => config('services.smsir.line_number'),
            'OTRAGH_DB_PREFLIGHT_APPROVED' => config('otragh.db_preflight.approved') ? 'true' : 'false',
            'OTRAGH_DB_PREFLIGHT_RELEASE_SHA' => config('otragh.db_preflight.release_sha'),
            'OTRAGH_DB_PREFLIGHT_Q1' => config('otragh.db_preflight.q1'),
            'OTRAGH_DB_PREFLIGHT_Q2' => config('otragh.db_preflight.q2'),
            'OTRAGH_DB_PREFLIGHT_Q3' => config('otragh.db_preflight.q3'),
            'OTRAGH_DB_PREFLIGHT_Q4' => config('otragh.db_preflight.q4'),
            'OTRAGH_DB_PREFLIGHT_Q5' => config('otragh.db_preflight.q5'),
            'OTRAGH_DB_PREFLIGHT_Q6' => config('otragh.db_preflight.q6'),
            'OTRAGH_PAYMENT_DRIVER' => config('otragh.payment.driver'),
            'OTRAGH_CARD_TO_CARD_ENABLED' => config('services.card_to_card.enabled') ? 'true' : 'false',
            'OTRAGH_CARD_TO_CARD_BANK_NAME' => config('services.card_to_card.bank_name'),
            'OTRAGH_CARD_TO_CARD_ACCOUNT_NAME' => config('services.card_to_card.account_name'),
            'OTRAGH_CARD_TO_CARD_CARD_NUMBER' => config('services.card_to_card.card_number'),
            'OTRAGH_CARD_TO_CARD_IBAN' => config('services.card_to_card.iban'),
            'ZIBAL_MERCHANT_ID' => config('services.zibal.merchant_id'),
            'ZIBAL_CALLBACK_URL' => config('services.zibal.callback_url'),
            'OTRAGH_MONITORING_TOKEN' => config('otragh.monitoring.token'),
            'OTRAGH_MONITORING_ALLOWED_IPS' => implode(',', config('otragh.monitoring.allowed_ips', [])),
            'OTRAGH_ADMIN_PASSWORD' => config('otragh.admin.password'),
            'OTRAGH_DEBUG_TOKEN' => config('otragh.debug_api.token'),
            'OTRAGH_OTP_OPS_MIRROR_ENABLED' => config('otragh.otp.ops_mirror_enabled') ? 'true' : 'false',
            'OTRAGH_PAYMENT_RECONCILIATION_ENABLED' => config('otragh.payment.reconciliation.enabled') ? 'true' : 'false',
        ];

        $result = $validator->validate($env, (bool) $this->option('deploy'), $this->option('release-sha') ?: null);

        foreach ($result['warnings'] as $warning) {
            $this->warn($warning);
        }

        if ($result['errors'] !== []) {
            foreach ($result['errors'] as $error) {
                $this->error($error);
            }
            $this->error('Environment validation failed.');

            return self::FAILURE;
        }

        $this->info('Environment validation passed'.($this->option('deploy') ? ' (deploy rules).' : '.'));

        return self::SUCCESS;
    }
}
