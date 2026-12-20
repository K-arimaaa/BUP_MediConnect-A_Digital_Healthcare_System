import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { BackendBadge } from './UI';

const links = {
  patient: [
    ['/dashboard', 'Dashboard', 'bi-grid-1x2'],
    ['/doctors', 'Find Doctors', 'bi-person-badge'],
    ['/appointments', 'Appointments', 'bi-calendar2-check'],
    ['/records', 'Medical Records', 'bi-file-medical'],
    ['/prescriptions', 'Prescriptions', 'bi-capsule'],
    ['/notifications', 'Notifications', 'bi-bell']
  ],
  doctor: [
    ['/doctor', 'Dashboard', 'bi-grid-1x2'],
    ['/doctor/appointments', 'Appointments', 'bi-calendar2-week'],
    ['/doctor/schedule', 'My Schedule', 'bi-clock-history'],
    ['/doctor/patients', 'Patients', 'bi-people'],
    ['/doctor/records', 'Consultations', 'bi-journal-medical'],
    ['/notifications', 'Notifications', 'bi-bell']
  ],
  staff: [
    ['/staff', 'Staff Dashboard', 'bi-speedometer2'],
    ['/staff/inventory', 'Medicine Inventory', 'bi-capsule-pill'],
    ['/staff/appointments', 'Appointments Queue', 'bi-calendar2-check'],
    ['/staff/prescriptions', 'Dispensary & Rx', 'bi-prescription2'],
    ['/notifications', 'Notifications', 'bi-bell']
  ],
  admin: [
    ['/admin', 'Dashboard', 'bi-speedometer2'],
    ['/admin/users', 'Users', 'bi-people'],
    ['/admin/doctors', 'Doctors', 'bi-person-badge'],
    ['/admin/appointments', 'Appointments', 'bi-calendar2-check'],
    ['/admin/schedules', 'Schedules', 'bi-clock-history'],
    ['/admin/inventory', 'Medicine Inventory', 'bi-capsule-pill'],
    ['/admin/reports', 'Reports', 'bi-bar-chart-line'],
    ['/admin/system', 'System Info', 'bi-info-circle'],
    ['/notifications', 'Notifications', 'bi-bell']
  ]
};

export default function Layout({ children }) {
  const { session, logout, notifications, backendConnected } = useApp();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef(null);

  const unread = notifications.filter(
    (n) => n.userId === session?.id && n.status === 'Unread'
  ).length;

  const roleLabel =
    session?.role === 'patient'
      ? `${session?.userCategory || 'Patient'} Portal`
      : session?.role === 'doctor'
      ? 'Doctor Portal'
      : session?.role === 'staff'
      ? 'Medical Staff Portal'
      : 'Administrator Portal';

  const initials = session?.name
    ?.replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'MC';

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const signOut = () => {
    setProfileOpen(false);
    logout();
    nav('/login');
  };

  const roleLinks = links[session?.role || 'patient'] || links.patient;

  return (
    <div className="app-shell">
      {/* Sidebar Navigation */}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <i className="bi bi-heart-pulse-fill" />
          </div>
          <div>
            <strong>MediConnect</strong>
            <small>BUP Health Center</small>
          </div>
        </div>

        <div className="role-pill">
          <i className="bi bi-shield-check" /> {roleLabel}
        </div>

        <nav>
          {roleLinks.map(([to, label, icon]) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <i className={`bi ${icon}`} />
              <span>{label}</span>
              {label === 'Notifications' && unread > 0 ? <b>{unread}</b> : null}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div style={{ padding: '0 8px 10px' }}>
            <BackendBadge connected={backendConnected} />
          </div>
          <button onClick={() => nav('/profile')} className="profile-mini">
            <span className="avatar sm">{initials}</span>
            <span>
              <strong>{session?.name}</strong>
              <small>{session?.email}</small>
            </span>
          </button>
          <button className="logout-btn" onClick={signOut}>
            <i className="bi bi-box-arrow-right" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <i className="bi bi-list" />
          </button>

          <div className="top-title">
            <span>
              Good day, {session?.name?.split(' ')[0]} 👋
            </span>
            <small>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric'
              })}
            </small>
          </div>

          <div className="top-actions">
            <div className="hide-sm">
              <BackendBadge connected={backendConnected} />
            </div>

            <button
              className="icon-btn"
              onClick={() => nav('/notifications')}
              aria-label="Notifications"
            >
              <i className="bi bi-bell" />
              {unread > 0 && <span className="dot" />}
            </button>

            <div className="profile-menu-wrap" ref={menuRef}>
              <button
                className={`user-chip ${profileOpen ? 'open' : ''}`}
                onClick={() => setProfileOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
              >
                <span className="avatar sm">{initials}</span>
                <span className="hide-sm">{session?.name?.split(' ')[0]}</span>
                <i className={`bi bi-chevron-${profileOpen ? 'up' : 'down'} hide-sm`} />
              </button>

              {profileOpen && (
                <div className="profile-dropdown" role="menu">
                  <div className="dropdown-user">
                    <span className="avatar">{initials}</span>
                    <div>
                      <strong>{session?.name}</strong>
                      <small>{session?.email}</small>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  <button
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      nav('/profile');
                    }}
                  >
                    <i className="bi bi-person" /> My Profile
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      nav('/notifications');
                    }}
                  >
                    <i className="bi bi-bell" /> Notifications
                    {unread > 0 && <b>{unread}</b>}
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    className="dropdown-logout"
                    role="menuitem"
                    onClick={signOut}
                  >
                    <i className="bi bi-box-arrow-right" /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="content">{children}</div>
      </main>

      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
    </div>
  );
}
