-- ============================================================================
-- BUP MediConnect - PostgreSQL Production Database Schema
-- Digital Healthcare & Medical Center Information System
-- Bangladesh University of Professionals (BUP)
-- ============================================================================

-- Ensure uuid-ossp extension is enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. Departments Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    faculty VARCHAR(120) NOT NULL DEFAULT 'BUP Health Center',
    room_range VARCHAR(80),
    contact_email VARCHAR(160),
    contact_phone VARCHAR(40),
    head VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. Users Table (Core authentication & role-based identity)
-- Roles: 'patient', 'doctor', 'staff', 'admin'
-- Categories: 'Student', 'Faculty', 'Staff', 'Doctor', 'Administrator'
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(40),
    role VARCHAR(20) NOT NULL CHECK (role IN ('patient', 'doctor', 'staff', 'admin')),
    user_category VARCHAR(40) NOT NULL DEFAULT 'Student' CHECK (user_category IN ('Student', 'Faculty', 'Staff', 'Doctor', 'Administrator', 'Medical Staff')),
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Suspended', 'Pending')),
    password_hash VARCHAR(255) NOT NULL,
    username VARCHAR(80),
    student_id VARCHAR(80),
    staff_id VARCHAR(80),
    department VARCHAR(120),
    dob VARCHAR(20),
    gender VARCHAR(30),
    blood_group VARCHAR(10),
    emergency_contact VARCHAR(160),
    address VARCHAR(255),
    avatar VARCHAR(10),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);

