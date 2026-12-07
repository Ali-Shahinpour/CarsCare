<?php
declare(strict_types=1);
/**
 * Cron (CLI only) — ارسال پیامک نزدیک شدن موعد سرویس/بیمه/معاینه فنی.
 * پیشنهاد: هر روز ساعت ۹ صبح
 *   /usr/local/bin/php /home/USER/public_html/api/cron/check-service-reminders.php
 *
 * منطق:
 *  - یادآورهای تاریخ‌دار: وقتی تا سررسید ۳ روز یا کمتر مانده باشد.
 *  - یادآورهای کیلومتری: کیلومتر فعلی با «تخمین میزان مصرف» (از روی دو سرویس آخر) پیش‌بینی می‌شود؛
 *    اگر کمتر از ۵۰۰ کیلومتر یا (با سرعت مصرف فعلی) کمتر از ۳ روز تا موعد مانده باشد پیامک ارسال می‌شود.
 *  - برای هر یادآور فقط یک بار پیامک ارسال می‌شود (sms_sent_at). با تغییر سررسید دوباره فعال می‌شود.
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$_SERVER['REQUEST_METHOD'] = 'GET';
require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/usage.php';

const DAYS_BEFORE = 3;
const KM_BEFORE = 500;

ensure_app_schema();
if (!column_exists('maintenance_reminders', 'sms_sent_at')) {
    fwrite(STDERR, "sms_sent_at column missing; run database/migrations/003_attachments_usage.sql\n");
    exit(1);
}

$pdo = db();
$today = new DateTimeImmutable('today', new DateTimeZone('UTC'));

$stmt = $pdo->query("
    SELECT r.id, r.user_id, r.vehicle_id, r.title, r.target_date, r.target_mileage, r.reminder_type,
           v.id AS v_id, v.brand, v.model, v.current_mileage, v.updated_at AS v_updated_at,
           p.phone, p.full_name
      FROM maintenance_reminders r
      JOIN vehicles v ON v.id = r.vehicle_id
      JOIN profiles p ON p.id = r.user_id
     WHERE r.completed = 0
       AND r.sms_sent_at IS NULL
       AND p.phone IS NOT NULL AND p.phone <> ''
");

$usageCache = [];
$planCache = [];
$sent = 0;
$checked = 0;

foreach ($stmt->fetchAll() as $r) {
    $checked++;

    // یادآور ویژه پلن‌های پولی است
    if (!array_key_exists($r['user_id'], $planCache)) {
        $planCache[$r['user_id']] = !empty(effective_plan($r['user_id'])['reminders']);
    }
    if (!$planCache[$r['user_id']])
        continue;

    $reasons = [];
    $type = $r['reminder_type'];

    if (in_array($type, ['date', 'both'], true) && $r['target_date']) {
        $target = new DateTimeImmutable($r['target_date'], new DateTimeZone('UTC'));
        $daysLeft = (int) $today->diff($target)->format('%r%a');
        if ($daysLeft <= DAYS_BEFORE) {
            $reasons[] = $daysLeft < 0 ? 'سررسید گذشته است' : ($daysLeft === 0 ? 'سررسید امروز است' : "{$daysLeft} روز تا سررسید مانده");
        }
    }

    if (in_array($type, ['mileage', 'both'], true) && $r['target_mileage'] !== null) {
        if (!isset($usageCache[$r['v_id']])) {
            $usageCache[$r['v_id']] = vehicle_usage_estimate([
                'id' => $r['v_id'],
                'current_mileage' => $r['current_mileage'],
                'updated_at' => $r['v_updated_at'],
            ]);
        }
        $u = $usageCache[$r['v_id']];
        $kmLeft = (int) $r['target_mileage'] - (int) $u['estimated_mileage'];
        $daysByUsage = ($u['km_per_day'] ?? 0) > 0 ? $kmLeft / $u['km_per_day'] : null;
        if ($kmLeft <= KM_BEFORE || ($daysByUsage !== null && $daysByUsage <= DAYS_BEFORE)) {
            $reasons[] = $kmLeft <= 0
                ? 'طبق تخمین کارکرد، موعد کیلومتری رسیده است'
                : 'حدود ' . number_format($kmLeft) . ' کیلومتر تا موعد مانده (تخمینی)';
        }
    }

    if (!$reasons)
        continue;

    $car = trim($r['brand'] . ' ' . $r['model']);
    $title = $r['title'] ?: 'سرویس دوره‌ای';
    $text = "مراقب خودرو: موعد «{$title}» خودروی {$car} نزدیک است؛ " . $reasons[0] . ". carscare.ir";

    if (sms_send((string) $r['phone'], $text, 'service_reminder')) {
        $pdo->prepare('UPDATE maintenance_reminders SET sms_sent_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$r['id']]);
        $sent++;
    }
}

echo "Service reminders checked: {$checked}, SMS sent: {$sent}\n";
