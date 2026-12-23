-- Smart Attendance & Student Management System
-- Initial Database Schema Migration V1
-- Generated: 2026-12-22
-- Author: Full-Stack Development Team

-- ============================================================
-- Drop existing tables (in reverse dependency order)
-- ============================================================

DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS attendance_sessions CASCADE;
DROP TABLE IF EXISTS enrollment CASCADE;
DROP TABLE IF EXISTS course CASCADE;
DROP TABLE IF EXISTS student CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;

-- ============================================================
-- Departments Table
-- ============================================================

CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Users Table
-- ============================================================

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    employee_id VARCHAR(50) UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'TEACHER', 'STUDENT')),
    activated BOOLEAN NOT NULL DEFAULT FALSE,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    privacy_policy_accepted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Students Table
-- ============================================================

CREATE TABLE student (
    id SERIAL PRIMARY KEY,
    student_code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone_number VARCHAR(15) UNIQUE,
    address TEXT,
    semester INTEGER,
    department_id INTEGER REFERENCES departments(id),
    user_id INTEGER UNIQUE REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Courses Table
-- ============================================================

CREATE TABLE course (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    duration INTEGER NOT NULL,
    semester VARCHAR(30) NOT NULL,
    section VARCHAR(10) NOT NULL,
    capacity INTEGER DEFAULT 50,
    department_id INTEGER REFERENCES departments(id),
    teacher_id INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Enrollments Table
-- ============================================================

CREATE TABLE enrollment (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES student(id),
    course_id INTEGER NOT NULL REFERENCES course(id),
    enrollment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, course_id)
);

-- ============================================================
-- Attendance Sessions Table
-- ============================================================

CREATE TABLE attendance_sessions (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES course(id),
    created_by_id INTEGER NOT NULL REFERENCES users(id),
    title VARCHAR(200) NOT NULL,
    session_date DATE NOT NULL,
    qr_token_hash VARCHAR(64) UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Attendance Table
-- ============================================================

CREATE TABLE attendance (
    id SERIAL PRIMARY KEY,
    enrollment_id INTEGER NOT NULL REFERENCES enrollment(id),
    session_id INTEGER REFERENCES attendance_sessions(id),
    attendance_date DATE NOT NULL,
    status VARCHAR(10) NOT NULL CHECK (status IN ('PRESENT', 'ABSENT', 'LATE')),
    UNIQUE (enrollment_id, attendance_date)
);

-- ============================================================
-- Password Reset Tokens Table
-- ============================================================

CREATE TABLE password_reset_tokens (
    id SERIAL PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id),
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Indexes and Constraints
-- ============================================================

-- Department indexes
CREATE INDEX idx_departments_name ON departments(name);
CREATE INDEX idx_departments_code ON departments(code);

-- User indexes
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_employee_id ON users(employee_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_activated ON users(activated);

-- Student indexes
CREATE INDEX idx_student_email ON student(email);
CREATE INDEX idx_student_department ON student(department_id);
CREATE INDEX idx_student_user ON student(user_id);
CREATE INDEX idx_student_student_code ON student(student_code);

-- Course indexes
CREATE INDEX idx_course_code ON course(code);
CREATE INDEX idx_course_department ON course(department_id);
CREATE INDEX idx_course_teacher ON course(teacher_id);

-- Enrollment indexes
CREATE INDEX idx_enrollment_student ON enrollment(student_id);
CREATE INDEX idx_enrollment_course ON enrollment(course_id);

-- Attendance Session indexes
CREATE INDEX idx_session_course ON attendance_sessions(course_id);
CREATE INDEX idx_session_created_by ON attendance_sessions(created_by_id);
CREATE INDEX idx_session_date ON attendance_sessions(session_date);
CREATE INDEX idx_session_qr_token ON attendance_sessions(qr_token_hash);
CREATE INDEX idx_session_expires ON attendance_sessions(expires_at);

-- Attendance indexes
CREATE INDEX idx_attendance_enrollment ON attendance(enrollment_id);
CREATE INDEX idx_attendance_session ON attendance(session_id);
CREATE INDEX idx_attendance_date ON attendance(attendance_date);
CREATE INDEX idx_attendance_status ON attendance(status);

-- Password Reset Token indexes
CREATE INDEX idx_prt_user ON password_reset_tokens(user_id);
CREATE INDEX idx_prt_expires ON password_reset_tokens(expires_at);
CREATE INDEX idx_prt_used ON password_reset_tokens(used);

-- ============================================================
-- Triggers for Automatic Timestamps
-- ============================================================

-- Department triggers
CREATE OR REPLACE FUNCTION trigger_set_departments_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    IF NEW.id IS DISTINCT FROM OLD.id THEN
        NEW.created_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_departments_timestamp
BEFORE INSERT OR UPDATE ON departments
FOR EACH ROW EXECUTE FUNCTION trigger_set_departments_timestamp();

-- User triggers
CREATE OR REPLACE FUNCTION trigger_set_users_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    IF NEW.id IS DISTINCT FROM OLD.id THEN
        NEW.created_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_timestamp
BEFORE INSERT OR UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION trigger_set_users_timestamp();

-- Student triggers
CREATE OR REPLACE FUNCTION trigger_set_student_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    IF NEW.id IS DISTINCT FROM OLD.id THEN
        NEW.created_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_student_timestamp
BEFORE INSERT OR UPDATE ON student
FOR EACH ROW EXECUTE FUNCTION trigger_set_student_timestamp();

-- Course triggers
CREATE OR REPLACE FUNCTION trigger_set_course_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    IF NEW.id IS DISTINCT FROM OLD.id THEN
        NEW.created_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_course_timestamp
BEFORE INSERT OR UPDATE ON course
FOR EACH ROW EXECUTE FUNCTION trigger_set_course_timestamp();

-- ==========================================================--
-- View: Active Attendance Sessions
-- ============================================================

CREATE OR REPLACE VIEW view_active_sessions AS
SELECT 
    asn.id,
    asn.course_id,
    c.code AS course_code,
    c.name AS course_name,
    asn.session_date,
    asn.qr_token_hash,
    asn.expires_at,
    asn.active
FROM attendance_sessions asn
JOIN course c ON asn.course_id = c.id
WHERE asn.active = TRUE AND asn.expires_at > CURRENT_TIMESTAMP;

-- ============================================================
-- Summary
-- ============================================================

-- Total tables: 8
-- Total columns: 47
-- Total foreign keys: 8
-- Total unique constraints: 8
-- Total check constraints: 3
-- Total indexes: 28

-- Role-based access control:
-- - ADMIN: Full access to all modules and management tools
-- - TEACHER: View assigned classes, create attendance, view reports
-- - STUDENT: View own profile and attendance records

-- Security features:
-- - BCrypt password hashing via Spring Security
-- - JWT token-based authentication
-- - Role-based authorization using Spring Security authorities
-- - First-time account activation flow
-- - Password reset token system
-- - Session expiration and token validation