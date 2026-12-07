<?php
declare(strict_types=1);

/*
 * Plans, limits and subscriptions. Every limit is enforced here on the server.
 * Prices/limits come from config.php ('billing' key) with the defaults below,
 * taken from the "Carcare Companion Plans" pricing site (toman / month).
 */

const BILLING_ALLOWED_MONTHS = [1, 3, 6, 12];

function billing_defaults(): array {
    return [
        'currency' => 'تومان',
        'card_number' => '6104337585794231',
        'card_holder' => '',
        'bank_name' => '',
        'activation_message' => 'بعد از واریز طی 1 ساعت آینده حسابش فعال میشه',
        // Percent discount per duration (0 = no discount). Change freely.
        'month_discounts' => [1 => 0, 3 => 0, 6 => 0, 12 => 0],
        'plans' => [
            'free' => [
                'name' => 'رایگان', 'price' => 0,
                'max_vehicles' => 1, 'max_services' => 2, 'reminders' => false, 'sms' => false,
                'features' => ['تعریف ۱ خودرو', 'ثبت حداکثر ۲ سرویس', 'بدون یادآور'],
            ],
            'solo' => [
                'name' => 'پایه', 'price' => 199000,
                'max_vehicles' => 1, 'max_services' => null, 'reminders' => false, 'sms' => false,
                'features' => ['تعریف ۱ خودرو', 'ثبت سرویس‌های دوره‌ای', 'ثبت هزینه‌ها', 'گزارش ماهانه ساده'],
            ],
            'duo' => [
                'name' => 'حرفه‌ای', 'price' => 279000, 'popular' => true,
                'max_vehicles' => 2, 'max_services' => null, 'reminders' => true, 'sms' => true,
                'features' => ['تعریف ۲ خودرو', 'همه امکانات پنل پایه', 'یادآور هوشمند بر اساس کیلومتر و تاریخ', 'یادآور پیامکی'],
            ],
            'fleet' => [
                'name' => 'نامحدود', 'price' => 449000,
                'max_vehicles' => null, 'max_services' => null, 'reminders' => true, 'sms' => true,
                'features' => ['تعریف خودروی نامحدود', 'همه امکانات پنل حرفه‌ای', 'سرویس و یادآور نامحدود'],
            ],
        ],
    ];
}

function billing_config(): array {
    $cfg = array_replace(billing_defaults(), (array)config('billing', []));
    $cfg['plans'] = (array)(config('billing.plans') ?? billing_defaults()['plans']);
    if (!isset($cfg['plans']['free'])) $cfg['plans']['free'] = billing_defaults()['plans']['free'];
    return $cfg;
}

function plan_def(string $planId): ?array {
    $plans = billing_config()['plans'];
    return isset($plans[$planId]) ? array_merge(['id' => $planId], $plans[$planId]) : null;
}

function is_paid_plan(string $planId): bool {
    $p = plan_def($planId);
    return $p !== null && $planId !== 'free' && (int)$p['price'] > 0;
}

/** Server-side price calculation; the client never sends an amount. */
function order_amount(string $planId, int $months): int {
    if (!in_array($months, BILLING_ALLOWED_MONTHS, true)) throw new InvalidArgumentException('invalid_months');
    $p = plan_def($planId);
    if (!$p || !is_paid_plan($planId)) throw new InvalidArgumentException('invalid_plan');
    $discount = (float)(billing_config()['month_discounts'][$months] ?? 0);
    $discount = max(0.0, min(100.0, $discount));
    return (int)round(((int)$p['price']) * $months * (100 - $discount) / 100);
}

function public_plans(): array {
    $cfg = billing_config();
    $out = [];
    foreach ($cfg['plans'] as $id => $p) {
        $prices = [];
        if (is_paid_plan($id)) foreach (BILLING_ALLOWED_MONTHS as $m) $prices[(string)$m] = order_amount($id, $m);
        $out[] = [
            'id' => $id, 'name' => $p['name'], 'monthly_price' => (int)$p['price'],
            'prices' => (object)$prices, 'popular' => (bool)($p['popular'] ?? false),
            'max_vehicles' => $p['max_vehicles'], 'max_services' => $p['max_services'],
            'reminders' => (bool)$p['reminders'], 'sms' => (bool)($p['sms'] ?? false),
            'features' => $p['features'] ?? [],
        ];
    }
    return $out;
}

/** Active paid subscription (expired ones are ignored automatically by time). */
function active_subscription(string $userId): ?array {
    $stmt = db()->prepare("SELECT * FROM subscriptions WHERE user_id=? AND status='active' AND starts_at<=UTC_TIMESTAMP() AND expires_at>UTC_TIMESTAMP() ORDER BY expires_at DESC LIMIT 1");
    $stmt->execute([$userId]);
    $sub = $stmt->fetch() ?: null;
    if ($sub && !plan_def($sub['plan_id'])) return null;
    return $sub;
}

