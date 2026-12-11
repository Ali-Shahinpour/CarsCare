<?php
declare(strict_types=1);

/*
 * فروشگاه عمومی (بدون نیاز به ورود)
 *   GET /api/shop?q=&category=&city=   فروشگاه‌ها و محصولات فعال
 *   GET /api/shop/image/{name}         تصویر محصول
 */
ensure_shop_schema();
$sub = $segments[1] ?? '';

if ($method === 'GET' && $sub === 'image') {
    $name = basename((string) ($segments[2] ?? ''));
    if (!preg_match('/^prod_[a-f0-9]{24}\.(jpg|png|webp)$/', $name))
        error_response('تصویر پیدا نشد.', 404, 'not_found');
    $path = uploads_dir() . $name;
    $stmt = db()->prepare('SELECT 1 FROM seller_products WHERE image_path=? AND is_active=1 LIMIT 1');
    $stmt->execute([$name]);
    if (!$stmt->fetchColumn() || !is_file($path))
        error_response('تصویر پیدا نشد.', 404, 'not_found');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path) ?: 'application/octet-stream';
    if (!in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true))
        error_response('تصویر پیدا نشد.', 404, 'not_found');
    header_remove('Cache-Control');
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . filesize($path));
    header('Cache-Control: public, max-age=604800');
    readfile($path);
    exit;
}

if ($method !== 'GET' || $sub !== '')
    error_response('مسیر پیدا نشد.', 404, 'not_found');

$q = clean_string($_GET['q'] ?? null, 60);
$category = isset($_GET['category']) && array_key_exists((string) $_GET['category'], SHOP_CATEGORIES) ? (string) $_GET['category'] : null;
$city = clean_string($_GET['city'] ?? null, 60);

// فروشگاه‌ها
$where = ['s.is_active=1'];
$args = [];
if ($category) {
    $where[] = 's.category=?';
    $args[] = $category;
}
if ($city) {
    $where[] = 's.city=?';
    $args[] = $city;
}
if ($q) {
    $where[] = '(s.shop_name LIKE ? OR s.description LIKE ?)';
    $args[] = "%{$q}%";
    $args[] = "%{$q}%";
}
$stmt = db()->prepare('SELECT s.*, (SELECT COUNT(*) FROM seller_products p WHERE p.user_id=s.user_id AND p.is_active=1) AS product_count
    FROM seller_shops s WHERE ' . implode(' AND ', $where) . ' ORDER BY s.updated_at DESC LIMIT 100');
$stmt->execute($args);
$shops = array_map('shop_public_row', $stmt->fetchAll());

// محصولات
$where = ['p.is_active=1', 's.is_active=1'];
$args = [];
if ($category) {
    $where[] = 'p.category=?';
    $args[] = $category;
}
if ($city) {
    $where[] = 's.city=?';
    $args[] = $city;
}
if ($q) {
    $where[] = '(p.title LIKE ? OR s.shop_name LIKE ?)';
    $args[] = "%{$q}%";
    $args[] = "%{$q}%";
}
$stmt = db()->prepare('SELECT p.*, s.shop_name, s.city FROM seller_products p JOIN seller_shops s ON s.user_id=p.user_id
    WHERE ' . implode(' AND ', $where) . ' ORDER BY p.created_at DESC LIMIT 200');
$stmt->execute($args);
$products = array_map('product_public_row', $stmt->fetchAll());

header_remove('Cache-Control');
header('Cache-Control: public, max-age=60');
json_response(['success' => true, 'data' => [
    'shops' => $shops,
    'products' => $products,
    'categories' => SHOP_CATEGORIES,
]]);
