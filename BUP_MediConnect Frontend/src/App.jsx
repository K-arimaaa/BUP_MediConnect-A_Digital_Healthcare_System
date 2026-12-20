import React from 'react';
import { Routes, Route, Navigate, useParams } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { Login, Register } from './pages/Auth';
import {
  Dashboard,
  Doctors,
  DoctorProfile,
  Book,
  Appointments,
  Records,
  Prescriptions,
  Notifications
} from './pages/Patient';
import {
  DoctorDashboard,
  DoctorAppointments,
  DoctorSchedule,
  DoctorPatients,
  DoctorRecords,
  AdminDashboard,
  AdminUsers,
  AdminDoctors,
  AdminAppointments,
  AdminSchedules,
  AdminSystemInfo,
  AdminReports,
  Profile
} from './pages/DoctorAdmin';
import {
  StaffDashboard,
  StaffInventory,
  StaffAppointments,
  StaffPrescriptions
} from './pages/Staff';

const DoctorProfileRoute = () => {
  const { id } = useParams();
  return <P><DoctorProfile id={id} /></P>;
};

const BookRoute = () => {
  const { id } = useParams();
  return <P><Book doctorId={id} /></P>;
};

const Wrap = ({ children, roles }) => (
  <ProtectedRoute roles={roles}>
    <Layout>{children}</Layout>
  </ProtectedRoute>
);

const P = ({ children }) => <Wrap roles={['patient']}>{children}</Wrap>;
const D = ({ children }) => <Wrap roles={['doctor']}>{children}</Wrap>;
const S = ({ children }) => <Wrap roles={['staff', 'admin']}>{children}</Wrap>;
const A = ({ children }) => <Wrap roles={['admin']}>{children}</Wrap>;
const Any = ({ children }) => <Wrap>{children}</Wrap>;

export default function App() {
  return (
    <Routes>
      {/* Public Authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Patient / Student / Faculty Routes */}
      <Route path="/dashboard" element={<P><Dashboard /></P>} />
      <Route path="/doctors" element={<P><Doctors /></P>} />
      <Route path="/doctors/:id" element={<DoctorProfileRoute />} />
      <Route path="/book/:id" element={<BookRoute />} />
      <Route path="/appointments" element={<P><Appointments /></P>} />
      <Route path="/appointments/:id" element={<P><Appointments /></P>} />
      <Route path="/records" element={<P><Records /></P>} />
      <Route path="/prescriptions" element={<P><Prescriptions /></P>} />

      {/* Shared Authenticated Routes */}
      <Route path="/notifications" element={<Any><Notifications /></Any>} />
      <Route path="/profile" element={<Any><Profile /></Any>} />

      {/* Doctor Portal Routes */}
      <Route path="/doctor" element={<D><DoctorDashboard /></D>} />
      <Route path="/doctor/appointments" element={<D><DoctorAppointments /></D>} />
      <Route path="/doctor/schedule" element={<D><DoctorSchedule /></D>} />
      <Route path="/doctor/patients" element={<D><DoctorPatients /></D>} />
      <Route path="/doctor/records" element={<D><DoctorRecords /></D>} />

      {/* Medical Staff Portal Routes */}
      <Route path="/staff" element={<S><StaffDashboard /></S>} />
      <Route path="/staff/inventory" element={<S><StaffInventory /></S>} />
      <Route path="/staff/appointments" element={<S><StaffAppointments /></S>} />
      <Route path="/staff/prescriptions" element={<S><StaffPrescriptions /></S>} />

      {/* Administrator Portal Routes */}
      <Route path="/admin" element={<A><AdminDashboard /></A>} />
      <Route path="/admin/users" element={<A><AdminUsers /></A>} />
      <Route path="/admin/doctors" element={<A><AdminDoctors /></A>} />
      <Route path="/admin/appointments" element={<A><AdminAppointments /></A>} />
      <Route path="/admin/schedules" element={<A><AdminSchedules /></A>} />
      <Route path="/admin/inventory" element={<A><StaffInventory isAdminView={true} /></A>} />
      <Route path="/admin/system" element={<A><AdminSystemInfo /></A>} />
      <Route path="/admin/reports" element={<A><AdminReports /></A>} />

      {/* Fallback Redirection */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
