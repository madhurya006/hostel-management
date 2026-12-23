<?php
declare(strict_types=1);

/* ---------- config (env vars, with XAMPP-friendly defaults) ---------- */
function env(string $key, string $default = ''): string {
    $v = getenv($key);
    return ($v === false || $v === '') ? $default : $v;
}

$envFile = __DIR__ . '/../.env';
if (is_readable($envFile)) {
    foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
        if (str_starts_with(trim($line), '#') || !str_contains($line, '=')) continue;
        [$k, $v] = array_map('trim', explode('=', $line, 2));
        if (getenv($k) === false) putenv("$k=$v");
    }
}

const FOOD_FEE_PER_MONTH = 211;

/* ---------- database ---------- */
function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            env('DB_HOST', '127.0.0.1'), env('DB_PORT', '3306'), env('DB_NAME', 'hostel_management'));
        $pdo = new PDO($dsn, env('DB_USER', 'root'), env('DB_PASS', ''), [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
    }
    return $pdo;
}

function q(string $sql, array $params = []): PDOStatement {
    $st = db()->prepare($sql);
    $st->execute($params);
    return $st;
}

/* ---------- HTTP helpers ---------- */
final class HttpError extends Exception {
    public function __construct(public int $status, string $message, public array $fields = []) {
        parent::__construct($message);
    }
}

function json_out(mixed $data, int $status = 200): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function body(): array {
    static $data = null;
    if ($data === null) {
        $raw = file_get_contents('php://input') ?: '';
        $data = $raw === '' ? [] : json_decode($raw, true);
        if (!is_array($data)) throw new HttpError(400, 'Request body must be JSON');
    }
    return $data;
}

/**
 * Tiny validator. Rules: required, email, int, min:n, max:n, in:a|b, date, phone, pincode.
 * Returns only the validated fields, trimmed.
 */
function validate(array $input, array $rules): array {
    $out = [];
    $errors = [];
    foreach ($rules as $field => $ruleStr) {
        $rules_ = explode(',', $ruleStr);
        $v = $input[$field] ?? null;
        if (is_string($v)) $v = trim($v);
        $required = in_array('required', $rules_, true);
        if ($v === null || $v === '') {
            if ($required) $errors[$field] = 'This field is required';
            elseif (array_key_exists($field, $input)) $out[$field] = '';
            continue;
        }
        $isInt = in_array('int', $rules_, true);
        foreach ($rules_ as $r) {
            [$name, $arg] = array_pad(explode(':', $r, 2), 2, null);
            $err = match ($name) {
                'email'   => filter_var($v, FILTER_VALIDATE_EMAIL) ? null : 'Enter a valid email',
                'int'     => filter_var($v, FILTER_VALIDATE_INT) !== false ? null : 'Must be a whole number',
                'bool'    => is_bool($v) || in_array($v, [0, 1, '0', '1'], true) ? null : 'Must be true or false',
                'min'     => $isInt ? ((int)$v < (int)$arg ? "Must be at least $arg" : null)
                                    : (mb_strlen((string)$v) < (int)$arg ? "Must be at least $arg characters" : null),
                'max'     => $isInt ? ((int)$v > (int)$arg ? "Must be at most $arg" : null)
                                    : (mb_strlen((string)$v) > (int)$arg ? "Must be at most $arg characters" : null),
                'in'      => in_array($v, explode('|', $arg), true) ? null : 'Invalid value',
                'date'    => (DateTime::createFromFormat('Y-m-d', (string)$v) ?: null)?->format('Y-m-d') === $v ? null : 'Use YYYY-MM-DD',
                'phone'   => preg_match('/^\+?\d{10,13}$/', (string)$v) ? null : 'Enter a 10-13 digit phone number',
                'pincode' => preg_match('/^\d{6}$/', (string)$v) ? null : 'Enter a 6-digit PIN code',
                default   => null,
            };
            if ($err) { $errors[$field] = $err; break; }
        }
        if (!isset($errors[$field])) {
            $out[$field] = match (true) {
                $isInt => (int)$v,
                in_array('bool', $rules_, true) => (bool)$v,
                default => $v,
            };
        }
    }
    if ($errors) throw new HttpError(422, 'Please fix the highlighted fields', $errors);
    return $out;
}

