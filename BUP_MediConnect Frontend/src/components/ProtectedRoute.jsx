import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ProtectedRoute({ children, roles }) {
  const { session } = useApp();
  const loc = useLocation();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }

  if (roles && !roles.includes(session.role)) {
    const roleHome =
      session.role === 'patient'
        ? '/dashboard'
        : session.role === 'doctor'
        ? '/doctor'
        : session.role === 'staff'
        ? '/staff'
        : '/admin';
    return <Navigate to={roleHome} replace />;
  }

  return children;
}
