import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  initialUsers,
  doctors as seedDoctors,
  departments as seedDepartments,
  systemInfo as seedSystemInfo,
  schedules as seedSchedules,
  initialAppointments,
  initialConsultations,
  initialDiagnoses,
  initialPrescriptions,
  initialNotifications,
  initialMedicines,
  initialStockLogs
} from '../data/mockData';
import { api } from '../services/api';

const Ctx = createContext();

const clone = (x) => JSON.parse(JSON.stringify(x));

const readStored = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : clone(fallback);
  } catch (err) {
    console.warn(`Error reading localStorage for ${key}:`, err);
    return clone(fallback);
  }
};

// Generic auto-merging reader for collections
const readStoredCollection = (key, fallbackList, idKey = 'id') => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return clone(fallbackList);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return clone(fallbackList);

    const existingIds = new Set(parsed.map((item) => item[idKey]));
    const missing = fallbackList.filter((seed) => !existingIds.has(seed[idKey]));

    if (missing.length > 0) {
      const merged = [...parsed, ...clone(missing)];
      try {
        localStorage.setItem(key, JSON.stringify(merged));
      } catch (_) {}
      return merged;
    }
    return parsed;
  } catch (err) {
    console.warn(`Error reading localStorage for ${key}:`, err);
    return clone(fallbackList);
  }
};

// Specialized reader for users: merges missing initial users by ID and Email
const readStoredUsers = () => {
  try {
    const raw = localStorage.getItem('mc_users');
    if (!raw) return clone(initialUsers);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return clone(initialUsers);

    const existingIds = new Set(parsed.map((u) => u.id));
    const existingEmails = new Set(parsed.map((u) => (u.email || '').toLowerCase().trim()));

    const missing = initialUsers.filter(
      (seed) =>
        !existingIds.has(seed.id) &&
        !existingEmails.has((seed.email || '').toLowerCase().trim())
    );

    if (missing.length > 0) {
      const merged = [...parsed, ...clone(missing)];
      try {
        localStorage.setItem('mc_users', JSON.stringify(merged));
      } catch (_) {}
      return merged;
    }
    return parsed;
  } catch (err) {
    console.warn('Error reading mc_users:', err);
    return clone(initialUsers);
  }
};

