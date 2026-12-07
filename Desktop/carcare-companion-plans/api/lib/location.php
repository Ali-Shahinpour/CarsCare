<?php
declare(strict_types=1);

/**
 * شهر و محل حدودی سکونت کاربر — برای پیش‌بینی هوا (پیامک کارواش) و پیدا کردن مراکز معاینه فنی نزدیک.
 * مختصات دقیق ذخیره نمی‌شود؛ حداکثر با دقت ۳ رقم اعشار (حدود ۱۰۰ متر) نگه داشته می‌شود.
 */

const IR_CITIES = [
    'تهران' => [35.6892, 51.3890], 'کرج' => [35.8400, 50.9391], 'مشهد' => [36.2605, 59.6168],
    'اصفهان' => [32.6546, 51.6680], 'شیراز' => [29.5918, 52.5837], 'تبریز' => [38.0800, 46.2919],
    'اهواز' => [31.3183, 48.6706], 'قم' => [34.6416, 50.8746], 'کرمانشاه' => [34.3142, 47.0650],
    'ارومیه' => [37.5527, 45.0761], 'رشت' => [37.2808, 49.5832], 'زاهدان' => [29.4963, 60.8629],
    'همدان' => [34.7992, 48.5146], 'کرمان' => [30.2839, 57.0834], 'یزد' => [31.8974, 54.3569],
    'اردبیل' => [38.2498, 48.2933], 'بندرعباس' => [27.1832, 56.2666], 'اراک' => [34.0954, 49.7013],
    'زنجان' => [36.6736, 48.4787], 'قزوین' => [36.2797, 50.0049], 'سنندج' => [35.3219, 46.9862],
    'خرم‌آباد' => [33.4878, 48.3558], 'گرگان' => [36.8456, 54.4393], 'ساری' => [36.5633, 53.0601],
    'بوشهر' => [28.9234, 50.8203], 'بیرجند' => [32.8649, 59.2262], 'ایلام' => [33.6374, 46.4227],
    'شهرکرد' => [32.3256, 50.8644], 'یاسوج' => [30.6682, 51.5880], 'سمنان' => [35.5769, 53.3953],
    'بجنورد' => [37.4747, 57.3290], 'آمل' => [36.4696, 52.3507], 'بابل' => [36.5380, 52.6787],
    'قائم‌شهر' => [36.4631, 52.8600], 'کاشان' => [33.9850, 51.4100], 'نیشابور' => [36.2133, 58.7958],
    'سبزوار' => [36.2126, 57.6819], 'دزفول' => [32.3811, 48.4058], 'نجف‌آباد' => [32.6324, 51.3650],
    'ساوه' => [35.0213, 50.3566], 'بروجرد' => [33.8973, 48.7516], 'شهریار' => [35.6593, 51.0592],
    'اسلامشهر' => [35.5523, 51.2350], 'پردیس' => [35.7417, 51.8136], 'کیش' => [26.5578, 53.9876],
    'چابهار' => [25.2919, 60.6430], 'ملارد' => [35.6658, 50.9767], 'ورامین' => [35.3242, 51.6457],
];

function public_cities(): array
{
    return array_keys(IR_CITIES);
}

/** اعتبارسنجی و ذخیره شهر/محل. $required: در ثبت‌نام شهر الزامی است */
function save_profile_location(string $userId, array $d, bool $required = false): void
{
    ensure_app_schema();
    $hasCity = array_key_exists('city', $d);
    if (!$hasCity && !$required)
        return;
    $city = clean_string($d['city'] ?? null, 60);
    if ($city === null) {
        if ($required)
            error_response('شهر محل سکونت را انتخاب کنید؛ برای اعلان‌های هواشناسی و مراکز معاینه فنی لازم است.', 422, 'city_required');
        db()->prepare('UPDATE profiles SET city=NULL, area=NULL, lat=NULL, lng=NULL WHERE id=?')->execute([$userId]);
        return;
    }
    $area = clean_string($d['area'] ?? null, 120);
    $lat = isset($d['lat']) && is_numeric($d['lat']) ? round((float) $d['lat'], 3) : null;
    $lng = isset($d['lng']) && is_numeric($d['lng']) ? round((float) $d['lng'], 3) : null;
    // فقط مختصات داخل محدوده ایران پذیرفته می‌شود؛ وگرنه مرکز شهر
    if ($lat === null || $lng === null || $lat < 24 || $lat > 40.5 || $lng < 43.5 || $lng > 63.5) {
        [$lat, $lng] = IR_CITIES[$city] ?? [null, null];
    }
    db()->prepare('UPDATE profiles SET city=?, area=?, lat=?, lng=? WHERE id=?')->execute([$city, $area, $lat, $lng, $userId]);
}

