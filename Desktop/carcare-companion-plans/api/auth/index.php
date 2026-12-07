<?php
declare(strict_types=1);

require_once __DIR__ . '/../lib/mail.php';

$action = $segments[1] ?? '';
$data = input();

if ($method === 'POST' && $action === 'register') {
    $email = normalize_email((string) ($data['email'] ?? ''));
    $password = (string) ($data['password'] ?? '');
    $fullName = clean_string($data['full_name'] ?? null, 120);
    $phone = clean_string($data['phone'] ?? null, 30);

    if (!valid_email($email))
        error_response('قالب ایمیل وارد شده صحیح نیست.');
    if (mb_strlen($password) < 6)
        error_response('رمز عبور باید حداقل ۶ کاراکتر باشد.');
    if ($fullName !== null && mb_strlen($fullName) < 3)
        error_response('نام و نام خانوادگی را وارد کنید.');

    // Optional paid-plan intent chosen on the landing page. Price is computed on the server.
    $intentPlan = isset($data['plan_id']) && $data['plan_id'] !== '' && $data['plan_id'] !== 'free' ? (string) $data['plan_id'] : null;
    $intentMonths = $intentPlan !== null ? filter_var($data['months'] ?? null, FILTER_VALIDATE_INT) : null;
    if ($intentPlan !== null && (!is_paid_plan($intentPlan) || $intentMonths === false || !in_array((int) $intentMonths, BILLING_ALLOWED_MONTHS, true))) {
        error_response('پلن یا مدت انتخاب‌شده معتبر نیست.', 422, 'invalid_plan');
    }

    if ($phone !== null) {
        $normalized = normalize_ir_mobile($phone);
        if ($normalized === null)
            error_response('شماره موبایل معتبر نیست.');
        $phone = $normalized;
    }

    $pdo = db();
    $stmt = $pdo->prepare('SELECT id FROM users WHERE email=? LIMIT 1');
    $stmt->execute([$email]);
    if ($stmt->fetch())
        error_response('این ایمیل قبلاً ثبت‌نام شده است.', 409, 'email_exists');

    $userId = uuid();
    $hash = password_hash($password, PASSWORD_ARGON2ID);
    ensure_app_schema(); // ALTER باید بیرون از تراکنش اجرا شود
    $pdo->beginTransaction();
    try {
        $pdo->prepare('INSERT INTO users (id,email,password_hash,email_verified_at) VALUES (?,?,?,?)')
            ->execute([$userId, $email, $hash, config('require_email_verification') ? null : gmdate('Y-m-d H:i:s')]);
        $pdo->prepare('INSERT INTO profiles (id,email,full_name,phone) VALUES (?,?,?,?)')
            ->execute([$userId, $email, $fullName, $phone]);
        // شهر و محل حدودی سکونت (برای اعلان هواشناسی و مراکز معاینه فنی نزدیک)
        save_profile_location($userId, $data, false);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log($e->getMessage());
        error_response('ثبت‌نام انجام نشد. دوباره تلاش کنید.', 500, 'server_error');
    }

    $orderId = null;
    if ($intentPlan !== null) {
        $order = create_payment_order($userId, $intentPlan, (int) $intentMonths);
        $orderId = $order['id'];
    }

    if (config('require_email_verification')) {
        json_response(['success' => true, 'data' => ['requires_verification' => true, 'order_id' => $orderId]], 201);
    }

    create_session($userId);
    $user = current_user();
    json_response(['success' => true, 'data' => ['user' => public_user($user), 'order_id' => $orderId]], 201);
}

if ($method === 'POST' && $action === 'login') {
    $email = normalize_email((string) ($data['email'] ?? ''));
    $password = (string) ($data['password'] ?? '');

    if (!valid_email($email) || $password === '')
        error_response('ایمیل و رمز عبور را وارد کنید.');

    $stmt = db()->prepare('SELECT * FROM users WHERE email=? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password_hash'])) {
        error_response('ایمیل یا رمز عبور نادرست است.', 401, 'invalid_credentials');
    }

    if (config('require_email_verification') && empty($user['email_verified_at'])) {
        error_response('ایمیل شما هنوز تأیید نشده است.', 403, 'email_not_verified');
    }

    if (password_needs_rehash($user['password_hash'], PASSWORD_ARGON2ID)) {
        db()->prepare('UPDATE users SET password_hash=? WHERE id=?')->execute([password_hash($password, PASSWORD_ARGON2ID), $user['id']]);
    }

    create_session($user['id']);
    $fresh = current_user();
    json_response(['success' => true, 'data' => ['user' => public_user($fresh)]]);
}

if ($method === 'POST' && $action === 'logout') {
    logout_current_session();
    json_response(['success' => true, 'data' => null]);
}