-- ----------------------------------------------------------------------------
-- 3. Doctors Table (Profiles, designations, rooms, shifts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctors (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(40),
    specialization VARCHAR(120) NOT NULL,
    designation VARCHAR(120),
    room VARCHAR(80),
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    bio TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Busy', 'On Leave', 'Off Duty')),
    experience VARCHAR(50),
    rating NUMERIC(3, 2) NOT NULL DEFAULT 4.80,
    avatar VARCHAR(10),
    duty_shift VARCHAR(40) DEFAULT '08:00 - 15:00',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_doctors_specialization ON doctors(specialization);
CREATE INDEX IF NOT EXISTS idx_doctors_status ON doctors(status);

-- ----------------------------------------------------------------------------
-- 4. Medical Staff Table (Paramedics, dispensary officers, assistants)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medical_staff (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(40),
    role_title VARCHAR(120) NOT NULL DEFAULT 'Medical Assistant',
    designation VARCHAR(120),
    department VARCHAR(120) DEFAULT 'BUP Health Center Dispensary',
    staff_id VARCHAR(80),
    duty_shift VARCHAR(40) DEFAULT '08:00 - 15:00',
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Off Duty', 'On Leave', 'Suspended')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 5. Doctor Consultation Schedules
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schedules (
    id VARCHAR(36) PRIMARY KEY,
    doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    day VARCHAR(20),
    start_time VARCHAR(5) NOT NULL,
    end_time VARCHAR(5) NOT NULL,
    slot_type INTEGER NOT NULL DEFAULT 15,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_doctor_schedule_range UNIQUE (doctor_id, date, start_time, end_time)
);

CREATE INDEX IF NOT EXISTS idx_schedules_doctor_date ON schedules(doctor_id, date);

-- ----------------------------------------------------------------------------
-- 6. Appointment Booking Slots (Enforces double-booking prevention)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointment_slots (
    id SERIAL PRIMARY KEY,
    doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time VARCHAR(5) NOT NULL,
    appointment_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_appointment_slot UNIQUE (doctor_id, date, time)
);

CREATE INDEX IF NOT EXISTS idx_slots_doctor_date ON appointment_slots(doctor_id, date);

-- ----------------------------------------------------------------------------
-- 7. Appointments Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
    id VARCHAR(36) PRIMARY KEY,
    patient_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    time VARCHAR(5) NOT NULL,
    room VARCHAR(80),
    reason VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Completed', 'Cancelled', 'Checked-In', 'Pending')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

-- ----------------------------------------------------------------------------
-- 8. Clinical Consultations Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consultations (
    id VARCHAR(36) PRIMARY KEY,
    appointment_id VARCHAR(36) UNIQUE NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    patient_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    notes TEXT NOT NULL,
    follow_up_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_consultations_patient ON consultations(patient_id);

-- ----------------------------------------------------------------------------
-- 9. Clinical Diagnoses Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diagnoses (
    id VARCHAR(36) PRIMARY KEY,
    consultation_id VARCHAR(36) NOT NULL REFERENCES consultations(id) ON DELETE CASCADE,
    icd_code VARCHAR(30),
    name VARCHAR(160) NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 10. Medicines & Dispensary Inventory Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medicines (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    generic_name VARCHAR(160) NOT NULL,
    category VARCHAR(120) NOT NULL,
    dosage_form VARCHAR(50) NOT NULL,
    strength VARCHAR(60) NOT NULL,
    stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
    reorder_level INTEGER NOT NULL DEFAULT 30 CHECK (reorder_level >= 0),
    unit VARCHAR(40) NOT NULL DEFAULT 'Tablets',
    expiry_date DATE,
    location VARCHAR(80),
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'In Stock' CHECK (status IN ('In Stock', 'Low Stock', 'Out of Stock')),
    manufacturer VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_medicines_name ON medicines(LOWER(name));
CREATE INDEX IF NOT EXISTS idx_medicines_generic ON medicines(LOWER(generic_name));
CREATE INDEX IF NOT EXISTS idx_medicines_status ON medicines(status);
CREATE INDEX IF NOT EXISTS idx_medicines_category ON medicines(category);

-- ----------------------------------------------------------------------------
-- 11. Prescriptions Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prescriptions (
    id VARCHAR(36) PRIMARY KEY,
    consultation_id VARCHAR(36) REFERENCES consultations(id) ON DELETE SET NULL,
    patient_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    doctor_id VARCHAR(36) NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
    date_issued DATE NOT NULL,
    instruction TEXT,
    follow_up_date DATE,
    dispensed BOOLEAN NOT NULL DEFAULT FALSE,
    dispensed_at TIMESTAMPTZ,
    dispensed_by VARCHAR(120),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_patient ON prescriptions(patient_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON prescriptions(doctor_id);

-- ----------------------------------------------------------------------------
-- 12. Prescription Medications & Doctor-Suggested Alternatives Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS prescription_medications (
    id VARCHAR(36) PRIMARY KEY,
    prescription_id VARCHAR(36) NOT NULL REFERENCES prescriptions(id) ON DELETE CASCADE,
    medicine_id VARCHAR(36) REFERENCES medicines(id) ON DELETE SET NULL,
    name VARCHAR(160) NOT NULL,
    dosage VARCHAR(80),
    frequency VARCHAR(80),
    duration VARCHAR(80),
    suggested_alternative VARCHAR(160),
    alternative_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 13. Medicine Stock Audit Logs Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_logs (
    id VARCHAR(36) PRIMARY KEY,
    medicine_id VARCHAR(36) NOT NULL REFERENCES medicines(id) ON DELETE CASCADE,
    change_amount INTEGER NOT NULL,
    previous_stock INTEGER NOT NULL CHECK (previous_stock >= 0),
    new_stock INTEGER NOT NULL CHECK (new_stock >= 0),
    change_type VARCHAR(40) NOT NULL,
    reason TEXT,
    performed_by VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_stock_logs_medicine ON stock_logs(medicine_id);

-- ----------------------------------------------------------------------------
-- 14. Notifications Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'System',
    status VARCHAR(20) NOT NULL DEFAULT 'Unread' CHECK (status IN ('Unread', 'Read')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_status ON notifications(user_id, status);

-- ----------------------------------------------------------------------------
-- 15. System Info Table (Key-value store for center details, emergency info)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS system_info (
    key VARCHAR(80) PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- Triggers: Auto-update updated_at timestamp & Medicine status synchronization
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE TRIGGER trg_appointments_updated_at
BEFORE UPDATE ON appointments
FOR EACH ROW EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE TRIGGER trg_medicines_updated_at
BEFORE UPDATE ON medicines
FOR EACH ROW EXECUTE FUNCTION update_timestamp();

-- Trigger to auto-sync medicine stock status based on quantities
CREATE OR REPLACE FUNCTION sync_medicine_stock_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.stock_quantity = 0 THEN
        NEW.status = 'Out of Stock';
    ELSIF NEW.stock_quantity <= NEW.reorder_level THEN
        NEW.status = 'Low Stock';
    ELSE
        NEW.status = 'In Stock';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_medicines_status_sync
BEFORE INSERT OR UPDATE OF stock_quantity, reorder_level ON medicines
FOR EACH ROW EXECUTE FUNCTION sync_medicine_stock_status();
