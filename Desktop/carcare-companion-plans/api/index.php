<?php
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

$segments = path_segments();
$method = request_method();
$resource = $segments[0] ?? '';
$id = $segments[1] ?? null;

switch ($resource) {
    case 'auth':
        require __DIR__ . '/auth/index.php';
        break;
    case 'profile':
        require __DIR__ . '/users/profile.php';
        break;
    case 'vehicles':
        require __DIR__ . '/vehicles/index.php';
        break;
    case 'services':
    case 'maintenance':
        require __DIR__ . '/services/index.php';
        break;
    case 'reminders':
        require __DIR__ . '/reminders/index.php';
        break;
    case 'files':
    case 'uploads':
        // تصاویر آواتار و مدارک (بیمه‌نامه/معاینه فنی) فقط از طریق PHP و با بررسی مالکیت ارسال می‌شوند
        require __DIR__ . '/files/index.php';
        break;
    case 'shop':
        require __DIR__ . '/shop/index.php';
        break;
    case 'seller':
        require __DIR__ . '/seller/index.php';
        break;
    case 'places':
        require __DIR__ . '/places/index.php';
        break;
    case 'billing':
        require __DIR__ . '/billing/index.php';
        break;
    case 'admin':
        require __DIR__ . '/admin/index.php';
        break;
    case 'health':
        json_response(['success' => true, 'data' => ['status' => 'ok']]);
        break;
    default:
        error_response('مسیر API پیدا نشد.', 404, 'not_found');
}
