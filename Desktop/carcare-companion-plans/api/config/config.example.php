<?php
declare(strict_types=1);

return [
    'app_url' => 'https://carscare.ir',
    'allowed_origins' => ['https://carscare.ir', 'https://www.carscare.ir'],
    'cookie_name' => 'carscare_session',
    'session_ttl' => 60 * 60 * 24 * 30,
    'reset_ttl' => 60 * 30,
    'require_email_verification' => false,
    'cron_secret' => 'carscare_cron_secret_key_1403',
    'db' => [
        'host' => 'localhost',
        'name' => 'carsca_CareCare',
        'user' => 'carsca_Admin',
        'pass' => 'oM5-zQ0-uK4-dB9-',
        'charset' => 'utf8mb4',
    ],
    'mail' => [
        'driver' => 'smtp',
        'host' => 'smtp.gmail.com',
        'port' => 587,
        'encryption' => 'tls',
        'username' => 'tarazupdatesystem@gmail.com',
        'password' => 'cmzxobmmviyqzgek',
        'from_email' => 'tarazupdatesystem@gmail.com',
        'from_name' => 'سامانه مراقبت خودرو',
        'admin_email' => 'alishahinpour96@gmail.com',
        'timeout' => 15,
    ],

    // ---- Plans & card-to-card payment (all optional; defaults live in api/lib/plans.php) ----
    'billing' => [
        'card_number' => '6104337585794231',
        'card_holder' => 'علی شاهین پور',          // e.g. 'مریم طاری' — shown under the card number
        'bank_name' => 'ملت',            // e.g. 'ملت'
        'activation_message' => 'بعد از واریز طی 1 ساعت آینده حساب فعال میشه',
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
    'sms' => [
        'enabled' => true,
        'base_url' => 'https://rest.payamak-panel.com',
        'send_path' => 'api/SendSMS/SendSMS',
        'username' => 'YOUR_MELIPAYAMAK_USERNAME',
        'api_key' => 'YOUR_MELIPAYAMAK_API_KEY',
        'from' => 'YOUR_SENDER_NUMBER',
        'admin_phones' => '',                     // comma separated, e.g. '09120000000'
        'cancel_suffix' => 'لغو11',               // برای خط خدماتی می‌توانید '' بگذارید
    ],

    // آدرس سایت برای لینک‌های داخل پیامک
    'app_url' => 'https://carscare.ir',

    // API نشان برای لیست مراکز معاینه فنی نزدیک (اختیاری؛ از platform.neshan.org — کلید سرویس از نوع service.xxx)
    // بدون کلید، دکمه «جستجو در نقشه نشان» روی محل کاربر نمایش داده می‌شود.
    'neshan' => [
        'api_key' => '',
    ],
];
