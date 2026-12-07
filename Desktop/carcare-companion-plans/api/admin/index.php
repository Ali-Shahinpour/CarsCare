<?php
declare(strict_types=1);

// Admin only (profiles.role = 'admin').
// GET  /api/admin/orders?status=submitted|pending_payment|approved|rejected|cancelled|all
// POST /api/admin/orders/{id}/approve  {note?}
// POST /api/admin/orders/{id}/reject   {note}
// GET  /api/admin/subscriptions        (active, newest first)

$admin = require_user();
if (($admin['role'] ?? 'user') !== 'admin')
    error_response('دسترسی مدیر لازم است.', 403, 'forbidden');

$action = $segments[1] ?? '';
$orderId = $segments[2] ?? null;
$op = $segments[3] ?? null;

function admin_order_row(array $o): array
{
    $plan = plan_def($o['plan_id']);
    return [
        'id' => $o['id'],
        'user_id' => $o['user_id'],
        'email' => $o['email'],
        'full_name' => $o['full_name'],
        'phone' => $o['phone'],
        'plan_id' => $o['plan_id'],
        'plan_name' => $plan['name'] ?? $o['plan_id'],
        'months' => (int) $o['months'],
        'amount' => (int) $o['amount'],
        'status' => $o['status'],
        'tracking_code' => $o['tracking_code'],
        'card_last4' => $o['card_last4'],
        'payer_name' => $o['payer_name'],
        'paid_at' => $o['paid_at'],
        'submitted_at' => $o['submitted_at'],
        'reviewed_at' => $o['reviewed_at'],
        'admin_note' => $o['admin_note'],
        'created_at' => $o['created_at'],
    ];
}

if ($method === 'GET' && $action === 'orders' && $orderId === null) {
    $status = (string) ($_GET['status'] ?? 'submitted');
    $valid = ['pending_payment', 'submitted', 'approved', 'rejected', 'cancelled'];
    $sql = 'SELECT o.*, u.email, p.full_name, p.phone FROM payment_orders o JOIN users u ON u.id=o.user_id LEFT JOIN profiles p ON p.id=o.user_id';
    $params = [];
    if ($status !== 'all') {
        if (!in_array($status, $valid, true))
            error_response('وضعیت نامعتبر است.');
        $sql .= ' WHERE o.status=?';
        $params[] = $status;
    }
    $sql .= ' ORDER BY COALESCE(o.submitted_at, o.created_at) DESC LIMIT 200';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    json_response(['success' => true, 'data' => array_map('admin_order_row', $stmt->fetchAll())]);
}

if ($method === 'POST' && $action === 'orders' && $orderId !== null && in_array($op, ['approve', 'reject'], true)) {
    $d = input();
    $note = clean_string($d['note'] ?? null, 500);
    if ($op === 'reject' && !$note)
        error_response('علت رد پرداخت را بنویسید.', 422);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $stmt = $pdo->prepare('SELECT * FROM payment_orders WHERE id=? FOR UPDATE');
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();
        if (!$order) {
            $pdo->rollBack();
            error_response('سفارش پیدا نشد.', 404, 'not_found');
        }
        if (!in_array($order['status'], ['submitted', 'pending_payment'], true)) {
            $pdo->rollBack();
            error_response('این سفارش قبلاً بررسی شده است.', 409, 'invalid_state');
        }
        $result = null;
        if ($op === 'approve') {
            $result = activate_order($pdo, $order, $admin['id']);
            $pdo->prepare("UPDATE payment_orders SET status='approved', reviewed_at=UTC_TIMESTAMP(), reviewed_by=?, admin_note=? WHERE id=?")->execute([$admin['id'], $note, $order['id']]);
        } else {
            $pdo->prepare("UPDATE payment_orders SET status='rejected', reviewed_at=UTC_TIMESTAMP(), reviewed_by=?, admin_note=? WHERE id=?")->execute([$admin['id'], $note, $order['id']]);
        }
        $pdo->commit();
    } catch (Throwable $e) {
        if ($pdo->inTransaction())
            $pdo->rollBack();
        error_log('admin order review failed: ' . $e->getMessage());
        error_response('بررسی سفارش انجام نشد.', 500, 'server_error');
    }
    $p = db()->prepare('SELECT phone FROM profiles WHERE id=?');
    $p->execute([$order['user_id']]);
    $phone = $p->fetchColumn();
    $plan = plan_def($order['plan_id']);
    if ($phone) {
        if ($op === 'approve') {
            sms_send((string) $phone, 'مراقب خودرو: پرداخت شما تأیید شد و پلن ' . ($plan['name'] ?? '') . ' به مدت ' . (int) $order['months'] . ' ماه فعال شد.', 'payment_approved');
        } else {
            sms_send((string) $phone, 'مراقب خودرو: واریز اعلام‌شده تطبیق داده نشد. برای پیگیری وارد حساب خود شوید.', 'payment_rejected');
        }
    }
    json_response(['success' => true, 'data' => ['status' => $op === 'approve' ? 'approved' : 'rejected', 'subscription' => $result]]);
}

if ($method === 'GET' && $action === 'subscriptions') {
    $stmt = db()->query("SELECT s.*, u.email, p.full_name FROM subscriptions s JOIN users u ON u.id=s.user_id LEFT JOIN profiles p ON p.id=s.user_id WHERE s.status='active' AND s.expires_at>UTC_TIMESTAMP() ORDER BY s.expires_at ASC LIMIT 500");
    json_response(['success' => true, 'data' => $stmt->fetchAll()]);
}

error_response('عملیات مدیریت پیدا نشد.', 404, 'not_found');
