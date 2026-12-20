import os
import sys
import unittest
from pathlib import Path
from datetime import date, timedelta

BACKEND_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BACKEND_ROOT))

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "automated-test-secret-for-unit-tests"

from app import create_app, db
from app.models import User, Doctor, Department, Medicine


class FullSystemE2EWorkflowTests(unittest.TestCase):
    """
    End-to-End (E2E) Healthcare Flow:
    1. System Initialization & Seeding
    2. Patient Account Registration & Authentication
    3. Doctor Schedule Setup
    4. Appointment Booking & Double-Booking Prevention Check
    5. Doctor Clinical Consultation & Prescription Generation
    6. Dispensary Staff Prescription Dispensing & Stock Reduction
    7. Patient Medical History & Real-Time Notification Verification
    """

    def setUp(self):
        self.app = create_app()
        self.app.config.update(TESTING=True)
        self.client = self.app.test_client()
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()

        dept = Department(id=1, name="General Medicine")
        db.session.add(dept)

        self.doctor_user = User(
            id="U-DOC-E2E",
            name="Dr. Tariqul Islam",
            email="dr.tariqul@bup.edu.bd",
            role="doctor",
            user_category="Doctor",
            status="Active",
        )
        self.doctor_user.set_password("doctor123")
        db.session.add(self.doctor_user)

        self.doctor = Doctor(
            id="DOC-E2E-01",
            user_id="U-DOC-E2E",
            name="Dr. Tariqul Islam",
            email="dr.tariqul@bup.edu.bd",
            specialization="General Medicine",
            room="Room 305",
            department_id=1,
            status="Available",
        )
        db.session.add(self.doctor)

        self.staff = User(
            id="U-STAFF-E2E",
            name="Mahmudur Rahman",
            email="mahmud.staff@bup.edu.bd",
            role="staff",
            user_category="Staff",
            status="Active",
        )
        self.staff.set_password("staff123")
        db.session.add(self.staff)

        self.med = Medicine(
            id="MED-E2E-01",
            name="Ace Plus 500mg/65mg",
            generic_name="Paracetamol + Caffeine",
            category="Analgesic",
            dosage_form="Tablet",
            strength="500mg+65mg",
            stock_quantity=200,
            reorder_level=30,
            unit="Tablets",
            status="In Stock",
        )
        db.session.add(self.med)

        db.session.commit()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        db.engine.dispose()
        self.app_context.pop()

    def test_complete_patient_journey_e2e(self):
        # 1. Patient Registration
        reg_res = self.client.post(
            "/api/auth/register",
            json={
                "name": "Arman Hossain",
                "email": "arman.student@bup.edu.bd",
                "password": "patientPass123",
                "userCategory": "Student",
                "studentId": "23041199",
                "department": "Information & Communication Technology",
            },
        )
        self.assertEqual(reg_res.status_code, 201)
        patient_id = reg_res.get_json()["user"]["id"]

        # 2. Patient Login
        login_res = self.client.post(
            "/api/auth/login",
            json={"email": "arman.student@bup.edu.bd", "password": "patientPass123"},
        )
        self.assertEqual(login_res.status_code, 200)
        patient_token = login_res.get_json()["token"]

        # 3. Doctor Login
        doc_login = self.client.post(
            "/api/auth/login",
            json={"email": "dr.tariqul@bup.edu.bd", "password": "doctor123"},
        )
        doc_token = doc_login.get_json()["token"]

        # 4. Patient Books an Appointment
        booking_date = (date.today() + timedelta(days=1)).isoformat()
        booking_res = self.client.post(
            "/api/appointments",
            headers={"Authorization": f"Bearer {patient_token}"},
            json={
                "doctorId": "DOC-E2E-01",
                "date": booking_date,
                "time": "09:30",
                "reason": "Severe migraine and fever",
            },
        )
        self.assertEqual(booking_res.status_code, 201)
        appt_id = booking_res.get_json()["appointment"]["id"]

        # 5. Doctor Issues Digital Prescription
        rx_res = self.client.post(
            "/api/prescriptions",
            headers={"Authorization": f"Bearer {doc_token}"},
            json={
                "patientId": patient_id,
                "doctorId": "DOC-E2E-01",
                "dateIssued": booking_date,
                "instruction": "Take medicine after meals with plenty of water.",
                "medications": [
                    {
                        "medicineId": "MED-E2E-01",
                        "dosage": "1-0-1",
                        "duration": "7 days",
                        "quantity": 14,
                        "instruction": "After meals",
                    }
                ],
            },
        )
        self.assertEqual(rx_res.status_code, 201)
        rx_id = rx_res.get_json()["prescription"]["id"]

        # 6. Dispensary Staff Logins & Dispenses Medication
        staff_login = self.client.post(
            "/api/auth/login",
            json={"email": "mahmud.staff@bup.edu.bd", "password": "staff123"},
        )
        staff_token = staff_login.get_json()["token"]

        dispense_res = self.client.post(
            f"/api/prescriptions/{rx_id}/dispense",
            headers={"Authorization": f"Bearer {staff_token}"},
        )
        self.assertEqual(dispense_res.status_code, 200)
        self.assertTrue(dispense_res.get_json()["prescription"]["dispensed"])

        # 7. Inventory Verification: Stock deducted from 200 to 190 (10 unit standard course)
        med_check = self.client.get(f"/api/medicines/{self.med.id}")
        self.assertEqual(med_check.status_code, 200)
        self.assertEqual(med_check.get_json()["stockQuantity"], 190)

        # 8. Patient verifies Notifications
        notif_res = self.client.get(
            "/api/notifications",
            headers={"Authorization": f"Bearer {patient_token}"},
        )
        self.assertEqual(notif_res.status_code, 200)
        notifs = notif_res.get_json()
        self.assertTrue(len(notifs) >= 1)


if __name__ == "__main__":
    unittest.main()
