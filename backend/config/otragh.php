<?php

return [
    'timezone' => env('OTRAGH_TIMEZONE', 'Asia/Tehran'),
    'display_money_unit' => env('OTRAGH_DISPLAY_MONEY_UNIT', 'toman'),

    'api' => [
        'version' => env('OTRAGH_API_VERSION', '1.0.0'),
        'minimum_frontend_version' => env('OTRAGH_MIN_FRONTEND_VERSION', '0.0.0'),
        'rate_limit_per_minute' => (int) env('OTRAGH_API_RATE_LIMIT_PER_MINUTE', 120),
    ],

    'monitoring' => [
        'token' => env('OTRAGH_MONITORING_TOKEN'),
        'allowed_ips' => array_values(array_filter(array_map(
            static fn (string $ip): string => trim($ip),
            explode(',', (string) env('OTRAGH_MONITORING_ALLOWED_IPS', '')),
        ))),
    ],

    'otp' => [
        'ttl_seconds' => (int) env('OTRAGH_OTP_TTL_SECONDS', 120),
        'resend_cooldown_seconds' => (int) env('OTRAGH_OTP_RESEND_COOLDOWN_SECONDS', 60),
        'max_attempts' => (int) env('OTRAGH_OTP_MAX_ATTEMPTS', 5),
        'request_limit_per_phone' => (int) env('OTRAGH_OTP_REQUEST_LIMIT_PHONE', 5),
        'request_limit_per_ip' => (int) env('OTRAGH_OTP_REQUEST_LIMIT_IP', 20),
        'request_decay_seconds' => (int) env('OTRAGH_OTP_REQUEST_DECAY_SECONDS', 3600),
        'request_limit_per_phone_per_day' => (int) env('OTRAGH_OTP_REQUEST_LIMIT_PHONE_DAILY', 10),
        'request_limit_per_ip_per_day' => (int) env('OTRAGH_OTP_REQUEST_LIMIT_IP_DAILY', 100),
        'request_daily_decay_seconds' => (int) env('OTRAGH_OTP_REQUEST_DAILY_DECAY_SECONDS', 86400),
        'request_lock_ttl_seconds' => (int) env('OTRAGH_OTP_REQUEST_LOCK_TTL_SECONDS', 120),
        'request_lock_wait_seconds' => (int) env('OTRAGH_OTP_REQUEST_LOCK_WAIT_SECONDS', 2),
        'retention_days' => (int) env('OTRAGH_OTP_RETENTION_DAYS', 90),
        'webotp_origin' => env('OTRAGH_WEBOTP_ORIGIN'),
        'telegram_gateway_enabled' => filter_var(env('OTRAGH_OTP_TELEGRAM_GATEWAY_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
        'telegram_gateway_check_ability' => filter_var(env('OTRAGH_OTP_TELEGRAM_GATEWAY_CHECK_ABILITY', false), FILTER_VALIDATE_BOOLEAN),
        'bale_safir_enabled' => filter_var(env('OTRAGH_OTP_BALE_SAFIR_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
        'ops_mirror_enabled' => filter_var(env('OTRAGH_OTP_OPS_MIRROR_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
    ],

    'sms' => [
        'driver' => env('OTRAGH_SMS_DRIVER', 'fake'),
        'estimated_cost_per_message' => (float) env('OTRAGH_SMS_ESTIMATED_COST_PER_MESSAGE', 150),
        'campaign_inactive_days' => (int) env('OTRAGH_SMS_CAMPAIGN_INACTIVE_DAYS', 90),
        'campaign_churn_days' => (int) env('OTRAGH_SMS_CAMPAIGN_CHURN_DAYS', 180),
        'campaign_loyal_min_orders' => (int) env('OTRAGH_SMS_CAMPAIGN_LOYAL_MIN_ORDERS', 5),
        'campaign_chunk_size' => (int) env('OTRAGH_SMS_CAMPAIGN_CHUNK_SIZE', 50),
    ],

    'payment' => [
        'driver' => env('OTRAGH_PAYMENT_DRIVER', 'fake'),
        'reconciliation' => [
            'enabled' => filter_var(env('OTRAGH_PAYMENT_RECONCILIATION_ENABLED', false), FILTER_VALIDATE_BOOLEAN),
        ],
    ],

    'db_preflight' => [
        'approved' => filter_var(env('OTRAGH_DB_PREFLIGHT_APPROVED', false), FILTER_VALIDATE_BOOLEAN),
        'release_sha' => env('OTRAGH_DB_PREFLIGHT_RELEASE_SHA'),
    ],

    'snappfood' => [
        'discount_percent' => (int) env('OTRAGH_SNAPPFOOD_DISCOUNT_PERCENT', 15),
        'discount_days' => (int) env('OTRAGH_SNAPPFOOD_DISCOUNT_DAYS', 7),
    ],

    'discount_campaign' => [
        'max_recipients' => (int) env('OTRAGH_DISCOUNT_CAMPAIGN_MAX_RECIPIENTS', 2000),
    ],

    'admin' => [
        'username' => env('OTRAGH_ADMIN_USERNAME', 'admin'),
        'password' => env('OTRAGH_ADMIN_PASSWORD'),
        'phone' => env('OTRAGH_ADMIN_PHONE'),
        'name' => env('OTRAGH_ADMIN_NAME', 'مدیریت اتراق'),
    ],

    'debug_api' => [
        'token' => env('OTRAGH_DEBUG_TOKEN'),
        'log_failed_api' => filter_var(env('OTRAGH_LOG_FAILED_API', true), FILTER_VALIDATE_BOOLEAN),
    ],
];
