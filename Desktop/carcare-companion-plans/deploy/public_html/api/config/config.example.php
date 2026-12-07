<?php
declare(strict_types=1);

return [
    'app_url' => 'https://carscare.ir',
    'allowed_origins' => ['https://carscare.ir', 'https://www.carscare.ir'],
    'cookie_name' => 'carscare_session',
    'session_ttl' => 60 * 60 * 24 * 30,
    'reset_ttl' => 60 * 30,
    'require_email_verification' => false,
    'db' => [
        'host' => 'localhost',
        'name' => 'REPLACE_DATABASE_NAME',
        'user' => 'REPLACE_DATABASE_USER',
        'pass' => 'REPLACE_DATABASE_PASSWORD',
        'charset' => 'utf8mb4',
    ],
    'mail' => [
        'from' => 'no-reply@carscare.ir',
    ],

    // ---- Plans & card-to-card payment (all optional; defaults live in api/lib/plans.php) ----
    'billing' => [
        'card_number' => '6104337585794231',
        'card_holder' => '',          // e.g. 'مریم طاری' — shown under the card number
        'bank_name' => '',            // e.g. 'ملت'
        'activation_message' => 'بعد از واریز طی 1 ساعت آینده حسابش فعال میشه',
        'month_discounts' => [1 => 0, 3 => 0, 6 => 0, 12 => 0], // percent off per duration
        // Uncomment to override prices/limits (toman per month). null = unlimited.
        // 'plans' => [
        //     'free'  => ['name'=>'رایگان','price'=>0,'max_vehicles'=>1,'max_services'=>2,'reminders'=>false,'sms'=>false,'features'=>['تعریف ۱ خودرو','ثبت حداکثر ۲ سرویس','بدون یادآور']],
        //     'solo'  => ['name'=>'پایه','price'=>199000,'max_vehicles'=>1,'max_services'=>null,'reminders'=>false,'sms'=>false,'features'=>[]],
        //     'duo'   => ['name'=>'حرفه‌ای','price'=>279000,'popular'=>true,'max_vehicles'=>2,'max_services'=>null,'reminders'=>true,'sms'=>true,'features'=>[]],
        //     'fleet' => ['name'=>'نامحدود','price'=>449000,'max_vehicles'=>null,'max_services'=>null,'reminders'=>true,'sms'=>true,'features'=>[]],
        // ],
    ],

    // ---- Melipayamak immediate SMS (REST, https://docs.payamak-panel.com) ----
    // Prefer environment variables MELIPAYAMAK_USERNAME / MELIPAYAMAK_API_KEY / MELIPAYAMAK_FROM /
    // CARSCARE_ADMIN_PHONES. Never commit real values. Use a NEW API key (the previously shared token is exposed).
    'sms' => [
        'enabled' => false,
        'base_url' => 'https://rest.payamak-panel.com',
        'send_path' => '/api/SendSMS/SendSMS',
        'username' => '',
        'api_key' => '',
        'from' => '',
        'admin_phones' => '',          // comma separated, e.g. '09120000000'
    ],
];
