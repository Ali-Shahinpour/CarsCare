<?php
declare(strict_types=1);
/*
 * Daily/hourly cPanel cron (CLI only):
 *   /usr/local/bin/php /home/USER/public_html/api/cron/expire-subscriptions.php
 * Access is already cut automatically at expires_at (every request checks the date).
 * This script only marks rows as expired, sends 3-day renewal reminders and cleans old tokens.
 */
if (PHP_SAPI !== 'cli') {
  http_response_code(404);
  exit;
}
$_SERVER['REQUEST_METHOD'] = 'GET';
require_once __DIR__ . '/../lib/bootstrap.php';

$pdo = db();
$expired = $pdo->exec("UPDATE subscriptions SET status='expired' WHERE status='active' AND expires_at<=UTC_TIMESTAMP()");

$stmt = $pdo->query("SELECT s.id, s.plan_id, s.expires_at, p.phone FROM subscriptions s JOIN profiles p ON p.id=s.user_id
  WHERE s.status='active' AND s.renewal_notified_at IS NULL AND s.expires_at BETWEEN UTC_TIMESTAMP() AND (UTC_TIMESTAMP() + INTERVAL 3 DAY)
  AND NOT EXISTS (SELECT 1 FROM subscriptions n WHERE n.user_id=s.user_id AND n.status='active' AND n.starts_at>=s.expires_at)");
$notified = 0;
foreach ($stmt->fetchAll() as $row) {
  $plan = plan_def($row['plan_id']);
  if ($row['phone'])
    sms_send($row['phone'], 'مراقب خودرو: اشتراک ' . ($plan['name'] ?? '') . ' شما تا ۳ روز دیگر تمام می‌شود. برای حفظ امکانات، از داشبورد تمدید کنید.', 'renewal_reminder');
  $pdo->prepare('UPDATE subscriptions SET renewal_notified_at=UTC_TIMESTAMP() WHERE id=?')->execute([$row['id']]);
  $notified++;
}
$pdo->exec('DELETE FROM sessions WHERE expires_at < UTC_TIMESTAMP()');
$pdo->exec('DELETE FROM password_reset_tokens WHERE expires_at < UTC_TIMESTAMP()');
$pdo->exec('DELETE FROM otp_codes WHERE created_at < (UTC_TIMESTAMP() - INTERVAL 1 DAY)');
echo "expired={$expired} renewal_sms={$notified}\n";
