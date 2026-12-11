<?php
declare(strict_types=1);

/*
 * پنل فروشنده (نیاز به ورود)
 *   GET    /api/seller                         فروشگاه و محصولات من
 *   PUT    /api/seller                         ساخت/ویرایش فروشگاه (فروشنده شدن)
 *   DELETE /api/seller                         حذف فروشگاه و محصولات
 *   POST   /api/seller/products                افزودن محصول
 *   PATCH  /api/seller/products/{id}           ویرایش محصول
 *   DELETE /api/seller/products/{id}           حذف محصول
 *   POST   /api/seller/products/{id}/image     تصویر محصول (multipart، فیلد file)
 */
$user = require_user();
ensure_shop_schema();
$uid = $user['id'];
$sub = $segments[1] ?? '';
$pid = $segments[2] ?? null;

function my_shop(string $uid): ?array
{
    $s = db()->prepare('SELECT * FROM seller_shops WHERE user_id=? LIMIT 1');
    $s->execute([$uid]);
    return $s->fetch() ?: null;
}
function my_products(string $uid): array
{
    $s = db()->prepare('SELECT * FROM seller_products WHERE user_id=? ORDER BY created_at DESC');
    $s->execute([$uid]);
    return array_map('product_public_row', $s->fetchAll());
}
function my_product(string $uid, string $id): ?array
{
    $s = db()->prepare('SELECT * FROM seller_products WHERE id=? AND user_id=? LIMIT 1');
    $s->execute([$id, $uid]);
    return $s->fetch() ?: null;
}
function seller_payload(string $uid): never
{
    $shop = my_shop($uid);
    json_response(['success' => true, 'data' => [
        'shop' => $shop ? shop_public_row($shop + ['product_count' => 0]) : null,
        'products' => $shop ? my_products($uid) : [],
        'categories' => SHOP_CATEGORIES,
    ]]);
}
function remove_product_image(?string $name): void
{
    if ($name) {
        $f = uploads_dir() . basename($name);
        if (is_file($f))
            @unlink($f);
    }
}

// ---------- فروشگاه ----------
if ($sub === '') {
    if ($method === 'GET')
        seller_payload($uid);

    if ($method === 'PUT' || $method === 'POST') {
        $d = input();
        $name = clean_string($d['shop_name'] ?? null, 120);
        if ($name === null || mb_strlen($name) < 2)
            error_response('نام فروشگاه را وارد کنید.', 422, 'validation_error');
        $website = clean_url($d['website_url'] ?? null, 'لینک سایت یا پیج');
        $instagram = clean_instagram($d['instagram'] ?? null);
        $phone = clean_string($d['phone'] ?? null, 20);
        if ($phone !== null && !preg_match('/^[0-9۰-۹+\-\s]{5,20}$/u', $phone))
            error_response('شماره تماس معتبر نیست.', 422, 'validation_error');
        $values = [
            $name,
            clean_category($d['category'] ?? null),
            clean_string($d['description'] ?? null, 400),
            $website,
            $instagram,
            $phone,
            clean_string($d['city'] ?? null, 60),
        ];
        if (my_shop($uid)) {
            db()->prepare('UPDATE seller_shops SET shop_name=?, category=?, description=?, website_url=?, instagram=?, phone=?, city=?, updated_at=UTC_TIMESTAMP() WHERE user_id=?')
                ->execute([...$values, $uid]);
        } else {
            db()->prepare('INSERT INTO seller_shops (shop_name, category, description, website_url, instagram, phone, city, user_id, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,1,UTC_TIMESTAMP(),UTC_TIMESTAMP())')
                ->execute([...$values, $uid]);
        }
        seller_payload($uid);
    }

    if ($method === 'DELETE') {
        foreach (db()->query('SELECT image_path FROM seller_products WHERE user_id=' . db()->quote($uid))->fetchAll() as $r)
            remove_product_image($r['image_path']);
        db()->prepare('DELETE FROM seller_products WHERE user_id=?')->execute([$uid]);
        db()->prepare('DELETE FROM seller_shops WHERE user_id=?')->execute([$uid]);
        json_response(['success' => true, 'data' => null]);
    }
    error_response('روش درخواست نامعتبر است.', 405, 'method_not_allowed');
}

// ---------- محصولات ----------
if ($sub !== 'products')
    error_response('مسیر پیدا نشد.', 404, 'not_found');
if (!my_shop($uid))
    error_response('ابتدا اطلاعات فروشگاه خود را ثبت کنید.', 409, 'no_shop');

