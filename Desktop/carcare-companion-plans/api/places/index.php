<?php
declare(strict_types=1);

/*
 *  GET /api/places/cities       فهرست شهرها (عمومی، برای فرم ثبت‌نام)
 *  GET /api/places/inspection   مراکز معاینه فنی نزدیک محل سکونت کاربر + لینک مسیریابی نشان
 */
$sub = $segments[1] ?? '';

if ($method === 'GET' && $sub === 'cities') {
    header_remove('Cache-Control');
    header('Cache-Control: public, max-age=86400');
    json_response(['success' => true, 'data' => ['cities' => public_cities()]]);
}

if ($method === 'GET' && $sub === 'inspection') {
    $user = require_user();
    ensure_app_schema();
    $stmt = db()->prepare('SELECT city, area, lat, lng FROM profiles WHERE id=? LIMIT 1');
    $stmt->execute([$user['id']]);
    $loc = $stmt->fetch() ?: [];
    if (empty($loc['lat']) || empty($loc['lng'])) {
        json_response(['success' => true, 'data' => ['has_location' => false, 'items' => [], 'search_url' => null, 'city' => null]]);
    }
    $lat = (float) $loc['lat'];
    $lng = (float) $loc['lng'];
    $term = 'مرکز معاینه فنی خودرو';
    $res = nearby_places($term, $lat, $lng);
    json_response(['success' => true, 'data' => [
        'has_location' => true,
        'city' => $loc['city'],
        'area' => $loc['area'],
        'items' => $res['items'],
        'source' => $res['source'],
        'search_url' => neshan_search_url('معاینه فنی', $lat, $lng),
    ]]);
}

error_response('مسیر پیدا نشد.', 404, 'not_found');
