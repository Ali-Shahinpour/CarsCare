<?php
declare(strict_types=1);

$rawMethod = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (strtoupper($rawMethod) === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$user = require_user();
$method = strtoupper(
    $_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']
    ?? $_POST['_method']
    ?? (function_exists('request_method') ? request_method() : $rawMethod)
);

ensure_app_schema();
$uploadDir = uploads_dir();

// GET: دریافت مشخصات کاربر
if ($method === 'GET') {
    $stmt = db()->prepare('SELECT id, email, full_name, phone, role, avatar_path, city, area, lat, lng, marketing_sms, created_at, updated_at FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$user['id']]);
    $row = $stmt->fetch();

    if (!$row) {
        error_response('پروفایل یافت نشد.', 404, 'not_found');
    }
    json_response(['success' => true, 'data' => $row]);
}

// PATCH / PUT: ویرایش اطلاعات فردی
if ($method === 'PATCH' || $method === 'PUT') {
    $data = input();
    $fullName = clean_string($data['full_name'] ?? null, 120);
    $phone = clean_string($data['phone'] ?? null, 30);

    if ($fullName !== null && mb_strlen($fullName) < 3) {
        error_response('نام باید حداقل ۳ حرف باشد.', 422, 'validation_error');
    }

    if ($phone !== null && $phone !== '') {
        $normalizedPhone = normalize_ir_mobile($phone);
        if ($normalizedPhone === null) {
            error_response('شماره موبایل معتبر نیست.', 422, 'validation_error');
        }
        $phone = $normalizedPhone;
    } else {
        $phone = null;
    }

    db()->prepare('UPDATE profiles SET full_name = ?, phone = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?')
        ->execute([$fullName, $phone, $user['id']]);
    save_profile_location($user['id'], $data, false);
    if (array_key_exists('marketing_sms', $data))
        db()->prepare('UPDATE profiles SET marketing_sms = ? WHERE id = ?')->execute([$data['marketing_sms'] ? 1 : 0, $user['id']]);

    $stmt = db()->prepare('SELECT id, email, full_name, phone, role, avatar_path, city, area, lat, lng, marketing_sms, created_at, updated_at FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$user['id']]);
    json_response(['success' => true, 'data' => $stmt->fetch()]);
}

// POST: آپلود آواتار
if ($method === 'POST') {
    if (!isset($_FILES['avatar'])) {
        error_response('فایل تصویر معتبری ارسال نشده است.', 400, 'upload_error');
    }
    if ($_FILES['avatar']['error'] !== UPLOAD_ERR_OK) {
        error_response(upload_error_message((int) $_FILES['avatar']['error']), 400, 'upload_error');
    }

    $file = $_FILES['avatar'];

    if ($file['size'] > 2 * 1024 * 1024) {
        error_response('حجم تصویر نباید بیشتر از ۲ مگابایت باشد.', 422, 'file_too_large');
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mimeType = $finfo->file($file['tmp_name']);
    $allowedMimes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    if (!array_key_exists($mimeType, $allowedMimes)) {
        error_response('فرمت فایل نامعتبر است. فقط JPG، PNG و WEBP مجاز هستند.', 422, 'invalid_file_type');
    }

    $ext = $allowedMimes[$mimeType];
    $fileName = 'avatar_' . $user['id'] . '_' . bin2hex(random_bytes(6)) . '.' . $ext;
    $targetPath = $uploadDir . $fileName;

    // حذف عکس قدیمی (با basename تا رکوردهای قبلی هم پاک شوند)
    $stmt = db()->prepare('SELECT avatar_path FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$user['id']]);
    $old = $stmt->fetch();
    if (!empty($old['avatar_path'])) {
        $oldFile = $uploadDir . basename($old['avatar_path']);
        if (file_exists($oldFile)) {
            @unlink($oldFile);
        }
    }

    if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
        error_response('خطا در ذخیره‌سازی فایل.', 500, 'storage_error');
    }

    // ذخیره فقط نام فایل در دیتابیس (جلوگیری از /uploads/uploads/)
    db()->prepare('UPDATE profiles SET avatar_path = ?, updated_at = UTC_TIMESTAMP() WHERE id = ?')
        ->execute([$fileName, $user['id']]);

    $stmt = db()->prepare('SELECT id, email, full_name, phone, role, avatar_path, city, area, lat, lng, marketing_sms, created_at, updated_at FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$user['id']]);
    json_response(['success' => true, 'data' => $stmt->fetch()]);
}

// DELETE: حذف آواتار
if ($method === 'DELETE') {
    $stmt = db()->prepare('SELECT avatar_path FROM profiles WHERE id = ? LIMIT 1');
    $stmt->execute([$user['id']]);
    $old = $stmt->fetch();

    if (!empty($old['avatar_path'])) {
        $oldFile = $uploadDir . basename($old['avatar_path']);
        if (file_exists($oldFile)) {
            @unlink($oldFile);
        }
    }

    db()->prepare('UPDATE profiles SET avatar_path = NULL, updated_at = UTC_TIMESTAMP() WHERE id = ?')
        ->execute([$user['id']]);

    json_response(['success' => true, 'data' => null, 'message' => 'تصویر پروفایل حذف شد.']);
}

error_response("عملیات پروفایل پیدا نشد. متد: {$method}", 405, 'not_found');
