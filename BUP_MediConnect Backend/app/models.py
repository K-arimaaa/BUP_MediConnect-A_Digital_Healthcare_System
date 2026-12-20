from datetime import datetime, date
import bcrypt
from . import db

def format_date(val):
    if val is None:
        return ''
    if isinstance(val, (datetime, date)):
        return val.isoformat()
    return str(val)

class Department(db.Model):
    __tablename__ = 'departments'
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    name = db.Column(db.String(120), nullable=False)
    faculty = db.Column(db.String(120), nullable=False, default='BUP Health Center')
    room_range = db.Column(db.String(80))
    contact_email = db.Column(db.String(160))
    contact_phone = db.Column(db.String(40))
    head = db.Column(db.String(120))
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'faculty': self.faculty,
            'roomRange': self.room_range,
            'contactEmail': self.contact_email,
            'contactPhone': self.contact_phone,
            'head': self.head
        }

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.String(36), primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    phone = db.Column(db.String(40))
    role = db.Column(db.String(20), nullable=False, default='patient', index=True)  # patient, doctor, staff, admin
    user_category = db.Column(db.String(40), default='Student')                    # Student, Faculty, Staff, Doctor, Administrator
    status = db.Column(db.String(20), nullable=False, default='Active')           # Active, Suspended, Pending
    password_hash = db.Column(db.String(255), nullable=False)
    username = db.Column(db.String(80))
    student_id = db.Column(db.String(80))
    staff_id = db.Column(db.String(80))
    department = db.Column(db.String(120))
    dob = db.Column(db.String(20))
    gender = db.Column(db.String(30))
    blood_group = db.Column(db.String(10))
    emergency_contact = db.Column(db.String(160))
    address = db.Column(db.String(255))
    avatar = db.Column(db.String(10))
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    def check_password(self, password):
        if not password or not self.password_hash:
            return False
        try:
            return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))
        except Exception:
            return False

    def set_password(self, password):
        raw = password.encode('utf-8')
        salt = bcrypt.gensalt()
        self.password_hash = bcrypt.hashpw(raw, salt).decode('utf-8')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone or '',
            'role': self.role,
            'userCategory': self.user_category or ('Student' if self.role == 'patient' else self.role.capitalize()),
            'status': self.status,
            'username': self.username or (self.email.split('@')[0] if self.email else ''),
            'studentId': self.student_id or '',
            'staffId': self.staff_id or '',
            'department': self.department or '',
            'dob': self.dob or '',
            'gender': self.gender or '',
            'bloodGroup': self.blood_group or '',
            'emergencyContact': self.emergency_contact or '',
            'address': self.address or '',
            'avatar': self.avatar or (self.name[:2].upper() if self.name else 'BU'),
            'createdAt': format_date(self.created_at)
        }

class Doctor(db.Model):
    __tablename__ = 'doctors'
    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False)
    phone = db.Column(db.String(40))
    specialization = db.Column(db.String(120), nullable=False, index=True)
    designation = db.Column(db.String(120))
    room = db.Column(db.String(80))
    department_id = db.Column(db.Integer, db.ForeignKey('departments.id', ondelete='SET NULL'), nullable=True)
    bio = db.Column(db.Text)
    status = db.Column(db.String(20), default='Available')
    experience = db.Column(db.String(50))
    rating = db.Column(db.Float, default=4.8)
    avatar = db.Column(db.String(10))
    duty_shift = db.Column(db.String(40), default='08:00 - 15:00')
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    department_rel = db.relationship('Department', foreign_keys=[department_id])

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone or '',
            'specialization': self.specialization,
            'designation': self.designation or 'Medical Officer',
            'room': self.room or 'BUP Health Center',
            'departmentId': self.department_id or 1,
            'departmentName': self.department_rel.name if self.department_rel else 'General Medicine',
            'bio': self.bio or '',
            'status': self.status,
            'experience': self.experience or '5+ years',
            'rating': float(self.rating or 4.8),
            'avatar': self.avatar or (self.name[:2].upper() if self.name else 'DR'),
            'dutyShift': self.duty_shift or '08:00 - 15:00'
        }

