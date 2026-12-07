<?php
declare(strict_types=1);

/*
 * Immediate SMS through Melipayamak's official REST web service
 * (reference: https://docs.payamak-panel.com — base https://rest.payamak-panel.com,
 * JSON POST with username + password(=API key), success when RetStatus = 1).
 *
 * The scheduled-send endpoint previously shared is NOT used. No credential is stored in code:
 * values are read from environment variables or the server-only api/config/config.php.
 */

function sms_setting(string $key, ?string $env = null): string
{
    if ($env !== null) {
        $fromEnv = getenv($env);
        if (is_string($fromEnv) && $fromEnv !== '')
            return $fromEnv;
    }
    return (string) config('sms.' . $key, '');
}

function sms_enabled(): bool
{
    return (bool) config('sms.enabled', false)
        && sms_setting('username', 'MELIPAYAMAK_USERNAME') !== ''
        && sms_setting('api_key', 'MELIPAYAMAK_API_KEY') !== ''
        && sms_setting('from', 'MELIPAYAMAK_FROM') !== '';
}

function normalize_ir_mobile(?string $phone): ?string
{
    if ($phone === null)
        return null;
    $digits = strtr($phone, ['۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9']);
    $digits = preg_replace('/\D+/', '', $digits) ?? '';
    if (str_starts_with($digits, '0098'))
        $digits = substr($digits, 4);
    if (str_starts_with($digits, '98') && strlen($digits) === 12)
        $digits = substr($digits, 2);
    if (strlen($digits) === 10 && $digits[0] === '9')
        $digits = '0' . $digits;
    return preg_match('/^09\d{9}$/', $digits) ? $digits : null;
}

/** Sends an SMS right now. Returns true on success. Never throws; failures are logged without secrets. */
function sms_send(string $to, string $text, string $purpose = 'general'): bool
{
    if (!sms_enabled()) {
        sms_log($to, $purpose, false, 'disabled_or_invalid');
        return false;
    }

    $mobile = normalize_ir_mobile($to);
    if (!$mobile) {
        sms_log($to, $purpose, false, 'invalid_mobile');
        return false;
    }

    // جایگزینی کلمات «کارکر» با «مراقب خودرو»
    $text = str_replace('کارکر', 'مراقب خودرو', $text);

    // عبارت «لغو11» (الزام خطوط تبلیغاتی). با 'cancel_suffix' => '' در config غیرفعال می‌شود.
    $text = trim($text);
    $cancelSign = (string) config('sms.cancel_suffix', 'لغو11');
    if ($cancelSign !== '' && !str_contains($text, $cancelSign)) {
        // در پیامک کد ورود، خط WebOTP باید آخرین خط بماند تا موبایل کد را خودکار پر کند
        if (preg_match('/\n(@[^\s]+ #\d+)$/u', $text, $m)) {
            $text = substr($text, 0, -strlen($m[0])) . "\n" . $cancelSign . "\n" . $m[1];
        } else {
            $text .= "\n" . $cancelSign;
        }
    }

    $base = rtrim((string) config('sms.base_url'), '/');
    $path = '/' . ltrim((string) config('sms.send_path'), '/');
    $url = $base . $path;

    $payload = [
        'username' => sms_setting('username', 'MELIPAYAMAK_USERNAME'),
        'password' => sms_setting('api_key', 'MELIPAYAMAK_API_KEY'),
        'to' => $mobile,
        'from' => sms_setting('from', 'MELIPAYAMAK_FROM'),
        'text' => $text,
        'isFlash' => false,
    ];

    $jsonBody = json_encode($payload, JSON_UNESCAPED_UNICODE);

    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, "POST");
    curl_setopt($ch, CURLOPT_POSTFIELDS, $jsonBody);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);
    curl_setopt($ch, CURLOPT_CONNECTTIMEOUT, 10);
    curl_setopt($ch, CURLOPT_TIMEOUT, 15);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json; charset=utf-8',
        'Content-Length: ' . strlen($jsonBody),
    ]);

    $resp = curl_exec($ch);
    $errno = curl_errno($ch);
    $error = curl_error($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($errno !== 0) {
        sms_log($mobile, $purpose, false, "curl_err_{$errno}");
        return false;
    }

    $body = json_decode((string) $resp, true);
    // در خروجی ملی پیامک مقدار RetStatus عدد 1 یعنی ارسال موفق
    $retStatus = $body['RetStatus'] ?? $body['retStatus'] ?? null;
    $ok = ($http === 200 && (int) $retStatus === 1);

    sms_log($mobile, $purpose, $ok, "http_{$http}_ret_{$retStatus}");
    return $ok;
}

function sms_log(string $to, string $purpose, bool $ok, string $status): void
{
    try {
        $masked = strlen($to) >= 7 ? substr($to, 0, 4) . '***' . substr($to, -4) : '***';
        db()->prepare('INSERT INTO sms_log (id, recipient_masked, purpose, success, provider_status) VALUES (?,?,?,?,?)')
            ->execute([uuid(), $masked, mb_substr($purpose, 0, 40), $ok ? 1 : 0, mb_substr($status, 0, 60)]);
    } catch (Throwable $e) {
        error_log('sms_log failed');
    }
}

function sms_admin_phones(): array
{
    $raw = getenv('CARSCARE_ADMIN_PHONES') ?: (string) config('sms.admin_phones', '');
    return array_values(array_filter(array_map('normalize_ir_mobile', array_map('trim', explode(',', $raw)))));
}
