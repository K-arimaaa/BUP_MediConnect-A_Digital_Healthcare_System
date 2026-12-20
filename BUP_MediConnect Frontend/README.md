# BUP MediConnect — A Digital Healthcare Management System

A responsive, role-based React/Vite frontend for **BUP MediConnect (BUP Health Center)**, built for Bangladesh University of Professionals.

---

## 🚀 Key Features by User Role

### 1. Patient / Student / Faculty Portal
- **Registration & Authentication**:
  - Role-based login with 1-click demo account selector pills.
  - Multi-category registration (**Student**, **Faculty Member**, **University Staff**).
  - Captures Student/Employee ID, Department, Blood Group, Emergency Contact, and personal details.
- **Doctor Directory & Search**:
  - Real-time search by doctor name, specialty, room, and condition.
  - Multi-filter by **Academic/Clinical Department** (General Medicine, Dental, Mental Health & Counseling, Eye & ENT Care), **Specialization**, and **Availability Status**.
- **Doctor Profile & Live Schedules**:
  - View doctor credentials, consultation station, rating, bio, and upcoming availability dates.
- **Appointment Booking & Double-Booking Prevention**:
  - Dynamic slot generator based on doctor shift schedules.
  - Automatic locking of already-reserved time slots.
  - Instant booking confirmation with reference ID, room location, and date/time summary.
- **Appointment Tracking & Management**:
  - Categorized tabs: **Upcoming**, **Completed**, and **Cancelled**.
  - Detailed Appointment Modal showing physician details, clinic room, consultation reason, and linked records.
  - Appointment cancellation with confirmation modal.
- **Authorized Medical Records**:
  - Protected health history timeline with physician clinical notes, ICD-10 diagnostic codes, and examination findings.
- **Digital Prescriptions**:
  - Formal Rx view displaying prescribed medications (name, dosage, frequency, duration), administration instructions, and follow-up dates.
  - Displays doctor-suggested alternatives when included in a prescription.
  - Built-in print/PDF export styling for student/faculty physical record keeping.
- **Notification Center**:
  - Real-time alerts for booking confirmations, clinic reminders, appointment cancellations, prescription issuance, and dispensary updates.
  - Unread badge counters and 1-click mark-all-as-read.
- **Profile Management**:
  - Edit personal details, department, blood group, and emergency contact numbers.

---

### 2. Doctor Portal
- **Doctor Dashboard**:
  - Personalized clinician welcome banner with live duty status toggle (**Available (On Duty)**, **Busy (In Consultation)**, **On Leave**).
  - Key metrics: Confirmed queue, unique patients seen, recorded consultations, and unread alerts.
- **Appointment Management**:
  - Searchable schedule list with status filters (**Confirmed**, **Completed**, **Cancelled**).
  - Patient detail inspection and cancellation options.
  - Direct 1-click transition to the **Consultation Desk**.
- **Schedule & Availability Configuration**:
  - Add new clinic availability slots (Date, Start Time, End Time, Slot Interval: 15/20/30 mins).
  - Open/close individual slots or delete obsolete availability windows.
- **Patient Directory**:
  - Searchable roster of consulted campus members with student IDs, departments, blood groups, and visit counts.
  - Direct link to past consultation history.
- **Consultation Workspace & Real-Time Prescription Builder**:
  - Patient queue sidebar for rapid switching during clinic hours.
  - Physician clinical findings & examination notes entry.
  - Formal ICD-10 diagnosis formulation (Diagnosis Title, ICD-10 Code, Diagnostic Description).
  - **Real-Time Medicine Stock Checking**: Live feedback on stock quantities and availability (`In Stock`, `Low Stock`, `Out of Stock`) while writing each medication.
  - **Doctor-Approved Alternative Medicine Suggestions**: When a prescribed medicine is out of stock, automatically discovers and suggests bio-equivalent available alternatives (matching generic formula/category). Doctors can review and click to select the alternative rather than having the system automatically substitute it.
  - Connected with inventory so stock status stays synchronized.
  - Automatically transitions appointment status to **Completed** and notifies the patient and medical staff.
- **Professional Profile Management**:
  - Update consultation room, office phone, specialization, designation, experience, and bio.

---

### 3. Medical Staff Portal (Dispensary & Reception)
- **Medical Staff Dashboard**:
  - Welcome banner with live dispensary station on-duty status.
  - Key operational metrics: Total catalog medicines, in-stock count, low stock warnings, out-of-stock emergency alerts, today's appointment queue, and pending prescriptions.
  - **Critical Stock Shortage Banner**: Highlights depleted medicines with 1-click quick restock shortcut.
  - **Live Appointment Reception Queue**: Check in arriving students and faculty to alert doctors.
