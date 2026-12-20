export const departments = [
  { id: 1, name: 'General Medicine', faculty: 'BUP Health Center', roomRange: 'Rooms 201-204', contactEmail: 'department.general@example.test', contactPhone: '+880 2 8000001', head: 'Dr. Demo Four' },
  { id: 2, name: 'Dental', faculty: 'BUP Health Center', roomRange: 'Dental Clinic 101', contactEmail: 'department.dental@example.test', contactPhone: '+880 2 8000002', head: 'Dr. Demo Five' },
  { id: 3, name: 'Mental Health & Counseling', faculty: 'BUP Health Center', roomRange: 'Counseling Unit 105', contactEmail: 'department.counseling@example.test', contactPhone: '+880 2 8000003', head: 'Dr. Demo Six' },
  { id: 4, name: 'Eye & ENT Care', faculty: 'BUP Health Center', roomRange: 'Room 206', contactEmail: 'department.eye-ent@example.test', contactPhone: '+880 2 8000004', head: 'Dr. Demo Three' }
];

export const systemInfo = {
  centerName: 'BUP Health Center (MediConnect)',
  university: 'Bangladesh University of Professionals (BUP)',
  location: 'Mirpur Cantonment, Dhaka-1216, Bangladesh',
  operatingHours: 'Sunday – Thursday: 08:00 AM – 10:00 PM (Shift 1: 0800-1500, Shift 2: 1500-2200)',
  emergencyHotline: '00000000000',
  ambulanceService: '00000000000',
  directorEmail: 'director@example.test',
  supportEmail: 'support@example.test',
  generalNotice: 'BUP Medical Centre Duty Roster: Doctors on duty (Dr. Demo Two: 08:00-15:00, Dr. Demo One: 15:00-22:00). Emergency Contact: 00000000000.'
};

export const doctors = [
  {
    id: 'D005',
    name: 'Dr. Demo One',
    email: 'doctor.one@example.test',
    phone: '00000000000',
    specialization: 'General Medicine',
    designation: 'Medical Officer',
    room: 'Room 202',
    departmentId: 1,
    dutyShift: '15:00 - 22:00',
    bio: 'On-duty Medical Officer for evening and night emergency care, clinical triage, and general consultations.',
    status: 'Available',
    experience: '9 years',
    rating: 4.9,
    avatar: 'AZ'
  },
  {
    id: 'D006',
    name: 'Dr. Demo Two',
    email: 'doctor.two@example.test',
    phone: '00000000000',
    specialization: 'General Medicine',
    designation: 'Medical Officer',
    room: 'Room 204',
    departmentId: 1,
    dutyShift: '08:00 - 15:00',
    bio: 'On-duty Medical Officer for daytime student and faculty outpatient consultations and clinical care.',
    status: 'Available',
    experience: '10 years',
    rating: 4.8,
    avatar: 'SS'
  },
  {
    id: 'D001',
    name: 'Dr. Demo Three',
    email: 'doctor.three@example.test',
    phone: '00000000000',
    specialization: 'General Medicine',
    designation: 'Medical Officer',
    room: 'Room 201',
    departmentId: 1,
    dutyShift: '08:00 - 15:00',
    bio: 'Primary care, acute fever, seasonal illness management, and preventive student health consultations.',
    status: 'Available',
    experience: '8 years',
    rating: 4.9,
    avatar: 'AR'
  },
  {
    id: 'D002',
    name: 'Dr. Demo Four',
    email: 'doctor.four@example.test',
    phone: '00000000000',
    specialization: 'Internal Medicine',
    designation: 'Senior Medical Officer',
    room: 'Room 203',
    departmentId: 1,
    dutyShift: '08:00 - 15:00',
    bio: 'Adult internal medicine, hypertension, diabetes screening, and specialized chronic follow-ups.',
    status: 'Available',
    experience: '11 years',
    rating: 4.8,
    avatar: 'MH'
  },
  {
    id: 'D003',
    name: 'Dr. Demo Five',
    email: 'doctor.five@example.test',
    phone: '00000000000',
    specialization: 'Dental',
    designation: 'Dental Surgeon',
    room: 'Dental Unit 101',
    departmentId: 2,
    dutyShift: '08:00 - 15:00',
    bio: 'Routine dental scaling, toothache diagnosis, oral hygiene guidance, and minor oral surgery.',
    status: 'Busy',
    experience: '6 years',
    rating: 4.7,
    avatar: 'NJ'
  },
  {
    id: 'D004',
    name: 'Dr. Demo Six',
    email: 'doctor.six@example.test',
    phone: '00000000000',
    specialization: 'Mental Health & Counseling',
    designation: 'Counseling Physician',
    room: 'Room 105',
    departmentId: 3,
    dutyShift: '11:00 - 15:00',
    bio: 'Confidential psychological support, stress management for students, exam anxiety, and staff mental wellness.',
    status: 'Available',
    experience: '7 years',
    rating: 4.9,
    avatar: 'SK'
  }
];

