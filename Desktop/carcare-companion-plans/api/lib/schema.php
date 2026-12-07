<?php
declare(strict_types=1);

/**
 * خودترمیمی دیتابیس:
 * چون دیتابیس روی هاست ممکن است با schema.sql هم‌خوان نباشد، ستون‌هایی که کد جدید
 * لازم دارد در اولین استفاده (فقط یک بار) ساخته می‌شوند. اگر کاربر دیتابیس مجوز ALTER
 * نداشته باشد، خطا لاگ می‌شود و مایگریشن 003 باید دستی اجرا شود.
 */
function column_exists(string $table, string $column): bool
{
    static $cache = [];
    $key = $table . '.' . $column;
    if (array_key_exists($key, $cache))
        return $cache[$key];
    $stmt = db()->prepare('SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1');
    $stmt->execute([$table, $column]);
    return $cache[$key] = (bool) $stmt->fetchColumn();
}

function ensure_column(string $table, string $column, string $definition): bool
{
    if (!preg_match('/^[a-z_]+$/', $table) || !preg_match('/^[a-z_]+$/', $column))
        return false;
    if (column_exists($table, $column))
        return true;
    try {
        db()->exec("ALTER TABLE `{$table}` ADD COLUMN `{$column}` {$definition}");
        return true;
    } catch (Throwable $e) {
        error_log("[schema] could not add {$table}.{$column}: " . $e->getMessage());
        return false;
    }
}

function ensure_app_schema(): void
{
    static $done = false;
    if ($done)
        return;
    $done = true;
    ensure_column('profiles', 'avatar_path', 'VARCHAR(255) NULL');
    ensure_column('maintenance_reminders', 'attachment_path', 'VARCHAR(255) NULL');
    ensure_column('maintenance_reminders', 'sms_sent_at', 'DATETIME NULL');
    ensure_column('profiles', 'city', 'VARCHAR(60) NULL');
    ensure_column('profiles', 'area', 'VARCHAR(120) NULL');
    ensure_column('profiles', 'lat', 'DECIMAL(8,5) NULL');
    ensure_column('profiles', 'lng', 'DECIMAL(8,5) NULL');
    ensure_column('profiles', 'marketing_sms', 'TINYINT(1) NOT NULL DEFAULT 1');
    ensure_column('profiles', 'last_carwash_sms_at', 'DATETIME NULL');
}

/** پوشه امن ذخیره فایل‌های کاربران */
function uploads_dir(): string
{
    $dir = __DIR__ . '/../uploads/';
    if (!is_dir($dir) && !mkdir($dir, 0755, true) && !is_dir($dir))
        error_response('عدم دسترسی به پوشه آپلود.', 500, 'storage_error');
    return $dir;
}

/** متن خطای قابل‌فهم برای کدهای خطای آپلود PHP */
function upload_error_message(int $code): string
{
    return match ($code) {
        UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'حجم فایل از حد مجاز سرور بیشتر است (حداکثر ' . ini_get('upload_max_filesize') . ').',
        UPLOAD_ERR_PARTIAL => 'فایل به‌طور کامل ارسال نشد. دوباره تلاش کنید.',
        UPLOAD_ERR_NO_FILE => 'فایلی انتخاب نشده است.',
        UPLOAD_ERR_NO_TMP_DIR, UPLOAD_ERR_CANT_WRITE => 'سرور اجازه ذخیره فایل را ندارد.',
        default => 'آپلود فایل با خطا مواجه شد.',
    };
}
