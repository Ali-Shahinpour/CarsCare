<?php
declare(strict_types=1);

$config = require __DIR__ . '/../config/config.php';

function config(string $key, mixed $default = null): mixed
{
    global $config;
    $value = $config;
    foreach (explode('.', $key) as $part) {
        if (!is_array($value) || !array_key_exists($part, $value))
            return $default;
        $value = $value[$part];
    }
    return $value;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO)
        return $pdo;
    $db = config('db');
    $dsn = sprintf('mysql:host=%s;dbname=%s;charset=%s', $db['host'], $db['name'], $db['charset']);
    $pdo = new PDO($dsn, $db['user'], $db['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $pdo;
}

function json_response(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function error_response(string $message, int $status = 400, string $code = 'bad_request'): never
{
    json_response(['success' => false, 'error' => ['code' => $code, 'message' => $message]], $status);
}

function input(): array
{
    $raw = file_get_contents('php://input') ?: '';
    if ($raw === '')
        return [];
    $data = json_decode($raw, true);
    if (!is_array($data))
        error_response('داده ارسالی معتبر نیست.', 400, 'invalid_json');
    return $data;
}

function request_method(): string
{
    return strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
}
function path_segments(): array
{
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $path = preg_replace('#^/api/?#', '', $path) ?? '';
    return array_values(array_filter(explode('/', trim($path, '/')), fn($v) => $v !== ''));
}
function uuid(): string
{
    $data = random_bytes(16);
    $data[6] = chr((ord($data[6]) & 0x0f) | 0x40);
    $data[8] = chr((ord($data[8]) & 0x3f) | 0x80);
    return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
}
function normalize_email(string $email): string
{
    return strtolower(trim($email));
}
function valid_email(string $email): bool
{
    return filter_var($email, FILTER_VALIDATE_EMAIL) !== false;
}
function valid_date(?string $value): bool
{
    return $value === null || (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/', $value);
}
function clean_string(mixed $value, int $max = 255): ?string
{
    if ($value === null)
        return null;
    $value = trim((string) $value);
    return $value === '' ? null : mb_substr($value, 0, $max);
}
function positive_int_or_null(mixed $value): ?int
{
    if ($value === null || $value === '')
        return null;
    if (filter_var($value, FILTER_VALIDATE_INT) === false || (int) $value < 0)
        error_response('عدد وارد شده معتبر نیست.');
    return (int) $value;
}
function decimal_or_null(mixed $value): ?float
{
    if ($value === null || $value === '')
        return null;
    if (!is_numeric($value) || (float) $value < 0)
        error_response('مبلغ وارد شده معتبر نیست.');
    return round((float) $value, 2);
}

function set_security_headers(): void
{
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Cache-Control: no-store');
}

function handle_cors(): void
{
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = config('allowed_origins', []);
    if ($origin !== '' && in_array($origin, $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Access-Control-Allow-Credentials: true');
        header('Vary: Origin');
    }
    if (request_method() === 'OPTIONS') {
        header('Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, X-Requested-With');
        exit;
    }
    if (in_array(request_method(), ['POST', 'PATCH', 'DELETE'], true) && $origin !== '' && !in_array($origin, $allowed, true)) {
        error_response('درخواست از مبدأ غیرمجاز رد شد.', 403, 'forbidden_origin');
    }
}

function send_session_cookie(string $token, int $expires): void
{
    setcookie(config('cookie_name', 'carscare_session'), $token, [
        'expires' => $expires,
        'path' => '/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
}
function clear_session_cookie(): void
{
    setcookie(config('cookie_name', 'carscare_session'), '', [
        'expires' => time() - 3600,
        'path' => '/',
        'secure' => true,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);
}

function create_session(string $userId): void
{
    $token = bin2hex(random_bytes(32));
    $hash = hash('sha256', $token);
    $expires = time() + (int) config('session_ttl', 2592000);
    db()->prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, FROM_UNIXTIME(?))')
        ->execute([uuid(), $userId, $hash, $expires]);
    send_session_cookie($token, $expires);
    $_COOKIE[config('cookie_name', 'carscare_session')] = $token; // so current_user() works in this same request
}

function current_user(): ?array
{
    static $loaded = false, $user = null;
    if ($loaded)
        return $user;
    $loaded = true;
    $token = $_COOKIE[config('cookie_name', 'carscare_session')] ?? '';
    if ($token === '')
        return null;
    $stmt = db()->prepare('SELECT u.id, u.email, u.password_hash, u.email_verified_at, u.created_at, u.updated_at, p.full_name, p.phone, p.role FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN profiles p ON p.id=u.id WHERE s.token_hash=? AND s.expires_at > UTC_TIMESTAMP() LIMIT 1');
    $stmt->execute([hash('sha256', $token)]);
    $user = $stmt->fetch() ?: null;
    return $user;
}
function require_user(): array
{
    $user = current_user();
    if (!$user)
        error_response('نشست شما منقضی شده است. لطفاً دوباره وارد شوید.', 401, 'unauthorized');
    return $user;
}
function logout_current_session(): void
{
    $token = $_COOKIE[config('cookie_name', 'carscare_session')] ?? '';
    if ($token !== '')
        db()->prepare('DELETE FROM sessions WHERE token_hash=?')->execute([hash('sha256', $token)]);
    clear_session_cookie();
}

function user_owns(string $table, string $id, string $userId): bool
{
    $allowed = ['vehicles', 'maintenance_records', 'maintenance_reminders'];
    if (!in_array($table, $allowed, true))
        return false;
    $stmt = db()->prepare("SELECT 1 FROM {$table} WHERE id=? AND user_id=? LIMIT 1");
    $stmt->execute([$id, $userId]);
    return (bool) $stmt->fetchColumn();
}
function row(string $table, string $id, string $userId): ?array
{
    if (!user_owns($table, $id, $userId))
        return null;
    $stmt = db()->prepare("SELECT * FROM {$table} WHERE id=? LIMIT 1");
    $stmt->execute([$id]);
    return $stmt->fetch() ?: null;
}

function json_body_response(array $row): never
{
    json_response($row);
}

require __DIR__ . '/plans.php';
require __DIR__ . '/sms.php';
require __DIR__ . '/sms_texts.php';
require __DIR__ . '/schema.php';
require __DIR__ . '/location.php';
require __DIR__ . '/shop.php';

set_security_headers();
handle_cors();
