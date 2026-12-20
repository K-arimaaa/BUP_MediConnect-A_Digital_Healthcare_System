import os
import sys
import unittest
from pathlib import Path
from datetime import date

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "automated-test-secret-for-unit-tests"

from app import create_app, db
from app.models import User, Doctor, Department, Medicine, Consultation, Appointment


class MedicinePrescriptionTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.app.config.update(TESTING=True)
        self.client = self.app.test_client()
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()

        dept = Department(id=1, name="Dispensary")
        db.session.add(dept)

        self.staff_user = User(
            id="U-STAFF-01",
            name="Nasreen Sultana",
            email="nasreen.staff@bup.edu.bd",
            role="staff",
            user_category="Staff",
            status="Active",
        )
        self.staff_user.set_password("staff123")
        db.session.add(self.staff_user)

        self.doctor_user = User(
            id="U-DOC-02",
            name="Dr. Shafiul Alam",
            email="dr.shafiul@bup.edu.bd",
            role="doctor",
            user_category="Doctor",
            status="Active",
        )
        self.doctor_user.set_password("doctor123")
        db.session.add(self.doctor_user)

        self.doctor = Doctor(
            id="DOC-02",
            user_id="U-DOC-02",
            name="Dr. Shafiul Alam",
            email="dr.shafiul@bup.edu.bd",
            specialization="General Medicine",
            room="Room 202",
            department_id=1,
            status="Available",
        )
        db.session.add(self.doctor)

        self.patient = User(
            id="U-PAT-03",
            name="Kazi Fahim",
            email="fahim.student@bup.edu.bd",
            role="patient",
            user_category="Student",
            status="Active",
        )
        self.patient.set_password("patient123")
        db.session.add(self.patient)

        self.med = Medicine(
            id="MED-TEST-01",
            name="Napa 500mg",
            generic_name="Paracetamol",
            category="Analgesic / Antipyretic",
            dosage_form="Tablet",
            strength="500mg",
            stock_quantity=100,
            reorder_level=20,
            unit="Tablets",
            status="In Stock",
        )
        db.session.add(self.med)

        db.session.commit()

        staff_login = self.client.post(
            "/api/auth/login",
            json={"email": "nasreen.staff@bup.edu.bd", "password": "staff123"},
        )
        self.staff_token = staff_login.get_json()["token"]

        doc_login = self.client.post(
            "/api/auth/login",
            json={"email": "dr.shafiul@bup.edu.bd", "password": "doctor123"},
        )
        self.doc_token = doc_login.get_json()["token"]

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        db.engine.dispose()
        self.app_context.pop()

    def test_stock_adjustment_and_audit_log(self):
        res = self.client.post(
            f"/api/medicines/{self.med.id}/adjust-stock",
            headers={"Authorization": f"Bearer {self.staff_token}"},
            json={
                "amount": 50,
                "changeType": "Restocked / Shipment",
                "reason": "Quarterly Procurement Delivery",
            },
        )
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["ok"])
        self.assertEqual(data["medicine"]["stockQuantity"], 150)

        logs_res = self.client.get(
            "/api/medicines/stock-logs",
            headers={"Authorization": f"Bearer {self.staff_token}"},
        )
        self.assertEqual(logs_res.status_code, 200)
        logs = logs_res.get_json()
        self.assertTrue(len(logs) >= 1)
        self.assertEqual(logs[0]["medicineId"], self.med.id)

    def test_create_and_dispense_prescription(self):
        rx_res = self.client.post(
            "/api/prescriptions",
            headers={"Authorization": f"Bearer {self.doc_token}"},
            json={
                "patientId": "U-PAT-03",
                "doctorId": "DOC-02",
                "dateIssued": date.today().isoformat(),
                "instruction": "Take 1 tablet after meals 3 times a day",
                "medications": [
                    {
                        "medicineId": self.med.id,
                        "dosage": "1-0-1",
                        "duration": "5 days",
                        "quantity": 10,
                        "instruction": "After meal",
                    }
                ],
            },
        )
        self.assertEqual(rx_res.status_code, 201)
        rx_id = rx_res.get_json()["prescription"]["id"]

        dispense_res = self.client.post(
            f"/api/prescriptions/{rx_id}/dispense",
            headers={"Authorization": f"Bearer {self.staff_token}"},
        )
        self.assertEqual(dispense_res.status_code, 200)
        data = dispense_res.get_json()
        self.assertTrue(data["ok"])
        self.assertTrue(data["prescription"]["dispensed"])

        med_res = self.client.get(f"/api/medicines/{self.med.id}")
        self.assertEqual(med_res.status_code, 200)
        self.assertEqual(med_res.get_json()["stockQuantity"], 90)


if __name__ == "__main__":
    unittest.main()
