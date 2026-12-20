import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Field, Select } from '../components/UI';

export function Login() {
  const { login } = useApp();
  const nav = useNavigate();
  const loc = useLocation();

  const [role, setRole] = useState('patient');
  const [email, setEmail] = useState('patient.one@example.test');
  const [password, setPassword] = useState('demo123');
  const [showPassword, setShowPassword] = useState(false);
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    setErr('');
    const res = login(email, password, role);
    if (!res.ok) {
      setErr(res.message || 'Login failed. Please check credentials or selected role.');
    } else {
      const activeRole = res.user?.role || role;
      const defaultPath =
        activeRole === 'patient'
          ? '/dashboard'
          : activeRole === 'doctor'
          ? '/doctor'
          : activeRole === 'staff'
          ? '/staff'
          : '/admin';
      nav(loc.state?.from || defaultPath, { replace: true });
    }
  };

  const setDemoUser = (userRole, userEmail) => {
    setRole(userRole);
    setEmail(userEmail);
    setPassword('demo123');
    setErr('');
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="brand-mark lg">
          <i className="bi bi-heart-pulse-fill" />
        </div>
        <span>BUP MediConnect</span>
      </div>

      <div className="auth-card">
        <div className="auth-heading">
          <span className="eyebrow">Digital Healthcare Management</span>
          <h1>Welcome back</h1>
          <p>Sign in to access your BUP Health Center portal.</p>
        </div>

        {/* Role Switcher Tabs */}
        <div className="role-tabs four-tabs">
          {[
            ['patient', 'Patient (Student/Faculty)'],
            ['doctor', 'Doctor'],
            ['staff', 'Medical Staff'],
            ['admin', 'Administrator']
          ].map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={role === val ? 'active' : ''}
              onClick={() => {
                setRole(val);
                setErr('');
                if (val === 'patient') setEmail('patient.one@example.test');
                else if (val === 'doctor') setEmail('doctor.one@example.test');
                else if (val === 'staff') setEmail('staff.one@example.test');
                else setEmail('admin@example.test');
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Quick Demo Fill Buttons */}
        <div className="quick-demo-accounts">
          <span className="quick-demo-label">Quick Demo Logins:</span>
          <div className="demo-pills">
            <button
              type="button"
              className={`demo-pill ${role === 'doctor' ? 'active' : ''}`}
              onClick={() => setDemoUser('doctor', 'doctor.one@example.test')}
              title="Click to fill Doctor credentials (Dr. Demo One)"
            >
              <i className="bi bi-heart-pulse-fill" /> Doctor
            </button>
            <button
              type="button"
              className={`demo-pill ${role === 'staff' ? 'active' : ''}`}
              onClick={() => setDemoUser('staff', 'staff.one@example.test')}
              title="Click to fill Medical Staff credentials (Demo Staff One)"
            >
              <i className="bi bi-capsule-pill" /> Medical Staff
            </button>
            <button
              type="button"
              className={`demo-pill ${role === 'patient' && email === 'patient.one@example.test' ? 'active' : ''}`}
              onClick={() => setDemoUser('patient', 'patient.one@example.test')}
            >
              <i className="bi bi-mortarboard-fill" /> Student
            </button>
            <button
              type="button"
              className={`demo-pill ${role === 'patient' && email === 'faculty.one@example.test' ? 'active' : ''}`}
              onClick={() => setDemoUser('patient', 'faculty.one@example.test')}
            >
              <i className="bi bi-briefcase-fill" /> Faculty
            </button>
            <button
              type="button"
              className={`demo-pill ${role === 'admin' ? 'active' : ''}`}
              onClick={() => setDemoUser('admin', 'admin@example.test')}
            >
              <i className="bi bi-shield-lock" /> Admin
            </button>
          </div>
        </div>

        <form onSubmit={submit}>
          <Field
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. your.name@example.test"
            required
          />

          <div className="field">
            <span>Password</span>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
              </button>
            </div>
          </div>

          {err && <div className="alert alert-danger py-2">{err}</div>}

          <button className="btn-primary w-100" type="submit">
            Sign in to Portal <i className="bi bi-arrow-right" />
          </button>
        </form>

        <div className="demo-hint">
          <i className="bi bi-info-circle-fill" />
          <span>
            <strong>Standalone Demo Mode:</strong> Any password is accepted for seeded accounts.
            Data persists safely in your browser’s localStorage.
          </span>
        </div>

        <div className="auth-footer">
          New student or faculty member?{' '}
          <button type="button" onClick={() => nav('/register')}>
            Create an account
          </button>
        </div>
      </div>

      <div className="auth-note">
        <i className="bi bi-shield-check" />
        Bangladesh University of Professionals — Health Care & Medical Information System
      </div>
    </div>
  );
}

export function Register() {
  const { register } = useApp();
  const nav = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    userCategory: 'Student',
    studentId: '',
    department: 'ICT',
    phone: '',
    dob: '',
    gender: 'Male',
    bloodGroup: 'B+',
    emergencyContact: '',
    address: ''
  });

  const [err, setErr] = useState('');

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    setErr('');

    if (!form.name.trim() || !form.email.trim()) {
      return setErr('Full name and institutional email are required.');
    }
    if (form.password && form.confirmPassword && form.password !== form.confirmPassword) {
      return setErr('Passwords do not match.');
    }

    const { confirmPassword, ...userData } = form;
    register(userData);
    nav('/dashboard');
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="brand-mark lg">
          <i className="bi bi-heart-pulse-fill" />
        </div>
        <span>BUP MediConnect</span>
      </div>

      <div className="auth-card wide">
        <div className="auth-heading">
          <span className="eyebrow">Patient / Member Registration</span>
          <h1>Create your health account</h1>
          <p>
            Register as a Student, Faculty member, or Staff to book doctor visits, view prescriptions, and receive clinical notifications.
          </p>
        </div>

        <form onSubmit={submit}>
          <div className="form-grid two">
            <Field
              label="Full name *"
              value={form.name}
              onChange={set('name')}
              placeholder="e.g. S. M. Farhan"
              required
            />

            <Field
              label="BUP Institutional Email *"
              type="email"
              value={form.email}
              onChange={set('email')}
              placeholder="e.g. farhan@example.test"
              required
            />

            <Select
              label="User Category *"
              value={form.userCategory}
              onChange={set('userCategory')}
            >
              <option value="Student">Student</option>
              <option value="Faculty">Faculty Member</option>
              <option value="Staff">University Staff</option>
            </Select>

            <Field
              label={form.userCategory === 'Faculty' ? 'Faculty ID / Employee ID' : 'Student ID'}
              value={form.studentId}
              onChange={set('studentId')}
              placeholder={form.userCategory === 'Faculty' ? 'BUP-FAC-001' : 'DEMO-STU-001'}
            />

            <Field
              label="Password"
              type="password"
              value={form.password}
              onChange={set('password')}
              placeholder="Create a password"
            />

            <Field
              label="Confirm Password"
              type="password"
              value={form.confirmPassword}
              onChange={set('confirmPassword')}
              placeholder="Confirm password"
            />

            <Field
              label="Phone number"
              value={form.phone}
              onChange={set('phone')}
              placeholder="00000000000"
            />

            <Field
              label="Department / Faculty"
              value={form.department}
              onChange={set('department')}
              placeholder="e.g. ICT / FST / FBS / FASS"
            />

            <Select
              label="Blood Group"
              value={form.bloodGroup}
              onChange={set('bloodGroup')}
            >
              <option>A+</option>
              <option>A-</option>
              <option>B+</option>
              <option>B-</option>
              <option>AB+</option>
              <option>AB-</option>
              <option>O+</option>
              <option>O-</option>
            </Select>

            <Select
              label="Gender"
              value={form.gender}
              onChange={set('gender')}
            >
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </Select>

            <Field
              label="Date of birth"
              type="date"
              value={form.dob}
              onChange={set('dob')}
            />

            <Field
              label="Emergency Contact (Name & Phone)"
              value={form.emergencyContact}
              onChange={set('emergencyContact')}
              placeholder="e.g. 00000000000 (Father/Guardian)"
            />
          </div>

          <Field
            label="Residential / Hostel Address"
            value={form.address}
            onChange={set('address')}
            placeholder="e.g. Mirpur DOHS, Dhaka / BUP Hall"
          />

          {err && <div className="alert alert-danger py-2">{err}</div>}

          <button className="btn-primary w-100" type="submit" style={{ marginTop: 10 }}>
            Register Account <i className="bi bi-arrow-right" />
          </button>
        </form>

        <div className="auth-footer">
          Already registered?{' '}
          <button type="button" onClick={() => nav('/login')}>
            Sign in here
          </button>
        </div>
      </div>
    </div>
  );
}
