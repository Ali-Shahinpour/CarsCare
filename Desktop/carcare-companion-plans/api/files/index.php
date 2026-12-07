<?php
declare(strict_types=1);

/**
 * GET /api/files/{filename}   (و نام قدیمی /api/uploads/{filename})
 * ارسال امن تصاویر کاربر: آواتار خود کاربر یا پیوست یادآورهای خودش (بیمه‌نامه، معاینه فنی و ...).
 */
$user = require_user();
ensure_app_schema();

if ($method !== 'GET' && $method !== 'HEAD')
    error_response('روش درخواست نامعتبر است.', 405, 'method_not_allowed');

$name = basename((string) ($segments[1] ?? ''));
if ($name === '' || !preg_match('/^[A-Za-z0-9_\-]+\.(jpg|jpeg|png|webp|pdf)$/', $name))
    error_response('فایل پیدا نشد.', 404, 'not_found');

$allowed = false;
if (str_starts_with($name, 'avatar_')) {
    $stmt = db()->prepare('SELECT 1 FROM profiles WHERE id = ? AND avatar_path = ? LIMIT 1');
    $stmt->execute([$user['id'], $name]);
    $allowed = (bool) $stmt->fetchColumn() || ($user['role'] ?? '') === 'admin';
} elseif (str_starts_with($name, 'doc_') && column_exists('maintenance_reminders', 'attachment_path')) {
    $stmt = db()->prepare('SELECT 1 FROM maintenance_reminders WHERE user_id = ? AND attachment_path = ? LIMIT 1');
    $stmt->execute([$user['id'], $name]);
    $allowed = (bool) $stmt->fetchColumn();
}

$path = uploads_dir() . $name;
if (!$allowed || !is_file($path))
    error_response('فایل پیدا نشد.', 404, 'not_found');

$mime = (new finfo(FILEINFO_MIME_TYPE))->file($path) ?: 'application/octet-stream';
if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'], true))
    error_response('فایل پیدا نشد.', 404, 'not_found');

header_remove('Cache-Control');
header('Content-Type: ' . $mime);
header('Content-Length: ' . filesize($path));
header('Cache-Control: private, max-age=86400');
header('Content-Disposition: inline; filename="' . $name . '"');
header("Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
if ($method === 'HEAD')
    exit;
readfile($path);
exit;
