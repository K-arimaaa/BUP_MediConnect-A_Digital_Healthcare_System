import os
import sys
import unittest
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "automated-test-secret-for-unit-tests"

from app import create_app, db
from app.models import User


class RoleAccessControlTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.app.config.update(TESTING=True)
        self.client = self.app.test_client()
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()

        self.patient = User(
            id="U-PAT-RBAC",
            name="Ordinary Patient",
            email="patient.rbac@bup.edu.bd",
            role="patient",
            user_category="Student",
            status="Active",
        )
        self.patient.set_password("patient123")
        db.session.add(self.patient)

        self.suspended_user = User(
            id="U-SUSPENDED",
            name="Suspended User",
            email="suspended@bup.edu.bd",
            role="patient",
            user_category="Student",
            status="Suspended",
        )
        self.suspended_user.set_password("suspended123")
        db.session.add(self.suspended_user)

        db.session.commit()

        login_res = self.client.post(
            "/api/auth/login",
            json={"email": "patient.rbac@bup.edu.bd", "password": "patient123"},
        )
        self.patient_token = login_res.get_json()["token"]

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        db.engine.dispose()
        self.app_context.pop()

    def test_patient_forbidden_from_adding_medicines(self):
        res = self.client.post(
            "/api/medicines",
            headers={"Authorization": f"Bearer {self.patient_token}"},
            json={
                "name": "Unauthorized Drug",
                "genericName": "Chemical",
            },
        )
        self.assertEqual(res.status_code, 403)
        self.assertIn("Forbidden", res.get_json()["message"])

    def test_patient_forbidden_from_creating_schedules(self):
        res = self.client.post(
            "/api/schedules",
            headers={"Authorization": f"Bearer {self.patient_token}"},
            json={
                "doctorId": "DOC-01",
                "date": "2026-11-20",
                "start": "09:00",
                "end": "12:00",
            },
        )
        self.assertEqual(res.status_code, 403)

    def test_suspended_user_cannot_login(self):
        login_res = self.client.post(
            "/api/auth/login",
            json={"email": "suspended@bup.edu.bd", "password": "suspended123"},
        )
        self.assertEqual(login_res.status_code, 403)
        self.assertIn("suspended", login_res.get_json()["message"].lower())


if __name__ == "__main__":
    unittest.main()
