<?php

return [
    'commission_bps' => (int) env('PAPIKOS_COMMISSION_BPS', 500),
    'confirmation_hours' => (int) env('PAPIKOS_CONFIRMATION_HOURS', 24),
    'payment_hours' => (int) env('PAPIKOS_PAYMENT_HOURS', 24),
    'arrears_days' => (int) env('PAPIKOS_ARREARS_DAYS', 30),
    'session_minutes' => 120,
    'scheduled_cancellation' => [
        'version' => 1,
        'cooling_off_hours' => (int) env('PAPIKOS_CANCELLATION_COOLING_OFF_HOURS', 48),
        'tiers' => [
            ['min_days' => (int) env('PAPIKOS_CANCELLATION_FREE_MIN_DAYS', 7), 'fee_bps' => 0],
            ['min_days' => (int) env('PAPIKOS_CANCELLATION_MID_MIN_DAYS', 3), 'fee_bps' => (int) env('PAPIKOS_CANCELLATION_MID_FEE_BPS', 1000)],
            ['min_days' => 1, 'fee_bps' => (int) env('PAPIKOS_CANCELLATION_LATE_FEE_BPS', 2500)],
        ],
        // true: platform takes its normal commission from the cancellation fee; false: owner keeps it whole.
        'commission_on_fee' => (bool) env('PAPIKOS_CANCELLATION_COMMISSION_ON_FEE', false),
    ],
    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect_uri' => env('GOOGLE_REDIRECT_URI'),
    ],
    'email_login_otp' => (bool) env('AUTH_EMAIL_OTP_ENABLED', false),
    'email_api_key' => env('RESEND_API_KEY'),
    'otp' => [
        'driver' => env('OTP_DRIVER', 'log'),
        'url' => env('OTP_API_URL'),
        'key' => env('OTP_API_KEY'),
        'minutes' => 5,
        'attempts' => 5,
    ],
    'midtrans' => [
        'server_key' => env('MIDTRANS_SERVER_KEY'),
        'client_key' => env('MIDTRANS_CLIENT_KEY'),
        'production' => (bool) env('MIDTRANS_PRODUCTION', false),
    ],
    'whatsapp' => ['url' => env('WHATSAPP_API_URL'), 'key' => env('WHATSAPP_API_KEY')],
];
