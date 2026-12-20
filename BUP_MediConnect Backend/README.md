# BUP MediConnect - Flask & PostgreSQL Backend REST API

Production-ready backend for the **BUP MediConnect** Digital Healthcare & Medical Center Information System at Bangladesh University of Professionals (BUP).

Built strictly using **Python Flask, PostgreSQL, and REST APIs**, enforcing role-based access control, PostgreSQL transaction locks for double-booking prevention, digital prescriptions, medicine stock inventory management, and audit logging.

---

## 🚀 Quick Setup & Execution

### Prerequisites
1. **Python 3.10+** (Tested on Python 3.14.7)
2. **PostgreSQL 14+** (Local installation, Cloud instance, or Docker)

---

### Step 1: Install Python Dependencies

Open a terminal in this backend directory (`Project/BUP_MediConnect Backend`):

```bash
pip install -r requirements.txt
```

---

### Step 2: Configure PostgreSQL Database

#### Option A: Local PostgreSQL Installation (pgAdmin or psql)
1. Open PostgreSQL Shell (`psql`) or pgAdmin.
2. Create the database:
   ```sql
   CREATE DATABASE bup_mediconnect;
   ```
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Update the `DATABASE_URL` in `.env`:
   ```env
   DATABASE_URL=postgresql://postgres:your_actual_password@localhost:5432/bup_mediconnect
   ```

#### Option B: Run PostgreSQL using Docker (Quick 1-Liner)
If you prefer Docker:
```bash
docker run --name bup-postgres -e POSTGRES_DB=bup_mediconnect -e POSTGRES_PASSWORD=YOUR_DB_PASSWORD -p 5432:5432 -d postgres:16-alpine
```
Your connection string will be:
```env
DATABASE_URL=postgresql://YOUR_DB_USER:YOUR_DB_PASSWORD@localhost:5432/BUP_MediConnect
```

---

### Step 3: Initialize & Seed the Database

Run the database seeder to create all PostgreSQL tables, constraints, triggers, indexes, and populate synthetic demonstration data:

```bash
# Windows Batch File:
init_db.bat

# Or directly in Python:
python seed.py
```

You can also run the raw SQL schema file directly in `psql` if desired:
```bash
psql -U postgres -d bup_mediconnect -f schema.sql
```

---

### Step 4: Run the Flask REST API Server

```bash
# Windows Batch File:
run_backend.bat

# Or directly in Python:
python run.py
```

The REST API server will start on: **`http://localhost:5000`**
Health check endpoint: **`http://localhost:5000/api/health`**

---

## 👥 Synthetic Demo Data

The database seeder creates synthetic local-development records. Do not use the sample records in a production database.

## 🗄️ Database Architecture (PostgreSQL)

```mermaid
erDiagram
    users ||--o{ appointments : "books"
    users ||--o{ prescriptions : "receives"
    users ||--o{ notifications : "receives"
    doctors ||--o{ schedules : "has"
    doctors ||--o{ appointments : "conducts"
    doctors ||--o{ consultations : "creates"
    appointments ||--|| consultations : "results in"
    consultations ||--o{ diagnoses : "contains"
    consultations ||--o{ prescriptions : "issues"
    prescriptions ||--o{ prescription_medications : "lists"
    medicines ||--o{ prescription_medications : "referenced by"
    medicines ||--o{ stock_logs : "logged by"
```

### PostgreSQL Features Utilized
1. **Double-Booking Prevention**: Row-level locking with `SELECT ... FOR UPDATE` and unique constraint `uq_appointment_slot(doctor_id, date, time)`.
2. **Stock Quantity Check Constraints**: `CHECK (stock_quantity >= 0)` guarantees no inventory deficits.
3. **Automated Status Triggers**: PostgreSQL plpgsql trigger `sync_medicine_stock_status()` automatically transitions medicine status between `'In Stock'`, `'Low Stock'`, and `'Out of Stock'` based on real-time reorder levels.
4. **Referential Integrity**: Cascading deletes for appointments and prescriptions, preserving historical data consistency.
5. **Auditing**: `stock_logs` tracks every inventory delta with reasons and operator signatures.

---

## 📡 REST API Reference

### 1. Authentication & Profile
- `POST /api/auth/login` - Authenticate user, returns JWT and user payload.
- `POST /api/auth/register` - Register student, faculty, or staff.
- `GET /api/auth/profile` - Authenticated user profile.
- `PUT /api/auth/profile` - Update user profile information.

### 2. User Management
- `GET /api/users` - List users (filterable by `role`, `category`, `search`).
- `POST /api/users` - Create user account (Admin only).
- `PATCH /api/users/<id>/status` - Activate or suspend user.

### 3. Doctors & Clinical Staff
- `GET /api/doctors` - Directory of doctors with specialization & department filters.
- `GET /api/doctors/<id>` - Doctor details and schedules.
- `POST /api/doctors` - Register new doctor.
- `PATCH /api/doctors/<id>/status` - Toggle doctor status (`Available`, `Busy`, `On Leave`).
- `GET /api/staff` - List medical assistants and dispensary officers.
- `GET /api/staff/roster` - Official BUP Medical Center Duty Roster shifts.

### 4. Appointments & Schedules
- `GET /api/schedules` - Doctor available schedules.
- `POST /api/schedules` - Add consultation schedule.
- `DELETE /api/schedules/<id>` - Remove schedule.
- `GET /api/appointments` - User/clinical appointments list.
- `POST /api/appointments` - Book appointment with transactional conflict lock.
- `PATCH /api/appointments/<id>/cancel` - Cancel appointment and release slot.
- `PATCH /api/appointments/<id>/status` - Update status (`Confirmed`, `Completed`, `Checked-In`).

### 5. Medicine Stock & Dispensary Management
- `GET /api/medicines` - Medicine catalog with stock status & search.
- `GET /api/medicines/<id>` - Medicine stock details.
- `POST /api/medicines` - Add new medicine to catalog (Staff/Admin).
- `PUT /api/medicines/<id>` - Update medicine details.
- `POST /api/medicines/<id>/adjust-stock` - Adjust stock with audit reason.
- `GET /api/medicines/<id>/alternatives` - Suggest in-stock alternatives.
- `GET /api/medicines/stock-logs` - Audit logs of all inventory operations.

### 6. Digital Prescriptions & Dispensing
- `GET /api/prescriptions` - List digital prescriptions.
- `GET /api/prescriptions/<id>` - Prescription details with alternatives.
- `POST /api/prescriptions` - Doctor creates digital prescription.
- `POST /api/prescriptions/<id>/dispense` - Staff dispenses prescription, deducts stock, and sends confirmation notification.

### 7. Consultations & Medical Records
- `POST /api/consultations` - Doctor records consultation, diagnoses, and follow-up notes.
- `GET /api/notifications` - User clinical notifications.
- `PATCH /api/notifications/<id>/read` - Mark notification as read.
- `GET /api/reports/statistics` - Health center patient volume and statistics.
