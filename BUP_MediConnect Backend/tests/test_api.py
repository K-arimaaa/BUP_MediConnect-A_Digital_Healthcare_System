import os
import sys
import unittest
from pathlib import Path


BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "automated-test-secret-for-unit-tests"

from app import create_app, db


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.app.config.update(TESTING=True)
        self.client = self.app.test_client()
        self.app_context = self.app.app_context()
        self.app_context.push()
        db.create_all()

    def tearDown(self):
        db.session.remove()
        db.drop_all()
        db.engine.dispose()
        self.app_context.pop()

    def register_patient(self, email="patient@example.com"):
        return self.client.post(
            "/api/auth/register",
            json={
                "name": "Test Patient",
                "email": email,
                "password": "test-password",
            },
        )

    def test_registration_login_and_profile(self):
        registration = self.register_patient()

        self.assertEqual(registration.status_code, 201)
        registered_user = registration.get_json()["user"]
        self.assertEqual(registered_user["email"], "patient@example.com")

        login = self.client.post(
            "/api/auth/login",
            json={"email": "PATIENT@example.com", "password": "test-password"},
        )
        self.assertEqual(login.status_code, 200)
        token = login.get_json()["token"]

        profile = self.client.get(
            "/api/auth/profile",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(profile.status_code, 200)
        self.assertEqual(profile.get_json()["id"], registered_user["id"])

    def test_login_rejects_missing_and_invalid_credentials(self):
        missing_credentials = self.client.post("/api/auth/login", json={})
        self.assertEqual(missing_credentials.status_code, 400)

        invalid_credentials = self.client.post(
            "/api/auth/login",
            json={"email": "unknown@example.com", "password": "wrong-password"},
        )
        self.assertEqual(invalid_credentials.status_code, 401)

    def test_registration_rejects_duplicate_email(self):
        first_registration = self.register_patient()
        duplicate_registration = self.register_patient()

        self.assertEqual(first_registration.status_code, 201)
        self.assertEqual(duplicate_registration.status_code, 409)

    def test_protected_profile_requires_authentication(self):
        response = self.client.get("/api/auth/profile")

        self.assertEqual(response.status_code, 401)
        self.assertEqual(
            response.get_json()["message"],
            "Missing or invalid authentication token.",
        )

    def test_health_endpoint_reports_test_database_connection(self):
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["status"], "ok")
        self.assertEqual(response.get_json()["database"]["status"], "connected")


if __name__ == "__main__":
    unittest.main()
