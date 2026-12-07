<?php
require_once __DIR__ . '/../lib/bootstrap.php';

$user = require_auth();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $vehicleId = $_GET['vehicle_id'] ?? null;
    $sql = "SELECT d.*, v.name as vehicle_name FROM vehicle_documents d JOIN vehicles v ON d.vehicle_id = v.id WHERE d.user_id = ?";
    $params = [$user['id']];

    if ($vehicleId) {
        $sql .= " AND d.vehicle_id = ?";
        $params[] = $vehicleId;
    }

    $sql .= " ORDER BY d.expiry_date ASC";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    json_response($stmt->fetchAll(PDO::FETCH_ASSOC));
}

if ($method === 'POST') {
    $data = get_json_input();
    $vehicleId = $data['vehicle_id'] ?? null;
    $docType = $data['doc_type'] ?? 'technical_inspection';
    $expiryDate = $data['expiry_date'] ?? null;

    if (!$vehicleId || !$expiryDate) {
        json_error('انتخاب خودرو و تاریخ انقضا الزامی است.', 400);
    }

    $stmt = $pdo->prepare("INSERT INTO vehicle_documents (user_id, vehicle_id, doc_type, doc_number, expiry_date, reminder_days_before, file_path, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->execute([
        $user['id'],
        $vehicleId,
        $docType,
        $data['doc_number'] ?? null,
        $expiryDate,
        $data['reminder_days_before'] ?? 30,
        $data['file_path'] ?? null,
        $data['notes'] ?? null
    ]);

    json_response(['success' => true, 'id' => $pdo->lastInsertId()]);
}