/* ---------- auth ---------- */
function start_session(): void {
    session_name('hostel_sid');
    session_set_cookie_params([
        'lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict',
        // Hosts such as Render end HTTPS at their proxy and say so in this header.
        'secure' => (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https',
    ]);
    session_start();
}

function current_user(): ?array {
    return $_SESSION['user'] ?? null;
}

/** @return array the logged-in user, or throws 401/403 */
function require_role(string $role): array {
    $u = current_user();
    if (!$u) throw new HttpError(401, 'Please sign in');
    if ($u['role'] !== $role) throw new HttpError(403, 'You do not have access to this');
    return $u;
}

function client_ip(): string {
    return substr($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0', 0, 45);
}

const LOGIN_MAX_FAILURES = 5;
const LOGIN_LOCK_SECONDS = 60;

/** One row per account and address. Kept in the database, so clearing cookies does not reset it. */
function login_key(string $role, string $login): string {
    return hash('sha256', $role . '|' . mb_strtolower($login) . '|' . client_ip());
}

function throttle_login(string $role, string $login): void {
    q('CREATE TABLE IF NOT EXISTS login_attempts (
         login_key CHAR(64) PRIMARY KEY, failures INT NOT NULL, last_failure INT UNSIGNED NOT NULL
       ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    q('DELETE FROM login_attempts WHERE last_failure < ?', [time() - LOGIN_LOCK_SECONDS]);
    $row = q('SELECT failures, last_failure FROM login_attempts WHERE login_key = ?', [login_key($role, $login)])->fetch();
    if ($row && (int)$row['failures'] >= LOGIN_MAX_FAILURES) {
        $wait = max(1, (int)$row['last_failure'] + LOGIN_LOCK_SECONDS - time());
        throw new HttpError(429, "Too many failed attempts. Try again in $wait seconds.");
    }
}

function login_failed(string $role, string $login): never {
    q('INSERT INTO login_attempts (login_key, failures, last_failure) VALUES (?, 1, ?)
       ON DUPLICATE KEY UPDATE failures = failures + 1, last_failure = VALUES(last_failure)',
        [login_key($role, $login), time()]);
    throw new HttpError(401, 'Incorrect credentials');
}

function clear_login_failures(string $role, string $login): void {
    q('DELETE FROM login_attempts WHERE login_key = ?', [login_key($role, $login)]);
}

function login_ok(string $role, array $row, string $name): array {
    session_regenerate_id(true);
    $_SESSION['user'] = ['role' => $role, 'id' => (int)$row['id'], 'name' => $name];
    q('INSERT INTO login_logs (user_type, user_id, ip, user_agent) VALUES (?, ?, ?, ?)',
        [$role, $row['id'], client_ip(), substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255)]);
    return $_SESSION['user'];
}

/* ---------- routing ---------- */
final class Router {
    private array $routes = [];
    public function add(string $method, string $pattern, callable $handler): void {
        $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>\d+)', $pattern) . '$#';
        $this->routes[] = [$method, $regex, $handler];
    }
    public function get(string $p, callable $h): void { $this->add('GET', $p, $h); }
    public function post(string $p, callable $h): void { $this->add('POST', $p, $h); }
    public function put(string $p, callable $h): void { $this->add('PUT', $p, $h); }
    public function patch(string $p, callable $h): void { $this->add('PATCH', $p, $h); }
    public function delete(string $p, callable $h): void { $this->add('DELETE', $p, $h); }

    public function dispatch(string $method, string $path): never {
        $allowed = false;
        foreach ($this->routes as [$m, $regex, $handler]) {
            if (!preg_match($regex, $path, $match)) continue;
            $allowed = true;
            if ($m !== $method) continue;
            $params = array_map('intval', array_filter($match, 'is_string', ARRAY_FILTER_USE_KEY));
            json_out($handler($params) ?? ['ok' => true]);
        }
        throw new HttpError($allowed ? 405 : 404, $allowed ? 'Method not allowed' : 'Not found');
    }
}