if ($method === 'GET' && $action === 'me') {
    $user = require_user();
    json_response(['success' => true, 'data' => ['user' => public_user($user)]]);
}

if ($method === 'POST' && $action === 'change-password') {
    $user = require_user();
    $password = (string) ($data['password'] ?? '');
    if (mb_strlen($password) < 6)
        error_response('رمز عبور باید حداقل ۶ کاراکتر باشد.');

    db()->prepare('UPDATE users SET password_hash=?,updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([password_hash($password, PASSWORD_ARGON2ID), $user['id']]);
    db()->prepare('DELETE FROM sessions WHERE user_id=?')->execute([$user['id']]);
    create_session($user['id']);

    json_response(['success' => true, 'data' => null]);
}

if ($method === 'POST' && $action === 'forgot-password') {
    $email = normalize_email((string) ($data['email'] ?? ''));
    if (!valid_email($email))
        error_response('قالب ایمیل وارد شده صحیح نیست.');

    $stmt = db()->prepare('SELECT id FROM users WHERE email=? LIMIT 1');
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if ($user) {
        $raw = bin2hex(random_bytes(32));
        $hash = hash('sha256', $raw);
        $expires = time() + (int) config('reset_ttl', 1800);

        db()->prepare('DELETE FROM password_reset_tokens WHERE user_id=?')->execute([$user['id']]);
        db()->prepare('INSERT INTO password_reset_tokens (id,user_id,token_hash,expires_at) VALUES (?,?,?,FROM_UNIXTIME(?))')
            ->execute([uuid(), $user['id'], $hash, $expires]);

        $baseUrl = rtrim((string) config('app_url', 'https://carscare.ir'), '/');
        $link = $baseUrl . '/reset-password?token=' . urlencode($raw);

        $subject = 'بازیابی رمز عبور سامانه مراقبت خودرو';
        $htmlBody = '
            <div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:8px;background-color:#ffffff;color:#334155;line-height:1.8;">
                <h2 style="color:#1e293b;margin-top:0;">درخواست بازیابی رمز عبور</h2>
                <p>کاربر گرامی، درخواست بازیابی رمز عبور برای حساب کاربری شما ثبت شده است.</p>
                <p>برای تعیین رمز عبور جدید، لطفاً روی دکمه زیر کلیک نمایید:</p>
                <div style="text-align:center;margin:30px 0;">
                    <a href="' . htmlspecialchars($link, ENT_QUOTES, 'UTF-8') . '" style="background-color:#2563eb;color:#ffffff;padding:12px 28px;text-decoration:none;border-radius:6px;font-weight:bold;display:inline-block;">تغییر رمز عبور</a>
                </div>
                <p style="font-size:13px;color:#64748b;">این لینک حداکثر تا ۳۰ دقیقه معتبر است.</p>
                <p style="font-size:12px;color:#94a3b8;border-top:1px solid #f1f5f9;padding-top:12px;">اگر شما این درخواست را نداده‌اید، نیازی به انجام کاری نیست و این ایمیل را نادیده بگیرید.</p>
            </div>
        ';
        $plainBody = "برای تعیین رمز عبور جدید روی لینک زیر کلیک کنید:\n\n{$link}\n\nاین لینک تا ۳۰ دقیقه معتبر است.";

        mail_send($email, $subject, $htmlBody, $plainBody);
    }

    // Always return success to prevent account enumeration
    json_response(['success' => true, 'data' => ['sent' => true]]);
}

if ($method === 'POST' && $action === 'reset-password') {
    $token = (string) ($data['token'] ?? '');
    $password = (string) ($data['password'] ?? '');

    if (strlen($token) < 40 || mb_strlen($password) < 6) {
        error_response('اطلاعات بازیابی معتبر نیست.');
    }

    $stmt = db()->prepare('SELECT user_id FROM password_reset_tokens WHERE token_hash=? AND expires_at>UTC_TIMESTAMP() LIMIT 1');
    $stmt->execute([hash('sha256', $token)]);
    $reset = $stmt->fetch();

    if (!$reset) {
        error_response('این لینک منقضی یا نامعتبر است.', 400, 'invalid_reset_token');
    }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $pdo->prepare('UPDATE users SET password_hash=?,updated_at=UTC_TIMESTAMP() WHERE id=?')
            ->execute([password_hash($password, PASSWORD_ARGON2ID), $reset['user_id']]);
        $pdo->prepare('DELETE FROM password_reset_tokens WHERE user_id=?')->execute([$reset['user_id']]);
        $pdo->prepare('DELETE FROM sessions WHERE user_id=?')->execute([$reset['user_id']]);
        $pdo->commit();
    } catch (Throwable $e) {
        $pdo->rollBack();
        error_log($e->getMessage());
        error_response('خطا در تغییر رمز عبور.', 500, 'server_error');
    }

    create_session($reset['user_id']);
    json_response(['success' => true, 'data' => null]);
}

