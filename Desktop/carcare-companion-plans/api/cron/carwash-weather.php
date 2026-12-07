<?php
declare(strict_types=1);
/**
 * Cron (CLI only) — پیامک پیشنهاد کارواش بر اساس پیش‌بینی هوای ۷ روز آینده.
 * پیشنهاد: هر روز ساعت ۱۰ صبح
 *   /usr/local/bin/php /home/USER/public_html/api/cron/carwash-weather.php
 *
 * منطق:
 *  - برای هر شهر یک بار پیش‌بینی ۷ روزه از Open-Meteo (رایگان، بدون کلید) گرفته می‌شود.
 *  - اگر در ۷ روز آینده بارندگی قابل‌توجه (مجموع ≥ ۱ میلی‌متر یا احتمال ≥ ۴۰٪ در هر روز) و گرد و خاک شدید نباشد،
 *    به‌صورت تصادفی به بخشی از کاربران آن شهر پیامک «زمان خوبی برای کارواش است» ارسال می‌شود.
 *  - هر کاربر حداکثر هر ۱۴ روز یک بار و فقط اگر اطلاع‌رسانی (marketing_sms) را خاموش نکرده باشد.
 *  - فقط کاربران دارای خودرو و شماره موبایل.
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}
$_SERVER['REQUEST_METHOD'] = 'GET';
require_once __DIR__ . '/../lib/bootstrap.php';

const SEND_PROBABILITY = 0.35;   // احتمال انتخاب هر کاربر واجد شرایط در هر اجرا
const COOLDOWN_DAYS = 14;
const MAX_PER_RUN = 300;

ensure_app_schema();
$pdo = db();

$users = $pdo->query("
    SELECT p.id, p.phone, p.full_name, p.city, p.lat, p.lng,
           (SELECT CONCAT(v.brand, ' ', v.model) FROM vehicles v WHERE v.user_id = p.id ORDER BY v.created_at LIMIT 1) AS car
      FROM profiles p
     WHERE p.phone IS NOT NULL AND p.phone <> ''
       AND p.lat IS NOT NULL AND p.lng IS NOT NULL
       AND p.marketing_sms = 1
       AND (p.last_carwash_sms_at IS NULL OR p.last_carwash_sms_at < UTC_TIMESTAMP() - INTERVAL " . COOLDOWN_DAYS . " DAY)
       AND EXISTS (SELECT 1 FROM vehicles v2 WHERE v2.user_id = p.id)
")->fetchAll();

/** پیش‌بینی ۷ روزه یک نقطه؛ null یعنی دریافت نشد (در این صورت چیزی ارسال نمی‌شود) */
function forecast_is_dry(float $lat, float $lng): ?bool
{
    static $cache = [];
    $key = round($lat, 1) . ',' . round($lng, 1);
    if (array_key_exists($key, $cache))
        return $cache[$key];

    $url = 'https://api.open-meteo.com/v1/forecast?' . http_build_query([
        'latitude' => round($lat, 2),
        'longitude' => round($lng, 2),
        'daily' => 'precipitation_sum,precipitation_probability_max,weather_code',
        'forecast_days' => 7,
        'timezone' => 'Asia/Tehran',
    ]);
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_CONNECTTIMEOUT => 8, CURLOPT_TIMEOUT => 15]);
    $resp = curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $d = json_decode((string) $resp, true);
    if ($http !== 200 || !isset($d['daily']['precipitation_sum'])) {
        fwrite(STDERR, "forecast failed for {$key} (http {$http})\n");
        return $cache[$key] = null;
    }
    $sum = array_sum(array_map('floatval', $d['daily']['precipitation_sum']));
    $maxProb = max(array_map('intval', $d['daily']['precipitation_probability_max'] ?? [0]));
    // کدهای WMO: ۵۱ به بالا = نم‌نم/باران/برف/رگبار/طوفان
    $wet = array_filter($d['daily']['weather_code'] ?? [], fn($c) => (int) $c >= 51);
    return $cache[$key] = ($sum < 1.0 && $maxProb < 40 && count($wet) === 0);
}

$sent = 0;
$skippedWeather = 0;
shuffle($users);
foreach ($users as $u) {
    if ($sent >= MAX_PER_RUN)
        break;
    if (mt_rand() / mt_getrandmax() > SEND_PROBABILITY)
        continue;

    $dry = forecast_is_dry((float) $u['lat'], (float) $u['lng']);
    if ($dry !== true) {
        $skippedWeather++;
        continue;
    }

    $text = sms_text_carwash((string) ($u['city'] ?? ''), (string) ($u['car'] ?? ''));
    if (sms_send((string) $u['phone'], $text, 'carwash_weather')) {
        $pdo->prepare('UPDATE profiles SET last_carwash_sms_at = UTC_TIMESTAMP() WHERE id = ?')->execute([$u['id']]);
        $sent++;
    }
}

echo "Carwash weather: candidates " . count($users) . ", sent {$sent}, skipped (rain/unknown) {$skippedWeather}\n";
