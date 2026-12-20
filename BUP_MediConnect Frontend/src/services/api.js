const API_URL = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('mc_token');
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const body = await res.json().catch(() => ({ message: `HTTP Error ${res.status}` }));
      throw new Error(body.message || `Request failed with status ${res.status}`);
    }
    return res.status === 204 ? null : res.json();
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export const api = {
  // Backend connectivity check
  healthCheck: () => request('/health'),

  // Authentication
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  profile: () => request('/auth/profile'),
  updateProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),

  // User Management
  users: (params = '') => request(`/users${params ? `?${params}` : ''}`),
  user: (id) => request(`/users/${id}`),
  createUser: (userData) => request('/users', { method: 'POST', body: JSON.stringify(userData) }),
  updateUserStatus: (id, status) => request(`/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Doctor Directory & Profiles
  doctors: (params = '') => request(`/doctors${params ? `?${params}` : ''}`),
  doctor: (id) => request(`/doctors/${id}`),
  createDoctor: (doctorData) => request('/doctors', { method: 'POST', body: JSON.stringify(doctorData) }),
  updateDoctor: (id, data) => request(`/doctors/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleDoctorStatus: (id, status) => request(`/doctors/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Departments
  departments: () => request('/departments'),

  // Schedules & Availability
  schedules: (doctorId = '', date = '') => {
    const query = new URLSearchParams();
    if (doctorId) query.append('doctorId', doctorId);
    if (date) query.append('date', date);
    const qs = query.toString();
    return request(`/schedules${qs ? `?${qs}` : ''}`);
  },
  createSchedule: (scheduleData) => request('/schedules', { method: 'POST', body: JSON.stringify(scheduleData) }),
  deleteSchedule: (id) => request(`/schedules/${id}`, { method: 'DELETE' }),
  toggleSchedule: (id, available) => request(`/schedules/${id}/status`, { method: 'PATCH', body: JSON.stringify({ available }) }),

  // Appointments
  appointments: (params = '') => request(`/appointments${params ? `?${params}` : ''}`),
  appointment: (id) => request(`/appointments/${id}`),
  book: (bookingData) => request('/appointments', { method: 'POST', body: JSON.stringify(bookingData) }),
  cancel: (id, reason = '') => request(`/appointments/${id}/cancel`, { method: 'PATCH', body: JSON.stringify({ status: 'Cancelled', reason }) }),
  updateAppointmentStatus: (id, status, notes = '') => request(`/appointments/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status, notes }) }),

  // Consultations & Diagnoses
  records: () => request('/medical-records'),
  consultations: (params = '') => request(`/consultations${params ? `?${params}` : ''}`),
  createConsultation: (data) => request('/consultations', { method: 'POST', body: JSON.stringify(data) }),
  createDiagnosis: (data) => request('/diagnoses', { method: 'POST', body: JSON.stringify(data) }),

  // Digital Prescriptions
  prescriptions: (params = '') => request(`/prescriptions${params ? `?${params}` : ''}`),
  prescription: (id) => request(`/prescriptions/${id}`),
  createPrescription: (data) => request('/prescriptions', { method: 'POST', body: JSON.stringify(data) }),
  dispensePrescription: (id, data = {}) => request(`/prescriptions/${id}/dispense`, { method: 'POST', body: JSON.stringify(data) }),

  // Medicine Inventory & Stock
  medicines: (params = '') => request(`/medicines${params ? `?${params}` : ''}`),
  medicine: (id) => request(`/medicines/${id}`),
  createMedicine: (data) => request('/medicines', { method: 'POST', body: JSON.stringify(data) }),
  updateMedicine: (id, data) => request(`/medicines/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  adjustMedicineStock: (id, data) => request(`/medicines/${id}/stock`, { method: 'PATCH', body: JSON.stringify(data) }),
  stockLogs: () => request('/medicines/stock-logs'),

  // Notifications
  notifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH', body: JSON.stringify({ status: 'Read' }) }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'POST' }),

  // System & Reports
  systemInfo: () => request('/system/info'),
  updateSystemInfo: (info) => request('/system/info', { method: 'PUT', body: JSON.stringify(info) }),
  adminStats: () => request('/admin/stats'),
  adminReports: (range = 'all') => request(`/admin/reports?range=${range}`)
};

export default api;
