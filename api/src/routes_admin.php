<?php
declare(strict_types=1);
/** @var Router $router */

$router->get('/api/admin/dashboard', function () {
    require_role('admin');
    $n = fn(string $sql) => (int)q($sql)->fetchColumn();
    return [
        'stats' => [
            'students'        => $n('SELECT COUNT(*) FROM students'),
            'allotted'        => $n('SELECT COUNT(*) FROM bookings'),
            'rooms'           => $n('SELECT COUNT(*) FROM rooms'),
            'beds_total'      => $n('SELECT COALESCE(SUM(seater), 0) FROM rooms'),
            'courses'         => $n('SELECT COUNT(*) FROM courses'),
            'pending_leaves'  => $n("SELECT COUNT(*) FROM leaves WHERE status = 'pending'"),
            'open_tickets'    => $n("SELECT COUNT(*) FROM tickets WHERE status <> 'resolved'"),
            'monthly_revenue' => $n('SELECT COALESCE(SUM(fees_per_month + IF(food, ' . FOOD_FEE_PER_MONTH . ', 0)), 0) FROM bookings'),
        ],
        'counts' => hostel_counts(),
        'rooms' => rooms_with_occupancy(),
        'tickets_by_category' => q("SELECT category, COUNT(*) AS n FROM tickets WHERE status <> 'resolved' GROUP BY category")->fetchAll(),
    ];
});

/* ---- rooms ---- */
$roomRules = ['room_no' => 'required,int,min:1', 'seater' => 'required,int,min:1,max:10', 'fees_per_month' => 'required,int,min:0'];
$router->get('/api/admin/rooms', function () { require_role('admin'); return rooms_with_occupancy(); });
$router->post('/api/admin/rooms', function () use ($roomRules) {
    require_role('admin');
    $in = validate(body(), $roomRules);
    q('INSERT INTO rooms (room_no, seater, fees_per_month) VALUES (?, ?, ?)', [$in['room_no'], $in['seater'], $in['fees_per_month']]);
    return ['id' => (int)db()->lastInsertId()];
});
$router->put('/api/admin/rooms/{id}', function ($p) use ($roomRules) {
    require_role('admin');
    $in = validate(body(), $roomRules);
    $occupied = (int)q('SELECT COUNT(*) FROM bookings WHERE room_id = ?', [$p['id']])->fetchColumn();
    if ($in['seater'] < $occupied) {
        throw new HttpError(422, 'Please fix the highlighted fields', ['seater' => "$occupied students already live here"]);
    }
    q('UPDATE rooms SET room_no = ?, seater = ?, fees_per_month = ? WHERE id = ?', [$in['room_no'], $in['seater'], $in['fees_per_month'], $p['id']]);
});
$router->delete('/api/admin/rooms/{id}', function ($p) {
    require_role('admin');
    if ((int)q('SELECT COUNT(*) FROM bookings WHERE room_id = ?', [$p['id']])->fetchColumn()) {
        throw new HttpError(409, 'This room has students in it. Move them first.');
    }
    q('DELETE FROM rooms WHERE id = ?', [$p['id']]);
});