const today = new Date();
const dateISO = (add = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + add);
  return d.toISOString().slice(0, 10);
};

export const schedules = [
  { id: 'S001', doctorId: 'D001', date: dateISO(0), day: 'Today', start: '09:00', end: '13:00', slotType: '15 min', available: true },
  { id: 'S002', doctorId: 'D001', date: dateISO(1), day: 'Tomorrow', start: '09:00', end: '13:00', slotType: '15 min', available: true },
  { id: 'S003', doctorId: 'D001', date: dateISO(2), day: 'In 2 days', start: '10:00', end: '14:00', slotType: '15 min', available: true },
  { id: 'S004', doctorId: 'D002', date: dateISO(1), day: 'Tomorrow', start: '10:00', end: '14:00', slotType: '20 min', available: true },
  { id: 'S005', doctorId: 'D002', date: dateISO(3), day: 'In 3 days', start: '09:30', end: '13:30', slotType: '20 min', available: true },
  { id: 'S006', doctorId: 'D003', date: dateISO(2), day: 'In 2 days', start: '10:00', end: '14:00', slotType: '20 min', available: true },
  { id: 'S007', doctorId: 'D004', date: dateISO(3), day: 'In 3 days', start: '11:00', end: '15:00', slotType: '30 min', available: true }
];

