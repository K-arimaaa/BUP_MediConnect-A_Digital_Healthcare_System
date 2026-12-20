# BUP MediConnect — Unified Fullstack Healthcare Information System

A unified, fullstack digital medical center management platform for Bangladesh University of Professionals (BUP).

The application merges **React (Vite) Frontend**, **Python Flask REST API Backend**, and **PostgreSQL Database** into one single connected project.

---

## 📁 Unified Project Architecture

```text
Project/
├── BUP_MediConnect Frontend/   # React 18, Vite 5, Bootstrap 5 UI & Client Logic
│   ├── src/                    # Components, Pages, Context, REST API Client
│   ├── dist/                   # Production-compiled assets
│   ├── vite.config.js          # Vite config with /api proxy to Flask backend
│   └── package.json            # Frontend dependencies
│
├── BUP_MediConnect Backend/    # Flask REST API, SQLAlchemy ORM, JWT Auth
│   ├── app/
│   │   ├── __init__.py         # App factory, CORS, static frontend serving
│   │   ├── models.py           # 15 SQLAlchemy Models matching PostgreSQL schema
│   │   └── routes.py           # REST APIs (Auth, Appointments, Prescriptions, Meds)
│   ├── requirements.txt        # Python backend dependencies
│   ├── run.py                  # Backend server entry point
│   ├── seed.py                 # Authentic BUP Medical Center seeder
│   └── schema.sql              # PostgreSQL DDL with triggers & constraints
│
├── database/                   # Centralized Database Assets
│   ├── schema.sql              # Complete 15-table relational DDL
│   ├── bupmediconnect_pgadmin.sql # Clean pgAdmin-compatible SQL script
│   ├── seed.py                 # Database seeder with 106 procurement medicines
│   └── init_database.bat       # 1-click database creator/seeder
│
├── run_fullstack.bat           # 1-Click Launcher (Starts Backend + Frontend + Browser)
├── start_unified_server.bat    # 1-Process Launcher (Flask serves Frontend & API on Port 5000)
├── setup_project.bat           # Automated setup (pip, npm, build, seed)
├── package.json                # Root package manager & npm scripts
├── .env.example                # Unified configuration template
└── README.md                   # This documentation
```

---

## 🚀 Quick Start (One-Click)

### Option 1: Double-Click Launcher (Recommended for Development)
Double-click:
```text
run_fullstack.bat
```
This automatically:
1. Starts the **Flask REST API** backend on **`http://localhost:5000/api`**.
2. Starts the **React Vite** frontend on **`http://localhost:5173/`**.
3. Launches your default web browser directly to the application!

---

### Option 2: Single-Process Unified Server (Recommended for Deployment / Demo)
Double-click:
```text
start_unified_server.bat
```
This launches a single unified Flask server that serves **both** the compiled React frontend application and all REST APIs together on:
👉 **`http://localhost:5000/`**

---

## 🗄️ PostgreSQL Database Integration

1. **Database Name**: `BUP_MediConnect`
2. **Schema & Tables (15 Tables)**:
   - `users`: Core identity for Patients, Doctors, Medical Staff, and Administrators.
   - `doctors`: Doctor specializations, shift schedules, ratings, room numbers.
   - `medical_staff`: Clinical assistants, dispensary officers, paramedics.
   - `medicines`: Comprehensive dispensary inventory with unit prices, stock levels, reorder thresholds.
   - `prescriptions` & `prescription_medications`: Digital prescription tracking with live stock verification.
   - `appointments` & `appointment_slots`: Scheduling with double-booking prevention constraint.
   - `stock_logs`: Complete audit trail of all inventory movements.
   - `consultations` & `diagnoses`: Doctor visit notes, ICD diagnostic records.
   - `departments`: General Medicine, Emergency, Pharmacy, Dentistry, Mental Health.
   - `notifications`: Real-time system, appointment, and low-stock alerts.

### How to Seed / Rebuild Database:
Double-click:
```text
database\init_database.bat
```
Or open a terminal:
```powershell
python database\seed.py
```

---

## 🔐 Synthetic Demo Data

The seed scripts use synthetic records for local development. Do not populate production databases with demonstration data.

---

## ⚙️ Configuration (`.env`)

Edit `BUP_MediConnect Backend/.env` or root `.env`:
```env
DATABASE_URL=postgresql://YOUR_DB_USER:YOUR_DB_PASSWORD@localhost:5432/BUP_MediConnect
JWT_SECRET_KEY=replace-with-a-random-secret-before-running
PORT=5000
FRONTEND_ORIGIN=http://localhost:5173
```

## 🧪 Unified Automated Testing Suite

The project includes an end-to-end automated testing system spanning the backend REST APIs, role-based access control, clinical workflows, and the frontend React UI.

### Option 1: 1-Click Test Launcher (Windows CMD)
Double-click:
```text
run_tests.bat
```
This automatically detects your Python and Node environments, executes all test suites, and prints a formatted execution report directly in the terminal window.

### Option 2: Run via NPM
From the project root:
```powershell
npm test
```

### Option 3: Run Specific Test Layers
- **Backend Unit & RBAC Tests**:
  ```powershell
  python -m unittest discover -s "BUP_MediConnect Backend/tests" -p "test_*.py" -v
  ```
- **End-to-End (E2E) Healthcare Workflow**:
  ```powershell
  python "BUP_MediConnect Backend/tests/e2e/test_full_healthcare_workflow.py" -v
  ```
- **Frontend Vitest & React Testing Library**:
  ```powershell
  cd "BUP_MediConnect Frontend"
  npm test
  ```

### 🤖 CI/CD Automation
Continuous integration is configured in [`.github/workflows/ci.yml`](.github/workflows/ci.yml), automatically running all three test stages (Backend, Frontend, and E2E) on every push and pull request.
