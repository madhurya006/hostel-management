<?php
declare(strict_types=1);
/** @var Router $router */

/** A student's booking with room, course and computed totals (or null). */
function booking_for(int $studentId): ?array {
    $b = q('SELECT b.*, r.room_no, r.seater, c.short_name AS course, c.full_name AS course_full
            FROM bookings b JOIN rooms r ON r.id = b.room_id JOIN courses c ON c.id = b.course_id
            WHERE b.student_id = ?', [$studentId])->fetch();
    if (!$b) return null;
    $b['food'] = (bool)$b['food'];
    $b['total_fees'] = total_fees($b);
    $b['stay_to'] = (new DateTime($b['stay_from']))->modify("+{$b['duration_months']} months")->format('Y-m-d');
    $b['roommates'] = q('SELECT s.first_name, s.last_name, s.reg_no FROM bookings b JOIN students s ON s.id = b.student_id
                         WHERE b.room_id = ? AND b.student_id <> ?', [$b['room_id'], $studentId])->fetchAll();
    return $b;
}

$router->get('/api/student/dashboard', function () {
    $u = require_role('student');
    $count = fn(string $sql) => (int)q($sql, [$u['id']])->fetchColumn();
    return [
        'booking' => booking_for($u['id']),
        'counts' => hostel_counts(),
        'stats' => [
            'pending_leaves' => $count("SELECT COUNT(*) FROM leaves WHERE student_id = ? AND status = 'pending'"),
            'open_tickets'   => $count("SELECT COUNT(*) FROM tickets WHERE student_id = ? AND status <> 'resolved'"),
            'last_login'     => q("SELECT created_at FROM login_logs WHERE user_type = 'student' AND user_id = ?
                                   ORDER BY id DESC LIMIT 1 OFFSET 1", [$u['id']])->fetchColumn() ?: null,
        ],
    ];
});

$router->get('/api/student/booking', fn() => ['booking' => booking_for(require_role('student')['id'])]);

$router->get('/api/student/profile', function () {
    $u = require_role('student');
    return q('SELECT reg_no, first_name, middle_name, last_name, gender, contact_no, email, created_at, updated_at
              FROM students WHERE id = ?', [$u['id']])->fetch();
});

$router->put('/api/student/profile', function () {
    $u = require_role('student');
    $in = validate(body(), [
        'first_name' => 'required,max:100', 'middle_name' => 'max:100', 'last_name' => 'required,max:100',
        'gender' => 'required,in:Male|Female|Other', 'contact_no' => 'required,phone',
    ]);
    q('UPDATE students SET first_name = ?, middle_name = ?, last_name = ?, gender = ?, contact_no = ? WHERE id = ?',
        [$in['first_name'], $in['middle_name'] ?? '', $in['last_name'], $in['gender'], $in['contact_no'], $u['id']]);
    $_SESSION['user']['name'] = "{$in['first_name']} {$in['last_name']}";
    return ['user' => $_SESSION['user']];
});

function change_password(string $table, int $id): array {
    $in = validate(body(), ['current_password' => 'required', 'new_password' => 'required,min:8,max:72']);
    $hash = q("SELECT password_hash FROM $table WHERE id = ?", [$id])->fetchColumn();
    if (!$hash || !password_verify($in['current_password'], $hash)) {
        throw new HttpError(422, 'Current password is wrong', ['current_password' => 'Current password is wrong']);
    }
    q("UPDATE $table SET password_hash = ? WHERE id = ?", [password_hash($in['new_password'], PASSWORD_DEFAULT), $id]);
    return ['ok' => true];
}

$router->put('/api/student/password', fn() => change_password('students', require_role('student')['id']));

/* ---- temporary leave ---- */
$router->get('/api/student/leaves', function () {
    $u = require_role('student');
    return q('SELECT id, leave_from, leave_to, reason, status, admin_note, created_at, decided_at
              FROM leaves WHERE student_id = ? ORDER BY id DESC', [$u['id']])->fetchAll();
});

$router->post('/api/student/leaves', function () {
    $u = require_role('student');
    $in = validate(body(), ['leave_from' => 'required,date', 'leave_to' => 'required,date', 'reason' => 'required,min:5,max:1000']);
    if ($in['leave_to'] < $in['leave_from']) {
        throw new HttpError(422, 'Please fix the highlighted fields', ['leave_to' => 'Must be on or after the start date']);
    }
    if ($in['leave_from'] < date('Y-m-d')) {
        throw new HttpError(422, 'Please fix the highlighted fields', ['leave_from' => 'Cannot start in the past']);
    }
    // student comes from the session, never from the form (v1 trusted a regNo field from the browser)
    q('INSERT INTO leaves (student_id, leave_from, leave_to, reason) VALUES (?, ?, ?, ?)',
        [$u['id'], $in['leave_from'], $in['leave_to'], $in['reason']]);
    return ['id' => (int)db()->lastInsertId()];
});

/* ---- enquiries and complaints ---- */
$router->get('/api/student/tickets', function () {
    $u = require_role('student');
    return q('SELECT id, type, category, description, status, admin_response, created_at, updated_at
              FROM tickets WHERE student_id = ? ORDER BY id DESC', [$u['id']])->fetchAll();
});

$router->post('/api/student/tickets', function () {
    $u = require_role('student');
    $in = validate(body(), [
        'type' => 'required,in:enquiry|complaint',
        'category' => 'required,in:househelp|maintenance|food|staff|room_related|other',
        'description' => 'required,min:10,max:2000',
    ]);
    q('INSERT INTO tickets (student_id, type, category, description) VALUES (?, ?, ?, ?)',
        [$u['id'], $in['type'], $in['category'], $in['description']]);
    return ['id' => (int)db()->lastInsertId()];
});

$router->get('/api/student/logins', function () {
    $u = require_role('student');
    return q("SELECT l.user_id, l.ip, s.email, l.created_at FROM login_logs l JOIN students s ON s.id = l.user_id
              WHERE l.user_type = 'student' AND l.user_id = ? ORDER BY l.id DESC LIMIT 100", [$u['id']])->fetchAll();
});