export const initialUsers = [
  {
    id: 'U001',
    username: 'arif',
    name: 'Demo Patient One',
    email: 'patient.one@example.test',
    phone: '00000000000',
    role: 'patient',
    userCategory: 'Student',
    status: 'Active',
    studentId: 'DEMO-STU-001',
    department: 'ICT (Information & Communication Engineering)',
    dob: '2000-01-01',
    gender: 'Male',
    bloodGroup: 'B+',
    emergencyContact: '00000000000 (Father)',
    address: 'Demo Address',
    createdAt: '2026-08-20'
  },
  {
    id: 'U002',
    username: 'karima',
    name: 'Demo Patient Two',
    email: 'patient.two@example.test',
    phone: '00000000000',
    role: 'patient',
    userCategory: 'Student',
    status: 'Active',
    studentId: 'DEMO-STU-002',
    department: 'ICT',
    dob: '2000-02-02',
    gender: 'Female',
    bloodGroup: 'O+',
    emergencyContact: '00000000000 (Mother)',
    address: 'Demo Address',
    createdAt: '2026-08-21'
  },
  {
    id: 'U005',
    username: 'faculty.tariq',
    name: 'Demo Faculty One',
    email: 'faculty.one@example.test',
    phone: '00000000000',
    role: 'patient',
    userCategory: 'Faculty',
    status: 'Active',
    studentId: 'DEMO-FAC-001',
    department: 'Computer Science and Engineering',
    dob: '1980-01-01',
    gender: 'Male',
    bloodGroup: 'A+',
    emergencyContact: '00000000000 (Spouse)',
    address: 'Demo Address',
    createdAt: '2026-07-01'
  },
  {
    id: 'U007',
    username: 'dr.azizunnahar',
    name: 'Dr. Demo One',
    email: 'doctor.one@example.test',
    phone: '00000000000',
    role: 'doctor',
    userCategory: 'Doctor',
    designation: 'Medical Officer (Duty: 15:00 - 22:00)',
    dutyShift: '15:00 - 22:00',
    status: 'Active',
    doctorId: 'D005',
    createdAt: '2026-07-12'
  },
  {
    id: 'U008',
    username: 'dr.sheela',
    name: 'Dr. Demo Two',
    email: 'doctor.two@example.test',
    phone: '00000000000',
    role: 'doctor',
    userCategory: 'Doctor',
    designation: 'Medical Officer (Duty: 08:00 - 15:00)',
    dutyShift: '08:00 - 15:00',
    status: 'Active',
    doctorId: 'D006',
    createdAt: '2026-07-12'
  },
  {
    id: 'U003',
    username: 'dr.ayesha',
    name: 'Dr. Demo Three',
    email: 'doctor.three@example.test',
    phone: '00000000000',
    role: 'doctor',
    userCategory: 'Doctor',
    designation: 'Medical Officer',
    dutyShift: '08:00 - 15:00',
    status: 'Active',
    doctorId: 'D001',
    createdAt: '2026-07-12'
  },
  {
    id: 'U004',
    username: 'admin',
    name: 'System Administrator',
    email: 'admin@example.test',
    phone: '00000000000',
    role: 'admin',
    userCategory: 'Administrator',
    status: 'Active',
    createdAt: '2026-06-01'
  },
  {
    id: 'U009',
    username: 'al.mamun',
    name: 'Demo Staff One',
    email: 'staff.one@example.test',
    phone: '00000000000',
    role: 'staff',
    userCategory: 'Medical Staff',
    designation: 'Medical Assistant (Duty: 08:00 - 15:00)',
    dutyShift: '08:00 - 15:00',
    status: 'Active',
    staffId: 'DEMO-MED-STAFF-001',
    department: 'BUP Health Center',
    createdAt: '2026-06-15'
  },
  {
    id: 'U010',
    username: 'shamima.akter',
    name: 'Demo Staff Two',
    email: 'staff.two@example.test',
    phone: '00000000000',
    role: 'staff',
    userCategory: 'Medical Staff',
    designation: 'Medical Assistant (Duty: 08:00 - 15:00)',
    dutyShift: '08:00 - 15:00',
    status: 'Active',
    staffId: 'DEMO-MED-STAFF-002',
    department: 'BUP Health Center',
    createdAt: '2026-06-15'
  },
  {
    id: 'U011',
    username: 'azizul.akash',
    name: 'Demo Staff Three',
    email: 'staff.three@example.test',
    phone: '00000000000',
    role: 'staff',
    userCategory: 'Medical Staff',
    designation: 'Medical Assistant (Duty: 15:00 - 22:00)',
    dutyShift: '15:00 - 22:00',
    status: 'Active',
    staffId: 'DEMO-MED-STAFF-003',
    department: 'BUP Health Center',
    createdAt: '2026-06-15'
  },
  {
    id: 'U012',
    username: 'moshin.parvez',
    name: 'Demo Staff Four',
    email: 'staff.four@example.test',
    phone: '00000000000',
    role: 'staff',
    userCategory: 'Medical Staff',
    designation: 'Medical Assistant (Duty: 08:00 - 15:00)',
    dutyShift: '08:00 - 15:00',
    status: 'Active',
    staffId: 'DEMO-MED-STAFF-004',
    department: 'BUP Health Center',
    createdAt: '2026-06-15'
  },
  {
    id: 'U006',
    username: 'staff.rafiq',
    name: 'Demo Staff Five',
    email: 'staff.five@example.test',
    phone: '00000000000',
    role: 'staff',
    userCategory: 'Medical Staff',
    designation: 'Senior Medical Assistant & Dispensary Officer',
    dutyShift: '08:00 - 15:00',
    status: 'Active',
    staffId: 'DEMO-MED-STAFF-005',
    department: 'BUP Health Center Dispensary',
    createdAt: '2026-06-15'
  }
];