function product_input(array $d, bool $partial = false): array
{
    $out = [];
    if (!$partial || array_key_exists('title', $d)) {
        $t = clean_string($d['title'] ?? null, 150);
        if ($t === null || mb_strlen($t) < 2)
            error_response('نام محصول را وارد کنید.', 422, 'validation_error');
        $out['title'] = $t;
    }
    if (!$partial || array_key_exists('url', $d))
        $out['url'] = clean_url($d['url'] ?? null, 'لینک محصول', true);
    if (!$partial || array_key_exists('price', $d)) {
        $p = $d['price'] ?? null;
        $p = is_string($p) ? preg_replace('/[^\d]/', '', strtr($p, ['۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9'])) : $p;
        $out['price'] = ($p === null || $p === '') ? null : min((int) $p, 999999999999);
    }
    if (!$partial || array_key_exists('category', $d))
        $out['category'] = clean_category($d['category'] ?? null);
    return $out;
}

if ($pid === null) {
    if ($method === 'GET')
        json_response(['success' => true, 'data' => my_products($uid)]);
    if ($method === 'POST') {
        $c = db()->prepare('SELECT COUNT(*) FROM seller_products WHERE user_id=?');
        $c->execute([$uid]);
        if ((int) $c->fetchColumn() >= SHOP_MAX_PRODUCTS)
            error_response('حداکثر ' . SHOP_MAX_PRODUCTS . ' محصول می‌توانید ثبت کنید.', 422, 'limit_reached');
        $p = product_input(input());
        $id = uuid();
        db()->prepare('INSERT INTO seller_products (id, user_id, title, url, price, category, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,1,UTC_TIMESTAMP(),UTC_TIMESTAMP())')
            ->execute([$id, $uid, $p['title'], $p['url'], $p['price'], $p['category']]);
        json_response(['success' => true, 'data' => product_public_row(my_product($uid, $id))], 201);
    }
    error_response('روش درخواست نامعتبر است.', 405, 'method_not_allowed');
}

$product = my_product($uid, (string) $pid);
if (!$product)
    error_response('محصول پیدا نشد.', 404, 'not_found');

if (($segments[3] ?? '') === 'image') {
    if ($method === 'DELETE') {
        remove_product_image($product['image_path']);
        db()->prepare('UPDATE seller_products SET image_path=NULL, updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$pid]);
        json_response(['success' => true, 'data' => product_public_row(my_product($uid, (string) $pid))]);
    }
    if ($method !== 'POST')
        error_response('روش درخواست نامعتبر است.', 405, 'method_not_allowed');
    if (!isset($_FILES['file']))
        error_response('تصویری انتخاب نشده است.', 400, 'upload_error');
    $file = $_FILES['file'];
    if ($file['error'] !== UPLOAD_ERR_OK)
        error_response(upload_error_message((int) $file['error']), 400, 'upload_error');
    if ($file['size'] > 3 * 1024 * 1024)
        error_response('حجم تصویر نباید بیشتر از ۳ مگابایت باشد.', 422, 'file_too_large');
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $exts = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($exts[$mime]) || !@getimagesize($file['tmp_name']))
        error_response('فقط تصویر JPG، PNG یا WEBP مجاز است.', 422, 'invalid_file_type');
    $name = 'prod_' . bin2hex(random_bytes(12)) . '.' . $exts[$mime];
    if (!move_uploaded_file($file['tmp_name'], uploads_dir() . $name))
        error_response('ذخیره تصویر انجام نشد.', 500, 'storage_error');
    remove_product_image($product['image_path']);
    db()->prepare('UPDATE seller_products SET image_path=?, updated_at=UTC_TIMESTAMP() WHERE id=?')->execute([$name, $pid]);
    json_response(['success' => true, 'data' => product_public_row(my_product($uid, (string) $pid))]);
}

if ($method === 'PATCH' || $method === 'PUT') {
    $p = product_input(input(), true);
    if ($p) {
        $sets = implode(',', array_map(fn($k) => "{$k}=?", array_keys($p)));
        db()->prepare("UPDATE seller_products SET {$sets}, updated_at=UTC_TIMESTAMP() WHERE id=? AND user_id=?")
            ->execute([...array_values($p), $pid, $uid]);
    }
    json_response(['success' => true, 'data' => product_public_row(my_product($uid, (string) $pid))]);
}
if ($method === 'DELETE') {
    remove_product_image($product['image_path']);
    db()->prepare('DELETE FROM seller_products WHERE id=? AND user_id=?')->execute([$pid, $uid]);
    json_response(['success' => true, 'data' => null]);
}
error_response('روش درخواست نامعتبر است.', 405, 'method_not_allowed');
