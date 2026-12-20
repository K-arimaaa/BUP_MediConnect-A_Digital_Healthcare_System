import os
import sys
import unittest
from pathlib import Path
from datetime import date, timedelta

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "automated-test-secret-for-unit-tests"

from app import create_app, db
from app.models import User, Doctor, Department, Appointment


class AppointmentTests(unittest.TestCase):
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
            id="U-DOC-01",
            name="Dr. Rafiqul Islam",
            email="dr.rafiqul@bup.edu.bd",
            role="doctor",
            user_category="Doctor",
            status="Active",
        )
        self.doctor_user.set_password("doctor123")
        db.session.add(self.doctor_user)

        self.doctor = Doctor(
            id="DOC-01",
            user_id="U-DOC-01",
            name="Dr. Rafiqul Islam",
            email="dr.rafiqul@bup.edu.bd",
            specialization="General Medicine",
            room="Room 201",
            department_id=1,
            status="Available",
        )
        db.session.add(self.doctor)

        self.patient = User(
            id="U-PAT-01",
            name="Tanvir Ahmed",
            email="tanvir.student@bup.edu.bd",
            role="patient",
            user_category="Student",
            student_id="22041201",
            status="Active",
        )
        self.patient.set_password("patient123")
        db.session.add(self.patient)

        self.patient2 = User(
            id="U-PAT-02",
            name="Nusrat Jahan",
            email="nusrat.student@bup.edu.bd",
            role="patient",
            user_category="Student",
            student_id="22041202",
            status="Active",
        )
        self.patient2.set_password("patient123")
        db.session.add(self.patient2)

        db.session.commit()

        login_res = self.client.post(
            "/api/auth/login",
            json={"email": "tanvir.student@bup.edu.bd", "password": "patient123"},
        )
        self.patient_token = login_res.get_json()["token"]

        login2_res = self.client.post(
            "/api/auth/login",
            json={"email": "nusrat.student@bup.edu.bd", "password": "patient123"},
        )
        self.patient2_token = login2_res.get_json()["token"]

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        db.engine.dispose()
        self.app_context.pop()

    def test_book_appointment_successfully(self):
        booking_date = (date.today() + timedelta(days=2)).isoformat()
        res = self.client.post(
            "/api/appointments",
            headers={"Authorization": f"Bearer {self.patient_token}"},
            json={
                "doctorId": "DOC-01",
                "date": booking_date,
                "time": "10:00",
                "reason": "Routine Checkup",
            },
        )
        self.assertEqual(res.status_code, 201)
        data = res.get_json()
        self.assertTrue(data["ok"])
        self.assertEqual(data["appointment"]["doctorId"], "DOC-01")
        self.assertEqual(data["appointment"]["time"], "10:00")
        self.assertEqual(data["appointment"]["status"], "Confirmed")

    def test_prevent_double_booking_conflict(self):
        booking_date = (date.today() + timedelta(days=3)).isoformat()
        first_booking = self.client.post(
            "/api/appointments",
            headers={"Authorization": f"Bearer {self.patient_token}"},
            json={
                "doctorId": "DOC-01",
                "date": booking_date,
                "time": "11:30",
                "reason": "Fever & Cough",
            },
        )
        self.assertEqual(first_booking.status_code, 201)

        conflict_booking = self.client.post(
            "/api/appointments",
            headers={"Authorization": f"Bearer {self.patient2_token}"},
            json={
                "doctorId": "DOC-01",
                "date": booking_date,
                "time": "11:30",
                "reason": "General checkup",
            },
        )
        self.assertEqual(conflict_booking.status_code, 409)
        self.assertIn("already booked", conflict_booking.get_json()["message"])

    def test_cancel_appointment(self):
        booking_date = (date.today() + timedelta(days=4)).isoformat()
        booking = self.client.post(
            "/api/appointments",
            headers={"Authorization": f"Bearer {self.patient_token}"},
            json={
                "doctorId": "DOC-01",
                "date": booking_date,
                "time": "14:00",
                "reason": "Headache",
            },
        )
        appt_id = booking.get_json()["appointment"]["id"]

        cancel_res = self.client.patch(
            f"/api/appointments/{appt_id}/cancel",
            headers={"Authorization": f"Bearer {self.patient_token}"},
        )
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.get_json()["appointment"]["status"], "Cancelled")


if __name__ == "__main__":
    unittest.main()
