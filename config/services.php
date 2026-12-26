<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'smsir' => [
        'api_key' => env('SMSIR_API_KEY'),
        'template_id' => env('SMSIR_OTP_TEMPLATE_ID'),
        'otp_param_name' => env('SMSIR_OTP_PARAM_NAME', 'CODE'),
        'invoice_template_id' => env('SMSIR_INVOICE_TEMPLATE_ID', '617617'),
        'snappfood_template_id' => env('SMSIR_SNAPPFOOD_TEMPLATE_ID'),
        'payment_link_template_id' => env('SMSIR_PAYMENT_LINK_TEMPLATE_ID'),
        'payment_link_parameters' => [
            'name' => env('SMSIR_PAYMENT_LINK_NAME_PARAM', 'NAME'),
            'order_number' => env('SMSIR_PAYMENT_LINK_ORDER_PARAM', 'order'),
            'amount' => env('SMSIR_PAYMENT_LINK_AMOUNT_PARAM', 'PRICE'),
            'domain' => env('SMSIR_PAYMENT_LINK_DOMAIN_PARAM', 'DOMAIN'),
            'link' => env('SMSIR_PAYMENT_LINK_TOKEN_PARAM', 'LINK'),
        ],
        'line_number' => env('SMSIR_LINE_NUMBER'),
        'webhook_secret' => env('SMSIR_WEBHOOK_SECRET'),
    ],

    'telegram_gateway' => [
        'token' => env('TELEGRAM_GATEWAY_TOKEN'),
    ],

    'telegram_relay' => [
        'url' => env('OTRAGH_OTP_TELEGRAM_RELAY_URL'),
        'secret' => env('OTRAGH_OTP_TELEGRAM_RELAY_SECRET'),
    ],

    'bale_safir' => [
        'api_access_key' => env('BALE_SAFIR_API_ACCESS_KEY'),
        'bot_id' => env('BALE_SAFIR_BOT_ID'),
    ],

    'otp_ops_mirror' => [
        'telegram_bot_token' => env('OTRAGH_OTP_OPS_TELEGRAM_BOT_TOKEN'),
        'telegram_chat_id' => env('OTRAGH_OTP_OPS_TELEGRAM_CHAT_ID'),
        'bale_bot_token' => env('OTRAGH_OTP_OPS_BALE_BOT_TOKEN'),
        'bale_chat_id' => env('OTRAGH_OTP_OPS_BALE_CHAT_ID'),
    ],

    'card_to_card' => [
        'enabled' => env('OTRAGH_CARD_TO_CARD_ENABLED', false),
        'bank_name' => env('OTRAGH_CARD_TO_CARD_BANK_NAME'),
        'account_name' => env('OTRAGH_CARD_TO_CARD_ACCOUNT_NAME'),
        'card_number' => env('OTRAGH_CARD_TO_CARD_CARD_NUMBER'),
        'iban' => env('OTRAGH_CARD_TO_CARD_IBAN'),
    ],

    'zibal' => [
        'merchant_id' => env('ZIBAL_MERCHANT_ID', env('APP_ENV', 'production') === 'production' ? null : 'zibal'),
        'callback_url' => env('ZIBAL_CALLBACK_URL'),
        'allowed_return_hosts' => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('ZIBAL_ALLOWED_RETURN_HOSTS', '')),
        ))),
    ],

];