class MedicalStaff(db.Model):
    __tablename__ = 'medical_staff'
    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(160), unique=True, nullable=False)
    phone = db.Column(db.String(40))
    role_title = db.Column(db.String(120), default='Medical Assistant')
    designation = db.Column(db.String(120))
    department = db.Column(db.String(120), default='BUP Health Center Dispensary')
    staff_id = db.Column(db.String(80))
    duty_shift = db.Column(db.String(40), default='08:00 - 15:00')
    status = db.Column(db.String(20), default='Active')
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'name': self.name,
            'email': self.email,
            'phone': self.phone or '',
            'roleTitle': self.role_title,
            'designation': self.designation or 'Paramedic / Medical Assistant',
            'department': self.department,
            'staffId': self.staff_id or '',
            'dutyShift': self.duty_shift or '08:00 - 15:00',
            'status': self.status
        }

class Schedule(db.Model):
    __tablename__ = 'schedules'
    id = db.Column(db.String(36), primary_key=True)
    doctor_id = db.Column(db.String(36), db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False, index=True)
    date = db.Column(db.Date, nullable=False, index=True)
    day = db.Column(db.String(20))
    start_time = db.Column(db.String(5), nullable=False)
    end_time = db.Column(db.String(5), nullable=False)
    slot_type = db.Column(db.Integer, nullable=False, default=15)
    available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('doctor_id', 'date', 'start_time', 'end_time', name='uq_doctor_schedule_range'),
    )

    def to_dict(self):
        return {
            'id': self.id,
            'doctorId': self.doctor_id,
            'date': format_date(self.date),
            'day': self.day or '',
            'start': self.start_time,
            'end': self.end_time,
            'slotType': f'{self.slot_type} min',
            'available': self.available
        }

class AppointmentSlot(db.Model):
    __tablename__ = 'appointment_slots'
    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    doctor_id = db.Column(db.String(36), db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    date = db.Column(db.Date, nullable=False)
    time = db.Column(db.String(5), nullable=False)
    appointment_id = db.Column(db.String(36), nullable=True)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint('doctor_id', 'date', 'time', name='uq_appointment_slot'),
    )

class Appointment(db.Model):
    __tablename__ = 'appointments'
    id = db.Column(db.String(36), primary_key=True)
    patient_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    doctor_id = db.Column(db.String(36), db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False, index=True)
    date = db.Column(db.Date, nullable=False, index=True)
    time = db.Column(db.String(5), nullable=False)
    room = db.Column(db.String(80))
    reason = db.Column(db.String(255))
    status = db.Column(db.String(20), nullable=False, default='Confirmed', index=True)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    patient = db.relationship('User', foreign_keys=[patient_id])
    doctor = db.relationship('Doctor', foreign_keys=[doctor_id])

    def to_dict(self):
        return {
            'id': self.id,
            'patientId': self.patient_id,
            'patientName': self.patient.name if self.patient else 'Unknown Patient',
            'patientStudentId': self.patient.student_id if self.patient else '',
            'patientCategory': self.patient.user_category if self.patient else 'Student',
            'doctorId': self.doctor_id,
            'doctorName': self.doctor.name if self.doctor else 'Unknown Doctor',
            'doctorSpecialization': self.doctor.specialization if self.doctor else '',
            'date': format_date(self.date),
            'time': self.time,
            'room': self.room or (self.doctor.room if self.doctor else 'Room 201'),
            'reason': self.reason or '',
            'status': self.status,
            'createdAt': format_date(self.created_at)
        }

