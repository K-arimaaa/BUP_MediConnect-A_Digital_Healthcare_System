import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { PageTitle, StatCard, Status, Empty, Modal, ConfirmModal, Field, Select } from '../components/UI';
import { slotsForSchedule } from '../data/mockData';

const formatDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return d;
  }
};

export function Dashboard() {
  const { session, appointments, doctors, prescriptions, notifications, cancelAppointment, systemInfo } = useApp();
  const [cancelTargetId, setCancelTargetId] = useState(null);

  const mine = appointments.filter((a) => a.patientId === session?.id);
  const upcoming = mine
    .filter((a) => a.status === 'Confirmed')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const completed = mine.filter((a) => a.status === 'Completed');
  const myPrescriptions = prescriptions.filter((p) => p.patientId === session?.id);
  const unread = notifications.filter((n) => n.userId === session?.id && n.status === 'Unread').length;

  return (
    <>
      <PageTitle
        eyebrow={`${session?.userCategory || 'Patient'} Portal`}
        title={`Welcome, ${session?.name?.split(' ')[0]}`}
        subtitle="Manage your medical visits, access digital prescriptions, and stay updated with BUP Health Center."
        actions={
          <Link className="btn-primary" to="/doctors">
            <i className="bi bi-plus-lg" /> Book appointment
          </Link>
        }
      />

      {/* Emergency Notice Banner */}
      <div className="emergency-banner">
        <i className="bi bi-telephone-inbound-fill" />
        <div>
          <strong>Emergency Healthcare:</strong> For urgent medical attention on campus, call the 24/7 Hotline:{' '}
          <a href={`tel:${systemInfo?.emergencyHotline}`}>{systemInfo?.emergencyHotline}</a> (Ext: 1111)
        </div>
      </div>

      <div className="hero-card">
        <div>
          <span className="eyebrow">{systemInfo?.centerName || 'BUP Health Center'}</span>
          <h2>Need to see a doctor today?</h2>
          <p>
            Check real-time doctor availability, select a convenient time slot, and skip the physical queue at the campus clinic.
          </p>
          <Link to="/doctors" className="hero-link">
            Find available doctors <i className="bi bi-arrow-right" />
          </Link>
        </div>
        <div className="hero-art">
          <i className="bi bi-calendar2-heart" />
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          icon="bi-calendar-check"
          label="Upcoming visits"
          value={upcoming.length}
          meta="Confirmed bookings"
        />
        <StatCard
          icon="bi-file-medical"
          label="Past consultations"
          value={completed.length}
          meta="Completed visits"
        />
        <StatCard
          icon="bi-capsule"
          label="Prescriptions"
          value={myPrescriptions.length}
          meta="Digital Rx available"
        />
        <StatCard
          icon="bi-bell"
          label="Notifications"
          value={unread}
          meta={unread ? 'Needs attention' : 'All caught up'}
          trend={unread > 0}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Next upcoming appointment</h3>
              <p>Your nearest scheduled visit</p>
            </div>
            <Link to="/appointments">View all ({mine.length})</Link>
          </div>

          {upcoming[0] ? (
            <AppointmentCard
              a={upcoming[0]}
              onCancel={(id) => setCancelTargetId(id)}
            />
          ) : (
            <Empty
              icon="bi-calendar2-x"
              title="No upcoming appointments"
              text="You do not have any confirmed bookings. Choose a doctor to book a consultation."
            />
          )}
        </section>

        <section className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h3>Quick actions</h3>
              <p>Common healthcare workflows</p>
            </div>
          </div>
          <div className="quick-grid">
            <Link to="/doctors">
              <i className="bi bi-search" />
              <span>Search doctor</span>
            </Link>
            <Link to="/appointments">
              <i className="bi bi-calendar2-check" />
              <span>My appointments</span>
            </Link>
            <Link to="/records">
              <i className="bi bi-file-medical" />
              <span>Medical records</span>
            </Link>
            <Link to="/prescriptions">
              <i className="bi bi-capsule" />
              <span>Prescriptions</span>
            </Link>
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h3>Available doctors on campus</h3>
            <p>Consultation rooms 201–206, BUP Health Center</p>
          </div>
          <Link to="/doctors">See full directory</Link>
        </div>
        <div className="doctor-mini-grid">
          {doctors
            .filter((d) => d.status === 'Available')
            .slice(0, 3)
            .map((d) => (
              <DoctorMini key={d.id} d={d} />
            ))}
        </div>
      </section>

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelTargetId)}
        onClose={() => setCancelTargetId(null)}
        onConfirm={() => {
          if (cancelTargetId) {
            cancelAppointment(cancelTargetId, 'Cancelled by patient from dashboard');
            setCancelTargetId(null);
          }
        }}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this appointment? The reserved time slot will become available for other students and faculty."
        confirmText="Yes, Cancel Appointment"
      />
    </>
  );
}

