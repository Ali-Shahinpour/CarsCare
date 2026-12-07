<?php
declare(strict_types=1);

$user = require_user();

if ($method === 'GET') {
    if ($id) {
        $r = row('vehicles', $id, $user['id']);
        if (!$r)
            error_response('خودرو یافت نشد.', 404, 'not_found');
        json_response(['success' => true, 'data' => $r]);
    }
    $stmt = db()->prepare('SELECT * FROM vehicles WHERE user_id=? ORDER BY created_at DESC');
    $stmt->execute([$user['id']]);
    json_response(['success' => true, 'data' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    enforce_vehicle_limit($user['id']);

    $d = input();
    $brand = clean_string($d['brand'] ?? null, 100);
    $model = clean_string($d['model'] ?? null, 100);
    $year = positive_int_or_null($d['year'] ?? null);
    $plate = clean_string($d['plate_number'] ?? null, 30);
    $mileage = positive_int_or_null($d['current_mileage'] ?? 0) ?? 0;
    $purchase = $d['purchase_date'] ?? null;

    if (!$brand || !$model) {
        error_response('برند و مدل خودرو الزامی است.');
    }

    // اعتبارسنجی سال: پذیرش شمسی یا میلادی
    if ($year !== null) {
        $currentGregorian = (int) date('Y');
        $validShamsi = ($year >= 1300 && $year <= 1410);
        $validGregorian = ($year >= 1900 && $year <= $currentGregorian + 1);

        if (!$validShamsi && !$validGregorian) {
            error_response('سال خودرو معتبر نیست.');
        }
    }

    if (!valid_date($purchase)) {
        error_response('تاریخ خرید معتبر نیست.');
    }

    $newId = uuid();
    db()->prepare(
        'INSERT INTO vehicles (id,user_id,brand,model,year,plate_number,current_mileage,purchase_date) VALUES (?,?,?,?,?,?,?,?)'
    )->execute([$newId, $user['id'], $brand, $model, $year, $plate, $mileage, $purchase]);

    json_response(['success' => true, 'data' => row('vehicles', $newId, $user['id'])], 201);
}

if ($id && $method === 'PATCH') {
    if (!user_owns('vehicles', $id, $user['id'])) {
        error_response('خودرو یافت نشد.', 404, 'not_found');
    }

    $d = input();
    $fields = [];
    $vals = [];

    $map = [
        'brand' => ['str', 100],
        'model' => ['str', 100],
        'year' => ['int', null],
        'plate_number' => ['str', 30],
        'current_mileage' => ['int', null],
        'purchase_date' => ['date', null],
    ];

    foreach ($map as $key => $meta) {
        if (array_key_exists($key, $d)) {
            $v = $d[$key];

            if ($meta[0] === 'str') {
                $v = clean_string($v, $meta[1]);
            } elseif ($meta[0] === 'int') {
                $v = positive_int_or_null($v);
                // اعتبارسنجی سال در PATCH نیز مانند POST
                if ($key === 'year' && $v !== null) {
                    $currentGregorian = (int) date('Y');
                    $validShamsi = ($v >= 1300 && $v <= 1410);
                    $validGregorian = ($v >= 1900 && $v <= $currentGregorian + 1);
                    if (!$validShamsi && !$validGregorian) {
                        error_response('سال خودرو معتبر نیست.');
                    }
                }
            } elseif ($meta[0] === 'date') {
                if (!valid_date($v))
                    error_response('تاریخ معتبر نیست.');
                $v = $v ?: null;
            }

            $fields[] = "{$key}=?";
            $vals[] = $v;
        }
    }

    if (!$fields) {
        error_response('اطلاعاتی برای ویرایش ارسال نشده است.');
    }

    $vals[] = $id;
    $vals[] = $user['id'];

    db()->prepare(
        'UPDATE vehicles SET ' . implode(',', $fields) . ',updated_at=UTC_TIMESTAMP() WHERE id=? AND user_id=?'
    )->execute($vals);

    json_response(['success' => true, 'data' => row('vehicles', $id, $user['id'])]);
}

if ($id && $method === 'DELETE') {
    if (!user_owns('vehicles', $id, $user['id'])) {
        error_response('خودرو یافت نشد.', 404, 'not_found');
    }
    db()->prepare('DELETE FROM vehicles WHERE id=? AND user_id=?')->execute([$id, $user['id']]);
    json_response(['success' => true, 'data' => null]);
}

error_response('عملیات خودرو پیدا نشد.', 404, 'not_found');
