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

function sms_setting(string $key, ?string $env = null): string {
    if ($env !== null) {
        $fromEnv = getenv($env);
        if (is_string($fromEnv) && $fromEnv !== '') return $fromEnv;
    }
    return (string)config('sms.' . $key, '');
}

function sms_enabled(): bool {
    return (bool)config('sms.enabled', false)
        && sms_setting('username', 'MELIPAYAMAK_USERNAME') !== ''
        && sms_setting('api_key', 'MELIPAYAMAK_API_KEY') !== ''
        && sms_setting('from', 'MELIPAYAMAK_FROM') !== '';
}

function normalize_ir_mobile(?string $phone): ?string {
    if ($phone === null) return null;
    $digits = strtr($phone, ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9']);
    $digits = preg_replace('/\D+/', '', $digits) ?? '';
    if (str_starts_with($digits, '0098')) $digits = substr($digits, 4);
    if (str_starts_with($digits, '98') && strlen($digits) === 12) $digits = substr($digits, 2);
    if (strlen($digits) === 10 && $digits[0] === '9') $digits = '0' . $digits;
    return preg_match('/^09\d{9}$/', $digits) ? $digits : null;
}

/** Sends an SMS right now. Returns true on success. Never throws; failures are logged without secrets. */
function sms_send(string $to, string $text, string $purpose = 'general'): bool {
    $mobile = normalize_ir_mobile($to);
    if (!$mobile || !sms_enabled()) { sms_log($to, $purpose, false, 'disabled_or_invalid'); return false; }
    $url = rtrim((string)config('sms.base_url', 'https://rest.payamak-panel.com'), '/') . (string)config('sms.send_path', '/api/SendSMS/SendSMS');
    $payload = json_encode([
        'username' => sms_setting('username', 'MELIPAYAMAK_USERNAME'),
        'password' => sms_setting('api_key', 'MELIPAYAMAK_API_KEY'),
        'to' => $mobile,
        'from' => sms_setting('from', 'MELIPAYAMAK_FROM'),
        'text' => $text,
        'isFlash' => false,
    ], JSON_UNESCAPED_UNICODE);
    $ok = false; $status = 'error';
    try {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 10, CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_HTTPHEADER => ['Content-Type: application/json; charset=utf-8'],
        ]);
        $body = curl_exec($ch);
        $http = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $res = is_string($body) ? json_decode($body, true) : null;
        $ret = is_array($res) ? (int)($res['RetStatus'] ?? 0) : 0;
        $ok = $http === 200 && $ret === 1;
        $status = 'http_' . $http . '_ret_' . $ret;
    } catch (Throwable $e) {
        $status = 'exception';
    }
    sms_log($mobile, $purpose, $ok, $status);
    return $ok;
}

function sms_log(string $to, string $purpose, bool $ok, string $status): void {
    try {
        $masked = strlen($to) >= 7 ? substr($to, 0, 4) . '***' . substr($to, -4) : '***';
        db()->prepare('INSERT INTO sms_log (id, recipient_masked, purpose, success, provider_status) VALUES (?,?,?,?,?)')
            ->execute([uuid(), $masked, mb_substr($purpose, 0, 40), $ok ? 1 : 0, mb_substr($status, 0, 60)]);
    } catch (Throwable $e) { error_log('sms_log failed'); }
}

function sms_admin_phones(): array {
    $raw = getenv('CARSCARE_ADMIN_PHONES') ?: (string)config('sms.admin_phones', '');
    return array_values(array_filter(array_map('normalize_ir_mobile', array_map('trim', explode(',', $raw)))));
}
