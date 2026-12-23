-- Hostel Management System schema (MySQL 8 / MariaDB 10.6+)
-- Refactored from the original `hostelmsphp` database: clearer names, foreign keys,
-- bcrypt password hashes, and status workflows for leave and complaint tickets.

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS admins (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(100) NOT NULL UNIQUE,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS students (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  reg_no        VARCHAR(50)  NOT NULL UNIQUE,
  first_name    VARCHAR(100) NOT NULL,
  middle_name   VARCHAR(100) DEFAULT '',
  last_name     VARCHAR(100) NOT NULL,
  gender        ENUM('Male','Female','Other') NOT NULL,
  contact_no    VARCHAR(15)  NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS courses (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  code       VARCHAR(20)  NOT NULL UNIQUE,
  short_name VARCHAR(50)  NOT NULL,
  full_name  VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rooms (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  room_no        INT NOT NULL UNIQUE,
  seater         TINYINT NOT NULL CHECK (seater BETWEEN 1 AND 10),
  fees_per_month INT NOT NULL CHECK (fees_per_month >= 0),
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS states (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One active room allotment per student (was `registration`)
CREATE TABLE IF NOT EXISTS bookings (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  student_id        INT NOT NULL UNIQUE,
  room_id           INT NOT NULL,
  course_id         INT NOT NULL,
  food              BOOLEAN NOT NULL DEFAULT FALSE,
  stay_from         DATE NOT NULL,
  duration_months   TINYINT NOT NULL CHECK (duration_months BETWEEN 1 AND 24),
  fees_per_month    INT NOT NULL,               -- room rent at time of booking
  emergency_contact VARCHAR(15) NOT NULL,
  guardian_name     VARCHAR(150) NOT NULL,
  guardian_relation VARCHAR(50)  NOT NULL,
  guardian_contact  VARCHAR(15)  NOT NULL,
  corr_address      VARCHAR(255) NOT NULL,
  corr_city         VARCHAR(100) NOT NULL,
  corr_state        VARCHAR(100) NOT NULL,
  corr_pincode      VARCHAR(10)  NOT NULL,
  perm_address      VARCHAR(255) NOT NULL,
  perm_city         VARCHAR(100) NOT NULL,
  perm_state        VARCHAR(100) NOT NULL,
  perm_pincode      VARCHAR(10)  NOT NULL,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id)    REFERENCES rooms(id),
  FOREIGN KEY (course_id)  REFERENCES courses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Temporary leave applications (was `student_leaves`), now with an approval workflow
CREATE TABLE IF NOT EXISTS leaves (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  student_id  INT NOT NULL,
  leave_from  DATE NOT NULL,
  leave_to    DATE NOT NULL,
  reason      TEXT NOT NULL,
  status      ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  admin_note  VARCHAR(500) DEFAULT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  decided_at  TIMESTAMP NULL DEFAULT NULL,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Enquiries and complaints (was `student_enquiry_complaint`), now trackable tickets
CREATE TABLE IF NOT EXISTS tickets (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  student_id     INT NOT NULL,
  type           ENUM('enquiry','complaint') NOT NULL,
  category       ENUM('househelp','maintenance','food','staff','room_related','other') NOT NULL,
  description    TEXT NOT NULL,
  status         ENUM('open','in_progress','resolved') NOT NULL DEFAULT 'open',
  admin_response VARCHAR(1000) DEFAULT NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS login_logs (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_type  ENUM('admin','student') NOT NULL,
  user_id    INT NOT NULL,
  ip         VARCHAR(45) NOT NULL,
  user_agent VARCHAR(255) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_type, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Failed sign-ins per account and address, used to slow down password guessing
CREATE TABLE IF NOT EXISTS login_attempts (
  login_key    CHAR(64) PRIMARY KEY,
  failures     INT NOT NULL,
  last_failure INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