const DoctorMini = ({ d }) => (
  <div className="doctor-mini">
    <span className="avatar">{d.avatar}</span>
    <div>
      <strong>{d.name}</strong>
      <span>{d.specialization}</span>
      <small>
        <i className="bi bi-circle-fill online" /> Available · {d.room}
      </small>
    </div>
    <Link to={`/doctors/${d.id}`} aria-label={`View ${d.name} profile`}>
      <i className="bi bi-chevron-right" />
    </Link>
  </div>
);

export function Doctors() {
  const { doctors, departments } = useApp();
  const [q, setQ] = useState('');
  const [specialty, setSpecialty] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [availability, setAvailability] = useState('all');

  const filtered = doctors.filter((d) => {
    const matchesQ =
      !q ||
      `${d.name} ${d.specialization} ${d.designation} ${d.room}`
        .toLowerCase()
        .includes(q.toLowerCase());
    const matchesSpecialty = specialty === 'all' || d.specialization === specialty;
    const matchesDept = deptFilter === 'all' || String(d.departmentId) === deptFilter;
    const matchesAvailability = availability === 'all' || d.status === availability;
    return matchesQ && matchesSpecialty && matchesDept && matchesAvailability;
  });

  const specialties = [...new Set(doctors.map((d) => d.specialization))];

  return (
    <>
      <PageTitle
        eyebrow="Doctor Directory"
        title="Find a doctor"
        subtitle="Search verified university physicians by name, specialty, or department, and inspect live schedule slots."
      />

      <div className="search-panel four-col">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by doctor name or condition..."
          />
        </div>

        <Select
          label="Department"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
        >
          <option value="all">All departments</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id}>
              {dept.name}
            </option>
          ))}
        </Select>

        <Select
          label="Specialization"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
        >
          <option value="all">All specializations</option>
          {specialties.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>

        <Select
          label="Availability"
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
        >
          <option value="all">Any status</option>
          <option value="Available">Available</option>
          <option value="Busy">Busy</option>
        </Select>
      </div>

      <div className="result-line">
        Showing <strong>{filtered.length}</strong> doctor{filtered.length !== 1 ? 's' : ''} available at BUP Health Center
      </div>

      <div className="doctor-grid">
        {filtered.map((d) => (
          <DoctorCard d={d} key={d.id} />
        ))}
        {!filtered.length && (
          <Empty
            icon="bi-person-x"
            title="No doctors found"
            text="Try adjusting your keyword search or filter criteria."
          />
        )}
      </div>
    </>
  );
}

