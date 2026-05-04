--  OmniMess - Smart Hostel Network - Database Schema (MySQL)

CREATE DATABASE IF NOT EXISTS omnimess;
USE omnimess;

-- 1. HOSTELS
CREATE TABLE hostels (
    id            INT          AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL UNIQUE,
    capacity      INT          NOT NULL,
    guest_limit   INT          GENERATED ALWAYS AS (FLOOR(capacity * 0.30)) STORED,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
);

-- 2. USERS  (students, managers, admin)
CREATE TABLE users (
    id            INT          AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    email         VARCHAR(200) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          ENUM('student','manager','admin') NOT NULL DEFAULT 'student',
    hostel_id     INT          NULL,              
    room_no       VARCHAR(20)  NULL,
    balance       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    qr_token      VARCHAR(64)  NULL UNIQUE,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hostel_id) REFERENCES hostels(id) ON DELETE SET NULL
);

-- 3. MEAL DAYS
CREATE TABLE meal_days (
    id            INT   AUTO_INCREMENT PRIMARY KEY,
    meal_date     DATE  NOT NULL UNIQUE,
    booking_deadline DATETIME NOT NULL,
    is_locked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. MEAL BOOKINGS  (one row per student per day)
CREATE TABLE meal_bookings (
    id              INT  AUTO_INCREMENT PRIMARY KEY,
    meal_day_id     INT  NOT NULL,
    student_id      INT  NOT NULL,
    home_hostel_id  INT  NOT NULL,
    meal_type       ENUM('home','guest','absent') NOT NULL DEFAULT 'home',
    guest_hostel_id INT  NULL,                   -- set when meal_type='guest'
    status          ENUM('pending','confirmed','cancelled','flagged') NOT NULL DEFAULT 'pending',

    -- Financials
    base_charge     DECIMAL(10,2) NOT NULL DEFAULT 150.00,
    admin_charge    DECIMAL(10,2) NOT NULL DEFAULT 54.00,
    variable_cost   DECIMAL(10,2) NOT NULL DEFAULT 96.00,
    convenience_fee DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    refund_amount   DECIMAL(10,2) NOT NULL DEFAULT 0.00,

    -- QR gate
    scanned_at      DATETIME NULL,
    scan_hostel_id  INT NULL,

    -- Fraud flag
    is_fraud        BOOLEAN NOT NULL DEFAULT FALSE,
    fraud_reason    VARCHAR(255) NULL,

    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_booking (meal_day_id, student_id),
    FOREIGN KEY (meal_day_id)     REFERENCES meal_days(id),
    FOREIGN KEY (student_id)      REFERENCES users(id),
    FOREIGN KEY (home_hostel_id)  REFERENCES hostels(id),
    FOREIGN KEY (guest_hostel_id) REFERENCES hostels(id),
    FOREIGN KEY (scan_hostel_id)  REFERENCES hostels(id)
);
-- 5. FINANCIAL TRANSACTIONS
CREATE TABLE transactions (
    id              INT  AUTO_INCREMENT PRIMARY KEY,
    user_id         INT  NOT NULL,
    booking_id      INT  NULL,
    type            ENUM('charge','refund','transfer_out','transfer_in','topup','fine') NOT NULL,
    amount          DECIMAL(10,2) NOT NULL,
    description     VARCHAR(255) NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)    REFERENCES users(id),
    FOREIGN KEY (booking_id) REFERENCES meal_bookings(id)
);

-- 6. HOSTEL TRANSFERS  (money moving between hostels)
CREATE TABLE hostel_transfers (
    id              INT  AUTO_INCREMENT PRIMARY KEY,
    booking_id      INT  NOT NULL UNIQUE,
    from_hostel_id  INT  NOT NULL,
    to_hostel_id    INT  NOT NULL,
    amount          DECIMAL(10,2) NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id)      REFERENCES meal_bookings(id),
    FOREIGN KEY (from_hostel_id)  REFERENCES hostels(id),
    FOREIGN KEY (to_hostel_id)    REFERENCES hostels(id)
);

-- 7. HOSTEL FINANCIALS  (running balance per hostel)
CREATE TABLE hostel_financials (
    id            INT  AUTO_INCREMENT PRIMARY KEY,
    hostel_id     INT  NOT NULL UNIQUE,
    total_revenue DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_payout  DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    balance       DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (hostel_id) REFERENCES hostels(id)
);

-- 8. PREP REPORTS  (generated at 10:01 PM)
CREATE TABLE prep_reports (
    id                INT  AUTO_INCREMENT PRIMARY KEY,
    meal_day_id       INT  NOT NULL,
    hostel_id         INT  NOT NULL,
    total_residents   INT  NOT NULL DEFAULT 0,
    absent_count      INT  NOT NULL DEFAULT 0,
    guest_count       INT  NOT NULL DEFAULT 0,
    cook_for          INT  NOT NULL DEFAULT 0,
    generated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_prep (meal_day_id, hostel_id),
    FOREIGN KEY (meal_day_id) REFERENCES meal_days(id),
    FOREIGN KEY (hostel_id)   REFERENCES hostels(id)
);

-- 9. FINES
CREATE TABLE fines (
    id          INT  AUTO_INCREMENT PRIMARY KEY,
    student_id  INT  NOT NULL,
    booking_id  INT  NOT NULL,
    amount      DECIMAL(10,2) NOT NULL DEFAULT 150.00,
    reason      VARCHAR(255) NOT NULL,
    paid        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (booking_id) REFERENCES meal_bookings(id)
);
INSERT INTO hostels (name, capacity) VALUES
    ('Hostel A', 200),
    ('Hostel B', 180),
    ('Hostel C', 220),
    ('Hostel D', 160),
    ('Hostel E', 190);

-- Insert matching hostel_financials rows
INSERT INTO hostel_financials (hostel_id, total_revenue, total_payout, balance)
SELECT id, 0, 0, 0 FROM hostels;

-- Admin user (password: Admin@123)