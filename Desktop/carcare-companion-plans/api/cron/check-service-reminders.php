<?php
/**
 * Cron Job: بررسی و ارسال SMS یادآور سرویس خودروها بر اساس موعد یا تخمین
 * مسیر: api/cron/check-service-reminders.php
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/sms.php';

$pdo = db();
$nowUtc = new DateTime('UTC');
$todayStr = $nowUtc->format('Y-m-d');

// ۱. دریافت یادآورهای ثبت‌شده فعال که تاریخ هدف آن‌ها تا ۳ روز آینده است یا گذشته و انجام نشده‌اند
$stmt = $pdo->prepare("
    r.id, r.user_id, r.vehicle_id, r.title, r.target_date, r.target_mileage, 
    r.reminder_type, r.sms_sent_at,
    v.brand, v.model, v.current_mileage, v.plate_number,
    p.phone, p.full_name
    FROM maintenance_reminders r
    JOIN vehicles v ON v.id = r.vehicle_id
    JOIN profiles p ON p.user_id = r.user_id
    WHERE r.completed = 0 
      AND r.sms_sent_at IS NULL
      AND (
          (r.reminder_type IN ('date', 'both') AND r.target_date <= DATE_ADD(?, INTERVAL 3 DAY))
          OR
          (r.reminder_type IN ('mileage', 'both') AND r.target_mileage IS NOT NULL AND v.current_mileage >= (r.target_mileage - 500))
      )
");
$stmt->execute([$todayStr]);
$reminders = $stmt->fetchAll(PDO::FETCH_ASSOC);

$sentCount = 0;

foreach ($reminders as $rem) {
    $phone = $rem['phone'] ?? null;
    if (!sms_enabled() || empty($phone)) {
        continue;
    }

    $carName = trim("{$rem['brand']} {$rem['model']}");
    $title = $rem['title'] ?: 'سرویس دوره‌ای';

    // متن پیامک هشدار
    $msgText = "مراقب خودرو: کاربر محترم، موعد انجام سرویس «{$title}» برای خودروی شما ({$carName}) فرا رسیده است. لطفاً جهت رسیدگی اقدام فرمایید.";

    // ارسال SMS
    $success = sms_send($phone, $msgText, 'service_reminder');

    if ($success) {
        // علامت‌گذاری اینکه پیامک یادآور ارسال شده تا دوباره تکرار نشود
        $upd = $pdo->prepare("UPDATE maintenance_reminders SET sms_sent_at = UTC_TIMESTAMP() WHERE id = ?");
        $upd->execute([$rem['id']]);
        $sentCount++;
    }
}

echo "Service reminders cron completed. Sent: {$sentCount} SMS.\n";
