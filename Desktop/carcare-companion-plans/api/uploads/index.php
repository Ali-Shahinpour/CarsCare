<?php
require_once __DIR__ . '/../lib/bootstrap.php';

$user = require_auth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
        json_error('فایلی ارسال نشده یا خطا در آپلود رخ داده است.', 400);
    }

    $file = $_FILES['file'];
    $allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    if (!in_array($mimeType, $allowedTypes)) {
        json_error('فرمت فایل مجاز نیست. فقط تصاویر (JPG, PNG, WebP) و PDF پذیرفته می‌شود.', 400);
    }

    // حداکثر حجم ۵ مگابایت
    if ($file['size'] > 5 * 1024 * 1024) {
        json_error('حجم فایل نباید بیشتر از ۵ مگابایت باشد.', 400);
    }

    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = 'doc_' . $user['id'] . '_' . time() . '_' . bin2hex(random_bytes(4)) . '.' . $ext;

    $uploadDir = __DIR__ . '/../uploads/storage/';
    if (!is_dir($uploadDir)) {
        mkdir($uploadDir, 0755, true);
    }

    $destination = $uploadDir . $filename;
    if (move_uploaded_file($file['tmp_name'], $destination)) {
        $fileUrl = '/api/uploads/storage/' . $filename;
        json_response(['success' => true, 'url' => $fileUrl]);
    } else {
        json_error('ذخیره‌سازی فایل با خطا مواجه شد.', 500);
    }
}
json_error('روش درخواست نامعتبر است.', 405);