function DoctorCard({ d }) {
  const { departments } = useApp();
  const dept = departments.find((dp) => dp.id === d.departmentId);

  return (
    <article className="doctor-card">
      <div className="doctor-card-top">
        <span className="avatar xl">{d.avatar}</span>
        <span className={`availability ${d.status.toLowerCase()}`}>
          <i className="bi bi-circle-fill" /> {d.status}
        </span>
      </div>

      <h3>{d.name}</h3>
      <p>{d.designation} · {d.specialization}</p>
      {dept && <small style={{ color: 'var(--primary)', fontWeight: 600 }}>{dept.name}</small>}

      <div className="doctor-meta">
        <span>
          <i className="bi bi-geo-alt" /> {d.room}
        </span>
        <span>
          <i className="bi bi-star-fill" /> {d.rating}
        </span>
        <span>
          <i className="bi bi-briefcase" /> {d.experience}
        </span>
      </div>

      <p className="doctor-snippet">{d.bio?.slice(0, 85)}...</p>

      <div className="doctor-card-actions">
        <Link to={`/doctors/${d.id}`} className="btn-light">
          View Profile
        </Link>
        <Link to={`/book/${d.id}`} className="btn-primary">
          Book
        </Link>
      </div>
    </article>
  );
}

export function DoctorProfile({ id: propId }) {
  const routeParams = useParams();
  const doctorId = propId || routeParams.id;
  const { doctors, schedules, departments } = useApp();
  const navigate = useNavigate();

  const d = doctors.find((x) => x.id === doctorId);
  if (!d) return <Empty title="Doctor profile not found" text="The requested doctor could not be located." />;

  const dept = departments.find((dp) => dp.id === d.departmentId);
  const ds = schedules.filter((s) => s.doctorId === doctorId && s.available);

  return (
    <>
      <button className="back-link" onClick={() => navigate('/doctors')}>
        <i className="bi bi-arrow-left" /> Back to doctor directory
      </button>

      <div className="profile-hero">
        <span className="avatar xxl">{d.avatar}</span>
        <div>
          <div className={`availability ${d.status.toLowerCase()}`}>
            <i className="bi bi-circle-fill" /> {d.status}
          </div>
          <h1>{d.name}</h1>
          <p>{d.designation} · {d.specialization}</p>
          {dept && <span className="dept-tag">{dept.name}</span>}

          <div className="doctor-meta">
            <span>
              <i className="bi bi-geo-alt" /> {d.room}
            </span>
            <span>
              <i className="bi bi-star-fill" /> {d.rating} Rating
            </span>
            <span>
              <i className="bi bi-briefcase" /> {d.experience} Experience
            </span>
          </div>
        </div>

        <Link className="btn-primary" to={`/book/${d.id}`}>
          Book appointment
        </Link>
      </div>

      <div className="detail-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>About the doctor</h3>
            </div>
          </div>
          <p className="body-copy">{d.bio}</p>

          <div className="info-list">
            <div>
              <span>Department</span>
              <strong>{dept?.name || 'General Health'}</strong>
            </div>
            <div>
              <span>Specialization</span>
              <strong>{d.specialization}</strong>
            </div>
            <div>
              <span>Consultation room</span>
              <strong>{d.room}</strong>
            </div>
            <div>
              <span>Institutional Phone</span>
              <strong>{d.phone}</strong>
            </div>
            <div>
              <span>Official Email</span>
              <strong>{d.email}</strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Upcoming available schedules</h3>
              <p>Select a date to view available consultation slots</p>
            </div>
          </div>

          {ds.length ? (
            ds.map((s) => (
              <div className="schedule-row" key={s.id}>
                <div>
                  <strong>{formatDate(s.date)}</strong>
                  <span>
                    {s.start} – {s.end} ({s.slotType} slots)
                  </span>
                </div>
                <Link className="btn-light" to={`/book/${d.id}?date=${s.date}`}>
                  View slots & Book
                </Link>
              </div>
            ))
          ) : (
            <Empty
              icon="bi-calendar-x"
              title="No upcoming schedule"
              text="No open slots are currently listed. Please check back soon or consult health center reception."
            />
          )}
        </section>
      </div>
    </>
  );
}

