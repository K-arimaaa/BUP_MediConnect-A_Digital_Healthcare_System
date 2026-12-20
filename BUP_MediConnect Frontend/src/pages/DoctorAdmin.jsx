import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { PageTitle, StatCard, Status, Empty, Modal, ConfirmModal, Field, Select, Textarea } from '../components/UI';

const fmt = (d) => {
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

/* =========================================================================
   DOCTOR PORTAL COMPONENTS
   ========================================================================= */

export function DoctorDashboard() {
  const { session, appointments, doctors, consultations, notifications, toggleDoctorStatus } = useApp();
  const doc = doctors.find((d) => d.id === session?.doctorId) || doctors[0];
  const mine = appointments.filter((a) => a.doctorId === doc?.id);
  const upcoming = mine
    .filter((a) => a.status === 'Confirmed')
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const patients = new Set(mine.map((a) => a.patientId));
  const myConsultations = consultations.filter((c) => c.doctorId === doc?.id);
  const unreadAlerts = notifications.filter((n) => n.userId === session?.id && n.status === 'Unread').length;

  return (
    <>
      <PageTitle
        eyebrow="Doctor Portal"
        title={`Good day, ${session?.name || doc?.name}`}
        subtitle="Manage your consultation queue, patient clinical records, and weekly clinic availability."
        actions={
          <div style={{ display: 'flex', gap: 10 }}>
            <Link className="btn-light" to="/doctor/appointments">
              <i className="bi bi-calendar2-week" /> View appointments
            </Link>
            <Link className="btn-primary" to="/doctor/schedule">
              <i className="bi bi-clock" /> Manage schedule
            </Link>
          </div>
        }
      />

      {/* Doctor Status Banner */}
      <div className="doctor-banner">
        <span className="avatar xl">{doc?.avatar || 'DR'}</span>
        <div>
          <span className="eyebrow">{doc?.specialization} · {doc?.designation}</span>
          <h2>{doc?.name}</h2>
          <p>
            Consultation Station: <strong>{doc?.room}</strong> · Phone: <strong>{doc?.phone}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="status-label">Duty Status:</span>
          <select
            className="status-select"
            value={doc?.status || 'Available'}
            onChange={(e) => toggleDoctorStatus(doc?.id, e.target.value)}
          >
            <option value="Available">Available (On Duty)</option>
            <option value="Busy">Busy (In Consultation)</option>
            <option value="On Leave">On Leave</option>
          </select>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          icon="bi-calendar-check"
          label="Confirmed visits"
          value={upcoming.length}
          meta="Patients waiting"
        />
        <StatCard
          icon="bi-people"
          label="Total patients"
          value={patients.size}
          meta="Consulted individuals"
        />
        <StatCard
          icon="bi-journal-medical"
          label="Consultations"
          value={myConsultations.length}
          meta="Diagnoses recorded"
        />
        <StatCard
          icon="bi-bell"
          label="Unread alerts"
          value={unreadAlerts}
          meta={unreadAlerts ? 'New notifications' : 'Up to date'}
          trend={unreadAlerts > 0}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Today & upcoming queue</h3>
              <p>Next scheduled consultations</p>
            </div>
            <Link to="/doctor/appointments">View schedule ({mine.length})</Link>
          </div>

          {upcoming.length ? (
            upcoming.slice(0, 4).map((a) => <DoctorAppointmentRow key={a.id} a={a} />)
          ) : (
            <Empty
              icon="bi-calendar2-x"
              title="No upcoming visits"
              text="Your appointment schedule is clear for today."
            />
          )}
        </section>

        <section className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h3>Doctor workflow</h3>
              <p>Quick access to clinical tools</p>
            </div>
          </div>
          <div className="quick-grid">
            <Link to="/doctor/appointments">
              <i className="bi bi-calendar2-week" />
              <span>Appointments</span>
            </Link>
            <Link to="/doctor/patients">
              <i className="bi bi-people" />
              <span>Patient Directory</span>
            </Link>
            <Link to="/doctor/records">
              <i className="bi bi-journal-medical" />
              <span>Consultation Desk</span>
            </Link>
            <Link to="/doctor/schedule">
              <i className="bi bi-clock-history" />
              <span>Availability</span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

function DoctorAppointmentRow({ a }) {
  const { users } = useApp();
  const p = users.find((u) => u.id === a.patientId);

  return (
    <div className="doctor-appt-row">
      <div className="time-col">
        <strong>{a.time}</strong>
        <span>{fmt(a.date)}</span>
      </div>
      <span className="avatar">
        {p?.name
          ?.split(' ')
          .map((x) => x[0])
          .join('')
          .slice(0, 2) || 'PT'}
      </span>
      <div className="appt-main">
        <strong>{p?.name}</strong>
        <span>{a.reason || 'General consultation'}</span>
        <small>{p?.studentId || p?.department || 'BUP Member'} · {a.room}</small>
      </div>
      <Link
        className="btn-light"
        to={`/doctor/records?appointment=${a.id}`}
        title="Open consultation workspace"
      >
        <i className="bi bi-journal-plus" /> Consult
      </Link>
    </div>
  );
}

export function DoctorAppointments() {
  const { session, appointments, users, doctors, cancelAppointment } = useApp();
  const doc = doctors.find((d) => d.id === session?.doctorId) || doctors[0];
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [cancelId, setCancelId] = useState(null);

  const list = appointments.filter((a) => {
    const isDoc = a.doctorId === doc?.id;
    const matchesFilter = filter === 'all' || a.status === filter;
    const p = users.find((u) => u.id === a.patientId);
    const matchesSearch =
      !search ||
      `${p?.name} ${p?.studentId} ${a.reason} ${a.id}`
        .toLowerCase()
        .includes(search.toLowerCase());
    return isDoc && matchesFilter && matchesSearch;
  });

  return (
    <>
      <PageTitle
        eyebrow="Doctor Portal"
        title="Appointment schedule"
        subtitle="Manage assigned patient appointments, inspect visit reasons, and launch consultation workspaces."
      />

      <div className="toolbar">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient name, ID, or reason..."
          />
        </div>

        <Select
          label="Filter Status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All appointments</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </Select>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Patient</th>
              <th>Category / ID</th>
              <th>Reason for visit</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => {
              const p = users.find((u) => u.id === a.patientId);
              return (
                <tr key={a.id}>
                  <td>{fmt(a.date)}</td>
                  <td><strong>{a.time}</strong></td>
                  <td>
                    <div className="table-person">
                      <span className="avatar sm">
                        {p?.name?.split(' ').map((x) => x[0]).join('').slice(0, 2) || 'PT'}
                      </span>
                      <span>
                        <strong>{p?.name}</strong>
                        <small>{p?.email}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span>{p?.userCategory || 'Student'}</span>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>
                      {p?.studentId || '—'}
                    </small>
                  </td>
                  <td>{a.reason || 'General checkup'}</td>
                  <td><Status>{a.status}</Status></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="icon-btn"
                        title="View details"
                        onClick={() => setSelectedAppt(a)}
                      >
                        <i className="bi bi-eye" />
                      </button>

                      {a.status !== 'Completed' && (
                        <Link
                          className="btn-light"
                          style={{ padding: '6px 10px', fontSize: 11 }}
                          to={`/doctor/records?appointment=${a.id}`}
                          title="Record diagnosis & prescription"
                        >
                          <i className="bi bi-journal-plus" /> Consult
                        </Link>
                      )}

                      {a.status === 'Confirmed' && (
                        <button
                          className="icon-btn"
                          title="Cancel appointment"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => setCancelId(a.id)}
                        >
                          <i className="bi bi-x-circle" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && (
          <Empty
            title="No appointments found"
            text="No bookings match your current filter and search."
          />
        )}
      </div>

      {/* Appointment Detail Modal */}
      {selectedAppt && (
        <Modal
          open={Boolean(selectedAppt)}
          onClose={() => setSelectedAppt(null)}
          title={`Appointment Details #${selectedAppt.id}`}
          footer={
            <button className="btn-primary" onClick={() => setSelectedAppt(null)}>
              Close
            </button>
          }
        >
          {(() => {
            const p = users.find((u) => u.id === selectedAppt.patientId);
            return (
              <div className="info-list">
                <div>
                  <span>Patient Name</span>
                  <strong>{p?.name}</strong>
                </div>
                <div>
                  <span>Category & ID</span>
                  <strong>{p?.userCategory || 'Student'} ({p?.studentId || 'N/A'})</strong>
                </div>
                <div>
                  <span>Department</span>
                  <strong>{p?.department || 'N/A'}</strong>
                </div>
                <div>
                  <span>Blood Group</span>
                  <strong>{p?.bloodGroup || 'Not recorded'}</strong>
                </div>
                <div>
                  <span>Emergency Contact</span>
                  <strong>{p?.emergencyContact || 'None provided'}</strong>
                </div>
                <div>
                  <span>Date & Slot</span>
                  <strong>{fmt(selectedAppt.date)} at {selectedAppt.time}</strong>
                </div>
                <div>
                  <span>Room Location</span>
                  <strong>{selectedAppt.room}</strong>
                </div>
                <div>
                  <span>Reason for visit</span>
                  <strong>{selectedAppt.reason}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong><Status>{selectedAppt.status}</Status></strong>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}

      {/* Cancel Confirmation Modal */}
      <ConfirmModal
        open={Boolean(cancelId)}
        onClose={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) {
            cancelAppointment(cancelId, 'Cancelled by doctor due to schedule change');
            setCancelId(null);
          }
        }}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this patient appointment? The patient will be notified automatically."
        confirmText="Cancel Appointment"
      />
    </>
  );
}

export function DoctorSchedule() {
  const { session, doctors, schedules, addSchedule, deleteSchedule, toggleScheduleAvailability } = useApp();
  const doc = doctors.find((d) => d.id === session?.doctorId) || doctors[0];

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    date: '',
    start: '09:00',
    end: '13:00',
    slotType: '15 min'
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const docSchedules = schedules.filter((s) => s.doctorId === doc?.id);

  return (
    <>
      <PageTitle
        eyebrow="Doctor Portal"
        title="My availability & schedules"
        subtitle="Manage consultation dates, working hours, and time slot intervals for student and faculty bookings."
        actions={
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <i className="bi bi-plus-lg" /> Add availability slot
          </button>
        }
      />

      <div className="availability-summary">
        <div>
          <span className="avatar xl">{doc?.avatar}</span>
          <div>
            <h3>{doc?.name}</h3>
            <p>{doc?.designation} · {doc?.specialization} ({doc?.room})</p>
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <span className={`availability ${doc?.status?.toLowerCase()}`}>
            <i className="bi bi-circle-fill" /> {doc?.status}
          </span>
          <small style={{ display: 'block', color: 'var(--muted)', marginTop: 4 }}>
            {docSchedules.length} active schedule date(s)
          </small>
        </div>
      </div>

      <div className="schedule-list">
        {docSchedules.map((s) => (
          <div className="schedule-card" key={s.id}>
            <div className="schedule-date">
              <strong>
                {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
              </strong>
              <b>{new Date(s.date + 'T00:00:00').getDate()}</b>
              <span>
                {new Date(s.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' })}
              </span>
            </div>

            <div>
              <h3>{s.start} – {s.end}</h3>
              <p>{s.slotType} slot duration · {s.available ? 'Open for booking' : 'Closed'}</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className={`btn-light ${s.available ? '' : 'danger'}`}
                style={{ fontSize: 11, padding: '6px 10px' }}
                onClick={() => toggleScheduleAvailability(s.id)}
                title="Toggle slot availability"
              >
                {s.available ? 'Close Slot' : 'Reopen Slot'}
              </button>

              <button
                className="icon-btn"
                style={{ color: 'var(--danger)' }}
                onClick={() => deleteSchedule(s.id)}
                title="Delete schedule"
              >
                <i className="bi bi-trash" />
              </button>
            </div>
          </div>
        ))}

        {!docSchedules.length && (
          <Empty
            icon="bi-calendar-plus"
            title="No availability configured"
            text="Click 'Add availability slot' above to open time slots for patient appointments."
          />
        )}
      </div>

      {/* Add Schedule Modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Add consultation availability"
        footer={
          <>
            <button className="btn-light" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button
              className="btn-primary"
              disabled={!form.date}
              onClick={() => {
                if (!form.date) return;
                addSchedule({ ...form, doctorId: doc?.id });
                setOpen(false);
                setForm({ date: '', start: '09:00', end: '13:00', slotType: '15 min' });
              }}
            >
              Save availability
            </button>
          </>
        }
      >
        <div className="form-grid two">
          <Field
            label="Consultation Date"
            type="date"
            value={form.date}
            onChange={set('date')}
            required
          />

          <Select
            label="Slot Length"
            value={form.slotType}
            onChange={set('slotType')}
          >
            <option value="15 min">15 minutes</option>
            <option value="20 min">20 minutes</option>
            <option value="30 min">30 minutes</option>
          </Select>

          <Field
            label="Start Time"
            type="time"
            value={form.start}
            onChange={set('start')}
          />

          <Field
            label="End Time"
            type="time"
            value={form.end}
            onChange={set('end')}
          />
        </div>
      </Modal>
    </>
  );
}

export function DoctorPatients() {
  const { session, appointments, users, doctors } = useApp();
  const doc = doctors.find((d) => d.id === session?.doctorId) || doctors[0];
  const [search, setSearch] = useState('');

  const patientIds = [...new Set(
    appointments.filter((a) => a.doctorId === doc?.id).map((a) => a.patientId)
  )];

  const patientList = patientIds
    .map((id) => users.find((u) => u.id === id))
    .filter(Boolean)
    .filter((p) =>
      !search ||
      `${p.name} ${p.studentId} ${p.department} ${p.email}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  return (
    <>
      <PageTitle
        eyebrow="Doctor Portal"
        title="My patients"
        subtitle="Authorized list of students and faculty members associated with your consultations."
      />

      <div className="toolbar">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patients by name, student ID, or department..."
          />
        </div>
      </div>

      <div className="patient-grid">
        {patientList.map((p) => {
          const visits = appointments.filter(
            (a) => a.patientId === p.id && a.doctorId === doc?.id
          );
          const sortedVisits = [...visits].sort((a, b) => b.date.localeCompare(a.date));
          const lastVisit = sortedVisits[0]?.date;

          return (
            <article className="patient-card" key={p.id}>
              <span className="avatar xl">
                {p.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}
              </span>
              <h3>{p.name}</h3>
              <p>
                {p.userCategory || 'Student'} · {p.studentId || 'ID Pending'}
              </p>
              <div style={{ color: 'var(--muted)', fontSize: 11, marginBottom: 10 }}>
                {p.department || 'BUP Academic Dept'}
              </div>

              <div className="patient-meta">
                <span>
                  <i className="bi bi-droplet-fill" style={{ color: 'var(--danger)' }} /> {p.bloodGroup || 'Blood Group N/A'}
                </span>
                <span>
                  <i className="bi bi-calendar2-check" /> {visits.length} visit(s)
                </span>
              </div>

              <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 14 }}>
                Last Visit: <strong>{fmt(lastVisit)}</strong>
              </div>

              <Link
                className="btn-light w-100"
                to={`/doctor/records?patient=${p.id}`}
              >
                <i className="bi bi-journal-text" /> Consultation Records
              </Link>
            </article>
          );
        })}

        {!patientList.length && (
          <Empty
            icon="bi-people"
            title="No patients found"
            text="Patients will appear here after booking or completing consultations."
          />
        )}
      </div>
    </>
  );
}

export function DoctorRecords() {
  const {
    session,
    appointments,
    backendConnected,
    users,
    doctors,
    consultations,
    diagnoses,
    prescriptions,
    medicines,
    checkMedicineStock,
    findMedicineAlternatives,
    saveConsultation,
    saveDiagnosis,
    savePrescription
  } = useApp();

  const doc = doctors.find((d) => d.id === session?.doctorId) || doctors[0];
  const [searchParams] = useSearchParams();
  const appointmentParam = searchParams.get('appointment');
  const patientParam = searchParams.get('patient');

  const eligibleAppointments = appointments.filter((a) => a.doctorId === doc?.id);

  const [selectedApptId, setSelectedApptId] = useState(() => {
    if (appointmentParam && eligibleAppointments.some((a) => a.id === appointmentParam)) {
      return appointmentParam;
    }
    if (patientParam) {
      const match = eligibleAppointments.find((a) => a.patientId === patientParam);
      if (match) return match.id;
    }
    return eligibleAppointments[0]?.id || '';
  });

  const activeAppt = eligibleAppointments.find((a) => a.id === selectedApptId);
  const patient = users.find((u) => u.id === activeAppt?.patientId);
  const existingConsultation = consultations.find((c) => c.appointmentId === activeAppt?.id);
  const existingDiagnosis = diagnoses.find(
    (dx) => dx.consultationId === existingConsultation?.id || dx.id === existingConsultation?.diagnosisId
  );
  const existingRx = prescriptions.find((p) => p.consultationId === existingConsultation?.id);

  // Form states
  const [notes, setNotes] = useState(existingConsultation?.notes || '');
  const [dxName, setDxName] = useState(existingDiagnosis?.name || '');
  const [dxCode, setDxCode] = useState(existingDiagnosis?.icdCode || '');
  const [dxDesc, setDxDesc] = useState(existingDiagnosis?.description || '');

  // Multi-medication prescription state
  const [medications, setMedications] = useState(
    existingRx?.medications?.length
      ? existingRx.medications
      : [{ id: 'M1', name: '', dosage: '', frequency: 'Twice daily', duration: '5 days' }]
  );
  const [rxInstruction, setRxInstruction] = useState(existingRx?.instruction || 'Take medications after meals.');
  const [followUpDate, setFollowUpDate] = useState(existingRx?.followUpDate || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);

  // Sync form when switching appointments
  React.useEffect(() => {
    if (activeAppt) {
      const ec = consultations.find((c) => c.appointmentId === activeAppt.id);
      const ed = diagnoses.find((dx) => dx.consultationId === ec?.id || dx.id === ec?.diagnosisId);
      const er = prescriptions.find((p) => p.consultationId === ec?.id);

      setNotes(ec?.notes || '');
      setDxName(ed?.name || '');
      setDxCode(ed?.icdCode || '');
      setDxDesc(ed?.description || '');
      setMedications(
        er?.medications?.length
          ? er.medications
          : [{ id: 'M1', name: '', dosage: '', frequency: 'Twice daily', duration: '5 days' }]
      );
      setRxInstruction(er?.instruction || 'Take medications after meals.');
      setFollowUpDate(er?.followUpDate || '');
    }
  }, [selectedApptId, activeAppt, consultations, diagnoses, prescriptions]);

  React.useEffect(() => {
    setSavedSuccess(false);
    setSaveError('');
  }, [selectedApptId]);

  const addMedRow = () => {
    setMedications((prev) => [
      ...prev,
      { id: 'M' + Date.now(), name: '', dosage: '', frequency: 'Once daily', duration: '3 days' }
    ]);
  };

  const removeMedRow = (idx) => {
    if (medications.length <= 1) return;
    setMedications((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateMedRow = (idx, field, val) => {
    setMedications((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: val };
      return copy;
    });
  };

  const handleSave = async () => {
    if (!activeAppt || saving) return;

    setSaving(true);
    setSavedSuccess(false);
    setSaveError('');
    const c = saveConsultation({
      appointmentId: activeAppt.id,
      patientId: activeAppt.patientId,
      doctorId: doc?.id,
      date: activeAppt.date,
      notes: notes.trim() || 'General clinical consultation completed.',
      followUpRequired: Boolean(followUpDate)
    }, false);

    let diagnosis;
    if (dxName.trim()) {
      diagnosis = saveDiagnosis({
        consultationId: c.id,
        icdCode: dxCode.trim() || 'R50',
        name: dxName.trim(),
        description: dxDesc.trim() || 'Evaluated during clinic visit',
        date: activeAppt.date
      }, false);
    }

    const validMeds = medications.filter((m) => m.name && m.name.trim()).map((m) => {
      const match = checkMedicineStock(m.name);
      return {
        ...m,
        medicineId: match?.id || m.medicineId || null,
        isAlternative: Boolean(m.isAlternative),
        originalMedicineName: m.originalMedicineName || '',
        alternativeReason: m.alternativeReason || '',
        inventoryStatus: match?.status || 'Unknown',
        availableStock: match?.stockQuantity ?? null,
        location: match?.location || ''
      };
    });

    const prescription = validMeds.length
      ? savePrescription({
        consultationId: c.id,
        patientId: activeAppt.patientId,
        doctorId: doc?.id,
        dateIssued: new Date().toISOString().slice(0, 10),
        instruction: rxInstruction.trim(),
        followUpDate: followUpDate || '',
        medications: validMeds
      }, false)
      : null;

    setSavedSuccess(true);
    try {
      if (backendConnected) {
        const result = await api.createConsultation({
          ...c,
          ...(diagnosis ? { diagnosis } : {})
        });
        const savedConsultation = result?.consultation;
        if (!savedConsultation?.id) {
          throw new Error('The server did not return the saved consultation.');
        }
        if (prescription) {
          await api.createPrescription({
            ...prescription,
            consultationId: savedConsultation.id
          });
        }
      }
    } catch (error) {
      console.error('Unable to sync consultation and prescription:', error);
      setSaveError(`Saved on this device, but server synchronization failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageTitle
        eyebrow="Doctor Portal"
        title="Consultation & Diagnosis Workspace"
        subtitle="Record clinical observations, formulate ICD-10 diagnoses, and issue multi-item digital prescriptions."
      />

      <div className="record-workspace">
        {/* Appointments Sidebar */}
        <aside className="patient-sidebar">
          <h3>Patient Queue ({eligibleAppointments.length})</h3>
          <div style={{ display: 'grid', gap: 6 }}>
            {eligibleAppointments.map((a) => {
              const p = users.find((u) => u.id === a.patientId);
              return (
                <button
                  key={a.id}
                  className={a.id === selectedApptId ? 'selected' : ''}
                  onClick={() => setSelectedApptId(a.id)}
                >
                  <span className="avatar sm">
                    {p?.name?.split(' ').map((x) => x[0]).join('').slice(0, 2) || 'PT'}
                  </span>
                  <div>
                    <strong>{p?.name}</strong>
                    <small>
                      {fmt(a.date)} · {a.time} ({a.status})
                    </small>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Main Consultation Editor Panel */}
        <section className="consultation-panel">
          {activeAppt ? (
            <>
              <div className="patient-header">
                <span className="avatar xl">
                  {patient?.name?.split(' ').map((x) => x[0]).join('').slice(0, 2) || 'PT'}
                </span>
                <div>
                  <span className="eyebrow">{patient?.userCategory || 'Patient'}</span>
                  <h2>{patient?.name}</h2>
                  <p>
                    ID: <strong>{patient?.studentId || 'N/A'}</strong> · Dept: <strong>{patient?.department || 'N/A'}</strong> · Blood: <strong>{patient?.bloodGroup || 'N/A'}</strong>
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <Status>{activeAppt.status}</Status>
                  <small style={{ display: 'block', color: 'var(--muted)', marginTop: 4 }}>
                    Reason: {activeAppt.reason}
                  </small>
                </div>
              </div>

              <div className="privacy-banner compact">
                <i className="bi bi-shield-lock-fill" />
                <div>
                  <strong>Doctor-Patient Privilege:</strong> All consultation entries are securely maintained under BUP MediConnect confidentiality guidelines.
                </div>
              </div>

              {/* Consultation Notes */}
              <div className="form-grid">
                <Textarea
                  label="1. Physician Consultation Notes & Clinical Findings"
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Record patient complaints, vital signs, physical examination notes, and general clinical guidance..."
                />

                {/* Diagnosis Details */}
                <div className="panel-subhead">
                  <h4><i className="bi bi-clipboard2-pulse" /> 2. Diagnosis & ICD Coding</h4>
                </div>

                <div className="form-grid two">
                  <Field
                    label="Diagnosis Title"
                    value={dxName}
                    onChange={(e) => setDxName(e.target.value)}
                    placeholder="e.g. Acute Pharyngitis / Viral Fever"
                  />
                  <Field
                    label="ICD-10 Code"
                    value={dxCode}
                    onChange={(e) => setDxCode(e.target.value)}
                    placeholder="e.g. J02.9, R50.9"
                  />
                </div>

                <Field
                  label="Diagnostic Description / Observations"
                  value={dxDesc}
                  onChange={(e) => setDxDesc(e.target.value)}
                  placeholder="e.g. Inflammatory swelling of throat with low-grade pyrexia"
                />

                {/* Digital Prescription Builder */}
                <div className="rx-editor">
                  <div className="panel-head">
                    <div>
                      <h3>3. Digital Prescription (Multi-Medication)</h3>
                      <p>Specify prescribed medications, dosages, and administration duration.</p>
                    </div>
                    <span className="rx-symbol">Rx</span>
                  </div>

                  {medications.map((m, idx) => {
                    const inv = checkMedicineStock(m.name);
                    const isOutOfStock = inv && inv.status === 'Out of Stock';
                    const isLowStock = inv && inv.status === 'Low Stock';
                    const isInStock = inv && inv.status === 'In Stock';
                    const alternatives = isOutOfStock || isLowStock ? findMedicineAlternatives(inv, inv.id) : [];

                    return (
                      <div className="rx-med-card" key={m.id || idx}>
                        <div className="rx-med-row-builder">
                          <span className="med-counter">#{idx + 1}</span>
                          <div>
                            <Field
                              label="Medication Name"
                              value={m.name}
                              list={`doc-med-list-${idx}`}
                              onChange={(e) => {
                                const val = e.target.value;
                                updateMedRow(idx, 'name', val);
                                const match = medicines.find(
                                  (x) => x.name.toLowerCase() === val.toLowerCase()
                                );
                                if (match) {
                                  updateMedRow(idx, 'dosage', match.strength || m.dosage);
                                  updateMedRow(idx, 'medicineId', match.id);
                                }
                              }}
                              placeholder="e.g. Napa 500mg, Seclo 20mg..."
                            />
                            <datalist id={`doc-med-list-${idx}`}>
                              {medicines.map((med) => (
                                <option key={med.id} value={med.name}>
                                  {med.genericName} — {med.status} ({med.stockQuantity} {med.unit})
                                </option>
                              ))}
                            </datalist>
                          </div>
                          <Field
                            label="Dosage"
                            value={m.dosage}
                            onChange={(e) => updateMedRow(idx, 'dosage', e.target.value)}
                            placeholder="e.g. 500 mg"
                          />
                          <Select
                            label="Frequency"
                            value={m.frequency}
                            onChange={(e) => updateMedRow(idx, 'frequency', e.target.value)}
                          >
                            <option>Once daily</option>
                            <option>Twice daily</option>
                            <option>Three times daily</option>
                            <option>Four times daily</option>
                            <option>As needed (PRN)</option>
                          </Select>
                          <Field
                            label="Duration"
                            value={m.duration}
                            onChange={(e) => updateMedRow(idx, 'duration', e.target.value)}
                            placeholder="e.g. 5 days"
                          />
                          {medications.length > 1 && (
                            <button
                              type="button"
                              className="icon-btn remove-med"
                              onClick={() => removeMedRow(idx)}
                              title="Remove medication"
                            >
                              <i className="bi bi-trash" />
                            </button>
                          )}
                        </div>

                        {/* Real-time Inventory Stock Status Bar */}
                        {m.name && (
                          <div className="med-stock-status-bar">
                            {inv ? (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, width: '100%' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span
                                    className={`badge ${
                                      isInStock
                                        ? 'bg-success'
                                        : isLowStock
                                        ? 'bg-warning text-dark'
                                        : 'bg-danger'
                                    }`}
                                    style={{ fontSize: 10, padding: '4px 8px' }}
                                  >
                                    <i
                                      className={`bi ${
                                        isInStock
                                          ? 'bi-check-circle-fill'
                                          : isLowStock
                                          ? 'bi-exclamation-triangle-fill'
                                          : 'bi-x-circle-fill'
                                      }`}
                                    />{' '}
                                    {inv.status}: {inv.stockQuantity} {inv.unit} available
                                  </span>
                                  <small style={{ color: 'var(--muted)' }}>
                                    Generic: <strong>{inv.genericName}</strong> · Dispensary Location: <strong>{inv.location}</strong>
                                  </small>
                                </div>

                                {m.isAlternative && (
                                  <span className="badge bg-info text-dark" style={{ fontSize: 10 }}>
                                    <i className="bi bi-arrow-repeat" /> Alternative suggested for {m.originalMedicineName}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <small style={{ color: 'var(--muted)', fontSize: 11 }}>
                                <i className="bi bi-info-circle" /> Off-formulary / custom prescription item (not tracked in campus inventory)
                              </small>
                            )}
                          </div>
                        )}

                        {/* If unavailable (Out of Stock), suggest available alternatives */}
                        {isOutOfStock && (
                          <div className="alternative-medicine-panel">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                              <i className="bi bi-exclamation-triangle-fill text-danger" style={{ fontSize: 15 }} />
                              <strong style={{ fontSize: 12, color: 'var(--danger)' }}>
                                {inv.name} is currently OUT OF STOCK at BUP Dispensary.
                              </strong>
                              <span style={{ fontSize: 11, color: 'var(--muted)' }}>
                                Suggest an available alternative below:
                              </span>
                            </div>

                            {alternatives.length > 0 ? (
                              <div style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: 10, padding: 10 }}>
                                <span style={{ fontSize: 11, fontWeight: 700, color: '#c2410c', display: 'block', marginBottom: 6 }}>
                                  <i className="bi bi-stars" /> Available In-Stock Alternatives ({inv.genericName}):
                                </span>
                                <div style={{ display: 'grid', gap: 6 }}>
                                  {alternatives.map((alt) => (
                                    <div
                                      key={alt.id}
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        background: '#f8fafc',
                                        border: '1px solid var(--line)',
                                        borderRadius: 8,
                                        padding: '7px 12px',
                                        gap: 10
                                      }}
                                    >
                                      <div>
                                        <strong style={{ fontSize: 12 }}>{alt.name}</strong>{' '}
                                        <small style={{ color: 'var(--muted)' }}>({alt.genericName})</small>
                                        <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                                          Strength: {alt.strength} · Available:{' '}
                                          <strong style={{ color: 'var(--success)' }}>{alt.stockQuantity} {alt.unit}</strong>{' '}
                                          ({alt.location})
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        className="btn-primary"
                                        style={{ fontSize: 10, padding: '4px 10px', whiteSpace: 'nowrap' }}
                                        onClick={() => {
                                          updateMedRow(idx, 'name', alt.name);
                                          updateMedRow(idx, 'dosage', alt.strength || m.dosage);
                                          updateMedRow(idx, 'medicineId', alt.id);
                                          updateMedRow(idx, 'isAlternative', true);
                                          updateMedRow(idx, 'originalMedicineName', inv.name);
                                          updateMedRow(
                                            idx,
                                            'alternativeReason',
                                            `Substituted by Dr. ${doc?.name || 'physician'} due to dispensary stock shortage of ${inv.name}`
                                          );
                                        }}
                                      >
                                        <i className="bi bi-check2-circle" /> Suggest & Use Alternative
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div style={{ fontSize: 11, color: 'var(--muted)', background: '#fff', padding: '8px 12px', borderRadius: 8, border: '1px solid var(--line)' }}>
                                <i className="bi bi-info-circle" /> No direct bio-equivalent currently in stock. You may type another campus medicine name in the input above.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    className="btn-light"
                    onClick={addMedRow}
                    style={{ marginBottom: 16 }}
                  >
                    <i className="bi bi-plus-lg" /> Add another medication
                  </button>

                  <div className="form-grid two">
                    <Field
                      label="Recommended Follow-up Date"
                      type="date"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                    />
                    <Field
                      label="Instructions / Dietary Advice"
                      value={rxInstruction}
                      onChange={(e) => setRxInstruction(e.target.value)}
                      placeholder="e.g. Take medicines after meals with plenty of water"
                    />
                  </div>
                </div>
              </div>

              <div className="save-bar">
                {saveError && (
                  <span className="save-error" role="alert" style={{ color: 'var(--danger, #b42318)' }}>
                    <i className="bi bi-exclamation-circle-fill" /> {saveError}
                  </span>
                )}
                {savedSuccess && (
                  <span className="save-ok">
                    <i className="bi bi-check-circle-fill" /> Consultation and any prescription saved. Appointment marked Completed.
                  </span>
                )}
                <button className="btn-primary" onClick={handleSave} disabled={saving}>
                  <i className={`bi ${saving ? 'bi-arrow-repeat' : 'bi-check-lg'}`} /> {saving ? 'Saving…' : 'Finalize & Save Consultation'}
                </button>
              </div>
            </>
          ) : (
            <Empty
              icon="bi-journal-medical"
              title="Select an appointment"
              text="Choose an appointment from the queue on the left to start the consultation."
            />
          )}
        </section>
      </div>
    </>
  );
}

/* =========================================================================
   ADMINISTRATOR PORTAL COMPONENTS
   ========================================================================= */

export function AdminDashboard() {
  const { users, doctors, appointments, departments, systemInfo, medicines } = useApp();
  const confirmed = appointments.filter((a) => a.status === 'Confirmed').length;
  const completed = appointments.filter((a) => a.status === 'Completed').length;
  const cancelled = appointments.filter((a) => a.status === 'Cancelled').length;

  const studentCount = users.filter((u) => u.userCategory === 'Student' || (!u.userCategory && u.role === 'patient')).length;
  const facultyCount = users.filter((u) => u.userCategory === 'Faculty').length;
  const staffCount = users.filter((u) => u.role === 'staff').length;

  const inStockCount = medicines.filter((m) => m.status === 'In Stock').length;
  const outOfStockCount = medicines.filter((m) => m.status === 'Out of Stock').length;

  return (
    <>
      <PageTitle
        eyebrow="Administration Portal"
        title="BUP Health Center Overview"
        subtitle="Monitor campus clinical activity, manage registered accounts, verify doctor availability, and review usage statistics."
      />

      <div className="stats-grid">
        <StatCard
          icon="bi-people"
          label="Registered Users"
          value={users.length}
          meta={`${studentCount} Students · ${facultyCount} Faculty · ${staffCount} Staff`}
        />
        <StatCard
          icon="bi-person-badge"
          label="Doctors on Duty"
          value={doctors.length}
          meta={`${doctors.filter((d) => d.status === 'Available').length} currently Available`}
        />
        <StatCard
          icon="bi-capsule-pill"
          label="Dispensary Medicines"
          value={medicines.length}
          meta={`${inStockCount} In Stock · ${outOfStockCount} Out of Stock`}
          trend={outOfStockCount === 0}
        />
        <StatCard
          icon="bi-check2-circle"
          label="Completed Visits"
          value={completed}
          meta={`${confirmed} upcoming confirmed`}
        />
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Service activity distribution</h3>
              <p>Appointments by current lifecycle state</p>
            </div>
            <Link to="/admin/reports">Full reports</Link>
          </div>

          <div className="bar-chart">
            {[
              ['Confirmed', confirmed, '#0f766e'],
              ['Completed', completed, '#16835b'],
              ['Cancelled', cancelled, '#c2414a']
            ].map(([label, count, color]) => (
              <div className="bar-row" key={label}>
                <span>{label}</span>
                <div>
                  <i
                    style={{
                      width: `${Math.max(8, (count / Math.max(1, appointments.length)) * 100)}%`,
                      backgroundColor: color
                    }}
                  />
                </div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
              Operational Clinics: <strong>{departments.length} Units</strong>
            </span>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>
              Emergency Hotline: <strong>{systemInfo?.emergencyHotline}</strong>
            </span>
          </div>
        </section>

        <section className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h3>Administration workflows</h3>
              <p>System configuration & monitoring</p>
            </div>
          </div>
          <div className="quick-grid">
            <Link to="/admin/users">
              <i className="bi bi-people" />
              <span>User Accounts</span>
            </Link>
            <Link to="/admin/doctors">
              <i className="bi bi-person-badge" />
              <span>Doctor Profiles</span>
            </Link>
            <Link to="/admin/inventory">
              <i className="bi bi-capsule-pill" />
              <span>Medicine Stock</span>
            </Link>
            <Link to="/admin/appointments">
              <i className="bi bi-calendar2-check" />
              <span>Appointments</span>
            </Link>
            <Link to="/admin/schedules">
              <i className="bi bi-clock-history" />
              <span>Clinic Schedules</span>
            </Link>
            <Link to="/admin/system">
              <i className="bi bi-info-circle" />
              <span>System Info</span>
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

export function AdminUsers() {
  const { users, updateUserStatus, addUser } = useApp();
  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [openModal, setOpenModal] = useState(false);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'patient',
    userCategory: 'Student',
    studentId: '',
    department: 'ICT',
    phone: '',
    bloodGroup: 'B+'
  });

  const list = users.filter((u) => {
    const matchesQ = `${u.name} ${u.email} ${u.studentId || ''} ${u.department || ''}`
      .toLowerCase()
      .includes(q.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesQ && matchesRole;
  });

  const toggle = (id, currentStatus) => {
    updateUserStatus(id, currentStatus === 'Active' ? 'Suspended' : 'Active');
  };

  const handleCreateUser = () => {
    if (!newUser.name || !newUser.email) return;
    addUser(newUser);
    setOpenModal(false);
    setNewUser({
      name: '',
      email: '',
      role: 'patient',
      userCategory: 'Student',
      studentId: '',
      department: 'ICT',
      phone: '',
      bloodGroup: 'B+'
    });
  };

  return (
    <>
      <PageTitle
        eyebrow="Administration"
        title="User management"
        subtitle="Control registered student, faculty, and administrative accounts, manage statuses, and register new members."
        actions={
          <button className="btn-primary" onClick={() => setOpenModal(true)}>
            <i className="bi bi-person-plus" /> Add new user
          </button>
        }
      />

      <div className="toolbar">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search users by name, email, or institutional ID..."
          />
        </div>

        <Select
          label="Filter Role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="all">All Roles</option>
          <option value="patient">Patients (Students & Faculty)</option>
          <option value="doctor">Doctors</option>
          <option value="staff">Medical Staff</option>
          <option value="admin">Administrators</option>
        </Select>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role & Category</th>
              <th>Dept & Institutional ID</th>
              <th>Blood Group</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="table-person">
                    <span className="avatar sm">
                      {u.name.split(' ').map((x) => x[0]).join('').slice(0, 2)}
                    </span>
                    <span>
                      <strong>{u.name}</strong>
                      <small>{u.email}</small>
                    </span>
                  </div>
                </td>
                <td>
                  <span className="capitalize">{u.role === 'staff' ? 'Medical Staff' : u.role}</span>
                  <small style={{ display: 'block', color: 'var(--muted)' }}>
                    {u.userCategory || (u.role === 'patient' ? 'Student' : u.role === 'staff' ? 'Medical Staff' : u.role)}
                  </small>
                </td>
                <td>
                  <span>{u.department || '—'}</span>
                  <small style={{ display: 'block', color: 'var(--muted)' }}>
                    {u.studentId || u.doctorId || u.staffId || '—'}
                  </small>
                </td>
                <td>{u.bloodGroup || '—'}</td>
                <td><Status>{u.status}</Status></td>
                <td>
                  <button
                    className={`btn-light ${u.status === 'Active' ? 'danger' : ''}`}
                    style={{ fontSize: 11, padding: '5px 9px' }}
                    onClick={() => toggle(u.id, u.status)}
                  >
                    {u.status === 'Active' ? 'Suspend' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <Empty title="No users found" text="No accounts match this search criteria." />}
      </div>

      {/* Add User Modal */}
      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Register new user account"
        footer={
          <>
            <button className="btn-light" onClick={() => setOpenModal(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleCreateUser}>
              Create account
            </button>
          </>
        }
      >
        <div className="form-grid two">
          <Field
            label="Full Name *"
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            placeholder="e.g. Mahir Faisal"
            required
          />
          <Field
            label="BUP Email *"
            type="email"
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            placeholder="e.g. mahir@bup.edu.bd"
            required
          />
          <Select
            label="Account Role"
            value={newUser.role}
            onChange={(e) => {
              const r = e.target.value;
              setNewUser({
                ...newUser,
                role: r,
                userCategory: r === 'staff' ? 'Medical Staff' : r === 'doctor' ? 'Doctor' : 'Student'
              });
            }}
          >
            <option value="patient">Patient (Student / Faculty)</option>
            <option value="doctor">Doctor</option>
            <option value="staff">Medical Staff</option>
            <option value="admin">Administrator</option>
          </Select>
          <Select
            label="User Category"
            value={newUser.userCategory}
            onChange={(e) => setNewUser({ ...newUser, userCategory: e.target.value })}
          >
            <option value="Student">Student</option>
            <option value="Faculty">Faculty</option>
            <option value="Medical Staff">Medical Staff</option>
            <option value="Staff">University Staff</option>
          </Select>
          <Field
            label="Student or Employee ID"
            value={newUser.studentId}
            onChange={(e) => setNewUser({ ...newUser, studentId: e.target.value })}
            placeholder="e.g. BUP-25-ICE-099"
          />
          <Field
            label="Department"
            value={newUser.department}
            onChange={(e) => setNewUser({ ...newUser, department: e.target.value })}
            placeholder="e.g. ICT"
          />
          <Field
            label="Phone"
            value={newUser.phone}
            onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
            placeholder="+880 1700 000000"
          />
          <Select
            label="Blood Group"
            value={newUser.bloodGroup}
            onChange={(e) => setNewUser({ ...newUser, bloodGroup: e.target.value })}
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
        </div>
      </Modal>
    </>
  );
}

export function AdminDoctors() {
  const { doctors, departments, addDoctor, updateDoctor, toggleDoctorStatus } = useApp();
  const [openAddModal, setOpenAddModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    specialization: 'General Medicine',
    designation: 'Medical Officer',
    departmentId: 1,
    room: 'Room 201',
    experience: '5 years',
    bio: ''
  });

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleCreate = () => {
    if (!form.name || !form.email) return;
    addDoctor({ ...form, departmentId: Number(form.departmentId) });
    setOpenAddModal(false);
    setForm({
      name: '',
      email: '',
      phone: '',
      specialization: 'General Medicine',
      designation: 'Medical Officer',
      departmentId: 1,
      room: 'Room 201',
      experience: '5 years',
      bio: ''
    });
  };

  const handleUpdate = () => {
    if (!editingDoctor) return;
    updateDoctor(editingDoctor.id, editingDoctor);
    setEditingDoctor(null);
  };

  return (
    <>
      <PageTitle
        eyebrow="Administration"
        title="Doctor management"
        subtitle="Manage physician rosters, consultation room allocations, specializations, and real-time availability."
        actions={
          <button className="btn-primary" onClick={() => setOpenAddModal(true)}>
            <i className="bi bi-plus-lg" /> Add new doctor
          </button>
        }
      />

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Doctor Profile</th>
              <th>Specialization</th>
              <th>Department</th>
              <th>Room & Phone</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {doctors.map((d) => {
              const dept = departments.find((dp) => dp.id === d.departmentId);
              return (
                <tr key={d.id}>
                  <td>
                    <div className="table-person">
                      <span className="avatar sm">{d.avatar}</span>
                      <span>
                        <strong>{d.name}</strong>
                        <small>{d.designation}</small>
                      </span>
                    </div>
                  </td>
                  <td>{d.specialization}</td>
                  <td>{dept?.name || 'General Health'}</td>
                  <td>
                    <span>{d.room}</span>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>{d.phone}</small>
                  </td>
                  <td>
                    <button
                      className={`availability ${d.status.toLowerCase()} plain`}
                      onClick={() =>
                        toggleDoctorStatus(
                          d.id,
                          d.status === 'Available' ? 'Busy' : 'Available'
                        )
                      }
                      title="Click to toggle status"
                    >
                      <i className="bi bi-circle-fill" /> {d.status}
                    </button>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="icon-btn"
                        title="Edit Doctor Details"
                        onClick={() => setEditingDoctor({ ...d })}
                      >
                        <i className="bi bi-pencil" />
                      </button>
                      <button
                        className="icon-btn"
                        title="Toggle status"
                        onClick={() =>
                          toggleDoctorStatus(
                            d.id,
                            d.status === 'Available' ? 'Busy' : 'Available'
                          )
                        }
                      >
                        <i className="bi bi-arrow-repeat" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Doctor Modal */}
      <Modal
        open={openAddModal}
        onClose={() => setOpenAddModal(false)}
        title="Add university doctor profile"
        footer={
          <>
            <button className="btn-light" onClick={() => setOpenAddModal(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleCreate}>
              Create Doctor Profile
            </button>
          </>
        }
      >
        <div className="form-grid two">
          <Field
            label="Doctor Full Name *"
            value={form.name}
            onChange={set('name')}
            placeholder="e.g. Dr. Tanvir Ahmed"
            required
          />
          <Field
            label="BUP Official Email *"
            type="email"
            value={form.email}
            onChange={set('email')}
            placeholder="e.g. tanvir.ahmed@bup.edu.bd"
            required
          />
          <Select
            label="Specialization"
            value={form.specialization}
            onChange={set('specialization')}
          >
            <option>General Medicine</option>
            <option>Internal Medicine</option>
            <option>Dental</option>
            <option>Mental Health & Counseling</option>
            <option>Eye & ENT Care</option>
          </Select>
          <Select
            label="Department"
            value={form.departmentId}
            onChange={set('departmentId')}
          >
            {departments.map((dp) => (
              <option key={dp.id} value={dp.id}>
                {dp.name}
              </option>
            ))}
          </Select>
          <Field
            label="Designation"
            value={form.designation}
            onChange={set('designation')}
            placeholder="e.g. Medical Officer / Specialist"
          />
          <Field
            label="Consultation Room"
            value={form.room}
            onChange={set('room')}
            placeholder="e.g. Room 204"
          />
          <Field
            label="Phone"
            value={form.phone}
            onChange={set('phone')}
            placeholder="+880 1711 000000"
          />
          <Field
            label="Years of Experience"
            value={form.experience}
            onChange={set('experience')}
            placeholder="e.g. 9 years"
          />
        </div>
        <Textarea
          label="Professional Bio"
          rows={3}
          value={form.bio}
          onChange={set('bio')}
          placeholder="Brief professional profile and medical credentials..."
        />
      </Modal>

      {/* Edit Doctor Modal */}
      {editingDoctor && (
        <Modal
          open={Boolean(editingDoctor)}
          onClose={() => setEditingDoctor(null)}
          title={`Edit Doctor: ${editingDoctor.name}`}
          footer={
            <>
              <button className="btn-light" onClick={() => setEditingDoctor(null)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleUpdate}>
                Save Changes
              </button>
            </>
          }
        >
          <div className="form-grid two">
            <Field
              label="Full Name"
              value={editingDoctor.name}
              onChange={(e) => setEditingDoctor({ ...editingDoctor, name: e.target.value })}
            />
            <Field
              label="Email"
              value={editingDoctor.email}
              onChange={(e) => setEditingDoctor({ ...editingDoctor, email: e.target.value })}
            />
            <Field
              label="Specialization"
              value={editingDoctor.specialization}
              onChange={(e) => setEditingDoctor({ ...editingDoctor, specialization: e.target.value })}
            />
            <Field
              label="Designation"
              value={editingDoctor.designation}
              onChange={(e) => setEditingDoctor({ ...editingDoctor, designation: e.target.value })}
            />
            <Field
              label="Consultation Room"
              value={editingDoctor.room}
              onChange={(e) => setEditingDoctor({ ...editingDoctor, room: e.target.value })}
            />
            <Field
              label="Phone"
              value={editingDoctor.phone}
              onChange={(e) => setEditingDoctor({ ...editingDoctor, phone: e.target.value })}
            />
          </div>
          <Textarea
            label="Bio"
            rows={3}
            value={editingDoctor.bio}
            onChange={(e) => setEditingDoctor({ ...editingDoctor, bio: e.target.value })}
          />
        </Modal>
      )}
    </>
  );
}

export function AdminAppointments() {
  const { appointments, users, doctors, updateAppointmentStatus, cancelAppointment } = useApp();
  const [filterDoc, setFilterDoc] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedAppt, setSelectedAppt] = useState(null);

  const list = appointments.filter((a) => {
    const matchesDoc = filterDoc === 'all' || a.doctorId === filterDoc;
    const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
    const p = users.find((u) => u.id === a.patientId);
    const d = doctors.find((doc) => doc.id === a.doctorId);
    const matchesSearch =
      !search ||
      `${p?.name} ${d?.name} ${a.reason} ${a.id}`
        .toLowerCase()
        .includes(search.toLowerCase());
    return matchesDoc && matchesStatus && matchesSearch;
  });

  return (
    <>
      <PageTitle
        eyebrow="Administration"
        title="Appointment monitoring & management"
        subtitle="Live oversight of all consultation bookings, patient appointments, and statuses across the health center."
      />

      <div className="toolbar four-col">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by patient, doctor, or ID..."
          />
        </div>

        <Select
          label="Filter Doctor"
          value={filterDoc}
          onChange={(e) => setFilterDoc(e.target.value)}
        >
          <option value="all">All Doctors</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>

        <Select
          label="Filter Status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </Select>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Room</th>
              <th>Reason</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => {
              const p = users.find((u) => u.id === a.patientId);
              const d = doctors.find((doc) => doc.id === a.doctorId);
              return (
                <tr key={a.id}>
                  <td>
                    <strong>{fmt(a.date)}</strong>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>{a.time}</small>
                  </td>
                  <td>
                    <strong>{p?.name || 'Unknown Patient'}</strong>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>
                      {p?.userCategory || 'Student'} ({p?.studentId || 'N/A'})
                    </small>
                  </td>
                  <td>{d?.name || 'Doctor'}</td>
                  <td>{a.room}</td>
                  <td>{a.reason || 'General checkup'}</td>
                  <td><Status>{a.status}</Status></td>
                  <td>
                    <button
                      className="btn-light"
                      style={{ fontSize: 11, padding: '5px 8px' }}
                      onClick={() => setSelectedAppt(a)}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <Empty title="No appointments match" text="Try adjusting filters." />}
      </div>

      {/* Appointment Manage Modal */}
      {selectedAppt && (
        <Modal
          open={Boolean(selectedAppt)}
          onClose={() => setSelectedAppt(null)}
          title={`Manage Appointment #${selectedAppt.id}`}
          footer={
            <button className="btn-primary" onClick={() => setSelectedAppt(null)}>
              Done
            </button>
          }
        >
          {(() => {
            const p = users.find((u) => u.id === selectedAppt.patientId);
            const d = doctors.find((doc) => doc.id === selectedAppt.doctorId);
            return (
              <div>
                <div className="info-list">
                  <div>
                    <span>Patient</span>
                    <strong>{p?.name} ({p?.userCategory || 'Student'})</strong>
                  </div>
                  <div>
                    <span>Assigned Doctor</span>
                    <strong>{d?.name} ({d?.specialization})</strong>
                  </div>
                  <div>
                    <span>Date & Time</span>
                    <strong>{fmt(selectedAppt.date)} at {selectedAppt.time}</strong>
                  </div>
                  <div>
                    <span>Room</span>
                    <strong>{selectedAppt.room}</strong>
                  </div>
                  <div>
                    <span>Current Status</span>
                    <strong><Status>{selectedAppt.status}</Status></strong>
                  </div>
                </div>

                <div style={{ marginTop: 18 }}>
                  <span className="section-label">Update Status:</span>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button
                      className="btn-light"
                      onClick={() => {
                        updateAppointmentStatus(selectedAppt.id, 'Confirmed');
                        setSelectedAppt({ ...selectedAppt, status: 'Confirmed' });
                      }}
                    >
                      Mark Confirmed
                    </button>
                    <button
                      className="btn-light"
                      onClick={() => {
                        updateAppointmentStatus(selectedAppt.id, 'Completed');
                        setSelectedAppt({ ...selectedAppt, status: 'Completed' });
                      }}
                    >
                      Mark Completed
                    </button>
                    <button
                      className="btn-light danger"
                      onClick={() => {
                        cancelAppointment(selectedAppt.id, 'Admin cancellation');
                        setSelectedAppt({ ...selectedAppt, status: 'Cancelled' });
                      }}
                    >
                      Cancel Booking
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}
    </>
  );
}

export function AdminSchedules() {
  const { doctors, schedules, addSchedule, deleteSchedule, toggleScheduleAvailability } = useApp();
  const [filterDoc, setFilterDoc] = useState('all');
  const [openModal, setOpenModal] = useState(false);

  const [form, setForm] = useState({
    doctorId: doctors[0]?.id || '',
    date: '',
    start: '09:00',
    end: '13:00',
    slotType: '15 min'
  });

  const list = schedules.filter((s) => filterDoc === 'all' || s.doctorId === filterDoc);

  const handleCreate = () => {
    if (!form.date || !form.doctorId) return;
    addSchedule(form);
    setOpenModal(false);
    setForm({
      doctorId: doctors[0]?.id || '',
      date: '',
      start: '09:00',
      end: '13:00',
      slotType: '15 min'
    });
  };

  return (
    <>
      <PageTitle
        eyebrow="Administration"
        title="Schedule & clinic availability management"
        subtitle="Configure consultation schedules and available booking windows across all university medical officers."
        actions={
          <button className="btn-primary" onClick={() => setOpenModal(true)}>
            <i className="bi bi-calendar-plus" /> Add schedule slot
          </button>
        }
      />

      <div className="toolbar">
        <Select
          label="Filter by Doctor"
          value={filterDoc}
          onChange={(e) => setFilterDoc(e.target.value)}
        >
          <option value="all">All Doctors</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.specialization})
            </option>
          ))}
        </Select>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Doctor</th>
              <th>Hours</th>
              <th>Slot Interval</th>
              <th>Booking Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((s) => {
              const doc = doctors.find((d) => d.id === s.doctorId);
              return (
                <tr key={s.id}>
                  <td>
                    <strong>{fmt(s.date)}</strong>
                  </td>
                  <td>
                    <div className="table-person">
                      <span className="avatar sm">{doc?.avatar || 'DR'}</span>
                      <span>
                        <strong>{doc?.name}</strong>
                        <small>{doc?.room}</small>
                      </span>
                    </div>
                  </td>
                  <td>{s.start} – {s.end}</td>
                  <td>{s.slotType}</td>
                  <td><Status>{s.available ? 'Available' : 'Closed'}</Status></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn-light"
                        style={{ fontSize: 11, padding: '5px 8px' }}
                        onClick={() => toggleScheduleAvailability(s.id)}
                      >
                        {s.available ? 'Lock' : 'Open'}
                      </button>
                      <button
                        className="icon-btn"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => deleteSchedule(s.id)}
                      >
                        <i className="bi bi-trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!list.length && <Empty title="No schedules found" text="Add schedule dates for doctors." />}
      </div>

      {/* Add Schedule Modal */}
      <Modal
        open={openModal}
        onClose={() => setOpenModal(false)}
        title="Create doctor availability schedule"
        footer={
          <>
            <button className="btn-light" onClick={() => setOpenModal(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleCreate} disabled={!form.date}>
              Create Schedule
            </button>
          </>
        }
      >
        <div className="form-grid two">
          <Select
            label="Select Doctor *"
            value={form.doctorId}
            onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.specialization})
              </option>
            ))}
          </Select>

          <Field
            label="Date *"
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />

          <Field
            label="Start Time"
            type="time"
            value={form.start}
            onChange={(e) => setForm({ ...form, start: e.target.value })}
          />

          <Field
            label="End Time"
            type="time"
            value={form.end}
            onChange={(e) => setForm({ ...form, end: e.target.value })}
          />

          <Select
            label="Slot Interval"
            value={form.slotType}
            onChange={(e) => setForm({ ...form, slotType: e.target.value })}
          >
            <option value="15 min">15 minutes</option>
            <option value="20 min">20 minutes</option>
            <option value="30 min">30 minutes</option>
          </Select>
        </div>
      </Modal>
    </>
  );
}

export function AdminSystemInfo() {
  const { systemInfo, updateSystemInfo, departments, backendConnected, resetToDefaults } = useApp();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ ...systemInfo });
  const [resetConfirm, setResetConfirm] = useState(false);

  const save = () => {
    updateSystemInfo(form);
    setEditing(false);
  };

  return (
    <>
      <PageTitle
        eyebrow="Administration"
        title="System information & clinic setup"
        subtitle="Manage BUP Health Center operating parameters, emergency hotlines, department contacts, and backend status."
        actions={
          <button className="btn-primary" onClick={() => setEditing(true)}>
            <i className="bi bi-pencil" /> Edit system parameters
          </button>
        }
      />

      <div className="dashboard-grid">
        {/* General Center Details */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Campus Health Facility Info</h3>
              <p>Operational hours and contact numbers</p>
            </div>
          </div>

          <div className="info-list">
            <div>
              <span>Facility Name</span>
              <strong>{systemInfo.centerName}</strong>
            </div>
            <div>
              <span>Institution</span>
              <strong>{systemInfo.university}</strong>
            </div>
            <div>
              <span>Location</span>
              <strong>{systemInfo.location}</strong>
            </div>
            <div>
              <span>Clinic Hours</span>
              <strong>{systemInfo.operatingHours}</strong>
            </div>
            <div>
              <span>Emergency Hotline</span>
              <strong style={{ color: 'var(--danger)' }}>{systemInfo.emergencyHotline}</strong>
            </div>
            <div>
              <span>Ambulance Service</span>
              <strong>{systemInfo.ambulanceService}</strong>
            </div>
            <div>
              <span>Support Email</span>
              <strong>{systemInfo.supportEmail}</strong>
            </div>
          </div>

          <div className="notice-card" style={{ marginTop: 16 }}>
            <h4><i className="bi bi-info-circle-fill" /> Patient Notice</h4>
            <p>{systemInfo.generalNotice}</p>
          </div>
        </section>

        {/* Backend & Architecture Status */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Architecture & Backend Connection</h3>
              <p>REST API & storage configuration</p>
            </div>
          </div>

          <div className="info-list">
            <div>
              <span>System Mode</span>
              <strong>
                <span className={`status ${backendConnected ? 'status-confirmed' : 'status-available'}`}>
                  {backendConnected ? 'Live Flask REST API' : 'Standalone Demo (LocalStorage)'}
                </span>
              </strong>
            </div>
            <div>
              <span>Planned Stack</span>
              <strong>React 18 + Flask (Python 3) + MySQL</strong>
            </div>
            <div>
              <span>REST API Endpoint</span>
              <code>{import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}</code>
            </div>
            <div>
              <span>Data Persistence</span>
              <strong>Browser LocalStorage (Live demo state maintained)</strong>
            </div>
          </div>

          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <h4>Demo Reset</h4>
            <p style={{ color: 'var(--muted)', fontSize: 11 }}>
              Reset local storage data back to clean initial seed accounts, appointments, and doctors.
            </p>
            <button
              className="btn-light danger"
              onClick={() => setResetConfirm(true)}
              style={{ marginTop: 8 }}
            >
              <i className="bi bi-arrow-counterclockwise" /> Reset to seed defaults
            </button>
          </div>
        </section>
      </div>

      {/* Departments Overview */}
      <section className="panel" style={{ marginTop: 20 }}>
        <div className="panel-head">
          <div>
            <h3>Active Medical Units & Departments</h3>
            <p>Allocated rooms and physician in charge</p>
          </div>
        </div>

        <div className="doctor-grid">
          {departments.map((dept) => (
            <div className="panel" key={dept.id} style={{ boxShadow: 'none' }}>
              <span className="eyebrow">Unit #{dept.id}</span>
              <h4 style={{ margin: '4px 0 8px' }}>{dept.name}</h4>
              <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.7 }}>
                <div><strong>Rooms:</strong> {dept.roomRange || 'Health Center'}</div>
                <div><strong>Lead Officer:</strong> {dept.head || 'Assigned Physician'}</div>
                <div><strong>Contact:</strong> {dept.contactPhone}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Edit System Info Modal */}
      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        title="Edit Health Center System Parameters"
        footer={
          <>
            <button className="btn-light" onClick={() => setEditing(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={save}>
              Save Parameters
            </button>
          </>
        }
      >
        <div className="form-grid two">
          <Field
            label="Center Name"
            value={form.centerName}
            onChange={(e) => setForm({ ...form, centerName: e.target.value })}
          />
          <Field
            label="University"
            value={form.university}
            onChange={(e) => setForm({ ...form, university: e.target.value })}
          />
          <Field
            label="Operating Hours"
            value={form.operatingHours}
            onChange={(e) => setForm({ ...form, operatingHours: e.target.value })}
          />
          <Field
            label="Emergency Hotline"
            value={form.emergencyHotline}
            onChange={(e) => setForm({ ...form, emergencyHotline: e.target.value })}
          />
          <Field
            label="Ambulance Service"
            value={form.ambulanceService}
            onChange={(e) => setForm({ ...form, ambulanceService: e.target.value })}
          />
          <Field
            label="Support Email"
            value={form.supportEmail}
            onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
          />
        </div>
        <Textarea
          label="General Notice for Students & Staff"
          rows={3}
          value={form.generalNotice}
          onChange={(e) => setForm({ ...form, generalNotice: e.target.value })}
        />
      </Modal>

      {/* Reset Confirmation */}
      <ConfirmModal
        open={resetConfirm}
        onClose={() => setResetConfirm(false)}
        onConfirm={() => {
          resetToDefaults();
          window.location.reload();
        }}
        title="Reset Demo Data"
        message="This will clear your local storage modifications and restore the clean seed dataset for Arif, Dr. Ayesha, and Admin. Are you sure?"
        confirmText="Reset Now"
      />
    </>
  );
}

export function AdminReports() {
  const { appointments, users, doctors, departments } = useApp();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const dateRangeError = startDate && endDate && startDate > endDate
    ? 'The start date must be on or before the end date.'
    : '';
  const reportAppointments = dateRangeError
    ? []
    : appointments.filter((appointment) =>
        (!startDate || appointment.date >= startDate) &&
        (!endDate || appointment.date <= endDate)
      ).slice().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  const confirmed = reportAppointments.filter((a) => a.status === 'Confirmed').length;
  const completed = reportAppointments.filter((a) => a.status === 'Completed').length;
  const cancelled = reportAppointments.filter((a) => a.status === 'Cancelled').length;
  const completionRate = reportAppointments.length
    ? Math.round((completed / reportAppointments.length) * 100)
    : 0;
  const userById = new Map(users.map((user) => [user.id, user]));
  const doctorById = new Map(doctors.map((doctor) => [doctor.id, doctor]));
  const departmentById = new Map(departments.map((department) => [department.id, department]));

  const byDoctor = doctors.map((d) => ({
    d,
    count: reportAppointments.filter((a) => a.doctorId === d.id).length
  }));

  const byDepartment = departments.map((dept) => {
    const deptDocIds = doctors.filter((doc) => doc.departmentId === dept.id).map((doc) => doc.id);
    const count = reportAppointments.filter((a) => deptDocIds.includes(a.doctorId)).length;
    return { dept, count };
  });

  const downloadReport = () => {
    const csvCell = (value) => {
      const text = String(value ?? '');
      const safeText = /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const period = startDate || endDate
      ? `${startDate || 'Beginning'} to ${endDate || 'Present'}`
      : 'All dates';
    const rows = [
      ['Healthcare service report'],
      ['Report period', period],
      ['Generated at', new Date().toLocaleString()],
      [],
      ['Summary'],
      ['Total registered members', users.length],
      ['Bookings in period', reportAppointments.length],
      ['Completed', completed],
      ['Completion rate', `${completionRate}%`],
      ['Confirmed', confirmed],
      ['Cancelled', cancelled],
      [],
      ['Appointment details'],
      ['Date', 'Time', 'Patient', 'Doctor', 'Department', 'Room', 'Status'],
      ...reportAppointments.map((appointment) => {
        const doctor = doctorById.get(appointment.doctorId);
        const department = doctor ? departmentById.get(doctor.departmentId) : null;
        return [
          appointment.date,
          appointment.time,
          userById.get(appointment.patientId)?.name || 'Unknown patient',
          doctor?.name || 'Unknown doctor',
          department?.name || 'Unassigned',
          appointment.room || '',
          appointment.status
        ];
      })
    ];
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `healthcare-service-report-${startDate || 'all'}-to-${endDate || 'dates'}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <PageTitle
        eyebrow="Administration"
        title="Healthcare service reports"
        subtitle="Operational metrics, patient visit volume, doctor consultation distribution, and completion rates."
        actions={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button className="btn-light" onClick={downloadReport} disabled={Boolean(dateRangeError)}>
              <i className="bi bi-download" /> Download CSV
            </button>
            <button className="btn-light" onClick={() => window.print()} disabled={Boolean(dateRangeError)}>
              <i className="bi bi-printer" /> Print / Export Report
            </button>
          </div>
        }
      />

      <section className="panel" style={{ marginBottom: 18 }}>
        <div className="panel-head">
          <div>
            <h3>Report period</h3>
            <p>Choose an optional date range to filter appointments by visit date.</p>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 14 }}>
          <label className="field">
            <span>From date</span>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>
          <label className="field">
            <span>To date</span>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </label>
          {(startDate || endDate) && (
            <button
              className="btn-light"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
            >
              Clear dates
            </button>
          )}
        </div>
        {dateRangeError && <p role="alert" style={{ color: 'var(--danger)', margin: '10px 0 0' }}>{dateRangeError}</p>}
      </section>

      <div className="report-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' }}>
        <div className="report-card">
          <span>Total Registered Members</span>
          <strong>{users.length}</strong>
          <small>All patients, doctors, and staff</small>
        </div>
        <div className="report-card">
          <span>Bookings in Period</span>
          <strong>{reportAppointments.length}</strong>
          <small>{startDate || endDate ? `${startDate || 'All dates'} to ${endDate || 'Present'}` : 'Across all dates'}</small>
        </div>
        <div className="report-card">
          <span>Consultation Completion Rate</span>
          <strong>{completionRate}%</strong>
          <small>{completed} of {reportAppointments.length} visits completed</small>
        </div>
        <div className="report-card">
          <span>Confirmed Visits</span>
          <strong>{confirmed}</strong>
          <small>Awaiting consultation</small>
        </div>
        <div className="report-card">
          <span>Cancelled Visits</span>
          <strong>{cancelled}</strong>
          <small>{reportAppointments.length ? Math.round((cancelled / reportAppointments.length) * 100) : 0}% of bookings in period</small>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Visits by medical officer</h3>
              <p>Consultation allocation across doctors in the selected period</p>
            </div>
          </div>

          <div className="bar-chart">
            {byDoctor.map(({ d, count }) => (
              <div className="bar-row" key={d.id}>
                <span>{d.name.replace(/^Dr\.\s*/, '')}</span>
                <div>
                  <i
                    style={{
                      width: count
                        ? `${Math.max(
                            6,
                            (count / Math.max(1, ...byDoctor.map((x) => x.count))) * 100
                          )}%`
                        : '0%'
                    }}
                  />
                </div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Visits by clinical department</h3>
              <p>Patient distribution by specialty unit in the selected period</p>
            </div>
          </div>

          <div className="bar-chart">
            {byDepartment.map(({ dept, count }) => (
              <div className="bar-row" key={dept.id}>
                <span>{dept.name.slice(0, 15)}</span>
                <div>
                  <i
                    style={{
                      width: count
                        ? `${Math.max(
                            6,
                            (count / Math.max(1, ...byDepartment.map((x) => x.count))) * 100
                          )}%`
                        : '0%',
                      backgroundColor: '#0d9488'
                    }}
                  />
                </div>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel" style={{ marginTop: 18 }}>
        <div className="panel-head">
          <div>
            <h3>Status summary table</h3>
            <p>Appointment status and visit details for the selected period</p>
          </div>
        </div>

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Lifecycle Status</th>
                <th>Volume</th>
                <th>Percentage</th>
                <th>Operational Impact</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Confirmed (Upcoming)</strong></td>
                <td>{confirmed}</td>
                <td>{reportAppointments.length ? Math.round((confirmed / reportAppointments.length) * 100) : 0}%</td>
                <td>Pending patient presentation at clinic</td>
              </tr>
              <tr>
                <td><strong>Completed</strong></td>
                <td>{completed}</td>
                <td>{completionRate}%</td>
                <td>Consultation notes & Rx issued</td>
              </tr>
              <tr>
                <td><strong>Cancelled</strong></td>
                <td>{cancelled}</td>
                <td>{reportAppointments.length ? Math.round((cancelled / reportAppointments.length) * 100) : 0}%</td>
                <td>Slot restored for queue booking</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" style={{ marginTop: 18 }}>
        <div className="panel-head">
          <div>
            <h3>Appointment details</h3>
            <p>{reportAppointments.length} visit{reportAppointments.length === 1 ? '' : 's'} included in this report</p>
          </div>
        </div>
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Visit date</th>
                <th>Time</th>
                <th>Patient</th>
                <th>Medical officer</th>
                <th>Department</th>
                <th>Room</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reportAppointments.length ? reportAppointments.map((appointment) => {
                  const doctor = doctorById.get(appointment.doctorId);
                  const department = doctor ? departmentById.get(doctor.departmentId) : null;
                  return (
                    <tr key={appointment.id}>
                      <td>{fmt(appointment.date)}</td>
                      <td>{appointment.time}</td>
                      <td>{userById.get(appointment.patientId)?.name || 'Unknown patient'}</td>
                      <td>{doctor?.name || 'Unknown doctor'}</td>
                      <td>{department?.name || 'Unassigned'}</td>
                      <td>{appointment.room || '—'}</td>
                      <td><Status>{appointment.status}</Status></td>
                    </tr>
                  );
                }) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', color: 'var(--muted)' }}>
                    {dateRangeError || 'No appointments found for this period.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* =========================================================================
   USER PROFILE MANAGEMENT
   ========================================================================= */

export function Profile() {
  const { session, saveProfile, doctors, updateDoctor } = useApp();
  const [form, setForm] = useState({ ...session });
  const [saved, setSaved] = useState(false);

  // If doctor, load professional doctor fields
  const doctorObj = session?.doctorId ? doctors.find((d) => d.id === session.doctorId) : null;
  const [doctorForm, setDoctorForm] = useState(doctorObj ? { ...doctorObj } : null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setDoc = (k) => (e) => setDoctorForm({ ...doctorForm, [k]: e.target.value });

  const handleSave = () => {
    saveProfile(session.id, form);
    if (doctorObj && doctorForm) {
      updateDoctor(doctorObj.id, doctorForm);
    }
    setSaved(true);
  };

  const roleName =
    session?.role === 'patient'
      ? `${session?.userCategory || 'Patient'} Member`
      : session?.role === 'doctor'
      ? 'Healthcare Provider / Medical Officer'
      : 'System Administrator';

  return (
    <>
      <PageTitle
        eyebrow="Account"
        title="My profile"
        subtitle="Manage your personal details, emergency contacts, and professional information."
      />

      <div className="profile-layout">
        <section className="panel profile-card">
          <span className="avatar xxl">
            {session?.name?.split(' ').map((x) => x[0]).join('').slice(0, 2) || 'MC'}
          </span>
          <h2>{session?.name}</h2>
          <p>{session?.email}</p>
          <Status>{session?.status}</Status>

          <div className="profile-role">
            <i className="bi bi-shield-check" /> {roleName}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Personal information</h3>
              <p>Profile information is stored in the application context.</p>
            </div>
          </div>

          <div className="form-grid two">
            <Field
              label="Full name"
              value={form.name || ''}
              onChange={set('name')}
            />
            <Field
              label="Institutional Email"
              value={form.email || ''}
              disabled
            />
            <Field
              label="Phone number"
              value={form.phone || ''}
              onChange={set('phone')}
            />

            {session?.role === 'patient' && (
              <>
                <Field
                  label={session.userCategory === 'Faculty' ? 'Faculty ID' : 'Student ID'}
                  value={form.studentId || ''}
                  onChange={set('studentId')}
                />
                <Field
                  label="Department"
                  value={form.department || ''}
                  onChange={set('department')}
                />
                <Select
                  label="Blood Group"
                  value={form.bloodGroup || 'B+'}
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
                <Field
                  label="Emergency Contact"
                  value={form.emergencyContact || ''}
                  onChange={set('emergencyContact')}
                  placeholder="e.g. +880 1711 000000 (Relation)"
                />
                <Field
                  label="Date of Birth"
                  type="date"
                  value={form.dob || ''}
                  onChange={set('dob')}
                />
                <Select
                  label="Gender"
                  value={form.gender || 'Male'}
                  onChange={set('gender')}
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </Select>
              </>
            )}

            {/* Doctor Professional Profile Fields */}
            {session?.role === 'doctor' && doctorForm && (
              <>
                <Field
                  label="Specialization"
                  value={doctorForm.specialization || ''}
                  onChange={setDoc('specialization')}
                />
                <Field
                  label="Designation"
                  value={doctorForm.designation || ''}
                  onChange={setDoc('designation')}
                />
                <Field
                  label="Consultation Room"
                  value={doctorForm.room || ''}
                  onChange={setDoc('room')}
                />
                <Field
                  label="Years of Experience"
                  value={doctorForm.experience || ''}
                  onChange={setDoc('experience')}
                />
              </>
            )}
          </div>

          {session?.role === 'patient' && (
            <Field
              label="Hostel / Residential Address"
              value={form.address || ''}
              onChange={set('address')}
            />
          )}

          {session?.role === 'doctor' && doctorForm && (
            <Textarea
              label="Professional Bio"
              rows={3}
              value={doctorForm.bio || ''}
              onChange={setDoc('bio')}
            />
          )}

          <div className="save-bar">
            <span>
              {saved && (
                <span className="save-ok">
                  <i className="bi bi-check-circle-fill" /> Profile changes saved successfully!
                </span>
              )}
            </span>
            <button className="btn-primary" onClick={handleSave}>
              Save changes
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
