import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { PageTitle, StatCard, Status, Empty, Modal, ConfirmModal, Field, Select, Textarea } from '../components/UI';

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

/* =========================================================================
   1. MEDICAL STAFF DASHBOARD
   ========================================================================= */

export function StaffDashboard() {
  const {
    session,
    medicines,
    appointments,
    prescriptions,
    doctors,
    users,
    notifications,
    updateAppointmentStatus,
    adjustMedicineStock,
    dispensePrescription
  } = useApp();

  const [selectedMedForStock, setSelectedMedForStock] = useState(null);
  const [stockAmount, setStockAmount] = useState(50);
  const [stockAction, setStockAction] = useState('Restocked');
  const [stockReason, setStockReason] = useState('Central store replenishment');
  const [stockErr, setStockErr] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Inventory statistics
  const totalMeds = medicines.length;
  const inStockMeds = medicines.filter((m) => m.status === 'In Stock');
  const lowStockMeds = medicines.filter((m) => m.status === 'Low Stock');
  const outOfStockMeds = medicines.filter((m) => m.status === 'Out of Stock');

  // Appointments today
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayAppts = appointments.filter((a) => a.date === todayStr || a.status === 'Confirmed');
  const pendingRx = prescriptions.filter((p) => !p.dispensed);
  const unreadAlerts = notifications.filter((n) => n.userId === session?.id && n.status === 'Unread').length;

  const handleQuickRestock = (e) => {
    e.preventDefault();
    if (!selectedMedForStock) return;
    setStockErr('');
    const res = adjustMedicineStock(selectedMedForStock.id, stockAmount, stockAction, stockReason);
    if (!res.ok) {
      setStockErr(res.message);
    } else {
      setSuccessMsg(`Successfully updated stock for ${selectedMedForStock.name}. New quantity: ${res.newStock}`);
      setSelectedMedForStock(null);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  return (
    <>
      <PageTitle
        eyebrow="Medical Staff Portal"
        title={`Welcome, ${session?.name || 'Medical Staff'}`}
        subtitle="Campus dispensary inventory, medicine stock monitoring, appointment check-ins, and healthcare operations."
        actions={
          <div style={{ display: 'flex', gap: 10 }}>
            <Link className="btn-light" to="/staff/appointments">
              <i className="bi bi-calendar2-check" /> Appointment Queue
            </Link>
            <Link className="btn-primary" to="/staff/inventory">
              <i className="bi bi-capsule-pill" /> Manage Inventory
            </Link>
          </div>
        }
      />

      {/* Staff Welcome & Duty Banner */}
      <div className="doctor-banner">
        <span className="avatar xl" style={{ background: '#e0f2fe', color: '#0369a1' }}>
          <i className="bi bi-person-badge-fill" style={{ fontSize: 28 }} />
        </span>
        <div>
          <span className="eyebrow">{session?.designation || 'Senior Medical Assistant & Dispensary Officer'}</span>
          <h2>{session?.name}</h2>
          <p>
            Department: <strong>{session?.department || 'BUP Health Center Dispensary'}</strong> · Staff ID: <strong>{session?.staffId || 'BUP-MED-STF-001'}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="status-label">Dispensary Station:</span>
          <span className="status status-active">
            <i className="bi bi-circle-fill" style={{ fontSize: 7, marginRight: 4 }} /> On Duty · Open
          </span>
        </div>
      </div>

      {/* Success Notification Alert */}
      {successMsg && (
        <div className="alert alert-success py-2 d-flex align-items-center gap-2 mb-3" style={{ borderRadius: 12 }}>
          <i className="bi bi-check-circle-fill" /> {successMsg}
        </div>
      )}

      {/* Critical Stock Alert Banner */}
      {outOfStockMeds.length > 0 && (
        <div className="emergency-banner" style={{ background: '#fff7ed', borderColor: '#fdba74', color: '#c2410c' }}>
          <i className="bi bi-exclamation-triangle-fill" style={{ fontSize: 20 }} />
          <div style={{ flex: 1 }}>
            <strong>Dispensary Stock Alert:</strong> {outOfStockMeds.length} medicine(s) are currently <strong>Out of Stock</strong> at the campus dispensary:{' '}
            <span>{outOfStockMeds.map((m) => m.name).join(', ')}</span>.
          </div>
          <Link to="/staff/inventory" className="btn-light danger" style={{ fontSize: 11, padding: '5px 10px', textDecoration: 'none' }}>
            Restock Now
          </Link>
        </div>
      )}

      {/* Statistics Grid */}
      <div className="stats-grid">
        <StatCard
          icon="bi-capsule-pill"
          label="Total Medicines"
          value={totalMeds}
          meta={`${inStockMeds.length} in stock`}
        />
        <StatCard
          icon="bi-exclamation-circle"
          label="Low / Out of Stock"
          value={lowStockMeds.length + outOfStockMeds.length}
          meta={`${outOfStockMeds.length} zero stock alerts`}
          trend={outOfStockMeds.length > 0}
        />
        <StatCard
          icon="bi-calendar2-check"
          label="Today's Appointments"
          value={todayAppts.length}
          meta="Patient consultations"
        />
        <StatCard
          icon="bi-prescription2"
          label="Prescriptions Pending"
          value={pendingRx.length}
          meta={pendingRx.length ? 'Awaiting dispensing' : 'All fulfilled'}
          trend={pendingRx.length > 0}
        />
      </div>

      {/* Main Dashboard Layout */}
      <div className="dashboard-grid">
        {/* Left Column: Live Patient Queue & Operations */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Campus Appointment & Reception Queue</h3>
              <p>Active appointments scheduled for university medical officers</p>
            </div>
            <Link to="/staff/appointments">Full queue ({appointments.length})</Link>
          </div>

          {todayAppts.length ? (
            <div className="appointment-list">
              {todayAppts.slice(0, 4).map((a) => {
                const p = users.find((u) => u.id === a.patientId);
                const d = doctors.find((doc) => doc.id === a.doctorId);
                return (
                  <div className="appointment-card" key={a.id}>
                    <div className="date-box">
                      <strong>{a.time}</strong>
                      <span>{a.date ? a.date.slice(5) : 'Today'}</span>
                    </div>
                    <div className="appt-main">
                      <div className="appt-title">
                        <strong>{p?.name || 'Patient'}</strong>
                        <Status>{a.status}</Status>
                      </div>
                      <span>
                        Physician: <strong>{d?.name}</strong> · {a.room}
                      </span>
                      <small>
                        {p?.studentId || p?.department || p?.userCategory || 'Student'} · {a.reason || 'General checkup'}
                      </small>
                    </div>
                    <div className="appt-actions">
                      {a.status === 'Confirmed' && (
                        <button
                          className="btn-primary"
                          style={{ fontSize: 11, padding: '6px 10px' }}
                          onClick={() => updateAppointmentStatus(a.id, 'Checked In')}
                          title="Patient has arrived at clinic"
                        >
                          <i className="bi bi-box-arrow-in-right" /> Check In
                        </button>
                      )}
                      {a.status === 'Checked In' && (
                        <button
                          className="btn-light"
                          style={{ fontSize: 11, padding: '6px 10px' }}
                          onClick={() => updateAppointmentStatus(a.id, 'In Consultation')}
                          title="Send patient into doctor room"
                        >
                          <i className="bi bi-door-open" /> In Consult
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty
              icon="bi-calendar-check"
              title="Queue is clear"
              text="No scheduled appointments for today yet."
            />
          )}
        </section>

        {/* Right Column: Quick Inventory & Urgent Stock Actions */}
        <section className="panel">
          <div className="panel-head">
            <div>
              <h3>Urgent Medicine Requisition</h3>
              <p>Medicines needing stock replenishment</p>
            </div>
            <Link to="/staff/inventory">View all</Link>
          </div>

          <div style={{ display: 'grid', gap: 10 }}>
            {lowStockMeds.concat(outOfStockMeds).slice(0, 4).map((med) => (
              <div
                key={med.id}
                style={{
                  border: '1px solid var(--line)',
                  borderRadius: 12,
                  padding: '10px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  background: med.status === 'Out of Stock' ? 'var(--danger-soft)' : '#fffdfa'
                }}
              >
                <div>
                  <strong style={{ fontSize: 12, display: 'block' }}>{med.name}</strong>
                  <span style={{ fontSize: 10, color: 'var(--muted)', display: 'block' }}>
                    {med.genericName} · {med.location}
                  </span>
                  <span
                    className={`badge ${
                      med.status === 'Out of Stock' ? 'bg-danger' : 'bg-warning text-dark'
                    }`}
                    style={{ fontSize: 9, marginTop: 4 }}
                  >
                    {med.status === 'Out of Stock' ? '0 in stock' : `${med.stockQuantity} ${med.unit} left`} (Min: {med.reorderLevel})
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-light"
                  style={{ fontSize: 11, padding: '6px 10px', whiteSpace: 'nowrap' }}
                  onClick={() => {
                    setSelectedMedForStock(med);
                    setStockAmount(50);
                    setStockAction('Restocked');
                    setStockReason('Emergency clinic restock');
                    setStockErr('');
                  }}
                >
                  <i className="bi bi-plus-circle" /> Restock
                </button>
              </div>
            ))}

            {!lowStockMeds.length && !outOfStockMeds.length && (
              <Empty
                icon="bi-check2-circle"
                title="Stock is optimal"
                text="All campus medicines meet reorder thresholds."
              />
            )}
          </div>
        </section>
      </div>

      {/* Dispensary Prescription Processing Queue */}
      <section className="panel mt-4">
        <div className="panel-head">
          <div>
            <h3>Digital Prescriptions for Dispensary Fulfillment</h3>
            <p>Official prescriptions issued by campus doctors ready for medicine dispensing</p>
          </div>
          <Link to="/staff/prescriptions">See all prescriptions ({prescriptions.length})</Link>
        </div>

        {prescriptions.slice(0, 3).map((p) => {
          const pt = users.find((u) => u.id === p.patientId);
          const doc = doctors.find((d) => d.id === p.doctorId);
          return (
            <div
              key={p.id}
              style={{
                border: '1px solid var(--line)',
                borderRadius: 14,
                padding: '14px 18px',
                marginBottom: 12,
                background: '#fff'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <span className="eyebrow" style={{ color: 'var(--primary)' }}>Prescription #{p.id}</span>
                  <h4 style={{ margin: '2px 0 4px', fontSize: 15 }}>Patient: {pt?.name || 'Campus Member'} ({pt?.studentId || 'N/A'})</h4>
                  <small style={{ color: 'var(--muted)' }}>
                    Prescribed by: {doc?.name} · Issued: {formatDate(p.dateIssued)}
                  </small>
                </div>
                <div>
                  {p.dispensed ? (
                    <span className="status status-confirmed">
                      <i className="bi bi-check-all" /> Dispensed by {p.dispensedBy || 'Staff'}
                    </span>
                  ) : (
                    <button
                      className="btn-primary"
                      style={{ fontSize: 11, padding: '6px 12px' }}
                      onClick={() => {
                        const res = dispensePrescription(p.id);
                        if (res.ok) {
                          setSuccessMsg(res.message);
                          setTimeout(() => setSuccessMsg(''), 4000);
                        }
                      }}
                    >
                      <i className="bi bi-bag-check" /> Dispense Medicines
                    </button>
                  )}
                </div>
              </div>

              {/* Prescribed Items with real-time dispensary stock */}
              <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {p.medications?.map((m, idx) => {
                  const inv = medicines.find((x) => x.id === m.medicineId || x.name.toLowerCase() === m.name.toLowerCase());
                  const isAvailable = inv && inv.stockQuantity > 0;
                  return (
                    <span
                      key={idx}
                      style={{
                        fontSize: 11,
                        padding: '4px 10px',
                        borderRadius: 8,
                        border: '1px solid',
                        borderColor: isAvailable ? '#bbf7d0' : '#fecaca',
                        background: isAvailable ? '#f0fdf4' : '#fef2f2',
                        color: isAvailable ? '#166534' : '#991b1b',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6
                      }}
                    >
                      <i className={`bi ${isAvailable ? 'bi-check-circle-fill' : 'bi-x-circle-fill'}`} />
                      <strong>{m.name}</strong> ({m.dosage})
                      <span style={{ opacity: 0.8 }}>· {isAvailable ? `${inv.stockQuantity} in stock` : 'Out of Stock'}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Quick Restock Modal */}
      <Modal
        open={Boolean(selectedMedForStock)}
        onClose={() => setSelectedMedForStock(null)}
        title={`Adjust Stock: ${selectedMedForStock?.name}`}
        footer={
          <>
            <button className="btn-light" onClick={() => setSelectedMedForStock(null)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleQuickRestock}>
              Save Stock Update
            </button>
          </>
        }
      >
        {selectedMedForStock && (
          <form onSubmit={handleQuickRestock} className="form-grid">
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span>Generic Formula:</span>
                <strong>{selectedMedForStock.genericName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 4 }}>
                <span>Current Stock:</span>
                <strong style={{ color: selectedMedForStock.stockQuantity === 0 ? 'var(--danger)' : 'var(--primary)' }}>
                  {selectedMedForStock.stockQuantity} {selectedMedForStock.unit}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 4 }}>
                <span>Storage Location:</span>
                <span>{selectedMedForStock.location}</span>
              </div>
            </div>

            <Select
              label="Action Type"
              value={stockAction}
              onChange={(e) => setStockAction(e.target.value)}
            >
              <option value="Restocked">Restock (Add to current inventory)</option>
              <option value="Dispensed Out">Dispense (Deduct from inventory)</option>
              <option value="Set Count">Set Exact Count (Physical Inventory Audit)</option>
            </Select>

            <Field
              label="Quantity Amount"
              type="number"
              min="1"
              value={stockAmount}
              onChange={(e) => setStockAmount(e.target.value)}
              required
            />

            <Field
              label="Reason / Notes"
              value={stockReason}
              onChange={(e) => setStockReason(e.target.value)}
              placeholder="e.g. Received shipment from DGDA vendor, central store batch #2026"
            />

            {stockErr && <div className="alert alert-danger py-2 mt-2">{stockErr}</div>}
          </form>
        )}
      </Modal>
    </>
  );
}

/* =========================================================================
   2. MEDICINE INVENTORY & STOCK MANAGEMENT
   ========================================================================= */

export function StaffInventory({ isAdminView = false }) {
  const { medicines, stockLogs, addMedicine, updateMedicine, adjustMedicineStock } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'logs'

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalMed, setEditModalMed] = useState(null);
  const [adjustModalMed, setAdjustModalMed] = useState(null);

  // Form states
  const [medForm, setMedForm] = useState({
    name: '',
    genericName: '',
    category: 'Analgesic & Antipyretic',
    dosageForm: 'Tablet',
    strength: '500mg',
    stockQuantity: 100,
    reorderLevel: 25,
    unit: 'Tablets',
    expiryDate: '2027-12-31',
    location: 'Rack A-1',
    price: 1.50,
    manufacturer: 'Square Pharmaceuticals',
    description: ''
  });

  const [adjustForm, setAdjustForm] = useState({
    amount: 50,
    action: 'Restocked',
    reason: 'Monthly inventory replenishment'
  });

  const [formErr, setFormErr] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  const categories = useMemo(() => {
    return [...new Set(medicines.map((m) => m.category).filter(Boolean))];
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    return medicines.filter((m) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.genericName && m.genericName.toLowerCase().includes(q)) ||
        (m.category && m.category.toLowerCase().includes(q)) ||
        (m.location && m.location.toLowerCase().includes(q)) ||
        (m.manufacturer && m.manufacturer.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'all' || m.status === statusFilter;
      const matchesCategory = categoryFilter === 'all' || m.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [medicines, search, statusFilter, categoryFilter]);

  const openAdd = () => {
    setMedForm({
      name: '',
      genericName: '',
      category: 'Analgesic & Antipyretic',
      dosageForm: 'Tablet',
      strength: '500mg',
      stockQuantity: 100,
      reorderLevel: 25,
      unit: 'Tablets',
      expiryDate: '2027-12-31',
      location: 'Rack A-1',
      price: 1.50,
      manufacturer: 'Square Pharmaceuticals',
      description: ''
    });
    setFormErr('');
    setAddModalOpen(true);
  };

  const openEdit = (med) => {
    setEditModalMed(med);
    setMedForm({
      name: med.name,
      genericName: med.genericName,
      category: med.category,
      dosageForm: med.dosageForm || 'Tablet',
      strength: med.strength || '',
      stockQuantity: med.stockQuantity,
      reorderLevel: med.reorderLevel,
      unit: med.unit || 'Tablets',
      expiryDate: med.expiryDate || '',
      location: med.location || '',
      price: med.price || 0,
      manufacturer: med.manufacturer || '',
      description: med.description || ''
    });
    setFormErr('');
  };

  const handleSaveNewMedicine = (e) => {
    e.preventDefault();
    if (!medForm.name.trim() || !medForm.genericName.trim()) {
      return setFormErr('Medicine Brand Name and Generic Formula are required.');
    }
    if (parseInt(medForm.stockQuantity, 10) < 0 || parseInt(medForm.reorderLevel, 10) < 0) {
      return setFormErr('Stock quantities and thresholds must be zero or positive numbers.');
    }

    addMedicine(medForm);
    setAddModalOpen(false);
    setSuccessNotice(`Added new medicine "${medForm.name}" to inventory.`);
    setTimeout(() => setSuccessNotice(''), 4000);
  };

  const handleSaveEditMedicine = (e) => {
    e.preventDefault();
    if (!editModalMed) return;
    if (!medForm.name.trim() || !medForm.genericName.trim()) {
      return setFormErr('Medicine Brand Name and Generic Formula are required.');
    }

    updateMedicine(editModalMed.id, medForm);
    setEditModalMed(null);
    setSuccessNotice(`Updated medicine "${medForm.name}" successfully.`);
    setTimeout(() => setSuccessNotice(''), 4000);
  };

  const handleAdjustSubmit = (e) => {
    e.preventDefault();
    if (!adjustModalMed) return;
    setFormErr('');

    const res = adjustMedicineStock(
      adjustModalMed.id,
      adjustForm.amount,
      adjustForm.action,
      adjustForm.reason
    );

    if (!res.ok) {
      setFormErr(res.message);
    } else {
      setAdjustModalMed(null);
      setSuccessNotice(`Stock updated for "${adjustModalMed.name}". New quantity: ${res.newStock} ${adjustModalMed.unit}.`);
      setTimeout(() => setSuccessNotice(''), 4000);
    }
  };

  return (
    <>
      <PageTitle
        eyebrow={isAdminView ? 'Administration Portal' : 'Medical Staff Portal'}
        title="Medicine Inventory & Stock Management"
        subtitle="Maintain official BUP dispensary medicine catalog, monitor stock availability, track reorder thresholds, and log dispensations."
        actions={
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn-light" onClick={() => setActiveTab(activeTab === 'inventory' ? 'logs' : 'inventory')}>
              <i className={`bi ${activeTab === 'inventory' ? 'bi-journal-text' : 'bi-capsule-pill'}`} />{' '}
              {activeTab === 'inventory' ? 'Stock Audit Logs' : 'View Inventory'}
            </button>
            <button className="btn-primary" onClick={openAdd}>
              <i className="bi bi-plus-lg" /> Add Medicine
            </button>
          </div>
        }
      />

      {successNotice && (
        <div className="alert alert-success py-2 d-flex align-items-center gap-2 mb-3" style={{ borderRadius: 12 }}>
          <i className="bi bi-check-circle-fill" /> {successNotice}
        </div>
      )}

      {/* Quick Summary Cards */}
      <div className="stats-grid mb-3">
        <StatCard
          icon="bi-box-seam"
          label="Catalog Items"
          value={medicines.length}
          meta="Registered medicines"
        />
        <StatCard
          icon="bi-check-circle"
          label="In Stock"
          value={medicines.filter((m) => m.status === 'In Stock').length}
          meta="Available for patients"
          trend={true}
        />
        <StatCard
          icon="bi-exclamation-triangle"
          label="Low Stock Warning"
          value={medicines.filter((m) => m.status === 'Low Stock').length}
          meta="Below threshold"
        />
        <StatCard
          icon="bi-x-octagon"
          label="Out of Stock"
          value={medicines.filter((m) => m.status === 'Out of Stock').length}
          meta="Critical shortage"
          trend={medicines.filter((m) => m.status === 'Out of Stock').length > 0}
        />
      </div>

      {activeTab === 'inventory' ? (
        <>
          {/* Search & Filter Toolbar */}
          <div className="toolbar four-col">
            <div className="search-box">
              <i className="bi bi-search" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by brand name, generic formula, location..."
              />
            </div>

            <Select
              label="Availability Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="In Stock">In Stock</option>
              <option value="Low Stock">Low Stock</option>
              <option value="Out of Stock">Out of Stock</option>
            </Select>

            <Select
              label="Therapeutic Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>

          {/* Medicine Inventory Table */}
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Medicine Name / Formula</th>
                  <th>Category</th>
                  <th>Dosage Form</th>
                  <th>Dispensary Stock</th>
                  <th>Min Level</th>
                  <th>Shelf Location</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredMedicines.map((m) => {
                  return (
                    <tr key={m.id}>
                      <td>
                        <div className="table-person">
                          <span
                            className="avatar sm"
                            style={{
                              background:
                                m.status === 'In Stock'
                                  ? 'var(--primary-soft)'
                                  : m.status === 'Low Stock'
                                  ? 'var(--warning-soft)'
                                  : 'var(--danger-soft)',
                              color:
                                m.status === 'In Stock'
                                  ? 'var(--primary)'
                                  : m.status === 'Low Stock'
                                  ? 'var(--warning)'
                                  : 'var(--danger)'
                            }}
                          >
                            <i className="bi bi-capsule" />
                          </span>
                          <div>
                            <strong>{m.name}</strong>
                            <small>{m.genericName} {m.strength && `· ${m.strength}`}</small>
                          </div>
                        </div>
                      </td>
                      <td>{m.category || 'General'}</td>
                      <td>{m.dosageForm || 'Tablet'}</td>
                      <td>
                        <strong style={{ fontSize: 13, color: m.stockQuantity === 0 ? 'var(--danger)' : 'inherit' }}>
                          {m.stockQuantity}
                        </strong>{' '}
                        <small style={{ color: 'var(--muted)' }}>{m.unit}</small>
                      </td>
                      <td>{m.reorderLevel} {m.unit}</td>
                      <td>
                        <span style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: 6, fontSize: 11 }}>
                          {m.location || 'Dispensary'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            m.status === 'In Stock'
                              ? 'bg-success'
                              : m.status === 'Low Stock'
                              ? 'bg-warning text-dark'
                              : 'bg-danger'
                          }`}
                          style={{ fontSize: 10, padding: '4px 8px' }}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn-light"
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            onClick={() => {
                              setAdjustModalMed(m);
                              setAdjustForm({
                                amount: 50,
                                action: 'Restocked',
                                reason: 'Replenishment order'
                              });
                              setFormErr('');
                            }}
                            title="Restock or adjust quantity"
                          >
                            <i className="bi bi-arrow-left-right" /> Stock
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28, fontSize: 11 }}
                            onClick={() => openEdit(m)}
                            title="Edit medicine details"
                          >
                            <i className="bi bi-pencil" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {!filteredMedicines.length && (
              <Empty
                icon="bi-capsule"
                title="No medicines match criteria"
                text="Try searching with a different name or clear the selected filters."
              />
            )}
          </div>
        </>
      ) : (
        /* Stock Audit Logs Table */
        <div className="table-card">
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>
            <h3 style={{ margin: 0, fontSize: 15 }}>Dispensary Stock Audit Log</h3>
            <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 11 }}>
              Official record of all stock adjustments, central store shipments, and patient prescription dispensations
            </p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Medicine</th>
                <th>Action</th>
                <th>Change</th>
                <th>Stock Level</th>
                <th>Reason / Context</th>
                <th>Performed By</th>
              </tr>
            </thead>
            <tbody>
              {stockLogs.map((log) => (
                <tr key={log.id}>
                  <td>
                    <small>{new Date(log.timestamp).toLocaleString()}</small>
                  </td>
                  <td>
                    <strong>{log.medicineName}</strong>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        log.action === 'Restocked'
                          ? 'bg-success'
                          : log.action === 'Dispensed Out'
                          ? 'bg-primary'
                          : 'bg-secondary'
                      }`}
                      style={{ fontSize: 9 }}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td>
                    <strong style={{ color: log.changeAmount > 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {log.changeAmount > 0 ? `+${log.changeAmount}` : log.changeAmount}
                    </strong>
                  </td>
                  <td>
                    {log.previousStock} → <strong>{log.newStock}</strong>
                  </td>
                  <td>
                    <span style={{ fontSize: 11 }}>{log.reason || 'Routine inventory management'}</span>
                  </td>
                  <td>
                    <small>{log.performedBy || 'Staff'}</small>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!stockLogs.length && (
            <Empty
              icon="bi-journal-x"
              title="No audit logs recorded"
              text="Stock changes will appear here as inventory is adjusted."
            />
          )}
        </div>
      )}

      {/* Add Medicine Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add New Medicine to Dispensary Catalog"
        maxWidth="680px"
        footer={
          <>
            <button className="btn-light" onClick={() => setAddModalOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleSaveNewMedicine}>
              Save Medicine
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveNewMedicine}>
          <div className="form-grid two">
            <Field
              label="Brand Name *"
              value={medForm.name}
              onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
              placeholder="e.g. Napa Extra / Seclo 20mg"
              required
            />
            <Field
              label="Generic Formula *"
              value={medForm.genericName}
              onChange={(e) => setMedForm({ ...medForm, genericName: e.target.value })}
              placeholder="e.g. Paracetamol + Caffeine"
              required
            />
            <Select
              label="Therapeutic Category"
              value={medForm.category}
              onChange={(e) => setMedForm({ ...medForm, category: e.target.value })}
            >
              <option>Analgesic & Antipyretic</option>
              <option>Antihistamine</option>
              <option>Antibiotic</option>
              <option>Gastrointestinal</option>
              <option>Vitamins & Minerals</option>
              <option>ENT & Throat</option>
              <option>Oral Electrolyte</option>
              <option>Antiprotozoal & Antibacterial</option>
              <option>Cardiovascular</option>
              <option>Respiratory</option>
            </Select>
            <Select
              label="Dosage Form"
              value={medForm.dosageForm}
              onChange={(e) => setMedForm({ ...medForm, dosageForm: e.target.value })}
            >
              <option>Tablet</option>
              <option>Capsule</option>
              <option>Syrup</option>
              <option>Suspension</option>
              <option>Lozenge</option>
              <option>Eye Drop</option>
              <option>Ear Drop</option>
              <option>Sachet</option>
              <option>Ointment / Cream</option>
            </Select>
            <Field
              label="Strength"
              value={medForm.strength}
              onChange={(e) => setMedForm({ ...medForm, strength: e.target.value })}
              placeholder="e.g. 500mg / 20mg / 100ml"
            />
            <Field
              label="Initial Stock Quantity *"
              type="number"
              min="0"
              value={medForm.stockQuantity}
              onChange={(e) => setMedForm({ ...medForm, stockQuantity: e.target.value })}
              required
            />
            <Field
              label="Reorder Alert Threshold *"
              type="number"
              min="1"
              value={medForm.reorderLevel}
              onChange={(e) => setMedForm({ ...medForm, reorderLevel: e.target.value })}
              required
            />
            <Field
              label="Unit of Measure"
              value={medForm.unit}
              onChange={(e) => setMedForm({ ...medForm, unit: e.target.value })}
              placeholder="e.g. Tablets, Capsules, Bottles"
            />
            <Field
              label="Storage Location (Shelf/Rack)"
              value={medForm.location}
              onChange={(e) => setMedForm({ ...medForm, location: e.target.value })}
              placeholder="e.g. Rack A-2, Cold Storage 1"
            />
            <Field
              label="Expiry Date"
              type="date"
              value={medForm.expiryDate}
              onChange={(e) => setMedForm({ ...medForm, expiryDate: e.target.value })}
            />
            <Field
              label="Manufacturer / Supplier"
              value={medForm.manufacturer}
              onChange={(e) => setMedForm({ ...medForm, manufacturer: e.target.value })}
              placeholder="e.g. Square Pharmaceuticals"
            />
            <Field
              label="Dispensary Unit Price (BDT)"
              type="number"
              step="0.1"
              min="0"
              value={medForm.price}
              onChange={(e) => setMedForm({ ...medForm, price: e.target.value })}
            />
          </div>

          <Textarea
            label="Clinical Indications / Description"
            rows={2}
            value={medForm.description}
            onChange={(e) => setMedForm({ ...medForm, description: e.target.value })}
            placeholder="Indications, precautions, and administration notes..."
          />

          {formErr && <div className="alert alert-danger py-2 mt-2">{formErr}</div>}
        </form>
      </Modal>

      {/* Edit Medicine Modal */}
      <Modal
        open={Boolean(editModalMed)}
        onClose={() => setEditModalMed(null)}
        title={`Edit Medicine: ${editModalMed?.name}`}
        maxWidth="680px"
        footer={
          <>
            <button className="btn-light" onClick={() => setEditModalMed(null)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleSaveEditMedicine}>
              Save Changes
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveEditMedicine}>
          <div className="form-grid two">
            <Field
              label="Brand Name *"
              value={medForm.name}
              onChange={(e) => setMedForm({ ...medForm, name: e.target.value })}
              required
            />
            <Field
              label="Generic Formula *"
              value={medForm.genericName}
              onChange={(e) => setMedForm({ ...medForm, genericName: e.target.value })}
              required
            />
            <Select
              label="Therapeutic Category"
              value={medForm.category}
              onChange={(e) => setMedForm({ ...medForm, category: e.target.value })}
            >
              <option>Analgesic & Antipyretic</option>
              <option>Antihistamine</option>
              <option>Antibiotic</option>
              <option>Gastrointestinal</option>
              <option>Vitamins & Minerals</option>
              <option>ENT & Throat</option>
              <option>Oral Electrolyte</option>
              <option>Antiprotozoal & Antibacterial</option>
              <option>Cardiovascular</option>
              <option>Respiratory</option>
            </Select>
            <Select
              label="Dosage Form"
              value={medForm.dosageForm}
              onChange={(e) => setMedForm({ ...medForm, dosageForm: e.target.value })}
            >
              <option>Tablet</option>
              <option>Capsule</option>
              <option>Syrup</option>
              <option>Suspension</option>
              <option>Lozenge</option>
              <option>Eye Drop</option>
              <option>Ear Drop</option>
              <option>Sachet</option>
              <option>Ointment / Cream</option>
            </Select>
            <Field
              label="Strength"
              value={medForm.strength}
              onChange={(e) => setMedForm({ ...medForm, strength: e.target.value })}
            />
            <Field
              label="Reorder Alert Threshold"
              type="number"
              min="1"
              value={medForm.reorderLevel}
              onChange={(e) => setMedForm({ ...medForm, reorderLevel: e.target.value })}
            />
            <Field
              label="Storage Location"
              value={medForm.location}
              onChange={(e) => setMedForm({ ...medForm, location: e.target.value })}
            />
            <Field
              label="Expiry Date"
              type="date"
              value={medForm.expiryDate}
              onChange={(e) => setMedForm({ ...medForm, expiryDate: e.target.value })}
            />
          </div>

          <Textarea
            label="Clinical Indications / Description"
            rows={2}
            value={medForm.description}
            onChange={(e) => setMedForm({ ...medForm, description: e.target.value })}
          />

          {formErr && <div className="alert alert-danger py-2 mt-2">{formErr}</div>}
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustModalMed)}
        onClose={() => setAdjustModalMed(null)}
        title={`Adjust Stock: ${adjustModalMed?.name}`}
        footer={
          <>
            <button className="btn-light" onClick={() => setAdjustModalMed(null)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleAdjustSubmit}>
              Apply Stock Update
            </button>
          </>
        }
      >
        {adjustModalMed && (
          <form onSubmit={handleAdjustSubmit} className="form-grid">
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 12, marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>Current Stock:</span>
                <strong style={{ color: adjustModalMed.stockQuantity === 0 ? 'var(--danger)' : 'var(--primary)' }}>
                  {adjustModalMed.stockQuantity} {adjustModalMed.unit}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 4 }}>
                <span>Reorder Threshold:</span>
                <span>{adjustModalMed.reorderLevel} {adjustModalMed.unit}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginTop: 4 }}>
                <span>Location:</span>
                <span>{adjustModalMed.location}</span>
              </div>
            </div>

            <Select
              label="Stock Action"
              value={adjustForm.action}
              onChange={(e) => setAdjustForm({ ...adjustForm, action: e.target.value })}
            >
              <option value="Restocked">Restock (Add to stock)</option>
              <option value="Dispensed Out">Dispense (Deduct from stock)</option>
              <option value="Set Count">Set Exact Physical Count (Override)</option>
            </Select>

            <Field
              label="Quantity Amount *"
              type="number"
              min="1"
              value={adjustForm.amount}
              onChange={(e) => setAdjustForm({ ...adjustForm, amount: e.target.value })}
              required
            />

            <Field
              label="Reason / Documentation"
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
              placeholder="e.g. Received new shipment, batch inspection, damaged items"
            />

            {formErr && <div className="alert alert-danger py-2 mt-2">{formErr}</div>}
          </form>
        )}
      </Modal>
    </>
  );
}

/* =========================================================================
   3. APPOINTMENT QUEUE & HEALTHCARE OPERATIONS
   ========================================================================= */

export function StaffAppointments() {
  const { appointments, users, doctors, updateAppointmentStatus, bookAppointment } = useApp();

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDoctor, setFilterDoctor] = useState('all');
  const [walkinModal, setWalkinModal] = useState(false);
  const [triageAppt, setTriageAppt] = useState(null);

  // Walkin booking form
  const [walkinForm, setWalkinForm] = useState({
    patientName: '',
    patientId: '',
    doctorId: doctors[0]?.id || '',
    reason: 'Acute fever and vitals check',
    time: '10:00'
  });

  // Triage vitals form
  const [vitals, setVitals] = useState({
    bp: '120/80',
    temp: '98.6',
    pulse: '76',
    weight: '65',
    triageNotes: ''
  });

  const [notice, setNotice] = useState('');

  const list = useMemo(() => {
    return appointments.filter((a) => {
      const p = users.find((u) => u.id === a.patientId);
      const matchesSearch =
        !search ||
        (p?.name && p.name.toLowerCase().includes(search.toLowerCase())) ||
        (p?.studentId && p.studentId.toLowerCase().includes(search.toLowerCase())) ||
        (a.reason && a.reason.toLowerCase().includes(search.toLowerCase()));

      const matchesStatus = filterStatus === 'all' || a.status === filterStatus;
      const matchesDoctor = filterDoctor === 'all' || a.doctorId === filterDoctor;

      return matchesSearch && matchesStatus && matchesDoctor;
    });
  }, [appointments, users, search, filterStatus, filterDoctor]);

  const handleWalkinBooking = (e) => {
    e.preventDefault();
    // Use first patient user or existing user matching ID
    const matchedUser =
      users.find((u) => u.studentId?.toLowerCase() === walkinForm.patientId.toLowerCase()) ||
      users.find((u) => u.role === 'patient');

    const todayStr = new Date().toISOString().slice(0, 10);
    const res = bookAppointment(
      matchedUser?.id || 'U001',
      walkinForm.doctorId,
      todayStr,
      walkinForm.time,
      `[Walk-in] ${walkinForm.reason} (${walkinForm.patientName || matchedUser?.name})`
    );

    if (res.ok) {
      setWalkinModal(false);
      setNotice(`Walk-in appointment booked successfully for ${walkinForm.patientName || matchedUser?.name}.`);
      setTimeout(() => setNotice(''), 4000);
    }
  };

  const handleSaveTriage = (e) => {
    e.preventDefault();
    if (!triageAppt) return;
    updateAppointmentStatus(triageAppt.id, 'Checked In');
    setTriageAppt(null);
    setNotice(`Triage vitals recorded for ${triageAppt.id}. Patient marked Checked In for doctor consultation.`);
    setTimeout(() => setNotice(''), 4000);
  };

  return (
    <>
      <PageTitle
        eyebrow="Medical Staff Portal"
        title="Appointment Queue & Healthcare Operations"
        subtitle="Clinic front desk operations: check in arriving campus members, record triage vitals, and register walk-in patients."
        actions={
          <button className="btn-primary" onClick={() => setWalkinModal(true)}>
            <i className="bi bi-person-plus" /> Book Walk-in Patient
          </button>
        }
      />

      {notice && (
        <div className="alert alert-success py-2 d-flex align-items-center gap-2 mb-3" style={{ borderRadius: 12 }}>
          <i className="bi bi-check-circle-fill" /> {notice}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="toolbar four-col">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search patient name, student ID, or visit reason..."
          />
        </div>

        <Select
          label="Lifecycle Status"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Checked In">Checked In</option>
          <option value="In Consultation">In Consultation</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </Select>

        <Select
          label="Assigned Doctor"
          value={filterDoctor}
          onChange={(e) => setFilterDoctor(e.target.value)}
        >
          <option value="all">All physicians</option>
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.specialization})
            </option>
          ))}
        </Select>
      </div>

      {/* Appointments Operations Table */}
      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Date / Time</th>
              <th>Patient</th>
              <th>Student / Staff ID</th>
              <th>Doctor & Room</th>
              <th>Reason for Visit</th>
              <th>Status</th>
              <th>Reception Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((a) => {
              const p = users.find((u) => u.id === a.patientId);
              const d = doctors.find((doc) => doc.id === a.doctorId);
              return (
                <tr key={a.id}>
                  <td>
                    <strong>{a.time}</strong>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>{formatDate(a.date)}</small>
                  </td>
                  <td>
                    <strong>{p?.name || 'Patient'}</strong>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>
                      {p?.userCategory || 'Student'} · Blood: {p?.bloodGroup || 'N/A'}
                    </small>
                  </td>
                  <td>{p?.studentId || p?.department || '—'}</td>
                  <td>
                    <strong>{d?.name}</strong>
                    <small style={{ display: 'block', color: 'var(--muted)' }}>{a.room}</small>
                  </td>
                  <td>{a.reason}</td>
                  <td>
                    <Status>{a.status}</Status>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {a.status === 'Confirmed' && (
                        <>
                          <button
                            type="button"
                            className="btn-light"
                            style={{ fontSize: 11, padding: '5px 8px' }}
                            onClick={() => {
                              setTriageAppt(a);
                              setVitals({ bp: '120/80', temp: '98.6', pulse: '76', weight: '65', triageNotes: '' });
                            }}
                            title="Record vitals and check in"
                          >
                            <i className="bi bi-heart-pulse" /> Triage
                          </button>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ fontSize: 11, padding: '5px 8px' }}
                            onClick={() => updateAppointmentStatus(a.id, 'Checked In')}
                            title="Direct check-in"
                          >
                            Check In
                          </button>
                        </>
                      )}

                      {a.status === 'Checked In' && (
                        <button
                          type="button"
                          className="btn-light"
                          style={{ fontSize: 11, padding: '5px 8px' }}
                          onClick={() => updateAppointmentStatus(a.id, 'In Consultation')}
                        >
                          <i className="bi bi-door-open" /> Call In
                        </button>
                      )}

                      {['Confirmed', 'Checked In'].includes(a.status) && (
                        <button
                          type="button"
                          className="btn-light danger"
                          style={{ fontSize: 11, padding: '5px 8px' }}
                          onClick={() => updateAppointmentStatus(a.id, 'Cancelled')}
                          title="Cancel appointment"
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
            icon="bi-calendar-check"
            title="No appointments found"
            text="Try adjusting the filters above or book a walk-in patient."
          />
        )}
      </div>

      {/* Walk-in Booking Modal */}
      <Modal
        open={walkinModal}
        onClose={() => setWalkinModal(false)}
        title="Register Walk-in Patient (Front Desk)"
        footer={
          <>
            <button className="btn-light" onClick={() => setWalkinModal(false)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleWalkinBooking}>
              Confirm Booking
            </button>
          </>
        }
      >
        <form onSubmit={handleWalkinBooking} className="form-grid">
          <Field
            label="Patient Full Name *"
            value={walkinForm.patientName}
            onChange={(e) => setWalkinForm({ ...walkinForm, patientName: e.target.value })}
            placeholder="e.g. Tanvir Ahmed"
            required
          />

          <Field
            label="BUP Student ID / Faculty ID *"
            value={walkinForm.patientId}
            onChange={(e) => setWalkinForm({ ...walkinForm, patientId: e.target.value })}
            placeholder="e.g. BUP-25-ICE-001"
            required
          />

          <Select
            label="Consulting Medical Officer"
            value={walkinForm.doctorId}
            onChange={(e) => setWalkinForm({ ...walkinForm, doctorId: e.target.value })}
          >
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.specialization} ({d.room}, {d.status})
              </option>
            ))}
          </Select>

          <Field
            label="Consultation Time"
            type="time"
            value={walkinForm.time}
            onChange={(e) => setWalkinForm({ ...walkinForm, time: e.target.value })}
          />

          <Field
            label="Reason for Visit / Symptoms"
            value={walkinForm.reason}
            onChange={(e) => setWalkinForm({ ...walkinForm, reason: e.target.value })}
            placeholder="e.g. High fever, acute throat pain"
            required
          />
        </form>
      </Modal>

      {/* Patient Triage Vitals Modal */}
      <Modal
        open={Boolean(triageAppt)}
        onClose={() => setTriageAppt(null)}
        title="Record Triage Vitals & Check In Patient"
        footer={
          <>
            <button className="btn-light" onClick={() => setTriageAppt(null)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleSaveTriage}>
              Save Vitals & Check In
            </button>
          </>
        }
      >
        <form onSubmit={handleSaveTriage}>
          <div className="form-grid two">
            <Field
              label="Blood Pressure (mmHg)"
              value={vitals.bp}
              onChange={(e) => setVitals({ ...vitals, bp: e.target.value })}
              placeholder="e.g. 120/80"
            />
            <Field
              label="Body Temperature (°F)"
              value={vitals.temp}
              onChange={(e) => setVitals({ ...vitals, temp: e.target.value })}
              placeholder="e.g. 98.6"
            />
            <Field
              label="Pulse Rate (bpm)"
              value={vitals.pulse}
              onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })}
              placeholder="e.g. 76"
            />
            <Field
              label="Weight (kg)"
              value={vitals.weight}
              onChange={(e) => setVitals({ ...vitals, weight: e.target.value })}
              placeholder="e.g. 65"
            />
          </div>
          <Textarea
            label="Triage Observations / Nursing Notes"
            rows={2}
            value={vitals.triageNotes}
            onChange={(e) => setVitals({ ...vitals, triageNotes: e.target.value })}
            placeholder="Any emergency signs or initial assessment notes..."
          />
        </form>
      </Modal>
    </>
  );
}

/* =========================================================================
   4. DISPENSARY & PRESCRIPTIONS FULFILLMENT
   ========================================================================= */

export function StaffPrescriptions() {
  const { prescriptions, medicines, users, doctors, dispensePrescription } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'dispensed'
  const [msg, setMsg] = useState('');

  const list = useMemo(() => {
    return prescriptions.filter((p) => {
      const pt = users.find((u) => u.id === p.patientId);
      const matchesSearch =
        !search ||
        p.id.toLowerCase().includes(search.toLowerCase()) ||
        (pt?.name && pt.name.toLowerCase().includes(search.toLowerCase())) ||
        (pt?.studentId && pt.studentId.toLowerCase().includes(search.toLowerCase()));

      const matchesFilter =
        filter === 'all' ||
        (filter === 'pending' && !p.dispensed) ||
        (filter === 'dispensed' && p.dispensed);

      return matchesSearch && matchesFilter;
    });
  }, [prescriptions, users, search, filter]);

  return (
    <>
      <PageTitle
        eyebrow="Medical Staff Portal"
        title="Dispensary & Prescription Fulfillment"
        subtitle="Review physician-issued digital prescriptions, verify medicine inventory availability, and fulfill medications with automatic stock deduction."
      />

      {msg && (
        <div className="alert alert-success py-2 d-flex align-items-center gap-2 mb-3" style={{ borderRadius: 12 }}>
          <i className="bi bi-check-circle-fill" /> {msg}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="toolbar">
        <div className="search-box">
          <i className="bi bi-search" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prescription #, patient name, student ID..."
          />
        </div>

        <Select
          label="Fulfillment Status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Prescriptions</option>
          <option value="pending">Pending Dispense</option>
          <option value="dispensed">Fulfilled & Dispensed</option>
        </Select>
      </div>

      <div style={{ display: 'grid', gap: 14 }}>
        {list.map((p) => {
          const pt = users.find((u) => u.id === p.patientId);
          const doc = doctors.find((d) => d.id === p.doctorId);

          return (
            <div
              key={p.id}
              className="panel"
              style={{ padding: 20 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="rx-symbol" style={{ width: 36, height: 36, fontSize: 18 }}>Rx</span>
                    <div>
                      <strong style={{ fontSize: 15 }}>Prescription #{p.id}</strong>
                      <span style={{ fontSize: 11, color: 'var(--muted)', display: 'block' }}>
                        Issued on {formatDate(p.dateIssued)} by {doc?.name} ({doc?.specialization})
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {p.dispensed ? (
                    <span className="status status-confirmed">
                      <i className="bi bi-check2-all" /> Dispensed by {p.dispensedBy || 'Dispensary Staff'}
                    </span>
                  ) : (
                    <button
                      className="btn-primary"
                      onClick={() => {
                        const res = dispensePrescription(p.id);
                        if (res.ok) {
                          setMsg(res.message);
                          setTimeout(() => setMsg(''), 4000);
                        }
                      }}
                    >
                      <i className="bi bi-bag-check" /> Fulfill & Dispense
                    </button>
                  )}
                  <button
                    className="icon-btn"
                    title="Print Dispensary Slip"
                    onClick={() => window.print()}
                  >
                    <i className="bi bi-printer" />
                  </button>
                </div>
              </div>

              {/* Patient info strip */}
              <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: 10, margin: '14px 0', display: 'flex', gap: 18, fontSize: 11, flexWrap: 'wrap' }}>
                <span>Patient: <strong>{pt?.name}</strong></span>
                <span>ID: <strong>{pt?.studentId || 'N/A'}</strong></span>
                <span>Category: <strong>{pt?.userCategory || 'Student'}</strong></span>
                <span>Dept: <strong>{pt?.department || 'N/A'}</strong></span>
                <span>Blood: <strong>{pt?.bloodGroup || 'N/A'}</strong></span>
              </div>

              {/* Prescribed Medications List with Real-time Dispensary Stock Status */}
              <div>
                <strong style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)' }}>
                  Prescribed Medications & Dispensary Availability:
                </strong>
                <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                  {p.medications?.map((m, idx) => {
                    const inv = medicines.find(
                      (x) => x.id === m.medicineId || x.name.toLowerCase() === m.name.toLowerCase()
                    );
                    const stock = inv ? inv.stockQuantity : null;
                    const isAvailable = stock !== null && stock > 0;

                    return (
                      <div
                        key={idx}
                        style={{
                          border: '1px solid var(--line)',
                          borderRadius: 10,
                          padding: '10px 14px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 12,
                          background: isAvailable ? '#fff' : 'var(--danger-soft)'
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: 13 }}>{m.name}</strong>
                          <span style={{ fontSize: 11, color: 'var(--muted)', display: 'block' }}>
                            Dosage: {m.dosage} · Frequency: {m.frequency} · Duration: {m.duration}
                          </span>
                          {m.isAlternative && (
                            <span style={{ fontSize: 10, color: 'var(--primary)', fontWeight: 600 }}>
                              <i className="bi bi-arrow-repeat" /> Alternative suggested by doctor for: {m.originalMedicineName}
                            </span>
                          )}
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <span
                            className={`badge ${
                              isAvailable ? (stock > 20 ? 'bg-success' : 'bg-warning text-dark') : 'bg-danger'
                            }`}
                            style={{ fontSize: 10 }}
                          >
                            {isAvailable ? `In Stock: ${stock} ${inv?.unit || 'units'}` : 'Out of Stock'}
                          </span>
                          {inv?.location && (
                            <small style={{ display: 'block', color: 'var(--muted)', marginTop: 3 }}>
                              Location: {inv.location}
                            </small>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Instructions */}
              {p.instruction && (
                <div style={{ marginTop: 12, fontSize: 11, color: 'var(--muted)' }}>
                  <strong>Doctor's Advice:</strong> {p.instruction}
                </div>
              )}
            </div>
          );
        })}

        {!list.length && (
          <Empty
            icon="bi-prescription2"
            title="No prescriptions found"
            text="Prescriptions written by doctors will show up here for dispensing."
          />
        )}
      </div>
    </>
  );
}
