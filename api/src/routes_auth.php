<?php
declare(strict_types=1);
/** @var Router $router */

$router->get('/api/health', function () {
    q('SELECT 1');
    return ['ok' => true];
});

$router->post('/api/auth/student/login', function () {
    $in = validate(body(), ['email' => 'required,email', 'password' => 'required']);
    throttle_login('student', $in['email']);
    $row = q('SELECT id, first_name, last_name, password_hash FROM students WHERE email = ?', [$in['email']])->fetch();
    if (!$row || !password_verify($in['password'], $row['password_hash'])) login_failed('student', $in['email']);
    clear_login_failures('student', $in['email']);
    if (password_needs_rehash($row['password_hash'], PASSWORD_DEFAULT)) {
        q('UPDATE students SET password_hash = ? WHERE id = ?', [password_hash($in['password'], PASSWORD_DEFAULT), $row['id']]);
    }
    return ['user' => login_ok('student', $row, "{$row['first_name']} {$row['last_name']}")];
});

$router->post('/api/auth/student/register', function () {
    $in = validate(body(), STUDENT_RULES + ['password' => 'required,min:8,max:72']);
    q('INSERT INTO students (reg_no, first_name, middle_name, last_name, gender, contact_no, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$in['reg_no'], $in['first_name'], $in['middle_name'] ?? '', $in['last_name'], $in['gender'],
         $in['contact_no'], $in['email'], password_hash($in['password'], PASSWORD_DEFAULT)]);
    $row = ['id' => (int)db()->lastInsertId()];
    return ['user' => login_ok('student', $row, "{$in['first_name']} {$in['last_name']}")];
});

$router->post('/api/auth/admin/login', function () {
    $in = validate(body(), ['username' => 'required', 'password' => 'required']);
    throttle_login('admin', $in['username']);
    $row = q('SELECT id, username, password_hash FROM admins WHERE username = ?', [$in['username']])->fetch();
    if (!$row || !password_verify($in['password'], $row['password_hash'])) login_failed('admin', $in['username']);
    clear_login_failures('admin', $in['username']);
    return ['user' => login_ok('admin', $row, $row['username'])];
});

$router->post('/api/auth/logout', function () {
    $_SESSION = [];
    session_destroy();
    return ['ok' => true];
});

$router->get('/api/auth/me', fn() => ['user' => current_user()]);

/** Shared lookup data for forms */
$router->get('/api/meta', function () {
    if (!current_user()) throw new HttpError(401, 'Please sign in');
    return [
        'courses' => q('SELECT id, code, short_name, full_name FROM courses ORDER BY short_name')->fetchAll(),
        'states'  => q('SELECT name FROM states ORDER BY name')->fetchAll(PDO::FETCH_COLUMN),
        'rooms'   => rooms_with_occupancy(),
        'food_fee_per_month' => FOOD_FEE_PER_MONTH,
    ];
});

const STUDENT_RULES = [
    'reg_no'      => 'required,max:50',
    'first_name'  => 'required,max:100',
    'middle_name' => 'max:100',
    'last_name'   => 'required,max:100',
    'gender'      => 'required,in:Male|Female|Other',
    'contact_no'  => 'required,phone',
    'email'       => 'required,email,max:255',
];

/** The counter cards on both dashboards (Registered Students, Total Rooms, Booked Rooms, Featured Courses). */
function hostel_counts(): array {
    $n = fn(string $sql) => (int)q($sql)->fetchColumn();
    return [
        'students' => $n('SELECT COUNT(*) FROM students'),
        'rooms'    => $n('SELECT COUNT(*) FROM rooms'),
        'booked'   => $n('SELECT COUNT(*) FROM bookings'),
        'courses'  => $n('SELECT COUNT(*) FROM courses'),
    ];
}

function rooms_with_occupancy(): array {
    return array_map(fn($r) => $r + ['available' => (int)$r['seater'] - (int)$r['occupied']], q(
        'SELECT r.id, r.room_no, r.seater, r.fees_per_month, r.created_at, COUNT(b.id) AS occupied
         FROM rooms r LEFT JOIN bookings b ON b.room_id = r.id
         GROUP BY r.id ORDER BY r.room_no')->fetchAll());
}

function total_fees(array $b): int {
    return ((int)$b['fees_per_month'] + ($b['food'] ? FOOD_FEE_PER_MONTH : 0)) * (int)$b['duration_months'];
}