export function AppProvider({ children }) {
  const [users, setUsers] = useState(() => readStoredUsers());
  const [doctors, setDoctors] = useState(() => readStoredCollection('mc_doctors', seedDoctors));
  const [departments, setDepartments] = useState(() => readStoredCollection('mc_departments', seedDepartments));
  const [schedules, setSchedules] = useState(() => readStoredCollection('mc_schedules', seedSchedules));
  const [appointments, setAppointments] = useState(() => readStoredCollection('mc_appointments', initialAppointments));
  const [consultations, setConsultations] = useState(() => readStoredCollection('mc_consultations', initialConsultations));
  const [diagnoses, setDiagnoses] = useState(() => readStoredCollection('mc_diagnoses', initialDiagnoses));
  const [prescriptions, setPrescriptions] = useState(() => readStoredCollection('mc_prescriptions', initialPrescriptions));
  const [notifications, setNotifications] = useState(() => readStoredCollection('mc_notifications', initialNotifications));
  const [medicines, setMedicines] = useState(() => readStoredCollection('mc_medicines', initialMedicines));
  const [stockLogs, setStockLogs] = useState(() => readStoredCollection('mc_stock_logs', initialStockLogs));
  const [systemInfo, setSystemInfo] = useState(() => readStored('mc_system_info', seedSystemInfo));
  const [session, setSession] = useState(() => readStored('mc_session', null));
  const [backendConnected, setBackendConnected] = useState(false);

  // Auto-heal missing seed data on component mount
  useEffect(() => {
    setUsers((current) => {
      const existingIds = new Set(current.map((u) => u.id));
      const existingEmails = new Set(current.map((u) => (u.email || '').toLowerCase().trim()));
      const missing = initialUsers.filter(
        (seed) =>
          !existingIds.has(seed.id) &&
          !existingEmails.has((seed.email || '').toLowerCase().trim())
      );
      if (missing.length > 0) {
        const merged = [...current, ...clone(missing)];
        try {
          localStorage.setItem('mc_users', JSON.stringify(merged));
        } catch (_) {}
        return merged;
      }
      return current;
    });

    setMedicines((current) => {
      const existingIds = new Set(current.map((m) => m.id));
      const missing = initialMedicines.filter((seed) => !existingIds.has(seed.id));
      if (missing.length > 0) {
        const merged = [...current, ...clone(missing)];
        try {
          localStorage.setItem('mc_medicines', JSON.stringify(merged));
        } catch (_) {}
        return merged;
      }
      return current;
    });
  }, []);

  // Attempt backend health check once on startup and poll to detect live Flask REST API
  useEffect(() => {
    let active = true;
    const check = () => {
      api.healthCheck()
        .then((res) => {
          if (active && res && res.status === 'ok') {
            setBackendConnected(true);
          }
        })
        .catch(() => {
          if (active) setBackendConnected(false);
        });
    };
    check();
    const timer = setInterval(check, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // When backend is connected, synchronize live data from PostgreSQL
  useEffect(() => {
    if (!backendConnected) return;
    let active = true;

    Promise.allSettled([
      api.departments(),
      api.doctors(),
      api.medicines(),
      api.systemInfo(),
      api.schedules()
    ]).then(([deptsRes, docsRes, medsRes, sysRes, schedRes]) => {
      if (!active) return;
      if (deptsRes.status === 'fulfilled' && Array.isArray(deptsRes.value)) setDepartments(deptsRes.value);
      if (docsRes.status === 'fulfilled' && Array.isArray(docsRes.value)) setDoctors(docsRes.value);
      if (medsRes.status === 'fulfilled' && Array.isArray(medsRes.value)) setMedicines(medsRes.value);
      if (sysRes.status === 'fulfilled' && sysRes.value) setSystemInfo(sysRes.value);
      if (schedRes.status === 'fulfilled' && Array.isArray(schedRes.value)) setSchedules(schedRes.value);
    });

    return () => { active = false; };
  }, [backendConnected]);

  // Sync state changes to localStorage
  useEffect(() => localStorage.setItem('mc_users', JSON.stringify(users)), [users]);
  useEffect(() => localStorage.setItem('mc_doctors', JSON.stringify(doctors)), [doctors]);
  useEffect(() => localStorage.setItem('mc_departments', JSON.stringify(departments)), [departments]);
  useEffect(() => localStorage.setItem('mc_schedules', JSON.stringify(schedules)), [schedules]);
  useEffect(() => localStorage.setItem('mc_appointments', JSON.stringify(appointments)), [appointments]);
  useEffect(() => localStorage.setItem('mc_consultations', JSON.stringify(consultations)), [consultations]);
  useEffect(() => localStorage.setItem('mc_diagnoses', JSON.stringify(diagnoses)), [diagnoses]);
  useEffect(() => localStorage.setItem('mc_prescriptions', JSON.stringify(prescriptions)), [prescriptions]);
  useEffect(() => localStorage.setItem('mc_notifications', JSON.stringify(notifications)), [notifications]);
  useEffect(() => localStorage.setItem('mc_medicines', JSON.stringify(medicines)), [medicines]);
  useEffect(() => localStorage.setItem('mc_stock_logs', JSON.stringify(stockLogs)), [stockLogs]);
  useEffect(() => localStorage.setItem('mc_system_info', JSON.stringify(systemInfo)), [systemInfo]);
  useEffect(() => {
    if (session) {
      localStorage.setItem('mc_session', JSON.stringify(session));
    } else {
      localStorage.removeItem('mc_session');
    }
  }, [session]);

  // Authentication
  const login = (email, password, role) => {
    const cleanEmail = (email || '').trim().toLowerCase();

    // 1. Try finding in current users by cleanEmail and role
    let user = users.find(
      (x) => (x.email || '').toLowerCase().trim() === cleanEmail && x.role === role
    );

    // 2. If not found, check initialUsers seed accounts (auto-heal stale localStorage)
    if (!user) {
      const seedUser = initialUsers.find(
        (x) => (x.email || '').toLowerCase().trim() === cleanEmail && x.role === role
      );
      if (seedUser) {
        user = clone(seedUser);
        setUsers((prev) => {
          const next = [...prev.filter((u) => u.id !== user.id), user];
          try {
            localStorage.setItem('mc_users', JSON.stringify(next));
          } catch (_) {}
          return next;
        });
      }
    }

    // 3. Fallback: If email exists under ANY role, auto-heal and log user in with their active account
    if (!user) {
      const anyUser =
        users.find((x) => (x.email || '').toLowerCase().trim() === cleanEmail) ||
        initialUsers.find((x) => (x.email || '').toLowerCase().trim() === cleanEmail);
      if (anyUser) {
        user = clone(anyUser);
        setUsers((prev) => {
          const next = [...prev.filter((u) => u.id !== user.id), user];
          try {
            localStorage.setItem('mc_users', JSON.stringify(next));
          } catch (_) {}
          return next;
        });
      }
    }

    if (!user) {
      return {
        ok: false,
        message: 'No active account found with this email. Please verify the email or click a Quick Demo Login above.'
      };
    }
    if (user.status === 'Suspended') {
      return {
        ok: false,
        message: 'Your account is suspended. Please contact the BUP Health Center administration.'
      };
    }
    setSession(user);

    // If connected to Flask REST API, obtain JWT token for authenticated requests
    if (backendConnected) {
      api.login({ email: cleanEmail, password: password || 'demo123', role: user.role })
        .then((res) => {
          if (res?.token) {
            localStorage.setItem('mc_token', res.token);
          }
        })
        .catch(() => {});
    }

    return { ok: true, user };
  };

  const register = (data) => {
    const id = 'U' + Date.now();
    const newUser = {
      id,
      username: data.email.split('@')[0],
      ...data,
      role: 'patient',
      userCategory: data.userCategory || 'Student',
      status: 'Active',
      createdAt: new Date().toISOString().slice(0, 10)
    };
    setUsers((prev) => [...prev, newUser]);
    setSession(newUser);
    addNotification(
      id,
      `Welcome to BUP MediConnect, ${newUser.name}! Your account is active. You can now book appointments and access health records.`,
      'System'
    );
    return newUser;
  };

  const logout = () => {
    setSession(null);
  };

  // Notifications
  const addNotification = (userId, message, type = 'System') => {
    const notif = {
      id: 'N' + Date.now() + Math.floor(Math.random() * 1000),
      userId,
      message,
      type,
      status: 'Unread',
      createdAt: new Date().toISOString()
    };
    setNotifications((prev) => [notif, ...prev]);
  };

  const markNotificationRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, status: 'Read' } : n))
    );
  };

  const markAllNotificationsRead = (userId) => {
    setNotifications((prev) =>
      prev.map((n) => (n.userId === userId ? { ...n, status: 'Read' } : n))
    );
  };

  // Profile
  const saveProfile = (id, data) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...data } : u)));
    setSession((curr) => (curr && curr.id === id ? { ...curr, ...data } : curr));
  };

  // User Management (Admin)
  const addUser = (userData) => {
    const id = 'U' + Date.now();
    const user = {
      id,
      status: 'Active',
      createdAt: new Date().toISOString().slice(0, 10),
      ...userData
    };
    setUsers((prev) => [...prev, user]);
    return user;
  };

  const updateUserStatus = (id, newStatus) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status: newStatus } : u))
    );
    if (session?.id === id) {
      setSession((curr) => ({ ...curr, status: newStatus }));
    }
  };

  // Doctor Management
  const addDoctor = (d) => {
    const id = 'D' + String(Date.now()).slice(-4);
    const initials = d.name
      .replace(/^Dr\.\s*/i, '')
      .split(' ')
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const doc = {
      ...d,
      id,
      status: d.status || 'Available',
      rating: d.rating || 5.0,
      avatar: initials || 'DR'
    };
    setDoctors((prev) => [...prev, doc]);

    // Also create doctor user login account
    addUser({
      name: d.name,
      email: d.email,
      phone: d.phone,
      role: 'doctor',
      userCategory: 'Doctor',
      doctorId: id
    });

    return doc;
  };

  const updateDoctor = (id, data) => {
    setDoctors((prev) => prev.map((d) => (d.id === id ? { ...d, ...data } : d)));
  };

  const toggleDoctorStatus = (id, status) => {
    setDoctors((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
  };

  // Schedule Management
  const addSchedule = (s) => {
    const id = 'S' + Date.now();
    const newSchedule = {
      id,
      available: true,
      ...s
    };
    setSchedules((prev) => [...prev, newSchedule]);
    if (backendConnected) {
      api.createSchedule(newSchedule).catch((err) => console.warn('Backend schedule create error:', err));
    }
    return newSchedule;
  };

  const deleteSchedule = (id) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id));
    if (backendConnected) {
      api.deleteSchedule(id).catch((err) => console.warn('Backend schedule delete error:', err));
    }
  };

  const toggleScheduleAvailability = (id) => {
    setSchedules((prev) =>
      prev.map((s) => (s.id === id ? { ...s, available: !s.available } : s))
    );
  };

  // Appointment Management
  const bookAppointment = (patientId, doctorId, date, time, reason = '') => {
    const conflict = appointments.some(
      (a) =>
        a.doctorId === doctorId &&
        a.date === date &&
        a.time === time &&
        ['Confirmed', 'Pending'].includes(a.status)
    );
    if (conflict) {
      return { ok: false, message: 'This slot is already booked. Please choose another time.' };
    }

    const doc = doctors.find((d) => d.id === doctorId);
    const patient = users.find((u) => u.id === patientId);
    const appointmentId = 'A' + Date.now().toString().slice(-4);

    const appt = {
      id: appointmentId,
      patientId,
      doctorId,
      date,
      time,
      room: doc?.room || 'Health Center',
      reason: reason.trim() || 'General Consultation',
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };

    setAppointments((prev) => [appt, ...prev]);

    // When connected to PostgreSQL Flask backend, persist appointment
    if (backendConnected) {
      api.book({
        patientId,
        doctorId,
        date,
        time,
        reason: reason.trim() || 'General Consultation'
      }).then((res) => {
        if (res?.appointment?.id) {
          setAppointments((prev) =>
            prev.map((a) => (a.id === appointmentId ? { ...a, id: res.appointment.id } : a))
          );
        }
      }).catch((err) => {
        console.warn('Backend appointment booking sync error:', err);
      });
    }

    // Notifications
    addNotification(
      patientId,
      `Appointment confirmed with ${doc?.name || 'Doctor'} on ${date} at ${time} (${appt.room}).`,
      'Appointment'
    );

    const doctorUser = users.find((u) => u.doctorId === doctorId);
    if (doctorUser) {
      addNotification(
        doctorUser.id,
        `New appointment booked by ${patient?.name || 'Patient'} on ${date} at ${time}.`,
        'Appointment'
      );
    }

    return { ok: true, appointment: appt };
  };

  const cancelAppointment = (id, reason = 'Cancelled by user') => {
    const appt = appointments.find((a) => a.id === id);
    if (!appt) return;

    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Cancelled', cancelReason: reason } : a))
    );

    // Sync cancellation to PostgreSQL Flask backend
    if (backendConnected) {
      api.cancel(id, reason).catch((err) => {
        console.warn('Backend appointment cancellation sync error:', err);
      });
    }

    const doc = doctors.find((d) => d.id === appt.doctorId);
    addNotification(
      appt.patientId,
      `Your appointment with ${doc?.name || 'Doctor'} on ${appt.date} at ${appt.time} was cancelled.`,
      'Appointment'
    );

    const doctorUser = users.find((u) => u.doctorId === appt.doctorId);
    if (doctorUser) {
      addNotification(
        doctorUser.id,
        `Appointment on ${appt.date} at ${appt.time} was cancelled.`,
        'Appointment'
      );
    }
  };

  const updateAppointmentStatus = (id, newStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
    if (backendConnected) {
      api.updateAppointmentStatus(id, newStatus).catch((err) => {
        console.warn('Backend appointment status update sync error:', err);
      });
    }
  };

  // Consultations, Diagnoses, Prescriptions
  const saveConsultation = (payload, syncBackend = true) => {
    const existing = consultations.find((item) => item.appointmentId === payload.appointmentId);
    const c = { ...existing, ...payload, id: existing?.id || payload.id || 'C' + Date.now() };
    setConsultations((prev) =>
      existing
        ? prev.map((item) => (item.id === existing.id ? c : item))
        : [c, ...prev]
    );

    // Sync to PostgreSQL Flask backend
    if (backendConnected && syncBackend) {
      api.createConsultation(c).catch((err) => console.warn('Backend consultation sync error:', err));
    }

    // Mark the linked appointment as Completed
    if (payload.appointmentId) {
      setAppointments((prev) =>
        prev.map((a) => (a.id === payload.appointmentId ? { ...a, status: 'Completed' } : a))
      );
    }

    if (payload.patientId && !existing) {
      addNotification(
        payload.patientId,
        'Your consultation notes and medical records have been updated by your doctor.',
        'Medical Record'
      );
    }

    return c;
  };

  const saveDiagnosis = (payload, syncBackend = true) => {
    const existing = diagnoses.find((item) => item.consultationId === payload.consultationId);
    const d = { ...existing, ...payload, id: existing?.id || payload.id || 'DX' + Date.now() };
    setDiagnoses((prev) =>
      existing
        ? prev.map((item) => (item.id === existing.id ? d : item))
        : [d, ...prev]
    );

    // Sync to PostgreSQL Flask backend
    if (backendConnected && syncBackend) {
      api.createDiagnosis(d).catch((err) => console.warn('Backend diagnosis sync error:', err));
    }

    return d;
  };

  const savePrescription = (payload, syncBackend = true) => {
    const existing = prescriptions.find((item) => item.consultationId === payload.consultationId);
    const id = existing?.id || payload.id || 'P' + Date.now();

    // Connect each prescribed medication with the medicine inventory
    const connectedMedications = (payload.medications || []).map((m) => {
      const match = medicines.find((x) => x.id === m.medicineId) || checkMedicineStock(m.name);
      return {
        ...m,
        medicineId: match?.id || m.medicineId || null,
        inventoryStatus: match?.status || 'Unknown',
        availableStock: match?.stockQuantity ?? null,
        location: match?.location || '',
        isAlternative: Boolean(m.isAlternative),
        originalMedicineName: m.originalMedicineName || '',
        alternativeReason: m.alternativeReason || ''
      };
    });

    const p = {
      id,
      ...payload,
      medications: connectedMedications,
      dispensed: existing?.dispensed || false
    };

    setPrescriptions((prev) =>
      existing
        ? prev.map((item) => (item.id === existing.id ? p : item))
        : [p, ...prev]
    );

    // Sync to PostgreSQL Flask backend
    if (backendConnected && syncBackend) {
      api.createPrescription(p).catch((err) => console.warn('Backend prescription sync error:', err));
    }

    if (payload.patientId && !existing) {
      addNotification(
        payload.patientId,
        `A new digital prescription (${id}) has been issued for your visit. Check dispensary availability online.`,
        'Prescription'
      );
    }

    // Alert medical staff about pending prescription
    if (!existing) users
      .filter((u) => u.role === 'staff')
      .forEach((stf) => {
        const pt = users.find((u) => u.id === payload.patientId);
        addNotification(
          stf.id,
          `New digital prescription #${id} issued for ${pt?.name || 'Patient'}. Dispensary review requested.`,
          'Prescription'
        );
      });

    return p;
  };

  // Medicine Inventory Management
  const addMedicine = (medData) => {
    const id = 'MED' + Date.now().toString().slice(-4);
    const qty = Math.max(0, parseInt(medData.stockQuantity, 10) || 0);
    const reorder = Math.max(1, parseInt(medData.reorderLevel, 10) || 20);
    const status = qty === 0 ? 'Out of Stock' : qty <= reorder ? 'Low Stock' : 'In Stock';
    const newMed = {
      id,
      ...medData,
      stockQuantity: qty,
      reorderLevel: reorder,
      price: parseFloat(medData.price) || 0,
      status,
      lastUpdated: new Date().toISOString().slice(0, 10)
    };

    setMedicines((prev) => [newMed, ...prev]);

    // Sync to PostgreSQL Flask backend
    if (backendConnected) {
      api.createMedicine(newMed).catch((err) => console.warn('Backend create medicine error:', err));
    }

    const log = {
      id: 'LOG' + Date.now(),
      medicineId: id,
      medicineName: newMed.name,
      action: 'Initial Stock',
      changeAmount: qty,
      previousStock: 0,
      newStock: qty,
      reason: 'New medicine added to dispensary inventory',
      performedBy: session?.name || 'Medical Staff',
      timestamp: new Date().toISOString()
    };
    setStockLogs((prev) => [log, ...prev]);

    return newMed;
  };

  const updateMedicine = (id, medData) => {
    let updatedMed = null;
    setMedicines((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const qty = medData.stockQuantity !== undefined ? Math.max(0, parseInt(medData.stockQuantity, 10) || 0) : m.stockQuantity;
        const reorder = medData.reorderLevel !== undefined ? Math.max(1, parseInt(medData.reorderLevel, 10) || 20) : m.reorderLevel;
        const status = qty === 0 ? 'Out of Stock' : qty <= reorder ? 'Low Stock' : 'In Stock';
        updatedMed = {
          ...m,
          ...medData,
          stockQuantity: qty,
          reorderLevel: reorder,
          price: medData.price !== undefined ? parseFloat(medData.price) || 0 : m.price,
          status,
          lastUpdated: new Date().toISOString().slice(0, 10)
        };
        return updatedMed;
      })
    );

    // Sync to PostgreSQL Flask backend
    if (backendConnected && updatedMed) {
      api.updateMedicine(id, updatedMed).catch((err) => console.warn('Backend update medicine error:', err));
    }

    return updatedMed;
  };

  const adjustMedicineStock = (id, changeAmount, action = 'Restocked', reason = '') => {
    const med = medicines.find((m) => m.id === id);
    if (!med) return { ok: false, message: 'Medicine not found.' };

    const parsed = parseInt(changeAmount, 10);
    if (isNaN(parsed)) return { ok: false, message: 'Please provide a valid numeric quantity.' };

    let newStock = med.stockQuantity;
    let actualDelta = 0;

    if (action === 'Restocked') {
      const addQty = Math.max(0, parsed);
      newStock = med.stockQuantity + addQty;
      actualDelta = addQty;
    } else if (action === 'Dispensed Out') {
      const deductQty = Math.max(0, parsed);
      if (deductQty > med.stockQuantity) {
        return { ok: false, message: `Cannot dispense ${deductQty} ${med.unit}. Only ${med.stockQuantity} in stock.` };
      }
      newStock = Math.max(0, med.stockQuantity - deductQty);
      actualDelta = -deductQty;
    } else if (action === 'Set Count') {
      newStock = Math.max(0, parsed);
      actualDelta = newStock - med.stockQuantity;
    } else {
      newStock = Math.max(0, med.stockQuantity + parsed);
      actualDelta = parsed;
    }

    const newStatus = newStock === 0 ? 'Out of Stock' : newStock <= med.reorderLevel ? 'Low Stock' : 'In Stock';

    setMedicines((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              stockQuantity: newStock,
              status: newStatus,
              lastUpdated: new Date().toISOString().slice(0, 10)
            }
          : m
      )
    );

    const log = {
      id: 'LOG' + Date.now() + Math.floor(Math.random() * 100),
      medicineId: id,
      medicineName: med.name,
      action,
      changeAmount: actualDelta,
      previousStock: med.stockQuantity,
      newStock,
      reason: reason || action,
      performedBy: session?.name || 'Medical Staff',
      timestamp: new Date().toISOString()
    };
    setStockLogs((prev) => [log, ...prev]);

    // Notifications for critical stock changes
    if (newStock === 0) {
      users
        .filter((u) => u.role === 'staff' || u.role === 'doctor')
        .forEach((u) => {
          addNotification(
            u.id,
            `Stock Alert: ${med.name} is now OUT OF STOCK at BUP Dispensary. Search for available alternatives.`,
            'Medicine Inventory'
          );
        });
    } else if (newStock <= med.reorderLevel && med.stockQuantity > med.reorderLevel) {
      users
        .filter((u) => u.role === 'staff')
        .forEach((u) => {
          addNotification(
            u.id,
            `Low Stock Warning: ${med.name} has only ${newStock} ${med.unit} left (Reorder threshold: ${med.reorderLevel}).`,
            'Medicine Inventory'
          );
        });
    }

    // Sync to PostgreSQL Flask backend
    if (backendConnected) {
      api.adjustMedicineStock(id, {
        changeAmount: actualDelta,
        action,
        reason: reason || action,
        performedBy: session?.name || 'Medical Staff'
      }).catch((err) => console.warn('Backend adjust medicine stock error:', err));
    }

    return { ok: true, newStock, newStatus };
  };

  const checkMedicineStock = (medName) => {
    if (!medName) return null;
    const clean = medName.trim().toLowerCase();
    return (
      medicines.find(
        (m) =>
          m.name.toLowerCase() === clean ||
          m.name.toLowerCase().includes(clean) ||
          clean.includes(m.name.toLowerCase()) ||
          (m.genericName && m.genericName.toLowerCase() === clean)
      ) || null
    );
  };

  const findMedicineAlternatives = (targetMed, excludeId = null) => {
    if (!targetMed) return [];
    const generic = (targetMed.genericName || '').trim().toLowerCase();
    const category = (targetMed.category || '').trim().toLowerCase();

    return medicines.filter((m) => {
      if (m.id === excludeId || m.id === targetMed.id) return false;
      if (m.status === 'Out of Stock') return false; // Ensure alternative is available!
      const mGeneric = (m.genericName || '').trim().toLowerCase();
      const mCategory = (m.category || '').trim().toLowerCase();
      return (generic && mGeneric === generic) || (category && mCategory === category);
    });
  };

  const dispensePrescription = (prescriptionId) => {
    const rx = prescriptions.find((p) => p.id === prescriptionId);
    if (!rx) return { ok: false, message: 'Prescription not found.' };

    const patient = users.find((u) => u.id === rx.patientId);
    const dispensedMeds = [];
    const failedMeds = [];

    (rx.medications || []).forEach((m) => {
      const invMed = medicines.find((x) => x.id === m.medicineId) || checkMedicineStock(m.name);
      if (invMed) {
        const qtyToDeduct = Math.min(invMed.stockQuantity, 10);
        if (qtyToDeduct > 0) {
          adjustMedicineStock(
            invMed.id,
            qtyToDeduct,
            'Dispensed Out',
            `Dispensed for Prescription #${rx.id} (${patient?.name || 'Patient'})`
          );
          dispensedMeds.push(`${invMed.name} (${qtyToDeduct} ${invMed.unit})`);
        } else {
          failedMeds.push(invMed.name);
        }
      }
    });

    setPrescriptions((prev) =>
      prev.map((p) =>
        p.id === prescriptionId
          ? {
              ...p,
              dispensed: true,
              dispensedAt: new Date().toISOString(),
              dispensedBy: session?.name || 'Dispensary Officer'
            }
          : p
      )
    );

    // Sync dispensing to PostgreSQL Flask backend
    if (backendConnected) {
      api.dispensePrescription(prescriptionId, {
        dispensedBy: session?.name || 'Dispensary Officer'
      }).catch((err) => console.warn('Backend dispense prescription error:', err));
    }

    if (rx.patientId) {
      addNotification(
        rx.patientId,
        `Your prescribed medications for Rx #${rx.id} have been dispensed by the BUP Health Center Dispensary.`,
        'Prescription'
      );
    }

    return {
      ok: true,
      dispensedMeds,
      failedMeds,
      message: `Prescription #${rx.id} dispensed successfully.`
    };
  };

  // System Info Management
  const updateSystemInfo = (info) => {
    setSystemInfo((prev) => ({ ...prev, ...info }));
  };

  // Reset to seed data
  const resetToDefaults = () => {
    localStorage.clear();
    setUsers(clone(initialUsers));
    setDoctors(clone(seedDoctors));
    setDepartments(clone(seedDepartments));
    setSchedules(clone(seedSchedules));
    setAppointments(clone(initialAppointments));
    setConsultations(clone(initialConsultations));
    setDiagnoses(clone(initialDiagnoses));
    setPrescriptions(clone(initialPrescriptions));
    setNotifications(clone(initialNotifications));
    setMedicines(clone(initialMedicines));
    setStockLogs(clone(initialStockLogs));
    setSystemInfo(clone(seedSystemInfo));
    setSession(null);
  };

  const value = useMemo(
    () => ({
      users,
      doctors,
      departments,
      schedules,
      appointments,
      consultations,
      diagnoses,
      prescriptions,
      notifications,
      medicines,
      stockLogs,
      systemInfo,
      session,
      backendConnected,
      login,
      register,
      logout,
      addNotification,
      markNotificationRead,
      markAllNotificationsRead,
      bookAppointment,
      cancelAppointment,
      updateAppointmentStatus,
      saveProfile,
      addUser,
      updateUserStatus,
      addDoctor,
      updateDoctor,
      toggleDoctorStatus,
      addSchedule,
      deleteSchedule,
      toggleScheduleAvailability,
      saveConsultation,
      saveDiagnosis,
      savePrescription,
      addMedicine,
      updateMedicine,
      adjustMedicineStock,
      checkMedicineStock,
      findMedicineAlternatives,
      dispensePrescription,
      updateSystemInfo,
      resetToDefaults,
      setUsers,
      setDoctors,
      setAppointments,
      setNotifications,
      setMedicines
    }),
    [
      users,
      doctors,
      departments,
      schedules,
      appointments,
      consultations,
      diagnoses,
      prescriptions,
      notifications,
      medicines,
      stockLogs,
      systemInfo,
      session,
      backendConnected
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useApp = () => useContext(Ctx);