export const initialAppointments = [
  {
    id: 'A1001',
    patientId: 'U001',
    doctorId: 'D001',
    date: dateISO(1),
    time: '09:30',
    room: 'Room 201',
    reason: 'Fever and severe headache since yesterday',
    status: 'Confirmed',
    createdAt: '2026-09-24T10:30:00'
  },
  {
    id: 'A1002',
    patientId: 'U001',
    doctorId: 'D002',
    date: dateISO(-10),
    time: '11:20',
    room: 'Room 203',
    reason: 'Routine checkup and blood pressure monitoring',
    status: 'Completed',
    createdAt: '2026-09-10T09:00:00'
  },
  {
    id: 'A1003',
    patientId: 'U002',
    doctorId: 'D004',
    date: dateISO(3),
    time: '12:00',
    room: 'Room 105',
    reason: 'Exam stress and academic counseling consultation',
    status: 'Confirmed',
    createdAt: '2026-09-24T12:00:00'
  },
  {
    id: 'A1004',
    patientId: 'U005',
    doctorId: 'D001',
    date: dateISO(-4),
    time: '10:15',
    room: 'Room 201',
    reason: 'Seasonal allergy and throat irritation',
    status: 'Completed',
    createdAt: '2026-10-02T09:00:00'
  }
];

export const initialConsultations = [
  {
    id: 'C001',
    appointmentId: 'A1002',
    patientId: 'U001',
    doctorId: 'D002',
    date: dateISO(-10),
    notes: 'Patient presented for BP monitoring. BP 120/80 mmHg. Good recovery from prior flu. Advice given for balanced diet, hydration, and 7+ hours sleep.',
    diagnosisId: 'DX001',
    followUpRequired: true
  },
  {
    id: 'C002',
    appointmentId: 'A1004',
    patientId: 'U005',
    doctorId: 'D001',
    date: dateISO(-4),
    notes: 'Mild pharyngitis and allergic rhinitis. Lungs clear, throat erythematous without exudate. Advised warm water gargling and anti-allergy medication.',
    diagnosisId: 'DX002',
    followUpRequired: false
  }
];

export const initialDiagnoses = [
  {
    id: 'DX001',
    consultationId: 'C001',
    icdCode: 'R51',
    name: 'Tension-type Headache',
    description: 'Mild headache associated with academic fatigue. No neurological deficit.',
    date: dateISO(-10)
  },
  {
    id: 'DX002',
    consultationId: 'C002',
    icdCode: 'J02.9',
    name: 'Acute Pharyngitis',
    description: 'Inflammation of pharynx due to seasonal allergens and mild viral infection.',
    date: dateISO(-4)
  }
];

export const initialPrescriptions = [
  {
    id: 'P001',
    consultationId: 'C001',
    patientId: 'U001',
    doctorId: 'D002',
    dateIssued: dateISO(-10),
    instruction: 'Take medicines strictly after meals. Maintain adequate hydration. Return if headache recurs with fever.',
    followUpDate: dateISO(20),
    medications: [
      { id: 'M001', name: 'Paracetamol 500mg', dosage: '500 mg', frequency: 'Twice daily', duration: '3 days' },
      { id: 'M002', name: 'Vitamin B-Complex', dosage: '1 tablet', frequency: 'Once daily', duration: '14 days' }
    ]
  },
  {
    id: 'P002',
    consultationId: 'C002',
    patientId: 'U005',
    doctorId: 'D001',
    dateIssued: dateISO(-4),
    instruction: 'Gargle with warm saline water twice daily. Avoid cold drinks.',
    followUpDate: '',
    medications: [
      { id: 'M003', name: 'Fexofenadine 120mg', dosage: '120 mg', frequency: 'Once daily at bedtime', duration: '5 days' },
      { id: 'M004', name: 'Strepsils Lozenges', dosage: '1 lozenge', frequency: 'Three times daily', duration: '3 days' }
    ]
  }
];

export const initialNotifications = [
  {
    id: 'N001',
    userId: 'U001',
    message: 'Your appointment with Dr. Demo Three is confirmed for tomorrow at 09:30 (Room 201).',
    type: 'Appointment',
    status: 'Unread',
    createdAt: '2026-09-24T10:35:00'
  },
  {
    id: 'N002',
    userId: 'U001',
    message: 'Your consultation record and digital prescription P001 are available for download.',
    type: 'Medical Record',
    status: 'Read',
    createdAt: '2026-09-23T15:20:00'
  },
  {
    id: 'N003',
    userId: 'U003',
    message: 'New appointment booked by Demo Patient One for tomorrow at 09:30.',
    type: 'Appointment',
    status: 'Unread',
    createdAt: '2026-09-24T10:35:00'
  },
  {
    id: 'N004',
    userId: 'U004',
    message: 'System Health Check: MediConnect services running normally with 4 active doctor profiles.',
    type: 'System',
    status: 'Read',
    createdAt: '2026-09-24T08:00:00'
  },
  {
    id: 'N005',
    userId: 'U006',
    message: 'Medicine Inventory Alert: 2 medicines (Napa Extra, Seclo 20mg) are currently Out of Stock at BUP Dispensary.',
    type: 'Medicine Inventory',
    status: 'Unread',
    createdAt: '2026-10-15T09:00:00'
  }
];