class Consultation(db.Model):
    __tablename__ = 'consultations'
    id = db.Column(db.String(36), primary_key=True)
    appointment_id = db.Column(db.String(36), db.ForeignKey('appointments.id', ondelete='CASCADE'), unique=True, nullable=False)
    patient_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    doctor_id = db.Column(db.String(36), db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    date = db.Column(db.Date, nullable=False)
    notes = db.Column(db.Text, nullable=False)
    follow_up_required = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    diagnoses = db.relationship('Diagnosis', backref='consultation', cascade='all, delete-orphan')
    prescriptions = db.relationship('Prescription', backref='consultation', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'appointmentId': self.appointment_id,
            'patientId': self.patient_id,
            'doctorId': self.doctor_id,
            'date': format_date(self.date),
            'notes': self.notes,
            'followUpRequired': self.follow_up_required,
            'diagnoses': [d.to_dict() for d in self.diagnoses],
            'prescriptions': [p.to_dict() for p in self.prescriptions]
        }

class Diagnosis(db.Model):
    __tablename__ = 'diagnoses'
    id = db.Column(db.String(36), primary_key=True)
    consultation_id = db.Column(db.String(36), db.ForeignKey('consultations.id', ondelete='CASCADE'), nullable=False)
    icd_code = db.Column(db.String(30))
    name = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text)
    date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'consultationId': self.consultation_id,
            'icdCode': self.icd_code or '',
            'name': self.name,
            'description': self.description or '',
            'date': format_date(self.date)
        }

class Medicine(db.Model):
    __tablename__ = 'medicines'
    id = db.Column(db.String(36), primary_key=True)
    name = db.Column(db.String(160), nullable=False, index=True)
    generic_name = db.Column(db.String(160), nullable=False, index=True)
    category = db.Column(db.String(120), nullable=False, index=True)
    dosage_form = db.Column(db.String(50), nullable=False)
    strength = db.Column(db.String(60), nullable=False)
    stock_quantity = db.Column(db.Integer, nullable=False, default=0)
    reorder_level = db.Column(db.Integer, nullable=False, default=30)
    unit = db.Column(db.String(40), default='Tablets')
    expiry_date = db.Column(db.Date)
    location = db.Column(db.String(80))
    price = db.Column(db.Numeric(10, 2), default=0.00)
    status = db.Column(db.String(20), default='In Stock', index=True)  # In Stock, Low Stock, Out of Stock
    manufacturer = db.Column(db.String(120))
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)
    updated_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    def calculate_status(self):
        if self.stock_quantity == 0:
            return 'Out of Stock'
        elif self.stock_quantity <= self.reorder_level:
            return 'Low Stock'
        return 'In Stock'

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'genericName': self.generic_name,
            'category': self.category,
            'dosageForm': self.dosage_form,
            'strength': self.strength,
            'stockQuantity': int(self.stock_quantity),
            'reorderLevel': int(self.reorder_level),
            'unit': self.unit or 'Tablets',
            'expiryDate': format_date(self.expiry_date),
            'location': self.location or 'Dispensary Shelf',
            'price': float(self.price or 0.0),
            'status': self.calculate_status(),
            'manufacturer': self.manufacturer or 'BUP Health Dispensary',
            'updatedAt': format_date(self.updated_at)
        }

class Prescription(db.Model):
    __tablename__ = 'prescriptions'
    id = db.Column(db.String(36), primary_key=True)
    consultation_id = db.Column(db.String(36), db.ForeignKey('consultations.id', ondelete='SET NULL'), nullable=True)
    patient_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    doctor_id = db.Column(db.String(36), db.ForeignKey('doctors.id', ondelete='CASCADE'), nullable=False)
    date_issued = db.Column(db.Date, nullable=False)
    instruction = db.Column(db.Text)
    follow_up_date = db.Column(db.Date)
    dispensed = db.Column(db.Boolean, default=False)
    dispensed_at = db.Column(db.DateTime(timezone=True))
    dispensed_by = db.Column(db.String(120))
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    medications = db.relationship('PrescriptionMedication', backref='prescription', cascade='all, delete-orphan')
    patient = db.relationship('User', foreign_keys=[patient_id])
    doctor = db.relationship('Doctor', foreign_keys=[doctor_id])

    def to_dict(self):
        return {
            'id': self.id,
            'consultationId': self.consultation_id or '',
            'patientId': self.patient_id,
            'patientName': self.patient.name if self.patient else 'Patient',
            'patientCategory': self.patient.user_category if self.patient else 'Student',
            'doctorId': self.doctor_id,
            'doctorName': self.doctor.name if self.doctor else 'Doctor',
            'dateIssued': format_date(self.date_issued),
            'instruction': self.instruction or '',
            'followUpDate': format_date(self.follow_up_date),
            'dispensed': bool(self.dispensed),
            'dispensedAt': format_date(self.dispensed_at),
            'dispensedBy': self.dispensed_by or '',
            'medications': [m.to_dict() for m in self.medications]
        }