export function Book({ doctorId: propDoctorId }) {
  const routeParams = useParams();
  const doctorId = propDoctorId || routeParams.id;
  const [searchParams] = useSearchParams();
  const initialDateQuery = searchParams.get('date');

  const { session, doctors, schedules, appointments, bookAppointment } = useApp();
  const d = doctors.find((x) => x.id === doctorId);

  const doctorSchedules = schedules.filter((s) => s.doctorId === doctorId && s.available);

  const [date, setDate] = useState(() => {
    if (initialDateQuery && doctorSchedules.some((s) => s.date === initialDateQuery)) {
      return initialDateQuery;
    }
    return doctorSchedules[0]?.date || '';
  });

  const [time, setTime] = useState('');
  const [reason, setReason] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [errMsg, setErrMsg] = useState('');

  const currentSchedule = doctorSchedules.find((s) => s.date === date);

  const bookedSlots = useMemo(() => {
    return new Set(
      appointments
        .filter(
          (a) =>
            a.doctorId === doctorId &&
            a.date === date &&
            ['Confirmed', 'Pending'].includes(a.status)
        )
        .map((a) => a.time)
    );
  }, [appointments, doctorId, date]);

  const availableSlots = useMemo(() => {
    if (!currentSchedule) return [];
    return slotsForSchedule(currentSchedule).filter((s) => !bookedSlots.has(s));
  }, [currentSchedule, bookedSlots]);

  const submit = (e) => {
    e.preventDefault();
    setErrMsg('');

    if (!date) return setErrMsg('Please choose an available appointment date.');
    if (!time) return setErrMsg('Please choose an available time slot.');

    const res = bookAppointment(session?.id, doctorId, date, time, reason);
    if (!res.ok) {
      setErrMsg(res.message);
    } else {
      setBookingSuccess(res.appointment);
    }
  };

  if (!d) return <Empty title="Doctor not found" text="The selected doctor does not exist." />;

  if (bookingSuccess) {
    return (
      <div className="success-card">
        <div className="success-icon">
          <i className="bi bi-check2" />
        </div>
        <span className="eyebrow">Appointment confirmed</span>
        <h1>You are all set!</h1>
        <p>
          Your appointment with <strong>{d.name}</strong> has been registered in the system.
          Double-booking protection was applied.
        </p>

        <div className="confirmation-box">
          <div>
            <span>Doctor</span>
            <strong>{d.name}</strong>
          </div>
          <div>
            <span>Room</span>
            <strong>{d.room}</strong>
          </div>
          <div>
            <span>Date & Time</span>
            <strong>{formatDate(bookingSuccess.date)} at {bookingSuccess.time}</strong>
          </div>
          <div>
            <span>Reference ID</span>
            <strong>{bookingSuccess.id}</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
          <Link className="btn-primary" to="/appointments">
            View My Appointments
          </Link>
          <Link className="btn-light" to="/dashboard">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageTitle
        eyebrow="Appointment Booking"
        title="Book an appointment"
        subtitle="Select a date and available consultation time. Double-booked slots are automatically locked."
      />

      <div className="booking-layout">
        <section className="panel doctor-summary">
          <span className="avatar xl">{d.avatar}</span>
          <div>
            <h3>{d.name}</h3>
            <p>{d.designation} · {d.specialization}</p>
            <span className={`availability ${d.status.toLowerCase()}`}>
              <i className="bi bi-circle-fill" /> {d.status}
            </span>
          </div>
          <div className="room-tag">
            <i className="bi bi-geo-alt" /> Consultation: <strong>{d.room}</strong>
          </div>
          <div className="info-list" style={{ width: '100%', marginTop: 8 }}>
            <div>
              <span>Official Contact</span>
              <strong>{d.phone}</strong>
            </div>
          </div>
        </section>

        <form className="panel booking-form" onSubmit={submit}>
          <div className="section-label">1. Choose a consultation date</div>

          {doctorSchedules.length ? (
            <div className="date-options">
              {doctorSchedules.map((s) => (
                <button
                  type="button"
                  className={date === s.date ? 'selected' : ''}
                  key={s.id}
                  onClick={() => {
                    setDate(s.date);
                    setTime('');
                    setErrMsg('');
                  }}
                >
                  <strong>
                    {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
                  </strong>
                  <span>{new Date(s.date + 'T00:00:00').getDate()}</span>
                  <small>
                    {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' })}
                  </small>
                </button>
              ))}
            </div>
          ) : (
            <div className="soft-alert">
              <i className="bi bi-exclamation-triangle" /> No active schedule dates found for this doctor.
            </div>
          )}

          <div className="section-label">2. Select an available time slot</div>

          {availableSlots.length ? (
            <div className="slot-grid">
              {availableSlots.map((s) => (
                <button
                  type="button"
                  className={time === s ? 'selected' : ''}
                  key={s}
                  onClick={() => {
                    setTime(s);
                    setErrMsg('');
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          ) : (
            <div className="soft-alert">
              <i className="bi bi-info-circle" />{' '}
              {date ? 'All slots are booked for this date. Please select another date.' : 'Select a date above to view slots.'}
            </div>
          )}

          <Field
            label="Reason for visit / Symptoms (optional)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Fever, persistent headache, routine health checkup"
          />

          {errMsg && <div className="alert alert-danger py-2">{errMsg}</div>}

          <button
            className="btn-primary w-100"
            type="submit"
            disabled={!date || !time}
          >
            Confirm Appointment <i className="bi bi-check2-circle" />
          </button>
        </form>
      </div>
    </>
  );
}

export function Appointments() {
  const { session, appointments, cancelAppointment } = useApp();
  const routeParams = useParams();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState('upcoming');
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [cancelModalId, setCancelModalId] = useState(null);

  const mine = appointments.filter((a) => a.patientId === session?.id);

  // If URL has /appointments/:id, auto open that appointment's details modal
  React.useEffect(() => {
    if (routeParams.id) {
      const match = mine.find((a) => a.id === routeParams.id);
      if (match) setSelectedAppt(match);
    }
  }, [routeParams.id, mine]);

  const list = mine.filter((a) => {
    if (tab === 'upcoming') return a.status === 'Confirmed' || a.status === 'Pending';
    if (tab === 'completed') return a.status === 'Completed';
    return a.status === 'Cancelled';
  });

  return (
    <>
      <PageTitle
        eyebrow="Appointments"
        title="My appointments"
        subtitle="Track upcoming visits, view appointment details, and access consultation history."
        actions={
          <Link className="btn-primary" to="/doctors">
            <i className="bi bi-plus-lg" /> Book new
          </Link>
        }
      />

      <div className="tabs">
        <button
          className={tab === 'upcoming' ? 'active' : ''}
          onClick={() => setTab('upcoming')}
        >
          Upcoming ({mine.filter((a) => ['Confirmed', 'Pending'].includes(a.status)).length})
        </button>
        <button
          className={tab === 'completed' ? 'active' : ''}
          onClick={() => setTab('completed')}
        >
          Completed ({mine.filter((a) => a.status === 'Completed').length})
        </button>
        <button
          className={tab === 'cancelled' ? 'active' : ''}
          onClick={() => setTab('cancelled')}
        >
          Cancelled ({mine.filter((a) => a.status === 'Cancelled').length})
        </button>
      </div>

      <div className="appointment-list">
        {list.length ? (
          list.map((a) => (
            <AppointmentCard
              key={a.id}
              a={a}
              onCancel={(id) => setCancelModalId(id)}
              onViewDetails={(item) => setSelectedAppt(item)}
            />
          ))
        ) : (
          <Empty
            icon="bi-calendar2-x"
            title={`No ${tab} appointments`}
            text={`No visits found under the ${tab} category.`}
          />
        )}
      </div>

      {/* Appointment Detail Modal */}
      {selectedAppt && (
        <AppointmentDetailsModal
          appt={selectedAppt}
          onClose={() => setSelectedAppt(null)}
          onCancel={(id) => {
            setSelectedAppt(null);
            setCancelModalId(id);
          }}
        />
      )}

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelModalId)}
        onClose={() => setCancelModalId(null)}
        onConfirm={() => {
          if (cancelModalId) {
            cancelAppointment(cancelModalId, 'Cancelled by patient');
            setCancelModalId(null);
          }
        }}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this appointment? This action cannot be reversed."
        confirmText="Confirm Cancellation"
      />
    </>
  );
}

function AppointmentCard({ a, onCancel, onViewDetails }) {
  const { doctors } = useApp();
  const d = doctors.find((x) => x.id === a.doctorId);

  return (
    <div className="appointment-card">
      <div className="date-box">
        <strong>
          {new Date(a.date + 'T00:00:00').toLocaleDateString('en-US', { day: '2-digit' })}
        </strong>
        <span>
          {new Date(a.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' })}
        </span>
      </div>

      <div className="appt-main">
        <div className="appt-title">
          <strong>{d?.name || 'Assigned Physician'}</strong>
          <Status>{a.status}</Status>
        </div>
        <span>
          {d?.specialization} · Time: <strong>{a.time}</strong> · Room: <strong>{a.room}</strong>
        </span>
        <small>{a.reason || 'General consultation'}</small>
      </div>

      <div className="appt-actions">
        {['Confirmed', 'Pending'].includes(a.status) && (
          <button className="btn-light danger" onClick={() => onCancel(a.id)}>
            Cancel
          </button>
        )}
        <button
          className="btn-light"
          onClick={() => (onViewDetails ? onViewDetails(a) : null)}
        >
          Details
        </button>
      </div>
    </div>
  );
}

function AppointmentDetailsModal({ appt, onClose, onCancel }) {
  const { doctors, consultations, diagnoses, prescriptions } = useApp();
  const d = doctors.find((x) => x.id === appt.doctorId);
  const consultation = consultations.find((c) => c.appointmentId === appt.id);
  const diagnosis = diagnoses.find((dx) => dx.consultationId === consultation?.id);
  const rx = prescriptions.find((p) => p.consultationId === consultation?.id);

  return (
    <Modal
      open={Boolean(appt)}
      onClose={onClose}
      title={`Appointment Details #${appt.id}`}
      footer={
        <>
          {['Confirmed', 'Pending'].includes(appt.status) && (
            <button className="btn-light danger" onClick={() => onCancel(appt.id)}>
              Cancel Appointment
            </button>
          )}
          <button className="btn-primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="appointment-detail-sheet">
        <div className="detail-status-bar">
          <div>
            <span className="eyebrow">Status</span>
            <h4><Status>{appt.status}</Status></h4>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="eyebrow">Reference</span>
            <strong>{appt.id}</strong>
          </div>
        </div>

        <div className="info-list">
          <div>
            <span>Doctor</span>
            <strong>{d?.name} ({d?.specialization})</strong>
          </div>
          <div>
            <span>Consultation Room</span>
            <strong>{appt.room}</strong>
          </div>
          <div>
            <span>Date & Time</span>
            <strong>{formatDate(appt.date)} at {appt.time}</strong>
          </div>
          <div>
            <span>Visit Reason</span>
            <strong>{appt.reason || 'General health consultation'}</strong>
          </div>
          <div>
            <span>Booking Created</span>
            <strong>{new Date(appt.createdAt).toLocaleString()}</strong>
          </div>
        </div>

        {consultation && (
          <div className="linked-medical-summary">
            <h4><i className="bi bi-file-medical-fill" /> Consultation Summary</h4>
            <p><strong>Clinical Notes:</strong> {consultation.notes}</p>
            {diagnosis && (
              <p>
                <strong>Diagnosis:</strong> {diagnosis.name} ({diagnosis.icdCode || 'ICD-10'})
              </p>
            )}
            {rx && (
              <p>
                <strong>Prescription #{rx.id}:</strong> {rx.medications?.length} medication(s) prescribed.
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

export function Records() {
  const { session, appointments, consultations, diagnoses, doctors, prescriptions } = useApp();
  const done = appointments.filter(
    (a) => a.patientId === session?.id && a.status === 'Completed'
  );

  return (
    <>
      <PageTitle
        eyebrow="Medical Records"
        title="Your clinical history"
        subtitle="Authorized medical consultations, physician diagnosis notes, and clinical follow-ups from BUP Health Center."
      />

      <div className="privacy-banner">
        <i className="bi bi-shield-lock-fill" />
        <div>
          <strong>Protected Health Information</strong>
          <span>
            Only authorized campus medical officers and you can access your personal consultation records.
          </span>
        </div>
      </div>

      <div className="timeline">
        {done.map((a) => {
          const c = consultations.find((x) => x.appointmentId === a.id);
          const d = doctors.find((x) => x.id === a.doctorId);
          const dx = diagnoses.find((x) => x.consultationId === c?.id || x.id === c?.diagnosisId);
          const rx = prescriptions.find((p) => p.consultationId === c?.id);

          return (
            <div className="timeline-item" key={a.id}>
              <div className="timeline-dot">
                <i className="bi bi-file-medical" />
              </div>

              <div className="timeline-card">
                <div className="timeline-head">
                  <div>
                    <span>{formatDate(a.date)}</span>
                    <h3>{d?.name}</h3>
                    <p>{d?.specialization} · Room {a.room}</p>
                  </div>
                  <Status>{a.status}</Status>
                </div>

                {c ? (
                  <>
                    <div className="record-block">
                      <span>Diagnosis</span>
                      <strong>{dx?.name || 'Clinical Observation Recorded'}</strong>
                      <small>
                        {dx?.icdCode ? `ICD-10: ${dx.icdCode}` : 'General diagnosis'} · {dx?.description || ''}
                      </small>
                    </div>

                    <div className="record-block">
                      <span>Doctor’s Clinical Notes</span>
                      <p>{c.notes}</p>
                    </div>

                    {rx && (
                      <div className="linked-rx-pill">
                        <i className="bi bi-capsule" />
                        <span>Prescription #{rx.id} issued with {rx.medications?.length} medications</span>
                        <Link to="/prescriptions" className="btn-light" style={{ padding: '4px 8px', fontSize: 10 }}>
                          View Rx
                        </Link>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="soft-alert">
                    Consultation details are being finalized by the medical officer.
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {!done.length && (
          <Empty
            icon="bi-file-medical"
            title="No medical records found"
            text="Completed consultation records will appear here after your doctor enters diagnoses."
          />
        )}
      </div>
    </>
  );
}

export function Prescriptions() {
  const { session, prescriptions, doctors, systemInfo } = useApp();

  const list = prescriptions.filter((p) => p.patientId === session?.id);

  return (
    <>
      <PageTitle
        eyebrow="Digital Prescriptions"
        title="Your prescriptions"
        subtitle="View and print medication instructions issued by BUP Health Center physicians."
      />

      {list.length ? (
        <div className="prescription-grid">
          {list.map((p) => {
            const d = doctors.find((x) => x.id === p.doctorId);
            return (
              <article className="prescription-card" key={p.id}>
                {/* Official BUP Header on card */}
                <div className="rx-official-tag">
                  <span>{systemInfo?.centerName || 'BUP Health Center'}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {p.dispensed && (
                      <span className="badge bg-success" style={{ fontSize: 9 }}>
                        <i className="bi bi-check-all" /> Dispensed by Dispensary
                      </span>
                    )}
                    <small>Ref: {p.id}</small>
                  </div>
                </div>

                <div className="rx-head">
                  <div className="rx-symbol">Rx</div>
                  <div>
                    <span>Issued: {formatDate(p.dateIssued)}</span>
                    <h3>{d?.name || 'Medical Officer'}</h3>
                    <p>{d?.designation} · {d?.specialization}</p>
                  </div>
                  <button
                    className="icon-btn"
                    title="Print Prescription"
                    onClick={() => window.print()}
                  >
                    <i className="bi bi-printer" />
                  </button>
                </div>

                <div className="med-list">
                  <span className="med-header">Prescribed Medications:</span>
                  {p.medications?.map((m, idx) => {
                    return (
                      <div className="med-row flex-column align-items-start gap-1 py-2" key={m.id || idx}>
                        <div className="d-flex justify-content-between align-items-start w-100">
                          <div>
                            <strong style={{ fontSize: 13 }}>{m.name}</strong>
                            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                              {m.dosage} · {m.frequency}
                            </span>
                          </div>
                          <small style={{ fontWeight: 600 }}>{m.duration}</small>
                        </div>

                        {m.isAlternative && (
                          <div className="d-flex align-items-center w-100 mt-1">
                            <span className="badge bg-info text-dark" style={{ fontSize: 9 }}>
                              <i className="bi bi-arrow-repeat" /> Doctor-Suggested Alternative for {m.originalMedicineName}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="rx-note">
                  <span>Instructions & Dietary Advice</span>
                  <p>{p.instruction}</p>
                </div>

                {p.followUpDate && (
                  <div className="followup">
                    <i className="bi bi-calendar-heart" /> Recommended Follow-up: {formatDate(p.followUpDate)}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          icon="bi-capsule"
          title="No digital prescriptions"
          text="Digital prescriptions issued by physicians will be displayed here."
        />
      )}
    </>
  );
}

export function Notifications() {
  const { session, notifications, markNotificationRead, markAllNotificationsRead } = useApp();
  const [filter, setFilter] = useState('all');

  const mine = notifications.filter((n) => n.userId === session?.id);
  const unreadCount = mine.filter((n) => n.status === 'Unread').length;

  const displayList = mine.filter((n) => {
    if (filter === 'unread') return n.status === 'Unread';
    return true;
  });

  return (
    <>
      <PageTitle
        eyebrow="Notifications"
        title="Healthcare alerts"
        subtitle="Appointment confirmations, reminders, cancellations, and clinical updates."
        actions={
          unreadCount > 0 && (
            <button
              className="btn-light"
              onClick={() => markAllNotificationsRead(session?.id)}
            >
              <i className="bi bi-check2-all" /> Mark all as read ({unreadCount})
            </button>
          )
        }
      />

      <div className="tabs" style={{ marginBottom: 16 }}>
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          All ({mine.length})
        </button>
        <button
          className={filter === 'unread' ? 'active' : ''}
          onClick={() => setFilter('unread')}
        >
          Unread ({unreadCount})
        </button>
      </div>

      <div className="notification-list">
        {displayList.map((n) => (
          <button
            className={`notification-item ${n.status === 'Unread' ? 'unread' : ''}`}
            key={n.id}
            onClick={() => markNotificationRead(n.id)}
          >
            <span className="notif-icon">
              <i
                className={`bi ${
                  n.type === 'Prescription'
                    ? 'bi-capsule'
                    : n.type === 'Medical Record'
                    ? 'bi-file-medical'
                    : n.type === 'System'
                    ? 'bi-shield-check'
                    : 'bi-calendar-check'
                }`}
              />
            </span>
            <span className="notif-content">
              <strong>{n.type}</strong>
              <p>{n.message}</p>
              <small>{new Date(n.createdAt).toLocaleString()}</small>
            </span>
            {n.status === 'Unread' && <span className="unread-dot" />}
          </button>
        ))}

        {!displayList.length && (
          <Empty
            icon="bi-bell-slash"
            title="All caught up"
            text="No notifications to display."
          />
        )}
      </div>
    </>
  );
}
