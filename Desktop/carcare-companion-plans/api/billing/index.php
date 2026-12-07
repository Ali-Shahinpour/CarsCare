<?php
declare(strict_types=1);

// /api/billing/plans                       GET  (public)
// /api/billing/status                      GET
// /api/billing/orders                      GET | POST {plan_id, months}
// /api/billing/orders/{id}                 GET
// /api/billing/orders/{id}/submit          POST {tracking_code, card_last4, payer_name?, paid_at?}
// /api/billing/orders/{id}/cancel          POST

$action = $segments[1] ?? '';
$orderId = $segments[2] ?? null;
$sub = $segments[3] ?? null;

if ($method === 'GET' && $action === 'plans') {
    $cfg = billing_config();
    json_response([
        'success' => true,
        'data' => [
            'plans' => public_plans(),
            'months' => BILLING_ALLOWED_MONTHS,
            'currency' => $cfg['currency'],
        ]
    ]);
}

$user = require_user();

function public_order(array $o): array
{
    $plan = plan_def($o['plan_id']);
    return [
        'id' => $o['id'],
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
function payment_info(): array
{
    $c = billing_config();
    return ['card_number' => $c['card_number'], 'card_holder' => $c['card_holder'], 'bank_name' => $c['bank_name'], 'message' => $c['activation_message']];
}
function find_user_order(string $id, string $userId): array
{
    $stmt = db()->prepare('SELECT * FROM payment_orders WHERE id=? AND user_id=? LIMIT 1');
    $stmt->execute([$id, $userId]);
    $o = $stmt->fetch();
    if (!$o)
        error_response('سفارش پیدا نشد.', 404, 'not_found');
    return $o;
}

if ($method === 'GET' && $action === 'status') {
    $plan = effective_plan($user['id']);
    $usage = usage_counts($user['id']);
    $stmt = db()->prepare("SELECT * FROM payment_orders WHERE user_id=? AND status IN ('pending_payment','submitted') ORDER BY created_at DESC LIMIT 1");
    $stmt->execute([$user['id']]);
    $open = $stmt->fetch() ?: null;
    json_response([
        'success' => true,
        'data' => [
            'plan' => [
                'id' => $plan['id'],
                'name' => $plan['name'],
                'is_paid' => $plan['id'] !== 'free',
                'max_vehicles' => $plan['max_vehicles'],
                'max_services' => $plan['max_services'],
                'reminders' => (bool) $plan['reminders'],
                'sms' => (bool) ($plan['sms'] ?? false),
                'expires_at' => $plan['subscription']['expires_at'] ?? null,
            ],
            'usage' => $usage,
            'can_add_vehicle' => $plan['max_vehicles'] === null || $usage['vehicles'] < (int) $plan['max_vehicles'],
            'can_add_service' => $plan['max_services'] === null || $usage['services'] < (int) $plan['max_services'],
            'open_order' => $open ? public_order($open) : null,
        ]
    ]);
}

if ($action === 'orders' && $orderId === null) {
    if ($method === 'GET') {
        $stmt = db()->prepare('SELECT * FROM payment_orders WHERE user_id=? ORDER BY created_at DESC LIMIT 50');
        $stmt->execute([$user['id']]);
        json_response(['success' => true, 'data' => array_map('public_order', $stmt->fetchAll())]);
    }
    if ($method === 'POST') {
        $d = input();
        $planId = (string) ($d['plan_id'] ?? '');
        $months = filter_var($d['months'] ?? null, FILTER_VALIDATE_INT);
        if (!is_paid_plan($planId))
            error_response('پلن انتخاب‌شده معتبر نیست.', 422, 'invalid_plan');
        if ($months === false || !in_array((int) $months, BILLING_ALLOWED_MONTHS, true))
            error_response('مدت انتخاب‌شده معتبر نیست (۱، ۳، ۶ یا ۱۲ ماه).', 422, 'invalid_months');
        $order = create_payment_order($user['id'], $planId, (int) $months);
        json_response(['success' => true, 'data' => ['order' => public_order($order), 'payment' => payment_info()]], 201);
    }
}

if ($action === 'orders' && $orderId !== null) {
    $order = find_user_order($orderId, $user['id']);
    if ($method === 'GET' && $sub === null) {
        json_response(['success' => true, 'data' => ['order' => public_order($order), 'payment' => payment_info()]]);
    }
    if ($method === 'POST' && $sub === 'submit') {
        if (!in_array($order['status'], ['pending_payment', 'submitted'], true))
            error_response('این سفارش قابل اعلام پرداخت نیست.', 409, 'invalid_state');
        $d = input();
        $tracking = clean_string($d['tracking_code'] ?? null, 64);
        $last4 = preg_replace('/\D+/', '', strtr((string) ($d['card_last4'] ?? ''), ['۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9'])) ?? '';
        $payer = clean_string($d['payer_name'] ?? null, 120);
        $paidAt = clean_string($d['paid_at'] ?? null, 40);
        if (!$tracking || mb_strlen($tracking) < 4)
            error_response('شماره پیگیری/مرجع واریز را وارد کنید.', 422);
        if (strlen($last4) !== 4)
            error_response('چهار رقم آخر کارت واریزکننده را وارد کنید.', 422);
        db()->prepare("UPDATE payment_orders SET status='submitted', tracking_code=?, card_last4=?, payer_name=?, paid_at=?, submitted_at=UTC_TIMESTAMP() WHERE id=? AND user_id=?")
            ->execute([$tracking, $last4, $payer, $paidAt, $order['id'], $user['id']]);
        $fresh = find_user_order($order['id'], $user['id']);
        $plan = plan_def($fresh['plan_id']);
        foreach (sms_admin_phones() as $adminPhone) {
            sms_send($adminPhone, 'مراقب خودرو: اعلام واریز جدید ' . number_format((int) $fresh['amount']) . ' تومان برای پلن ' . ($plan['name'] ?? '') . ' (' . (int) $fresh['months'] . ' ماه). پیگیری: ' . $tracking, 'payment_submitted_admin');
        }
        if (!empty($user['phone'])) {
            sms_send((string) $user['phone'], 'مراقب خودرو: اعلام پرداخت شما ثبت شد. بعد از تطبیق واریز، حداکثر طی ۱ ساعت حساب شما فعال می‌شود.', 'payment_submitted_user');
        }
        json_response(['success' => true, 'data' => ['order' => public_order($fresh), 'payment' => payment_info()]]);
    }
    if ($method === 'POST' && $sub === 'cancel') {
        if ($order['status'] !== 'pending_payment')
            error_response('فقط سفارش پرداخت‌نشده قابل لغو است.', 409, 'invalid_state');
        db()->prepare("UPDATE payment_orders SET status='cancelled' WHERE id=? AND user_id=?")->execute([$order['id'], $user['id']]);
        json_response(['success' => true, 'data' => null]);
    }
}

error_response('عملیات پرداخت پیدا نشد.', 404, 'not_found');