export const initialMedicines = [
  {
    id: 'MED001',
    name: 'Napa 500mg',
    genericName: 'Paracetamol',
    category: 'Analgesic & Antipyretic',
    dosageForm: 'Tablet',
    strength: '500mg',
    stockQuantity: 240,
    reorderLevel: 50,
    unit: 'Tablets',
    expiryDate: '2027-12-31',
    location: 'Rack A-1',
    price: 1.20,
    status: 'In Stock',
    manufacturer: 'Beximco Pharma',
    description: 'Relief of mild to moderate pain and fever.',
    lastUpdated: '2026-10-14'
  },
  {
    id: 'MED002',
    name: 'Paracetamol 500mg',
    genericName: 'Paracetamol',
    category: 'Analgesic & Antipyretic',
    dosageForm: 'Tablet',
    strength: '500mg',
    stockQuantity: 180,
    reorderLevel: 40,
    unit: 'Tablets',
    expiryDate: '2027-10-15',
    location: 'Rack A-1',
    price: 1.00,
    status: 'In Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Standard generic paracetamol for fever and pain relief.',
    lastUpdated: '2026-10-14'
  },
  {
    id: 'MED003',
    name: 'Fast 500mg',
    genericName: 'Paracetamol',
    category: 'Analgesic & Antipyretic',
    dosageForm: 'Tablet',
    strength: '500mg',
    stockQuantity: 120,
    reorderLevel: 30,
    unit: 'Tablets',
    expiryDate: '2027-08-20',
    location: 'Rack A-2',
    price: 1.20,
    status: 'In Stock',
    manufacturer: 'Acme Laboratories',
    description: 'Rapid-acting paracetamol for acute fever.',
    lastUpdated: '2026-10-10'
  },
  {
    id: 'MED004',
    name: 'Napa Extra',
    genericName: 'Paracetamol + Caffeine',
    category: 'Analgesic & Antipyretic',
    dosageForm: 'Tablet',
    strength: '500mg+65mg',
    stockQuantity: 0,
    reorderLevel: 30,
    unit: 'Tablets',
    expiryDate: '2026-11-30',
    location: 'Rack A-1',
    price: 2.50,
    status: 'Out of Stock',
    manufacturer: 'Beximco Pharma',
    description: 'Potentiated analgesic for severe headaches and body aches.',
    lastUpdated: '2026-10-12'
  },
  {
    id: 'MED005',
    name: 'Ace Plus',
    genericName: 'Paracetamol + Caffeine',
    category: 'Analgesic & Antipyretic',
    dosageForm: 'Tablet',
    strength: '500mg+65mg',
    stockQuantity: 95,
    reorderLevel: 25,
    unit: 'Tablets',
    expiryDate: '2027-05-15',
    location: 'Rack A-2',
    price: 2.50,
    status: 'In Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Bio-equivalent alternative for Napa Extra with matching formula.',
    lastUpdated: '2026-10-14'
  },
  {
    id: 'MED006',
    name: 'Fexofenadine 120mg',
    genericName: 'Fexofenadine',
    category: 'Antihistamine',
    dosageForm: 'Tablet',
    strength: '120mg',
    stockQuantity: 15,
    reorderLevel: 25,
    unit: 'Tablets',
    expiryDate: '2027-09-30',
    location: 'Rack B-1',
    price: 9.00,
    status: 'Low Stock',
    manufacturer: 'Incepta Pharmaceuticals',
    description: 'Non-sedating antihistamine for allergic rhinitis and seasonal sneezing.',
    lastUpdated: '2026-10-13'
  },
  {
    id: 'MED007',
    name: 'Alatrol 10mg',
    genericName: 'Cetirizine',
    category: 'Antihistamine',
    dosageForm: 'Tablet',
    strength: '10mg',
    stockQuantity: 140,
    reorderLevel: 30,
    unit: 'Tablets',
    expiryDate: '2027-11-20',
    location: 'Rack B-2',
    price: 3.50,
    status: 'In Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Fast allergy relief and antihistamine alternative.',
    lastUpdated: '2026-10-11'
  },
  {
    id: 'MED008',
    name: 'Vitamin B-Complex',
    genericName: 'Vitamin B-Complex',
    category: 'Vitamins & Minerals',
    dosageForm: 'Tablet',
    strength: 'Standard',
    stockQuantity: 85,
    reorderLevel: 20,
    unit: 'Tablets',
    expiryDate: '2028-01-10',
    location: 'Rack C-1',
    price: 2.00,
    status: 'In Stock',
    manufacturer: 'Eskayef Pharmaceuticals',
    description: 'Nutritional supplement for fatigue, neuralgia, and convalescence.',
    lastUpdated: '2026-10-08'
  },
  {
    id: 'MED009',
    name: 'Strepsils Lozenges',
    genericName: 'Amylmetacresol + Dichlorobenzyl Alcohol',
    category: 'ENT & Throat',
    dosageForm: 'Lozenge',
    strength: 'Standard',
    stockQuantity: 60,
    reorderLevel: 20,
    unit: 'Lozenges',
    expiryDate: '2027-04-15',
    location: 'Rack C-3',
    price: 5.00,
    status: 'In Stock',
    manufacturer: 'Reckitt Benckiser',
    description: 'Antiseptic throat lozenge for soothing sore throats and pharyngitis.',
    lastUpdated: '2026-10-09'
  },
  {
    id: 'MED010',
    name: 'Seclo 20mg',
    genericName: 'Omeprazole',
    category: 'Gastrointestinal',
    dosageForm: 'Capsule',
    strength: '20mg',
    stockQuantity: 0,
    reorderLevel: 30,
    unit: 'Capsules',
    expiryDate: '2027-03-31',
    location: 'Rack D-1',
    price: 5.00,
    status: 'Out of Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Proton pump inhibitor for gastric acidity, GERD, and peptic ulcer.',
    lastUpdated: '2026-10-13'
  },
  {
    id: 'MED011',
    name: 'Losectil 20mg',
    genericName: 'Omeprazole',
    category: 'Gastrointestinal',
    dosageForm: 'Capsule',
    strength: '20mg',
    stockQuantity: 110,
    reorderLevel: 30,
    unit: 'Capsules',
    expiryDate: '2027-07-25',
    location: 'Rack D-1',
    price: 5.00,
    status: 'In Stock',
    manufacturer: 'Eskayef Pharmaceuticals',
    description: 'Direct bio-equivalent alternative for Seclo 20mg (same active Omeprazole).',
    lastUpdated: '2026-10-14'
  },
  {
    id: 'MED012',
    name: 'Moxacil 500mg',
    genericName: 'Amoxicillin',
    category: 'Antibiotic',
    dosageForm: 'Capsule',
    strength: '500mg',
    stockQuantity: 45,
    reorderLevel: 20,
    unit: 'Capsules',
    expiryDate: '2027-02-18',
    location: 'Rack E-2',
    price: 7.50,
    status: 'In Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Broad-spectrum antibiotic for bacterial respiratory and ear/throat infections.',
    lastUpdated: '2026-10-10'
  },
  {
    id: 'MED013',
    name: 'Oral Rehydration Salts (ORS)',
    genericName: 'Oral Electrolytes + Dextrose',
    category: 'Oral Electrolyte',
    dosageForm: 'Sachet',
    strength: 'Standard Sachet',
    stockQuantity: 200,
    reorderLevel: 50,
    unit: 'Sachets',
    expiryDate: '2028-05-30',
    location: 'Rack F-1',
    price: 6.00,
    status: 'In Stock',
    manufacturer: 'SMC Enterprise',
    description: 'Emergency rehydration for acute gastroenteritis, heat fatigue, and dehydration.',
    lastUpdated: '2026-10-14'
  },
  {
    id: 'MED014',
    name: 'Flamyd 400mg',
    genericName: 'Metronidazole',
    category: 'Antiprotozoal & Antibacterial',
    dosageForm: 'Tablet',
    strength: '400mg',
    stockQuantity: 0,
    reorderLevel: 25,
    unit: 'Tablets',
    expiryDate: '2026-12-10',
    location: 'Rack E-3',
    price: 2.20,
    status: 'Out of Stock',
    manufacturer: 'Sanofi Bangladesh',
    description: 'Treatment for amoebiasis, giardiasis, and dental infections.',
    lastUpdated: '2026-10-11'
  },
  {
    id: 'MED015',
    name: 'Amodis 400mg',
    genericName: 'Metronidazole',
    category: 'Antiprotozoal & Antibacterial',
    dosageForm: 'Tablet',
    strength: '400mg',
    stockQuantity: 75,
    reorderLevel: 25,
    unit: 'Tablets',
    expiryDate: '2027-08-14',
    location: 'Rack E-3',
    price: 2.20,
    status: 'In Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Direct alternative for Flamyd 400mg with identical composition.',
    lastUpdated: '2026-10-14'
  },
  {
    id: 'MED016',
    name: 'Azithrocin 500mg',
    genericName: 'Azithromycin',
    category: 'Antibiotic',
    dosageForm: 'Tablet',
    strength: '500mg',
    stockQuantity: 30,
    reorderLevel: 15,
    unit: 'Tablets',
    expiryDate: '2027-06-30',
    location: 'Rack E-1',
    price: 35.00,
    status: 'In Stock',
    manufacturer: 'Incepta Pharmaceuticals',
    description: 'Macrolide antibiotic for upper and lower respiratory tract infections.',
    lastUpdated: '2026-10-12'
  },
  {
    id: 'MED017',
    name: 'Antacid Plus',
    genericName: 'Magaldrate + Simethicone',
    category: 'Gastrointestinal',
    dosageForm: 'Suspension',
    strength: '200ml Bottle',
    stockQuantity: 28,
    reorderLevel: 15,
    unit: 'Bottles',
    expiryDate: '2027-04-20',
    location: 'Rack D-3',
    price: 85.00,
    status: 'In Stock',
    manufacturer: 'Square Pharmaceuticals',
    description: 'Fast acting antacid and antiflatulent liquid.',
    lastUpdated: '2026-10-13'
  }
];

