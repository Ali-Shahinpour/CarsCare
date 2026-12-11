<?php
declare(strict_types=1);

/**
 * فروشگاه: کاربر می‌تواند «فروشنده» شود، لینک سایت/پیج فروشگاهش را ثبت کند یا محصولاتش را تک‌تک با لینک اضافه کند.
 * جدول‌ها در اولین استفاده ساخته می‌شوند (مایگریشن دستی: database/migrations/004_shop.sql).
 */

const SHOP_CATEGORIES = [
    'parts' => 'قطعات یدکی',
    'oil' => 'روغن و فیلتر',
    'tire' => 'لاستیک و رینگ',
    'battery' => 'باتری',
    'accessories' => 'لوازم جانبی',
    'audio' => 'صوتی و تصویری',
    'care' => 'شستشو و نگهداری',
    'service' => 'خدمات و تعمیرگاه',
    'other' => 'سایر',
];
const SHOP_MAX_PRODUCTS = 60;

function ensure_shop_schema(): void
{
    static $done = false;
    if ($done)
        return;
    $done = true;
    try {
        db()->exec("CREATE TABLE IF NOT EXISTS seller_shops (
            user_id CHAR(36) NOT NULL,
            shop_name VARCHAR(120) NOT NULL,
            category VARCHAR(30) NOT NULL DEFAULT 'other',
            description VARCHAR(400) NULL,
            website_url VARCHAR(500) NULL,
            instagram VARCHAR(60) NULL,
            phone VARCHAR(20) NULL,
            city VARCHAR(60) NULL,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            PRIMARY KEY (user_id),
            KEY idx_shop_active (is_active, category)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        db()->exec("CREATE TABLE IF NOT EXISTS seller_products (
            id CHAR(36) NOT NULL,
            user_id CHAR(36) NOT NULL,
            title VARCHAR(150) NOT NULL,
            url VARCHAR(500) NOT NULL,
            price BIGINT NULL,
            category VARCHAR(30) NOT NULL DEFAULT 'other',
            image_path VARCHAR(255) NULL,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_at DATETIME NOT NULL,
            updated_at DATETIME NOT NULL,
            PRIMARY KEY (id),
            KEY idx_prod_user (user_id),
            KEY idx_prod_active (is_active, category)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    } catch (Throwable $e) {
        error_log('[shop] schema: ' . $e->getMessage());
    }
}

/** فقط لینک http/https معتبر (برای جلوگیری از javascript: و ...) */
function clean_url(mixed $value, string $field, bool $required = false): ?string
{
    $v = clean_string($value, 500);
    if ($v === null) {
        if ($required)
            error_response("{$field} را وارد کنید.", 422, 'validation_error');
        return null;
    }
    if (!preg_match('#^https?://#i', $v))
        $v = 'https://' . $v;
    $parts = parse_url($v);
    if (!$parts || empty($parts['host']) || !in_array(strtolower($parts['scheme'] ?? ''), ['http', 'https'], true) || !str_contains($parts['host'], '.'))
        error_response("{$field} معتبر نیست. مثال: https://example.com", 422, 'validation_error');
    return $v;
}

function clean_instagram(mixed $value): ?string
{
    $v = clean_string($value, 120);
    if ($v === null)
        return null;
    if (preg_match('#instagram\.com/([A-Za-z0-9._]+)#i', $v, $m))
        $v = $m[1];
    $v = ltrim($v, '@');
    if (!preg_match('/^[A-Za-z0-9._]{1,30}$/', $v))
        error_response('آیدی اینستاگرام معتبر نیست.', 422, 'validation_error');
    return $v;
}

function clean_category(mixed $value): string
{
    $v = (string) ($value ?? 'other');
    return array_key_exists($v, SHOP_CATEGORIES) ? $v : 'other';
}

function shop_public_row(array $s): array
{
    return [
        'id' => $s['user_id'],
        'shop_name' => $s['shop_name'],
        'category' => $s['category'],
        'description' => $s['description'],
        'website_url' => $s['website_url'],
        'instagram' => $s['instagram'],
        'phone' => $s['phone'],
        'city' => $s['city'],
        'product_count' => (int) ($s['product_count'] ?? 0),
    ];
}

function product_public_row(array $p): array
{
    return [
        'id' => $p['id'],
        'shop_id' => $p['user_id'],
        'shop_name' => $p['shop_name'] ?? null,
        'title' => $p['title'],
        'url' => $p['url'],
        'price' => $p['price'] !== null ? (int) $p['price'] : null,
        'category' => $p['category'],
        'image_url' => !empty($p['image_path']) ? '/api/shop/image/' . rawurlencode($p['image_path']) : null,
        'city' => $p['city'] ?? null,
    ];
}