class PrescriptionMedication(db.Model):
    __tablename__ = 'prescription_medications'
    id = db.Column(db.String(36), primary_key=True)
    prescription_id = db.Column(db.String(36), db.ForeignKey('prescriptions.id', ondelete='CASCADE'), nullable=False)
    medicine_id = db.Column(db.String(36), db.ForeignKey('medicines.id', ondelete='SET NULL'), nullable=True)
    name = db.Column(db.String(160), nullable=False)
    dosage = db.Column(db.String(80))
    frequency = db.Column(db.String(80))
    duration = db.Column(db.String(80))
    suggested_alternative = db.Column(db.String(160))
    alternative_reason = db.Column(db.Text)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    medicine = db.relationship('Medicine', foreign_keys=[medicine_id])

    def to_dict(self):
        med_status = self.medicine.calculate_status() if self.medicine else 'Unknown'
        stock_qty = self.medicine.stock_quantity if self.medicine else 0
        return {
            'id': self.id,
            'medicineId': self.medicine_id or '',
            'name': self.name,
            'dosage': self.dosage or '',
            'frequency': self.frequency or '',
            'duration': self.duration or '',
            'suggestedAlternative': self.suggested_alternative or '',
            'alternativeReason': self.alternative_reason or '',
            'stockStatus': med_status,
            'stockQuantity': int(stock_qty)
        }

class StockLog(db.Model):
    __tablename__ = 'stock_logs'
    id = db.Column(db.String(36), primary_key=True)
    medicine_id = db.Column(db.String(36), db.ForeignKey('medicines.id', ondelete='CASCADE'), nullable=False, index=True)
    change_amount = db.Column(db.Integer, nullable=False)
    previous_stock = db.Column(db.Integer, nullable=False)
    new_stock = db.Column(db.Integer, nullable=False)
    change_type = db.Column(db.String(40), nullable=False)  # Restocked, Dispensed Out, Damaged, Audit Correction
    reason = db.Column(db.Text)
    performed_by = db.Column(db.String(120), nullable=False)
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    medicine = db.relationship('Medicine', foreign_keys=[medicine_id])

    def to_dict(self):
        return {
            'id': self.id,
            'medicineId': self.medicine_id,
            'medicineName': self.medicine.name if self.medicine else 'Medicine',
            'changeAmount': self.change_amount,
            'previousStock': self.previous_stock,
            'newStock': self.new_stock,
            'changeType': self.change_type,
            'reason': self.reason or '',
            'performedBy': self.performed_by,
            'timestamp': format_date(self.created_at)
        }

class Notification(db.Model):
    __tablename__ = 'notifications'
    id = db.Column(db.String(36), primary_key=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, index=True)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), default='System')
    status = db.Column(db.String(20), default='Unread')  # Unread, Read
    created_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'message': self.message,
            'type': self.type,
            'status': self.status,
            'createdAt': format_date(self.created_at)
        }

class SystemInfo(db.Model):
    __tablename__ = 'system_info'
    key = db.Column(db.String(80), primary_key=True)
    value = db.Column(db.Text, nullable=False)
    updated_at = db.Column(db.DateTime(timezone=True), default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'key': self.key,
            'value': self.value,
            'updatedAt': format_date(self.updated_at)
        }