// ---- SMS one-time-code login (only when SMS is configured) ----
if ($method === 'GET' && $action === 'otp-available') {
    json_response(['success' => true, 'data' => ['enabled' => sms_enabled()]]);
}

if ($method === 'POST' && $action === 'otp-request') {
    if (!sms_enabled())
        error_response('ورود با پیامک فعال نیست.', 503, 'sms_disabled');

    $mobile = normalize_ir_mobile((string) ($data['phone'] ?? ''));
    if (!$mobile)
        error_response('شماره موبایل معتبر نیست.');

    $pdo = db();
    $recent = $pdo->prepare('SELECT COUNT(*) FROM otp_codes WHERE phone=? AND created_at > (UTC_TIMESTAMP() - INTERVAL 60 SECOND)');
    $recent->execute([$mobile]);
    if ((int) $recent->fetchColumn() > 0)
        error_response('برای درخواست کد جدید ۶۰ ثانیه صبر کنید.', 429, 'rate_limited');

    $hourly = $pdo->prepare('SELECT COUNT(*) FROM otp_codes WHERE phone=? AND created_at > (UTC_TIMESTAMP() - INTERVAL 1 HOUR)');
    $hourly->execute([$mobile]);
    if ((int) $hourly->fetchColumn() >= 5)
        error_response('تعداد درخواست‌ها زیاد است. یک ساعت دیگر تلاش کنید.', 429, 'rate_limited');

    $users = $pdo->prepare('SELECT id FROM profiles WHERE phone=? LIMIT 2');
    $users->execute([$mobile]);
    $matches = $users->fetchAll();

    // Same response whether or not the number exists, to avoid account enumeration.
    if (count($matches) === 1) {
        $code = (string) random_int(100000, 999999);
        $pdo->prepare('DELETE FROM otp_codes WHERE phone=? AND consumed_at IS NULL')->execute([$mobile]);
        $pdo->prepare('INSERT INTO otp_codes (id,phone,user_id,code_hash,expires_at) VALUES (?,?,?,?,UTC_TIMESTAMP() + INTERVAL 2 MINUTE)')
            ->execute([uuid(), $mobile, $matches[0]['id'], password_hash($code, PASSWORD_DEFAULT)]);
        sms_send($mobile, sms_text_otp($code), 'otp_login');
    } else {
        $pdo->prepare('INSERT INTO otp_codes (id,phone,user_id,code_hash,expires_at,consumed_at) VALUES (?,?,NULL,?,UTC_TIMESTAMP(),UTC_TIMESTAMP())')
            ->execute([uuid(), $mobile, '-']);
    }

    json_response(['success' => true, 'data' => ['sent' => true]]);
}

if ($method === 'POST' && $action === 'otp-verify') {
    $mobile = normalize_ir_mobile((string) ($data['phone'] ?? ''));
    $rawCode = (string) ($data['code'] ?? '');
    $code = preg_replace('/\D+/', '', strtr($rawCode, ['۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9'])) ?? '';

    if (!$mobile || strlen($code) !== 6)
        error_response('کد واردشده معتبر نیست.');

    $pdo = db();
    $stmt = $pdo->prepare('SELECT * FROM otp_codes WHERE phone=? AND consumed_at IS NULL AND expires_at>UTC_TIMESTAMP() AND user_id IS NOT NULL ORDER BY created_at DESC LIMIT 1');
    $stmt->execute([$mobile]);
    $otp = $stmt->fetch();

    if (!$otp)
        error_response('کد منقضی شده است. دوباره درخواست دهید.', 400, 'otp_expired');
    if ((int) $otp['attempts'] >= 5)
        error_response('تعداد تلاش‌ها زیاد است. کد جدید بگیرید.', 429, 'otp_locked');

    if (!password_verify($code, $otp['code_hash'])) {
        $pdo->prepare('UPDATE otp_codes SET attempts=attempts+1 WHERE id=?')->execute([$otp['id']]);
        error_response('کد واردشده نادرست است.', 401, 'otp_invalid');
    }

    $pdo->prepare('UPDATE otp_codes SET consumed_at=UTC_TIMESTAMP() WHERE id=?')->execute([$otp['id']]);
    create_session($otp['user_id']);
    json_response(['success' => true, 'data' => ['user' => public_user(current_user())]]);
}

error_response('عملیات احراز هویت پیدا نشد.', 404, 'not_found');

function public_user(?array $user): array
{
    if (!$user)
        return [];
    return [
        'id' => $user['id'],
        'email' => $user['email'],
        'full_name' => $user['full_name'] ?? null,
        'phone' => $user['phone'] ?? null,
        'role' => $user['role'] ?? 'user',
        'created_at' => $user['created_at'] ?? null,
    ];
}
