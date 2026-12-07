<?php
/**
 * API Endpoint: /api/services (maintenance records)
 * کامل و یکپارچه با قابلیت تخمین سرویس بعدی
 */
require_once __DIR__ . '/../lib/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];
$user = require_auth();
$pdo = db();

$path_info = $_SERVER['PATH_INFO'] ?? '';
$segments = array_values(array_filter(explode('/', $path_info)));
$id = $segments[0] ?? null;

// اگر درخواست تخمین سرویس بعدی باشد: /api/services/estimate?vehicle_id=...&service_type=...
if ($id === 'estimate' && $method === 'GET') {
    $vehicleId = $_GET['vehicle_id'] ?? '';
    $serviceType = $_GET['service_type'] ?? '';

    if (empty($vehicleId) || empty($serviceType)) {
        error_response('شناسه خودرو و نوع سرویس الزامی است.', 400, 'validation_error');
    }

    // بررسی مالکیت خودرو
    if (!user_owns('vehicles', $vehicleId, $user['id'])) {
        error_response('خودروی مورد نظر یافت نشد.', 404, 'not_found');
    }

    // محاسبه تخمین
    $stmt = $pdo->prepare("
        SELECT service_date, mileage 
        FROM maintenance_records 
        WHERE user_id = ? AND vehicle_id = ? AND service_type = ? 
        ORDER BY service_date DESC, created_at DESC 
        LIMIT 2
    ");
    $stmt->execute([$user['id'], $vehicleId, $serviceType]);
    $records = $stmt->fetchAll(PDO::FETCH_ASSOC);

    if (count($records) < 2) {
        json_response([
            'success' => true,
            'has_enough_data' => false,
            'message' => 'برای تخمین دقیق، حداقل ثبت ۲ سرویس گذشته از این نوع لازم است.'
        ]);
    }

    $latest = $records[0];
    $previous = $records[1];

    $date1 = new DateTime($previous['service_date']);
    $date2 = new DateTime($latest['service_date']);
    $daysInterval = (int) $date1->diff($date2)->format('%a');
    if ($daysInterval <= 0)
        $daysInterval = 90;

    $mileageInterval = null;
    if ($latest['mileage'] !== null && $previous['mileage'] !== null) {
        $mileageInterval = (int) $latest['mileage'] - (int) $previous['mileage'];
        if ($mileageInterval < 0)
            $mileageInterval = null;
    }

    $nextDate = (new DateTime($latest['service_date']))->modify("+{$daysInterval} days")->format('Y-m-d');
    $nextMileage = ($latest['mileage'] !== null && $mileageInterval !== null) ? ((int) $latest['mileage'] + $mileageInterval) : null;

    json_response([
        'success' => true,
        'has_enough_data' => true,
        'estimation' => [
            'service_type' => $serviceType,
            'estimated_days_interval' => $daysInterval,
            'estimated_mileage_interval' => $mileageInterval,
            'estimated_next_date' => $nextDate,
            'estimated_next_mileage' => $nextMileage
        ]
    ]);
}

// روال‌های استاندارد GET, POST, PATCH, DELETE سرویس‌ها
switch ($method) {
    case 'GET':
        if ($id) {
            $record = row('maintenance_records', $id, $user['id']);
            if (!$record)
                error_response('سرویس یافت نشد.', 404, 'not_found');
            json_response(['success' => true, 'data' => $record]);
        } else {
            $vehicleId = $_GET['vehicle_id'] ?? null;
            $sql = "SELECT * FROM maintenance_records WHERE user_id = ?";
            $params = [$user['id']];
            if ($vehicleId) {
                $sql .= " AND vehicle_id = ?";
                $params[] = $vehicleId;
            }
            $sql .= " ORDER BY service_date DESC, created_at DESC";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            json_response(['success' => true, 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
        }
        break;

    case 'POST':
        enforce_service_limit($user['id']);
        $body = json_input();

        $vehicleId = $body['vehicle_id'] ?? '';
        if (!user_owns('vehicles', $vehicleId, $user['id'])) {
            error_response('خودروی انتخاب شده نامعتبر است.', 400, 'validation_error');
        }

        $serviceType = trim($body['service_type'] ?? '');
        $title = trim($body['title'] ?? '');
        $serviceDate = $body['service_date'] ?? '';

        if (empty($serviceType) || empty($title) || !valid_date($serviceDate)) {
            error_response('اطلاعات وارد شده ناقص یا نامعتبر است.', 400, 'validation_error');
        }

        $recordId = uuidv4();
        $stmt = $pdo->prepare("
            INSERT INTO maintenance_records 
            (id, vehicle_id, user_id, service_type, title, description, service_date, mileage, cost, notes, created_at, updated_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP())
        ");
        $stmt->execute([
            $recordId,
            $vehicleId,
            $user['id'],
            $serviceType,
            $title,
            $body['description'] ?? null,
            $serviceDate,
            positive_int_or_null($body['mileage'] ?? null),
            decimal_or_null($body['cost'] ?? null),
            $body['notes'] ?? null
        ]);

        // آپدیت کیلومتر فعلی خودرو اگر بیشتر از مقدار قبلی بود
        if (!empty($body['mileage'])) {
            $updCar = $pdo->prepare("UPDATE vehicles SET current_mileage = GREATEST(COALESCE(current_mileage, 0), ?) WHERE id = ?");
            $updCar->execute([(int) $body['mileage'], $vehicleId]);
        }

        // بررسی خودکار برای ایجاد یادآور بعدی اگر تخمین مقدور باشد
        // (اختیاری: سیستم می‌تواند به صورت خودکار یادآور بعدی را درج کند)

        json_response(['success' => true, 'message' => 'سرویس با موفقیت ثبت شد.', 'id' => $recordId], 201);
        break;

    case 'PATCH':
        if (!$id)
            error_response('شناسه سرویس الزامی است.', 400, 'validation_error');
        $existing = row('maintenance_records', $id, $user['id']);
        if (!$existing)
            error_response('سرویس یافت نشد.', 404, 'not_found');

        $body = json_input();
        $fields = [];
        $params = [];

        if (isset($body['vehicle_id'])) {
            if (!user_owns('vehicles', $body['vehicle_id'], $user['id'])) {
                error_response('خودروی نامعتبر.', 400, 'validation_error');
            }
            $fields[] = "vehicle_id = ?";
            $params[] = $body['vehicle_id'];
        }
        if (isset($body['service_type'])) {
            $fields[] = "service_type = ?";
            $params[] = trim($body['service_type']);
        }
        if (isset($body['title'])) {
            $fields[] = "title = ?";
            $params[] = trim($body['title']);
        }
        if (isset($body['description'])) {
            $fields[] = "description = ?";
            $params[] = $body['description'];
        }
        if (isset($body['service_date'])) {
            if (!valid_date($body['service_date']))
                error_response('تاریخ نامعتبر است.', 400, 'validation_error');
            $fields[] = "service_date = ?";
            $params[] = $body['service_date'];
        }
        if (array_key_exists('mileage', $body)) {
            $fields[] = "mileage = ?";
            $params[] = positive_int_or_null($body['mileage']);
        }
        if (array_key_exists('cost', $body)) {
            $fields[] = "cost = ?";
            $params[] = decimal_or_null($body['cost']);
        }
        if (array_key_exists('notes', $body)) {
            $fields[] = "notes = ?";
            $params[] = $body['notes'];
        }

        if (!empty($fields)) {
            $fields[] = "updated_at = UTC_TIMESTAMP()";
            $params[] = $id;
            $params[] = $user['id'];
            $sql = "UPDATE maintenance_records SET " . implode(', ', $fields) . " WHERE id = ? AND user_id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
        }

        json_response(['success' => true, 'message' => 'سرویس ویرایش شد.']);
        break;

    case 'DELETE':
        if (!$id)
            error_response('شناسه سرویس الزامی است.', 400, 'validation_error');
        $stmt = $pdo->prepare("DELETE FROM maintenance_records WHERE id = ? AND user_id = ?");
        $stmt->execute([$id, $user['id']]);
        json_response(['success' => true, 'message' => 'سرویس حذف شد.']);
        break;

    default:
        error_response('متد نامعتبر است.', 405, 'method_not_allowed');
}
