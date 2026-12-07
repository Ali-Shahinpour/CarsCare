<?php
declare(strict_types=1);

/**
 * متن همه پیامک‌ها در یک جا.
 * نکات: پیامک فارسی در هر بخش ۷۰ کاراکتر (پیامک چندبخشی ۶۷) جا می‌گیرد؛ متن‌ها کوتاه و دقیق نوشته شده‌اند.
 * اعداد فارسی، تاریخ شمسی، نام خودرو و پلاک در متن می‌آید تا کاربر بدون ورود به سایت بفهمد موضوع چیست.
 */

function fa_digits(string|int|float $value): string
{
    return strtr((string) $value, ['0' => '۰', '1' => '۱', '2' => '۲', '3' => '۳', '4' => '۴', '5' => '۵', '6' => '۶', '7' => '۷', '8' => '۸', '9' => '۹']);
}

/** عدد با جداکننده هزارگان فارسی: 12500 → ۱۲٬۵۰۰ */
function fa_number(int|float $n): string
{
    return fa_digits(number_format((float) $n, 0, '.', '٬'));
}

/** تبدیل تاریخ میلادی YYYY-MM-DD به شمسی ۱۴۰۵/۰۱/۰۱ */
function jalali_date(string $gregorian): string
{
    [$gy, $gm, $gd] = array_map('intval', explode('-', substr($gregorian, 0, 10)));
    $gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    $gy2 = $gm > 2 ? $gy + 1 : $gy;
    $days = 355666 + (365 * $gy) + intdiv($gy2 + 3, 4) - intdiv($gy2 + 99, 100) + intdiv($gy2 + 399, 400) + $gd + $gdm[$gm - 1];
    $jy = -1595 + (33 * intdiv($days, 12053));
    $days %= 12053;
    $jy += 4 * intdiv($days, 1461);
    $days %= 1461;
    if ($days > 365) {
        $jy += intdiv($days - 1, 365);
        $days = ($days - 1) % 365;
    }
    if ($days < 186) {
        $jm = 1 + intdiv($days, 31);
        $jd = 1 + ($days % 31);
    } else {
        $jm = 7 + intdiv($days - 186, 30);
        $jd = 1 + (($days - 186) % 30);
    }
    return fa_digits(sprintf('%04d/%02d/%02d', $jy, $jm, $jd));
}

function sms_car_label(array $r): string
{
    $car = trim(($r['brand'] ?? '') . ' ' . ($r['model'] ?? ''));
    if (!empty($r['plate_number']))
        $car .= ' (پلاک ' . $r['plate_number'] . ')';
    return fa_digits($car);
}

/** نوع یادآور از روی عنوان: بیمه ثالث، بیمه بدنه، معاینه فنی یا سرویس */
function reminder_kind(string $title): string
{
    if (mb_strpos($title, 'ثالث') !== false)
        return 'third_party';
    if (mb_strpos($title, 'بدنه') !== false || mb_strpos($title, 'بیمه') !== false)
        return 'body';
    if (mb_strpos($title, 'معاینه') !== false)
        return 'inspection';
    return 'service';
}

/**
 * پیامک سررسید یادآور.
 * $daysLeft: روز مانده تا تاریخ سررسید (یا null)، $kmLeft: کیلومتر مانده تخمینی (یا null)، $daysByUsage: روز تخمینی تا موعد کیلومتری
 */