export const initialStockLogs = [
  {
    id: 'LOG001',
    medicineId: 'MED001',
    medicineName: 'Napa 500mg',
    action: 'Restocked',
    changeAmount: 100,
    previousStock: 140,
    newStock: 240,
    reason: 'Monthly central store replenishment',
    performedBy: 'Demo Staff Five (Medical Staff)',
    timestamp: '2026-10-14T10:15:00'
  },
  {
    id: 'LOG002',
    medicineId: 'MED004',
    medicineName: 'Napa Extra',
    action: 'Dispensed Out',
    changeAmount: -15,
    previousStock: 15,
    newStock: 0,
    reason: 'Dispensed for multiple acute student fever cases; requisition submitted',
    performedBy: 'Demo Staff Five (Medical Staff)',
    timestamp: '2026-10-12T14:30:00'
  },
  {
    id: 'LOG003',
    medicineId: 'MED010',
    medicineName: 'Seclo 20mg',
    action: 'Dispensed Out',
    changeAmount: -20,
    previousStock: 20,
    newStock: 0,
    reason: 'Stock depleted; Losectil 20mg active as available alternative',
    performedBy: 'Demo Staff Five (Medical Staff)',
    timestamp: '2026-10-13T11:00:00'
  }
];

export const slotsForSchedule = (schedule) => {
  if (!schedule || !schedule.start || !schedule.end) return [];
  const [sh, sm] = schedule.start.split(':').map(Number);
  const [eh, em] = schedule.end.split(':').map(Number);
  const step = parseInt(schedule.slotType, 10) || 15;
  const out = [];
  let m = sh * 60 + sm;
  const end = eh * 60 + em;
  while (m < end) {
    const h = String(Math.floor(m / 60)).padStart(2, '0');
    const mm = String(m % 60).padStart(2, '0');
    out.push(`${h}:${mm}`);
    m += step;
  }
  return out;
};