function effective_plan(string $userId): array {
    $sub = active_subscription($userId);
    $plan = $sub ? plan_def($sub['plan_id']) : plan_def('free');
    $plan['subscription'] = $sub ? ['plan_id' => $sub['plan_id'], 'starts_at' => $sub['starts_at'], 'expires_at' => $sub['expires_at']] : null;
    return $plan;
}

function usage_counts(string $userId): array {
    $v = db()->prepare('SELECT COUNT(*) FROM vehicles WHERE user_id=?'); $v->execute([$userId]);
    $s = db()->prepare('SELECT COUNT(*) FROM maintenance_records WHERE user_id=?'); $s->execute([$userId]);
    $r = db()->prepare('SELECT COUNT(*) FROM maintenance_reminders WHERE user_id=?'); $r->execute([$userId]);
    return ['vehicles' => (int)$v->fetchColumn(), 'services' => (int)$s->fetchColumn(), 'reminders' => (int)$r->fetchColumn()];
}

function upgrade_error(string $message): never {
    error_response($message, 403, 'upgrade_required');
}

/** Serialize concurrent creates per user so two parallel requests can't exceed a limit. */
function lock_user_limits(string $userId): void {
    $stmt = db()->prepare('SELECT GET_LOCK(?, 5)');
    $stmt->execute(['carscare_limit_' . $userId]);
    if ((int)$stmt->fetchColumn() !== 1) error_response('سرور مشغول است. دوباره تلاش کنید.', 503, 'busy');
}

function enforce_vehicle_limit(string $userId): void {
    lock_user_limits($userId);
    $plan = effective_plan($userId);
    if ($plan['max_vehicles'] === null) return;
    if (usage_counts($userId)['vehicles'] >= (int)$plan['max_vehicles']) {
        upgrade_error('سقف تعداد خودرو در پلن «' . $plan['name'] . '» (' . (int)$plan['max_vehicles'] . ' خودرو) پر شده است. برای افزودن خودروی بیشتر پلن خود را ارتقا دهید.');
    }
}

function enforce_service_limit(string $userId): void {
    lock_user_limits($userId);
    $plan = effective_plan($userId);
    if ($plan['max_services'] === null) return;
    if (usage_counts($userId)['services'] >= (int)$plan['max_services']) {
        upgrade_error('در پلن «' . $plan['name'] . '» حداکثر ' . (int)$plan['max_services'] . ' سرویس قابل ثبت است. برای ثبت سرویس بیشتر پلن خود را ارتقا دهید.');
    }
}

function require_feature(string $userId, string $feature): void {
    $plan = effective_plan($userId);
    if (empty($plan[$feature])) {
        upgrade_error('یادآورها در پلن «' . $plan['name'] . '» فعال نیستند. برای استفاده از یادآور پلن خود را ارتقا دهید.');
    }
}

/**
 * Activates the plan of an approved order. Same plan => extends from current expiry.
 * Different plan => previous subscription ends now and the new one starts now.
 * Must be called inside a transaction.
 */
function activate_order(PDO $pdo, array $order, string $adminId): array {
    $stmt = $pdo->prepare("SELECT * FROM subscriptions WHERE user_id=? AND status='active' AND expires_at>UTC_TIMESTAMP() ORDER BY expires_at DESC LIMIT 1 FOR UPDATE");
    $stmt->execute([$order['user_id']]);
    $current = $stmt->fetch() ?: null;
    $now = gmdate('Y-m-d H:i:s');
    $start = $now;
    if ($current && $current['plan_id'] === $order['plan_id']) {
        $start = $current['expires_at'];
    } elseif ($current) {
        $pdo->prepare("UPDATE subscriptions SET status='replaced', expires_at=UTC_TIMESTAMP() WHERE id=?")->execute([$current['id']]);
    }
    $expires = (new DateTimeImmutable($start, new DateTimeZone('UTC')))->modify('+' . (int)$order['months'] . ' months')->format('Y-m-d H:i:s');
    $subId = uuid();
    $pdo->prepare("INSERT INTO subscriptions (id,user_id,plan_id,months,order_id,starts_at,expires_at,status,activated_by) VALUES (?,?,?,?,?,?,?,'active',?)")
        ->execute([$subId, $order['user_id'], $order['plan_id'], (int)$order['months'], $order['id'], $start, $expires, $adminId]);
    return ['id' => $subId, 'starts_at' => $start, 'expires_at' => $expires];
}

/** Creates a new unpaid order; older unpaid (not yet declared) orders of the user are cancelled. */
function create_payment_order(string $userId, string $planId, int $months): array {
    $amount = order_amount($planId, $months);
    $pdo = db();
    $pdo->prepare("UPDATE payment_orders SET status='cancelled' WHERE user_id=? AND status='pending_payment'")->execute([$userId]);
    $id = uuid();
    $pdo->prepare("INSERT INTO payment_orders (id,user_id,plan_id,months,amount,status) VALUES (?,?,?,?,?,'pending_payment')")
        ->execute([$id, $userId, $planId, $months, $amount]);
    $stmt = $pdo->prepare('SELECT * FROM payment_orders WHERE id=?'); $stmt->execute([$id]);
    return $stmt->fetch();
}