function sms_text_reminder(array $r, ?int $daysLeft, ?int $kmLeft, ?float $daysByUsage): string
{
    $car = sms_car_label($r);
    $title = trim((string) ($r['title'] ?? '')) ?: 'سرویس دوره‌ای';
    $kind = reminder_kind($title);
    $date = !empty($r['target_date']) ? jalali_date((string) $r['target_date']) : null;

    if ($daysLeft !== null) {
        $when = $daysLeft < 0
            ? 'از ' . $date . ' گذشته است'
            : ($daysLeft === 0 ? 'امروز (' . $date . ') است' : fa_digits($daysLeft) . ' روز دیگر (' . $date . ') است');

        $body = match ($kind) {
            'third_party' => $daysLeft < 0
                ? "بیمه شخص ثالث {$car} منقضی شده است. رانندگی بدون بیمه ثالث جریمه دارد؛ لطفاً هرچه زودتر تمدید کنید."
                : "سررسید بیمه شخص ثالث {$car} {$when}. برای جلوگیری از جریمه و از دست رفتن تخفیف عدم خسارت، به‌موقع تمدید کنید.",
            'body' => $daysLeft < 0
                ? "بیمه بدنه {$car} منقضی شده است. برای ادامه پوشش، تمدید را به تعویق نیندازید."
                : "سررسید بیمه بدنه {$car} {$when}. پیش از پایان اعتبار تمدید کنید تا پوشش قطع نشود.",
            'inspection' => ($daysLeft < 0
                ? "اعتبار معاینه فنی {$car} تمام شده است. برای جلوگیری از جریمه، نوبت معاینه فنی بگیرید."
                : "اعتبار معاینه فنی {$car} {$when}. پیشنهاد می‌کنیم از همین حالا نوبت بگیرید.") . sms_inspection_link(),
            default => "موعد «{$title}» برای {$car} {$when}.",
        };
        return "مراقب خودرو:\n" . $body;
    }

    // یادآور کیلومتری بر اساس تخمین کارکرد
    if ($kmLeft !== null && $kmLeft <= 0)
        return "مراقب خودرو:\nبر اساس کارکرد ثبت‌شده، موعد «{$title}» برای {$car} فرا رسیده است. پس از انجام، سرویس را در سامانه ثبت کنید.";

    $eta = ($daysByUsage !== null && $daysByUsage > 0) ? ' (تقریباً ' . fa_digits(max(1, (int) round($daysByUsage))) . ' روز دیگر)' : '';
    return "مراقب خودرو:\nحدود " . fa_number((int) $kmLeft) . " کیلومتر{$eta} تا موعد «{$title}» برای {$car} باقی مانده است.";
}

function sms_text_otp(string $code): string
{
    // خط آخر با قالب WebOTP، تا مرورگر موبایل کد را خودکار پر کند
    return "کد ورود به مراقب خودرو: {$code}\nاین کد تا ۲ دقیقه معتبر است و آن را به هیچ‌کس ندهید.\n\n@carscare.ir #{$code}";
}

function sms_text_payment_submitted_user(): string
{
    return "مراقب خودرو:\nاطلاعات واریز شما دریافت شد. پس از تطبیق (معمولاً کمتر از یک ساعت) اشتراک فعال می‌شود و پیامک تأیید می‌گیرید.";
}

function sms_text_payment_submitted_admin(int $amount, string $planName, int $months, string $tracking): string
{
    return "مراقب خودرو | واریز جدید\nمبلغ: " . fa_number($amount) . " تومان\nپلن: {$planName} (" . fa_digits($months) . " ماهه)\nپیگیری: {$tracking}";
}

function sms_text_payment_approved(string $planName, int $months, ?string $expiresAt = null): string
{
    $until = $expiresAt ? ' تا ' . jalali_date($expiresAt) : '';
    return "مراقب خودرو:\nپرداخت شما تأیید شد. پلن «{$planName}» به مدت " . fa_digits($months) . " ماه{$until} فعال است. از همراهی شما سپاسگزاریم.";
}

function sms_text_payment_rejected(): string
{
    return "مراقب خودرو:\nواریز اعلام‌شده با حساب ما تطبیق داده نشد. لطفاً شماره پیگیری را بررسی کنید یا از بخش «اشتراک» با ما در تماس باشید.";
}

function sms_text_renewal(string $planName, string $expiresAt): string
{
    return "مراقب خودرو:\nاشتراک «{$planName}» شما در " . jalali_date($expiresAt) . " به پایان می‌رسد. برای ادامه یادآورها و پیامک‌ها، از بخش «اشتراک» تمدید کنید.";
}

/** پیامک کارواش: هوای ۷ روز آینده بدون بارندگی */
function sms_text_carwash(string $city, string $car): string
{
    $where = $city !== '' ? "هوای {$city}" : 'هوای شهر شما';
    $carPart = trim($car) !== '' ? ' ' . fa_digits(trim($car)) . ' شما' : ' خودروی شما';
    $openers = [
        "{$where} تا یک هفته آینده آفتابی و بدون باران پیش‌بینی شده؛ با خیال راحت{$carPart} را به کارواش ببرید، حمامش هدر نمی‌رود!",
        "خبر خوب: طبق پیش‌بینی، {$where} تا ۷ روز آینده بارانی نیست. وقت خوبی است تا{$carPart} را بشویید.",
        "{$where} تا یک هفته خشک و صاف است؛ زمان مناسبی برای کارواش و واکس{$carPart}.",
    ];
    return "مراقب خودرو:\n" . $openers[array_rand($openers)];
}

/** لینک کوتاه مراکز معاینه فنی نزدیک (در پیامک معاینه فنی اضافه می‌شود) */
function sms_inspection_link(): string
{
    $base = rtrim((string) config('app_url', 'https://carscare.ir'), '/');
    return "\nمراکز معاینه فنی نزدیک شما: {$base}/inspection-centers";
}