- **Medicine List & Stock Management**:
  - Search and multi-filter catalog by Brand Name, Generic Formula, Availability Status, and Therapeutic Category.
  - **Add Medicine Modal**: Register new medicines with brand, generic, dosage form, strength, stock quantity, reorder threshold, unit, location, expiry date, manufacturer, and pricing.
  - **Edit Medicine**: Update details, thresholds, and shelf locations.
  - **Stock Adjustment & Restocking Modal**: Restock, dispense, or set exact counts with mandatory validation preventing negative inventory and recording audit reasons.
  - **Stock Audit Logs**: Comprehensive history of all stock changes, restock shipments, and patient dispensations.
- **Appointment Queue & Healthcare Operations**:
  - Clinic reception workspace to oversee appointments across all campus physicians.
  - **Patient Check-In**: Move patients from Confirmed to Checked In.
  - **Triage Vitals Modal**: Record patient vitals (Blood Pressure, Temperature, Pulse Rate, Weight) and triage notes before consultation.
  - **Walk-in Patient Booking**: Register unscheduled walk-in students and faculty directly at the medical center front desk.
- **Dispensary & Prescription Fulfillment**:
  - Centralized queue of physician-issued digital prescriptions.
  - Check medicine inventory availability for every prescribed item.
  - **1-Click Fulfill & Dispense**: Deducts inventory stock with full validation against over-dispensing, logs stock changes, and notifies the patient.
  - Printable dispensary slip for physical verification.

---

### 4. Administrator Portal
- **System Dashboard & Live Metrics**:
  - Aggregate statistics: Total registered members (Students vs Faculty vs Staff), active duty doctors, confirmed visits, and completed visits.
  - **Medicine Stock Metrics**: Total inventory items, in-stock count, and out-of-stock alerts.
  - Visual service activity distribution bar charts.
- **User Account Management**:
  - Comprehensive user directory with role and category indicators (**Patient**, **Doctor**, **Medical Staff**, **Admin**).
  - 1-click **Suspend / Activate** account controls.
  - Register new users modal supporting all institutional roles.
- **Doctor Profile Management**:
  - Maintain doctor rosters, clinical specialties, and room assignments.
  - Create new physician profiles with institutional credentials.
  - Edit existing doctor profiles (bio, room, phone, department, experience).
- **Medicine Inventory Oversight**:
  - Administrative access to view and manage campus dispensary stock (`/admin/inventory`).
- **Appointment Monitoring & Management**:
  - Full visibility into all appointments across the university health center.
  - Multi-filters by Doctor, Lifecycle Status, and Search keywords.
  - Administrative status override (Confirm, Complete, Cancel).
- **Schedule Management**:
  - Centralized oversight of all doctor consultation schedules.
  - Add or delete schedule windows on behalf of any campus doctor.
- **System Information & Clinic Setup**:
  - Manage operational parameters: facility name, clinic working hours, 24/7 campus emergency hotlines, and ambulance services.
  - Review active campus medical departments and clinic rooms.
  - Live **Flask REST API** backend connectivity indicator with dual-mode fallback to browser `localStorage`.
  - Demo reset button to restore fresh seed data.
- **Healthcare Usage Reports**:
  - Detailed service analytics: visits by medical officer, visits by clinical department, and completion rates.
  - Printable report view.

---

## 👥 Seed Demo Accounts

The application operates in **Standalone Demo Mode** with persistent browser `localStorage`. Any password is accepted for these seeded accounts:

| Role | Category | Seed Email | Password |
|---|---|---|---|
| **Patient** | Student | `arif.hasan@bup.edu.bd` | `demo123` |
| **Patient** | Faculty | `tariqul.islam@bup.edu.bd` | `demo123` |
| **Doctor** | Medical Officer | `ayesha.rahman@bup.edu.bd` | `demo123` |
| **Medical Staff** | Dispensary Officer | `staff@bup.edu.bd` | `demo123` |
| **Admin** | Administrator | `admin@bup.edu.bd` | `demo123` |

*Tip: On the Login screen, click any of the **Quick Demo Logins** pills to auto-populate credentials instantly.*

---

## 🛠️ Tech Stack & Architecture

- **Frontend Framework**: React 18 (`react`, `react-dom`, `react-router-dom` v6)
- **Build Tool**: Vite 5
- **UI & Icons**: Bootstrap 5 + Bootstrap Icons + Custom MediConnect CSS Theme
- **Backend Architecture**: Compatible with Python 3 + Flask REST API + MySQL database.
- **API Client**: `src/services/api.js` provides REST endpoints targeting `http://localhost:5000/api` with graceful fallback to `localStorage` when no backend is running.

---

## 🏃 Run Instructions

Ensure Node.js 18+ is installed.

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev

# 3. Production build
npm run build

# 4. Preview build
npm run preview
```
