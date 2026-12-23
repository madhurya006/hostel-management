-- Demo data. All people below are fictional.
-- Demo logins:  admin / Admin@123     student: aarav@demo.test / Student@123
-- Hashes are bcrypt (password_hash). Change these before any real use.

INSERT INTO admins (username, email, password_hash) VALUES
('admin', 'admin@demo.test', '$2y$10$vvU5P/PyLktQHHduIhYsWeDGzIZKKODwOvp8lxFMm3imhtSrA/AaC');

INSERT INTO courses (code, short_name, full_name) VALUES
('BTH123', 'B.Tech', 'Bachelor of Technology'),
('BCOM18', 'B.Com',  'Bachelor of Commerce'),
('BSC296', 'B.Sc',   'Bachelor of Science'),
('BCA055', 'BCA',    'Bachelor of Computer Applications'),
('MBA101', 'MBA',    'Master of Business Administration');

INSERT INTO rooms (room_no, seater, fees_per_month) VALUES
(100, 5, 1990), (112, 3, 1300), (200, 2, 910), (201, 4, 1650), (202, 2, 1100), (305, 1, 2400);

INSERT INTO states (name) VALUES
('Andhra Pradesh'),('Assam'),('Bihar'),('Delhi'),('Goa'),('Gujarat'),('Haryana'),('Karnataka'),
('Kerala'),('Madhya Pradesh'),('Maharashtra'),('Odisha'),('Punjab'),('Rajasthan'),('Tamil Nadu'),
('Telangana'),('Uttar Pradesh'),('West Bengal');

INSERT INTO students (reg_no, first_name, middle_name, last_name, gender, contact_no, email, password_hash) VALUES
('HS2401', 'Aarav', 'K.', 'Sharma', 'Male',   '9876500001', 'aarav@demo.test', '$2y$10$r9TR3IOQVWkw/55od4DEJeOg/86u5tW.2IyL.W7.ggoWVcXcsxhCS'),
('HS2402', 'Diya',  '',   'Nair',   'Female', '9876500002', 'diya@demo.test',  '$2y$10$r9TR3IOQVWkw/55od4DEJeOg/86u5tW.2IyL.W7.ggoWVcXcsxhCS'),
('HS2403', 'Kabir', 'S.', 'Rao',    'Male',   '9876500003', 'kabir@demo.test', '$2y$10$r9TR3IOQVWkw/55od4DEJeOg/86u5tW.2IyL.W7.ggoWVcXcsxhCS');

INSERT INTO bookings (student_id, room_id, course_id, food, stay_from, duration_months, fees_per_month,
  emergency_contact, guardian_name, guardian_relation, guardian_contact,
  corr_address, corr_city, corr_state, corr_pincode, perm_address, perm_city, perm_state, perm_pincode) VALUES
(1, 3, 1, TRUE,  '2026-07-01', 10, 910,  '9876511111', 'Rohit Sharma', 'Father', '9876522222',
  '12 MG Road', 'Bengaluru', 'Karnataka', '560001', '12 MG Road', 'Bengaluru', 'Karnataka', '560001'),
(2, 5, 4, FALSE, '2026-07-01', 6,  1100,  '9876533333', 'Lakshmi Nair', 'Mother', '9876544444',
  '4 Beach Road', 'Kochi', 'Kerala', '682001', '4 Beach Road', 'Kochi', 'Kerala', '682001');

INSERT INTO leaves (student_id, leave_from, leave_to, reason, status, admin_note, decided_at) VALUES
(1, '2026-10-20', '2026-10-24', 'Going home for Diwali', 'approved', 'Have a safe trip', NOW()),
(1, '2026-12-22', '2026-12-30', 'Family wedding', 'pending', NULL, NULL),
(2, '2026-12-18', '2026-12-19', 'Medical appointment', 'pending', NULL, NULL);

INSERT INTO tickets (student_id, type, category, description, status, admin_response) VALUES
(1, 'complaint', 'maintenance', 'Ceiling fan in room 200 makes a loud noise at high speed.', 'in_progress', 'Electrician scheduled for Friday.'),
(2, 'enquiry', 'food', 'Is a vegetarian-only meal plan available?', 'open', NULL),
(1, 'complaint', 'househelp', 'Room was not cleaned on Monday.', 'resolved', 'Spoke with the housekeeping team. Sorry about that.');