/* ---- courses ---- */
$courseRules = ['code' => 'required,max:20', 'short_name' => 'required,max:50', 'full_name' => 'required,max:255'];
$router->get('/api/admin/courses', function () {
    require_role('admin');
    return q('SELECT c.*, COUNT(b.id) AS students FROM courses c LEFT JOIN bookings b ON b.course_id = c.id
              GROUP BY c.id ORDER BY c.short_name')->fetchAll();
});
$router->post('/api/admin/courses', function () use ($courseRules) {
    require_role('admin');
    $in = validate(body(), $courseRules);
    q('INSERT INTO courses (code, short_name, full_name) VALUES (?, ?, ?)', [$in['code'], $in['short_name'], $in['full_name']]);
    return ['id' => (int)db()->lastInsertId()];
});
$router->put('/api/admin/courses/{id}', function ($p) use ($courseRules) {
    require_role('admin');
    $in = validate(body(), $courseRules);
    q('UPDATE courses SET code = ?, short_name = ?, full_name = ? WHERE id = ?', [$in['code'], $in['short_name'], $in['full_name'], $p['id']]);
});
$router->delete('/api/admin/courses/{id}', function ($p) {
    require_role('admin');
    q('DELETE FROM courses WHERE id = ?', [$p['id']]); // FK blocks deletion if a booking uses it (409)
});

/* ---- students ---- */
$router->get('/api/admin/students', function () {
    require_role('admin');
    return q('SELECT s.id, s.reg_no, s.first_name, s.middle_name, s.last_name, s.gender, s.contact_no, s.email, s.created_at,
                     b.id AS booking_id, r.room_no, r.seater, c.short_name AS course, b.stay_from, b.duration_months
              FROM students s LEFT JOIN bookings b ON b.student_id = s.id
              LEFT JOIN rooms r ON r.id = b.room_id LEFT JOIN courses c ON c.id = b.course_id
              ORDER BY s.id DESC')->fetchAll();
});
$router->get('/api/admin/students/{id}', function ($p) {
    require_role('admin');
    $s = q('SELECT id, reg_no, first_name, middle_name, last_name, gender, contact_no, email, created_at
            FROM students WHERE id = ?', [$p['id']])->fetch();
    if (!$s) throw new HttpError(404, 'Student not found');
    $s['booking'] = booking_for($p['id']);
    $s['leaves'] = q('SELECT id, leave_from, leave_to, status FROM leaves WHERE student_id = ? ORDER BY id DESC LIMIT 10', [$p['id']])->fetchAll();
    $s['tickets'] = q('SELECT id, type, category, status, created_at FROM tickets WHERE student_id = ? ORDER BY id DESC LIMIT 10', [$p['id']])->fetchAll();
    return $s;
});
$router->post('/api/admin/students', function () {
    require_role('admin');
    $in = validate(body(), STUDENT_RULES + ['password' => 'required,min:8,max:72']);
    q('INSERT INTO students (reg_no, first_name, middle_name, last_name, gender, contact_no, email, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [$in['reg_no'], $in['first_name'], $in['middle_name'] ?? '', $in['last_name'], $in['gender'],
         $in['contact_no'], $in['email'], password_hash($in['password'], PASSWORD_DEFAULT)]);
    return ['id' => (int)db()->lastInsertId()];
});
$router->delete('/api/admin/students/{id}', function ($p) {
    require_role('admin');
    q('DELETE FROM students WHERE id = ?', [$p['id']]);
});

/* ---- room allotment ---- */
$router->post('/api/admin/bookings', function () {
    require_role('admin');
    $in = validate(body(), [
        'student_id' => 'required,int', 'room_id' => 'required,int', 'course_id' => 'required,int',
        'food' => 'required,bool', 'stay_from' => 'required,date', 'duration_months' => 'required,int,min:1,max:24',
        'emergency_contact' => 'required,phone', 'guardian_name' => 'required,max:150',
        'guardian_relation' => 'required,max:50', 'guardian_contact' => 'required,phone',
        'corr_address' => 'required,max:255', 'corr_city' => 'required,max:100', 'corr_state' => 'max:100', 'corr_pincode' => 'required,pincode',
        'perm_address' => 'required,max:255', 'perm_city' => 'required,max:100', 'perm_state' => 'max:100', 'perm_pincode' => 'required,pincode',
    ]);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        // lock the room row so two admins can't fill the last bed at the same time
        $room = q('SELECT id, seater, fees_per_month FROM rooms WHERE id = ? FOR UPDATE', [$in['room_id']])->fetch();
        if (!$room) throw new HttpError(422, 'Please fix the highlighted fields', ['room_id' => 'Room not found']);
        $occupied = (int)q('SELECT COUNT(*) FROM bookings WHERE room_id = ?', [$room['id']])->fetchColumn();
        if ($occupied >= (int)$room['seater']) {
            throw new HttpError(422, 'Please fix the highlighted fields', ['room_id' => 'This room is full']);
        }
        if (q('SELECT 1 FROM bookings WHERE student_id = ?', [$in['student_id']])->fetch()) {
            throw new HttpError(422, 'Please fix the highlighted fields', ['student_id' => 'This student already has a room']);
        }
        $in += ['corr_state' => '', 'perm_state' => '']; // the original form had no state field
        $cols = array_keys($in);
        q('INSERT INTO bookings (' . implode(',', $cols) . ', fees_per_month) VALUES (' . rtrim(str_repeat('?,', count($cols)), ',') . ', ?)',
            [...array_map(fn($v) => is_bool($v) ? (int)$v : $v, array_values($in)), $room['fees_per_month']]);
        $id = (int)$pdo->lastInsertId();
        $pdo->commit();
        return ['id' => $id];
    } catch (Throwable $e) {
        $pdo->rollBack();
        throw $e;
    }
});
$router->delete('/api/admin/bookings/{id}', function ($p) {
    require_role('admin');
    q('DELETE FROM bookings WHERE id = ?', [$p['id']]);
});

$router->get('/api/admin/rooms/{id}', function ($p) {
    require_role('admin');
    $r = q('SELECT id, room_no, seater, fees_per_month, created_at FROM rooms WHERE id = ?', [$p['id']])->fetch();
    if (!$r) throw new HttpError(404, 'Room not found');
    return $r;
});
$router->get('/api/admin/courses/{id}', function ($p) {
    require_role('admin');
    $c = q('SELECT id, code, short_name, full_name, created_at FROM courses WHERE id = ?', [$p['id']])->fetch();
    if (!$c) throw new HttpError(404, 'Course not found');
    return $c;
});

/* ---- student login history (admin dashboard "Last Activity" table) ---- */
$router->get('/api/admin/logins', function () {
    require_role('admin');
    return q("SELECT l.id, s.email, l.created_at FROM login_logs l JOIN students s ON s.id = l.user_id
              WHERE l.user_type = 'student' ORDER BY l.id DESC LIMIT 500")->fetchAll();
});

/* ---- admin profile ---- */
$router->get('/api/admin/profile', function () {
    $u = require_role('admin');
    return q('SELECT username, email, created_at, updated_at FROM admins WHERE id = ?', [$u['id']])->fetch();
});
$router->put('/api/admin/profile', function () {
    $u = require_role('admin');
    $in = validate(body(), ['email' => 'required,email,max:255']);
    q('UPDATE admins SET email = ? WHERE id = ?', [$in['email'], $u['id']]);
    return ['ok' => true];
});

/* ---- leave approvals ---- */
$router->get('/api/admin/leaves', function () {
    require_role('admin');
    $status = $_GET['status'] ?? '';
    $where = in_array($status, ['pending', 'approved', 'rejected'], true) ? 'WHERE l.status = ?' : '';
    return q("SELECT l.*, s.reg_no, CONCAT(s.first_name, ' ', s.last_name) AS student, r.room_no
              FROM leaves l JOIN students s ON s.id = l.student_id
              LEFT JOIN bookings b ON b.student_id = s.id LEFT JOIN rooms r ON r.id = b.room_id
              $where ORDER BY (l.status = 'pending') DESC, l.id DESC", $where ? [$status] : [])->fetchAll();
});
$router->patch('/api/admin/leaves/{id}', function ($p) {
    require_role('admin');
    $in = validate(body(), ['status' => 'required,in:approved|rejected', 'admin_note' => 'max:500']);
    q('UPDATE leaves SET status = ?, admin_note = ?, decided_at = NOW() WHERE id = ?', [$in['status'], $in['admin_note'] ?? null, $p['id']]);
});

$router->delete('/api/admin/leaves/{id}', function ($p) {
    require_role('admin');
    q('DELETE FROM leaves WHERE id = ?', [$p['id']]);
});

/* ---- enquiries and complaints ---- */
$router->get('/api/admin/tickets', function () {
    require_role('admin');
    $status = $_GET['status'] ?? '';
    $where = in_array($status, ['open', 'in_progress', 'resolved'], true) ? 'WHERE t.status = ?' : '';
    return q("SELECT t.*, s.reg_no, CONCAT(s.first_name, ' ', s.last_name) AS student, r.room_no
              FROM tickets t JOIN students s ON s.id = t.student_id
              LEFT JOIN bookings b ON b.student_id = s.id LEFT JOIN rooms r ON r.id = b.room_id
              $where ORDER BY FIELD(t.status, 'open', 'in_progress', 'resolved'), t.id DESC", $where ? [$status] : [])->fetchAll();
});
$router->patch('/api/admin/tickets/{id}', function ($p) {
    require_role('admin');
    $in = validate(body(), ['status' => 'required,in:open|in_progress|resolved', 'admin_response' => 'max:1000']);
    q('UPDATE tickets SET status = ?, admin_response = ? WHERE id = ?', [$in['status'], $in['admin_response'] ?? null, $p['id']]);
});

$router->delete('/api/admin/tickets/{id}', function ($p) {
    require_role('admin');
    q('DELETE FROM tickets WHERE id = ?', [$p['id']]);
});

$router->put('/api/admin/password', fn() => change_password('admins', require_role('admin')['id']));

/* ---- room suggestions for allotment ----
 * Ranks rooms for one student: hard filters (free bed, no residents of another gender),
 * then a score from budget fit, classmates (same course), shared food plan and filling
 * part-occupied rooms first. Every point added comes with a human-readable reason.
 */
$router->get('/api/admin/room-suggestions', function () {
    require_role('admin');
    $in = validate($_GET, ['student_id' => 'required,int', 'course_id' => 'int', 'budget' => 'int,min:0', 'food' => 'in:0|1']);
    $student = q('SELECT id, gender FROM students WHERE id = ?', [$in['student_id']])->fetch();
    if (!$student) throw new HttpError(404, 'Student not found');
    $courseId = $in['course_id'] ?? null;
    $budget = $in['budget'] ?? null;
    $food = isset($in['food']) ? (bool)$in['food'] : null;

    $residents = q('SELECT b.room_id, s.gender, b.course_id, b.food, c.short_name AS course
                    FROM bookings b JOIN students s ON s.id = b.student_id JOIN courses c ON c.id = b.course_id')->fetchAll();
    $byRoom = [];
    foreach ($residents as $r) { $byRoom[$r['room_id']][] = $r; }

    $out = [];
    foreach (rooms_with_occupancy() as $room) {
        $people = $byRoom[$room['id']] ?? [];
        if ((int)$room['available'] <= 0) continue;
        $otherGender = array_filter($people, fn($p) => $p['gender'] !== $student['gender']);
        if ($otherGender) continue;

        $score = 0; $reasons = [];
        $fee = (int)$room['fees_per_month'];
        if ($budget !== null) {
            if ($fee <= $budget) { $score += 40; $reasons[] = "Within budget (₹$fee ≤ ₹$budget)"; }
            else { $over = $fee - $budget; $score -= min(40, intdiv($over, 25)); $reasons[] = "₹$over over budget"; }
        }
        $mates = $courseId ? array_values(array_filter($people, fn($p) => (int)$p['course_id'] === $courseId)) : [];
        $classmates = count($mates);
        if ($classmates) {
            $score += min(30, 15 * $classmates);
            $reasons[] = $classmates . ' classmate' . ($classmates > 1 ? 's' : '') . " ({$mates[0]['course']})";
        }
        if ($food !== null && $people) {
            $same = count(array_filter($people, fn($p) => (bool)$p['food'] === $food));
            if ($same) { $score += 5 * $same; $reasons[] = "$same roommate" . ($same > 1 ? 's' : '') . ' on the same food plan'; }
        }
        if ($people) { $score += 5; $reasons[] = 'Fills a part-occupied room'; }
        else { $reasons[] = 'Empty room'; }
        $reasons[] = $room['available'] . ' of ' . $room['seater'] . ' beds free';

        $out[] = $room + ['score' => $score, 'reasons' => $reasons, 'classmates' => $classmates];
    }
    usort($out, fn($a, $b) => $b['score'] <=> $a['score'] ?: $a['fees_per_month'] <=> $b['fees_per_month']);
    return ['suggestions' => array_slice($out, 0, 5)];
});