/** فاصله دو نقطه به کیلومتر */
function haversine_km(float $lat1, float $lng1, float $lat2, float $lng2): float
{
    $r = 6371.0;
    $dLat = deg2rad($lat2 - $lat1);
    $dLng = deg2rad($lng2 - $lng1);
    $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;
    return 2 * $r * asin(min(1, sqrt($a)));
}

/** لینک‌های نشان (برای تغییر قالب لینک فقط همین‌جا را ویرایش کنید) */
function neshan_place_url(float $lat, float $lng): string
{
    return sprintf('https://neshan.org/maps/@%.6f,%.6f,16z,0p', $lat, $lng);
}
function neshan_route_url(float $lat, float $lng): string
{
    return sprintf('https://neshan.org/maps/routing/car/destination/@%.6f,%.6f', $lat, $lng);
}
function neshan_search_url(string $term, float $lat, float $lng): string
{
    return sprintf('https://neshan.org/maps/search/%s/@%.6f,%.6f,13z,0p', rawurlencode($term), $lat, $lng);
}

/**
 * جستجوی مراکز نزدیک با API نشان (کلید در config: 'neshan' => ['api_key' => 'service.xxx']).
 * نتیجه برای هر محدوده ~۱ کیلومتری یک روز کش می‌شود تا سهمیه API مصرف نشود.
 */
function nearby_places(string $term, float $lat, float $lng, int $limit = 8): array
{
    $key = (string) (getenv('NESHAN_API_KEY') ?: config('neshan.api_key', ''));
    if ($key === '')
        return ['items' => [], 'source' => 'none'];

    $cacheDir = sys_get_temp_dir() . '/carscare_places';
    @mkdir($cacheDir, 0700, true);
    $cacheFile = $cacheDir . '/' . md5($term . '|' . round($lat, 2) . '|' . round($lng, 2)) . '.json';
    if (is_file($cacheFile) && filemtime($cacheFile) > time() - 86400) {
        $cached = json_decode((string) file_get_contents($cacheFile), true);
        if (is_array($cached))
            return $cached;
    }

    $url = 'https://api.neshan.org/v1/search?' . http_build_query(['term' => $term, 'lat' => $lat, 'lng' => $lng]);
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_HTTPHEADER => ['Api-Key: ' . $key],
    ]);
    $resp = curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    $body = json_decode((string) $resp, true);
    if ($http !== 200 || !is_array($body)) {
        error_log("[neshan] search failed http={$http}");
        return ['items' => [], 'source' => 'error'];
    }

    $items = [];
    foreach (($body['items'] ?? []) as $it) {
        $plat = (float) ($it['location']['y'] ?? 0);
        $plng = (float) ($it['location']['x'] ?? 0);
        if (!$plat || !$plng)
            continue;
        $items[] = [
            'title' => (string) ($it['title'] ?? ''),
            'address' => (string) ($it['address'] ?? ($it['region'] ?? '')),
            'distance_km' => round(haversine_km($lat, $lng, $plat, $plng), 1),
            'map_url' => neshan_place_url($plat, $plng),
            'route_url' => neshan_route_url($plat, $plng),
        ];
    }
    usort($items, fn($a, $b) => $a['distance_km'] <=> $b['distance_km']);
    $result = ['items' => array_slice($items, 0, $limit), 'source' => 'neshan'];
    @file_put_contents($cacheFile, json_encode($result, JSON_UNESCAPED_UNICODE));
    return $result;
}
