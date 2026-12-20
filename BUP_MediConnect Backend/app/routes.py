from datetime import datetime, date
from uuid import uuid4
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from sqlalchemy import or_, and_, func
from . import db
from .models import (
    User, Doctor, MedicalStaff, Department, Schedule, AppointmentSlot,
    Appointment, Consultation, Diagnosis, Medicine, Prescription,
    PrescriptionMedication, StockLog, Notification, SystemInfo
)

api = Blueprint('api', __name__)

def parse_date(val):
    if not val:
        return None
    if isinstance(val, (date, datetime)):
        return val.date() if isinstance(val, datetime) else val
    try:
        return date.fromisoformat(str(val).split('T')[0])
    except Exception:
        return None

def uid(prefix):
    return f"{prefix}{uuid4().hex[:10]}"

def current_user():
    ident = get_jwt_identity()
    if not ident:
        return None
    return User.query.get(ident)

def require_roles(*roles):
    u = current_user()
    if not u:
        return None, (jsonify({'message': 'Authentication required.'}), 401)
    if u.status != 'Active':
        return None, (jsonify({'message': 'Account is suspended or inactive.'}), 403)
    if u.role not in roles:
        return None, (jsonify({'message': f'Forbidden: Requires one of {roles}'}), 403)
    return u, None

def notify(user_id, message, typ='System'):
    try:
        n = Notification(
            id=uid('N'),
            user_id=user_id,
            message=message,
            type=typ,
            status='Unread',
            created_at=datetime.utcnow()
        )
        db.session.add(n)
    except Exception as e:
        print(f"Notification error: {e}")

# ==============================================================================
# 1. AUTHENTICATION & PROFILE
# ==============================================================================

@api.post('/auth/login')
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    password = (data.get('password') or '').strip()
    role = data.get('role')

    if not email or not password:
        return jsonify({'message': 'Email and password are required.'}), 400

    u = User.query.filter(func.lower(User.email) == email).first()

    if not u or not u.check_password(password):
        return jsonify({'message': 'Invalid email or password.'}), 401

    if u.status != 'Active':
        return jsonify({'message': 'Your account is suspended. Contact BUP administration.'}), 403

    # If role was specified in form, allow auto-routing if email matches user
    if role and u.role != role:
        # We can either reject or inform role
        pass

    token = create_access_token(identity=u.id)
    return jsonify({
        'ok': True,
        'token': token,
        'user': u.to_dict()
    })

@api.post('/auth/register')
def register():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    name = (data.get('name') or '').strip()

    if not name or not email:
        return jsonify({'message': 'Name and institutional email are required.'}), 400

    existing = User.query.filter(func.lower(User.email) == email).first()
    if existing:
        return jsonify({'message': 'An account with this institutional email already exists.'}), 409

    password = (data.get('password') or 'demo123').strip()
    user_id = uid('U')
    user_cat = data.get('userCategory') or 'Student'

    user = User(
        id=user_id,
        name=name,
        email=email,
        phone=data.get('phone', ''),
        role='patient',
        user_category=user_cat,
        status='Active',
        username=email.split('@')[0],
        student_id=data.get('studentId', ''),
        department=data.get('department', 'ICT'),
        dob=data.get('dob', ''),
        gender=data.get('gender', 'Male'),
        blood_group=data.get('bloodGroup', 'B+'),
        emergency_contact=data.get('emergencyContact', ''),
        address=data.get('address', '')
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    notify(
        user_id,
        f"Welcome to BUP MediConnect, {name}! Your portal account is active.",
        'System'
    )
    db.session.commit()

    token = create_access_token(identity=user_id)
    return jsonify({
        'ok': True,
        'token': token,
        'user': user.to_dict()
    }), 201

@api.get('/auth/profile')
@api.get('/me')
@jwt_required()
def get_profile():
    u = current_user()
    if not u:
        return jsonify({'message': 'User not found.'}), 404
    return jsonify(u.to_dict())

@api.put('/auth/profile')
@api.patch('/me')
@jwt_required()
def update_profile():
    u = current_user()
    if not u:
        return jsonify({'message': 'User not found.'}), 404

    data = request.get_json() or {}
    fields = ['name', 'phone', 'department', 'dob', 'gender', 'bloodGroup', 'emergencyContact', 'address']
    
    for f in fields:
        snake = 'blood_group' if f == 'bloodGroup' else ('emergency_contact' if f == 'emergencyContact' else f)
        if f in data:
            setattr(u, snake, data[f])

    if 'password' in data and data['password']:
        u.set_password(data['password'])

    db.session.commit()
    return jsonify({'ok': True, 'user': u.to_dict()})

# ==============================================================================
# 2. USER MANAGEMENT (Admin & Clinical Staff)
# ==============================================================================

@api.get('/users')
@jwt_required()
def get_users():
    u, err = require_roles('admin', 'staff', 'doctor')
    if err:
        return err

    role = request.args.get('role')
    category = request.args.get('category')
    search = request.args.get('search', '').strip().lower()

    query = User.query

    if role and role != 'all':
        query = query.filter_by(role=role)
    if category and category != 'all':
        query = query.filter_by(user_category=category)
    if search:
        query = query.filter(
            or_(
                func.lower(User.name).contains(search),
                func.lower(User.email).contains(search),
                func.lower(User.student_id).contains(search),
                func.lower(User.department).contains(search)
            )
        )

    users_list = query.order_by(User.created_at.desc()).all()
    return jsonify([user.to_dict() for user in users_list])

@api.post('/users')
@jwt_required()
def create_user():
    u, err = require_roles('admin')
    if err:
        return err

    data = request.get_json() or {}
    email = (data.get('email') or '').strip().lower()
    if not email or not data.get('name'):
        return jsonify({'message': 'Name and email are required.'}), 400

    if User.query.filter(func.lower(User.email) == email).first():
        return jsonify({'message': 'Email is already registered.'}), 409

    new_user = User(
        id=uid('U'),
        name=data['name'],
        email=email,
        phone=data.get('phone', ''),
        role=data.get('role', 'patient'),
        user_category=data.get('userCategory', 'Student'),
        status=data.get('status', 'Active'),
        student_id=data.get('studentId', ''),
        staff_id=data.get('staffId', ''),
        department=data.get('department', ''),
        dob=data.get('dob', ''),
        gender=data.get('gender', 'Male'),
        blood_group=data.get('bloodGroup', 'B+'),
        emergency_contact=data.get('emergencyContact', ''),
        address=data.get('address', '')
    )
    new_user.set_password(data.get('password') or 'demo123')
    db.session.add(new_user)
    db.session.commit()

    return jsonify({'ok': True, 'user': new_user.to_dict()}), 201

@api.patch('/users/<user_id>/status')
@jwt_required()
def update_user_status(user_id):
    u, err = require_roles('admin')
    if err:
        return err

    target = User.query.get(user_id)
    if not target:
        return jsonify({'message': 'User not found.'}), 404

    data = request.get_json() or {}
    new_status = data.get('status', 'Active')
    target.status = new_status
    db.session.commit()

    return jsonify({'ok': True, 'user': target.to_dict()})

# ==============================================================================
# 3. DOCTORS, MEDICAL STAFF & DEPARTMENTS
# ==============================================================================

@api.get('/departments')
def get_departments():
    depts = Department.query.order_by(Department.id).all()
    return jsonify([d.to_dict() for d in depts])

@api.get('/doctors')
def get_doctors():
    search = request.args.get('search', '').strip().lower()
    dept_id = request.args.get('departmentId')
    status = request.args.get('status')

    query = Doctor.query

    if dept_id:
        query = query.filter_by(department_id=int(dept_id))
    if status:
        query = query.filter_by(status=status)
    if search:
        query = query.filter(
            or_(
                func.lower(Doctor.name).contains(search),
                func.lower(Doctor.specialization).contains(search)
            )
        )

    docs = query.order_by(Doctor.name).all()
    return jsonify([d.to_dict() for d in docs])

@api.get('/doctors/<doc_id>')
def get_doctor(doc_id):
    d = Doctor.query.get(doc_id)
    if not d:
        return jsonify({'message': 'Doctor not found.'}), 404
    return jsonify(d.to_dict())

@api.post('/doctors')
@jwt_required()
def create_doctor():
    u, err = require_roles('admin')
    if err:
        return err

    data = request.get_json() or {}
    doc_id = uid('D')
    d = Doctor(
        id=doc_id,
        name=data.get('name'),
        email=data.get('email'),
        phone=data.get('phone', ''),
        specialization=data.get('specialization', 'General Medicine'),
        designation=data.get('designation', 'Medical Officer'),
        room=data.get('room', 'Room 201'),
        department_id=data.get('departmentId', 1),
        bio=data.get('bio', ''),
        status='Available',
        experience=data.get('experience', '5 years'),
        rating=4.9,
        avatar=(data.get('name', 'DR')[:2]).upper(),
        duty_shift=data.get('dutyShift', '08:00 - 15:00')
    )
    db.session.add(d)
    db.session.commit()
    return jsonify({'ok': True, 'doctor': d.to_dict()}), 201

@api.patch('/doctors/<doc_id>/status')
@jwt_required()
def toggle_doctor_status(doc_id):
    u, err = require_roles('admin', 'doctor')
    if err:
        return err

    d = Doctor.query.get(doc_id)
    if not d:
        return jsonify({'message': 'Doctor not found.'}), 404

    data = request.get_json() or {}
    d.status = data.get('status', 'Available' if d.status == 'Busy' else 'Busy')
    db.session.commit()
    return jsonify({'ok': True, 'doctor': d.to_dict()})

@api.get('/staff')
def get_medical_staff():
    staff_members = MedicalStaff.query.order_by(MedicalStaff.name).all()
    return jsonify([s.to_dict() for s in staff_members])

@api.get('/staff/roster')
def get_duty_roster():
    """Returns actual BUP Medical Center Duty Roster matching whiteboard photographic evidence"""
    docs = Doctor.query.all()
    staff = MedicalStaff.query.all()
    return jsonify({
        'center': 'BUP Medical Centre',
        'emergencyContact': '00000000000',
        'shifts': [
            {
                'shift': 'Morning (08:00 - 15:00)',
                'doctors': [d.to_dict() for d in docs if '08:00' in (d.duty_shift or '')],
                'paramedics': [s.to_dict() for s in staff if '08:00' in (s.duty_shift or '')]
            },
            {
                'shift': 'Evening (15:00 - 22:00)',
                'doctors': [d.to_dict() for d in docs if '15:00' in (d.duty_shift or '')],
                'paramedics': [s.to_dict() for s in staff if '15:00' in (s.duty_shift or '')]
            }
        ]
    })

# ==============================================================================
# 4. SCHEDULES & TIME SLOTS
# ==============================================================================

@api.get('/schedules')
def get_schedules():
    doc_id = request.args.get('doctorId')
    date_str = request.args.get('date')

    query = Schedule.query
    if doc_id:
        query = query.filter_by(doctor_id=doc_id)
    if date_str:
        query = query.filter_by(date=date_str)

    items = query.order_by(Schedule.date, Schedule.start_time).all()
    return jsonify([s.to_dict() for s in items])

@api.post('/schedules')
@jwt_required()
def add_schedule():
    u, err = require_roles('doctor', 'admin')
    if err:
        return err

    data = request.get_json() or {}
    sch = Schedule(
        id=uid('S'),
        doctor_id=data['doctorId'],
        date=parse_date(data['date']),
        day=data.get('day', ''),
        start_time=data['start'],
        end_time=data['end'],
        slot_type=int(data.get('slotType', 15)),
        available=True
    )
    db.session.add(sch)
    db.session.commit()
    return jsonify({'ok': True, 'schedule': sch.to_dict()}), 201

@api.delete('/schedules/<sch_id>')
@jwt_required()
def delete_schedule(sch_id):
    u, err = require_roles('doctor', 'admin')
    if err:
        return err

    sch = Schedule.query.get(sch_id)
    if not sch:
        return jsonify({'message': 'Schedule not found.'}), 404

    db.session.delete(sch)
    db.session.commit()
    return jsonify({'ok': True, 'message': 'Schedule deleted.'})

# ==============================================================================
# 5. APPOINTMENTS (With PostgreSQL Transaction Double-Booking Prevention)
# ==============================================================================

@api.get('/appointments')
@jwt_required()
def get_appointments():
    u = current_user()
    if not u:
        return jsonify({'message': 'Unauthorized'}), 401

    query = Appointment.query

    # Patients see only their own appointments
    if u.role == 'patient':
        query = query.filter_by(patient_id=u.id)
    # Doctors see appointments assigned to their doctor profile
    elif u.role == 'doctor':
        doc = Doctor.query.filter_by(email=u.email).first()
        if doc:
            query = query.filter_by(doctor_id=doc.id)
    # Medical Staff and Admin see all appointments

    patient_id = request.args.get('patientId')
    doctor_id = request.args.get('doctorId')
    date_val = request.args.get('date')
    status = request.args.get('status')

    if patient_id and u.role in ('admin', 'staff', 'doctor'):
        query = query.filter_by(patient_id=patient_id)
    if doctor_id:
        query = query.filter_by(doctor_id=doctor_id)
    if date_val:
        query = query.filter_by(date=date_val)
    if status and status != 'all':
        query = query.filter_by(status=status)

    appts = query.order_by(Appointment.date.desc(), Appointment.time.desc()).all()
    return jsonify([a.to_dict() for a in appts])

@api.post('/appointments')
@jwt_required()
def book_appointment():
    u = current_user()
    if not u:
        return jsonify({'message': 'Unauthorized'}), 401

    data = request.get_json() or {}
    patient_id = data.get('patientId') or u.id
    doctor_id = data.get('doctorId')
    appt_date = parse_date(data.get('date'))
    appt_time = data.get('time')
    reason = data.get('reason', 'General Health Consultation')

    if not doctor_id or not appt_date or not appt_time:
        return jsonify({'message': 'Doctor, appointment date, and time slot are required.'}), 400

    # Strict PostgreSQL Transaction with Row-Level Lock to Prevent Double Booking
    try:
        # Check if slot is already occupied
        existing_slot = AppointmentSlot.query.filter_by(
            doctor_id=doctor_id,
            date=appt_date,
            time=appt_time
        ).with_for_update().first()

        if existing_slot and existing_slot.appointment_id:
            return jsonify({
                'ok': False,
                'message': f'This time slot ({appt_time}) on {appt_date} is already booked. Please choose another slot.'
            }), 409

        # Also verify no active appointment exists for this doctor at this date & time
        active_conflict = Appointment.query.filter(
            Appointment.doctor_id == doctor_id,
            Appointment.date == appt_date,
            Appointment.time == appt_time,
            Appointment.status.in_(['Confirmed', 'Checked-In'])
        ).first()

        if active_conflict:
            return jsonify({
                'ok': False,
                'message': f'Doctor is already scheduled for another consultation at {appt_time}.'
            }), 409

        doc = Doctor.query.get(doctor_id)
        appt_id = uid('A')

        appt = Appointment(
            id=appt_id,
            patient_id=patient_id,
            doctor_id=doctor_id,
            date=appt_date,
            time=appt_time,
            room=data.get('room') or (doc.room if doc else 'Room 201'),
            reason=reason,
            status='Confirmed',
            created_at=datetime.utcnow()
        )
        db.session.add(appt)

        # Record or update slot
        if not existing_slot:
            slot = AppointmentSlot(
                doctor_id=doctor_id,
                date=appt_date,
                time=appt_time,
                appointment_id=appt_id
            )
            db.session.add(slot)
        else:
            existing_slot.appointment_id = appt_id

        # Send notifications to both patient and doctor
        notify(
            patient_id,
            f"Your appointment with {doc.name if doc else 'the doctor'} is confirmed for {appt_date} at {appt_time}.",
            'Appointment'
        )

        doc_user = User.query.filter_by(email=doc.email).first() if doc else None
        if doc_user:
            notify(
                doc_user.id,
                f"New appointment booked by {u.name} for {appt_date} at {appt_time} ({reason}).",
                'Appointment'
            )

        db.session.commit()
        return jsonify({'ok': True, 'appointment': appt.to_dict()}), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Booking failed: {str(e)}'}), 500

@api.patch('/appointments/<appt_id>/cancel')
@jwt_required()
def cancel_appointment(appt_id):
    u = current_user()
    if not u:
        return jsonify({'message': 'Unauthorized'}), 401

    appt = Appointment.query.get(appt_id)
    if not appt:
        return jsonify({'message': 'Appointment not found.'}), 404

    # Check permission
    if u.role == 'patient' and appt.patient_id != u.id:
        return jsonify({'message': 'You can only cancel your own appointments.'}), 403

    appt.status = 'Cancelled'
    
    # Release the slot
    slot = AppointmentSlot.query.filter_by(appointment_id=appt_id).first()
    if slot:
        db.session.delete(slot)

    # Notify
    notify(
        appt.patient_id,
        f"Your appointment scheduled for {appt.date} at {appt.time} has been cancelled.",
        'Appointment'
    )

    db.session.commit()
    return jsonify({'ok': True, 'appointment': appt.to_dict()})

@api.patch('/appointments/<appt_id>/status')
@jwt_required()
def update_appointment_status(appt_id):
    u, err = require_roles('doctor', 'staff', 'admin')
    if err:
        return err

    appt = Appointment.query.get(appt_id)
    if not appt:
        return jsonify({'message': 'Appointment not found.'}), 404

    data = request.get_json() or {}
    new_status = data.get('status', 'Confirmed')
    appt.status = new_status
    db.session.commit()

    return jsonify({'ok': True, 'appointment': appt.to_dict()})

# ==============================================================================
# 6. MEDICINES & INVENTORY MANAGEMENT (Medical Staff / Admin)
# ==============================================================================

@api.get('/medicines')
def get_medicines():
    search = request.args.get('search', '').strip().lower()
    category = request.args.get('category')
    status = request.args.get('status')

    query = Medicine.query

    if category and category != 'all':
        query = query.filter_by(category=category)
    if status and status != 'all':
        query = query.filter_by(status=status)
    if search:
        query = query.filter(
            or_(
                func.lower(Medicine.name).contains(search),
                func.lower(Medicine.generic_name).contains(search),
                func.lower(Medicine.category).contains(search)
            )
        )

    meds = query.order_by(Medicine.name).all()
    return jsonify([m.to_dict() for m in meds])

@api.get('/medicines/<med_id>')
def get_medicine(med_id):
    m = Medicine.query.get(med_id)
    if not m:
        return jsonify({'message': 'Medicine not found.'}), 404
    return jsonify(m.to_dict())

@api.post('/medicines')
@jwt_required()
def add_medicine():
    u, err = require_roles('staff', 'admin')
    if err:
        return err

    data = request.get_json() or {}
    if not data.get('name') or not data.get('genericName'):
        return jsonify({'message': 'Medicine brand name and generic name are required.'}), 400

    med_id = uid('MED')
    stock_qty = int(data.get('stockQuantity', 0))
    reorder = int(data.get('reorderLevel', 30))

    med = Medicine(
        id=med_id,
        name=data['name'],
        generic_name=data['genericName'],
        category=data.get('category', 'General Medicine'),
        dosage_form=data.get('dosageForm', 'Tablet'),
        strength=data.get('strength', '500mg'),
        stock_quantity=stock_qty,
        reorder_level=reorder,
        unit=data.get('unit', 'Tablets'),
        expiry_date=parse_date(data.get('expiryDate')),
        location=data.get('location', 'Dispensary Shelf'),
        price=float(data.get('price', 1.0)),
        status='Out of Stock' if stock_qty == 0 else ('Low Stock' if stock_qty <= reorder else 'In Stock'),
        manufacturer=data.get('manufacturer', 'BUP Medical Supplies')
    )
    db.session.add(med)

    # Initial stock log
    if stock_qty > 0:
        log = StockLog(
            id=uid('LOG'),
            medicine_id=med_id,
            change_amount=stock_qty,
            previous_stock=0,
            new_stock=stock_qty,
            change_type='Initial Stock',
            reason='Initial catalog inventory registration',
            performed_by=u.name,
            created_at=datetime.utcnow()
        )
        db.session.add(log)

    db.session.commit()
    return jsonify({'ok': True, 'medicine': med.to_dict()}), 201

@api.put('/medicines/<med_id>')
@jwt_required()
def update_medicine(med_id):
    u, err = require_roles('staff', 'admin')
    if err:
        return err

    med = Medicine.query.get(med_id)
    if not med:
        return jsonify({'message': 'Medicine not found.'}), 404

    data = request.get_json() or {}
    for k, v in [
        ('name', data.get('name')),
        ('generic_name', data.get('genericName')),
        ('category', data.get('category')),
        ('dosage_form', data.get('dosageForm')),
        ('strength', data.get('strength')),
        ('unit', data.get('unit')),
        ('location', data.get('location')),
        ('manufacturer', data.get('manufacturer'))
    ]:
        if v is not None:
            setattr(med, k, v)

    if 'reorderLevel' in data:
        med.reorder_level = int(data['reorderLevel'])
    if 'price' in data:
        med.price = float(data['price'])
    if 'expiryDate' in data and data['expiryDate']:
        med.expiry_date = parse_date(data['expiryDate'])

    med.status = med.calculate_status()
    db.session.commit()
    return jsonify({'ok': True, 'medicine': med.to_dict()})

@api.post('/medicines/<med_id>/adjust-stock')
@api.patch('/medicines/<med_id>/stock')
@api.post('/medicines/<med_id>/stock')
@jwt_required()
def adjust_medicine_stock(med_id):
    u, err = require_roles('staff', 'admin')
    if err:
        return err

    med = Medicine.query.get(med_id)
    if not med:
        return jsonify({'message': 'Medicine not found.'}), 404

    data = request.get_json() or {}
    amount = int(data.get('amount', 0))
    change_type = data.get('changeType', 'Restocked / Shipment')
    reason = data.get('reason', 'Routine stock update')

    if amount <= 0:
        return jsonify({'message': 'Adjustment amount must be greater than zero.'}), 400

    prev = med.stock_quantity
    
    if change_type in ('Dispensed Out', 'Damaged / Expired', 'Deduction'):
        if prev < amount:
            return jsonify({'message': f'Cannot deduct {amount} {med.unit}; only {prev} available in stock.'}), 400
        new_qty = prev - amount
        signed_amount = -amount
    else:  # Restocked / Shipment, Audit Correction
        new_qty = prev + amount
        signed_amount = amount

    med.stock_quantity = new_qty
    med.status = med.calculate_status()

    log = StockLog(
        id=uid('LOG'),
        medicine_id=med_id,
        change_amount=signed_amount,
        previous_stock=prev,
        new_stock=new_qty,
        change_type=change_type,
        reason=reason,
        performed_by=u.name,
        created_at=datetime.utcnow()
    )
    db.session.add(log)
    db.session.commit()

    return jsonify({
        'ok': True,
        'medicine': med.to_dict(),
        'log': log.to_dict()
    })

@api.get('/medicines/<med_id>/alternatives')
def get_medicine_alternatives(med_id):
    """Suggests available in-stock alternative medicines for out-of-stock items"""
    med = Medicine.query.get(med_id)
    if not med:
        return jsonify({'message': 'Medicine not found.'}), 404

    # Search by same generic name or therapeutic category where stock > 0
    alts = Medicine.query.filter(
        Medicine.id != med_id,
        Medicine.stock_quantity > 0,
        or_(
            func.lower(Medicine.generic_name) == func.lower(med.generic_name),
            func.lower(Medicine.category) == func.lower(med.category)
        )
    ).limit(5).all()

    return jsonify([a.to_dict() for a in alts])

@api.get('/medicines/stock-logs')
@jwt_required()
def get_stock_logs():
    u, err = require_roles('staff', 'admin')
    if err:
        return err

    logs = StockLog.query.order_by(StockLog.created_at.desc()).limit(100).all()
    return jsonify([l.to_dict() for l in logs])

# ==============================================================================
# 7. PRESCRIPTIONS & DISPENSING
# ==============================================================================

@api.get('/prescriptions')
@jwt_required()
def get_prescriptions():
    u = current_user()
    if not u:
        return jsonify({'message': 'Unauthorized'}), 401

    query = Prescription.query

    if u.role == 'patient':
        query = query.filter_by(patient_id=u.id)
    elif u.role == 'doctor':
        doc = Doctor.query.filter_by(email=u.email).first()
        if doc:
            query = query.filter_by(doctor_id=doc.id)

    patient_id = request.args.get('patientId')
    if patient_id and u.role in ('doctor', 'staff', 'admin'):
        query = query.filter_by(patient_id=patient_id)

    prescriptions_list = query.order_by(Prescription.date_issued.desc()).all()
    return jsonify([p.to_dict() for p in prescriptions_list])

@api.get('/prescriptions/<rx_id>')
@jwt_required()
def get_prescription(rx_id):
    rx = Prescription.query.get(rx_id)
    if not rx:
        return jsonify({'message': 'Prescription not found.'}), 404
    return jsonify(rx.to_dict())

@api.post('/prescriptions')
@jwt_required()
def create_prescription():
    u, err = require_roles('doctor', 'admin')
    if err:
        return err

    data = request.get_json() or {}
    patient_id = data.get('patientId')
    doctor_id = data.get('doctorId')

    if not patient_id or not doctor_id:
        return jsonify({'message': 'Patient ID and Doctor ID are required.'}), 400

    try:
        date_issued = date.fromisoformat(data.get('dateIssued') or date.today().isoformat())
        follow_up_date = date.fromisoformat(data['followUpDate']) if data.get('followUpDate') else None
    except ValueError:
        return jsonify({'message': 'Prescription dates must use YYYY-MM-DD format.'}), 400

    existing_rx = Prescription.query.filter_by(consultation_id=data.get('consultationId')).first()
    rx_id = existing_rx.id if existing_rx else (data.get('id') or uid('P'))

    if existing_rx:
        rx = existing_rx
        rx.patient_id = patient_id
        rx.doctor_id = doctor_id
        rx.date_issued = date_issued
        rx.instruction = data.get('instruction', '')
        rx.follow_up_date = follow_up_date
        rx.dispensed = False
        rx.medications.clear()
    else:
        rx = Prescription(
            id=rx_id,
            consultation_id=data.get('consultationId'),
            patient_id=patient_id,
            doctor_id=doctor_id,
            date_issued=date_issued,
            instruction=data.get('instruction', ''),
            follow_up_date=follow_up_date,
            dispensed=False,
            created_at=datetime.utcnow()
        )
        db.session.add(rx)

    # Add prescribed medications
    for m in data.get('medications', []):
        medicine_id = m.get('medicineId')
        if medicine_id and not Medicine.query.get(medicine_id):
            medicine_id = None
        med_row = PrescriptionMedication(
            id=uid('M'),
            prescription_id=rx_id,
            medicine_id=medicine_id,
            name=m.get('name', 'Prescribed Medicine'),
            dosage=m.get('dosage', ''),
            frequency=m.get('frequency', ''),
            duration=m.get('duration', ''),
            suggested_alternative=m.get('suggestedAlternative', ''),
            alternative_reason=m.get('alternativeReason', '')
        )
        db.session.add(med_row)

    if not existing_rx:
        notify(
            patient_id,
            f"A new digital prescription #{rx_id} has been issued for your consultation. Check medicine dispensary availability.",
            'Prescription'
        )

    db.session.commit()
    return jsonify({'ok': True, 'prescription': rx.to_dict()}), 201

@api.post('/prescriptions/<rx_id>/dispense')
@jwt_required()
def dispense_prescription(rx_id):
    """Allows Medical Staff to dispense prescription medications and deduct stock atomically"""
    u, err = require_roles('staff', 'admin')
    if err:
        return err

    rx = Prescription.query.get(rx_id)
    if not rx:
        return jsonify({'message': 'Prescription not found.'}), 404

    dispensed_items = []
    failed_items = []

    for item in rx.medications:
        med = item.medicine
        if not med and item.name:
            med = Medicine.query.filter(func.lower(Medicine.name) == item.name.lower().strip()).first()

        if med:
            qty_to_deduct = min(med.stock_quantity, 10)  # Standard course quantity
            if qty_to_deduct > 0:
                prev = med.stock_quantity
                med.stock_quantity = prev - qty_to_deduct
                med.status = med.calculate_status()
                
                log = StockLog(
                    id=uid('LOG'),
                    medicine_id=med.id,
                    change_amount=-qty_to_deduct,
                    previous_stock=prev,
                    new_stock=med.stock_quantity,
                    change_type='Dispensed Out',
                    reason=f'Dispensed for Prescription #{rx_id}',
                    performed_by=u.name,
                    created_at=datetime.utcnow()
                )
                db.session.add(log)
                dispensed_items.append(f"{med.name} ({qty_to_deduct} {med.unit})")
            else:
                failed_items.append(f"{med.name} (Out of Stock)")

    rx.dispensed = True
    rx.dispensed_at = datetime.utcnow()
    rx.dispensed_by = u.name

    notify(
        rx.patient_id,
        f"Your prescribed medications for Prescription #{rx_id} have been dispensed at the BUP Dispensary.",
        'Prescription'
    )

    db.session.commit()
    return jsonify({
        'ok': True,
        'prescription': rx.to_dict(),
        'dispensedItems': dispensed_items,
        'outOfStockItems': failed_items,
        'message': f'Prescription #{rx_id} dispensed successfully.'
    })

# ==============================================================================
# 8. CLINICAL CONSULTATIONS & DIAGNOSES
# ==============================================================================

@api.post('/consultations')
@jwt_required()
def save_consultation():
    u, err = require_roles('doctor', 'admin')
    if err:
        return err

    data = request.get_json() or {}
    appt_id = data.get('appointmentId')
    patient_id = data.get('patientId')
    doctor_id = data.get('doctorId')

    if not appt_id or not patient_id or not doctor_id:
        return jsonify({'message': 'Appointment ID, Patient ID, and Doctor ID are required.'}), 400

    try:
        cons_date = date.fromisoformat(data.get('date') or date.today().isoformat())
    except ValueError:
        return jsonify({'message': 'Consultation date must use YYYY-MM-DD format.'}), 400

    consultation = Consultation.query.filter_by(appointment_id=appt_id).first()
    c_id = consultation.id if consultation else (data.get('id') or uid('C'))

    if consultation:
        consultation.patient_id = patient_id
        consultation.doctor_id = doctor_id
        consultation.date = cons_date
        consultation.notes = data.get('notes', 'Routine checkup completed.')
        consultation.follow_up_required = bool(data.get('followUpRequired', False))
    else:
        consultation = Consultation(
            id=c_id,
            appointment_id=appt_id,
            patient_id=patient_id,
            doctor_id=doctor_id,
            date=cons_date,
            notes=data.get('notes', 'Routine checkup completed.'),
            follow_up_required=bool(data.get('followUpRequired', False)),
            created_at=datetime.utcnow()
        )
        db.session.add(consultation)

    # Save diagnosis if provided
    if data.get('diagnosis'):
        dx_data = data['diagnosis']
        dx = Diagnosis.query.filter_by(consultation_id=c_id).first()
        if dx:
            dx.icd_code = dx_data.get('icdCode', 'R69')
            dx.name = dx_data.get('name', 'General Condition')
            dx.description = dx_data.get('description', '')
            dx.date = cons_date
        else:
            dx = Diagnosis(
                id=uid('DX'),
                consultation_id=c_id,
                icd_code=dx_data.get('icdCode', 'R69'),
                name=dx_data.get('name', 'General Condition'),
                description=dx_data.get('description', ''),
                date=cons_date,
                created_at=datetime.utcnow()
            )
            db.session.add(dx)

    # Update appointment status to Completed
    appt = Appointment.query.get(appt_id)
    if appt:
        appt.status = 'Completed'

    db.session.commit()
    return jsonify({'ok': True, 'consultation': consultation.to_dict()}), 201

# ==============================================================================
# 9. NOTIFICATIONS
# ==============================================================================

@api.get('/notifications')
@jwt_required()
def get_notifications():
    u = current_user()
    if not u:
        return jsonify({'message': 'Unauthorized'}), 401

    notifs = Notification.query.filter_by(user_id=u.id).order_by(Notification.created_at.desc()).all()
    return jsonify([n.to_dict() for n in notifs])

@api.patch('/notifications/<notif_id>/read')
@jwt_required()
def mark_notification_read(notif_id):
    n = Notification.query.get(notif_id)
    if not n:
        return jsonify({'message': 'Notification not found.'}), 404
    n.status = 'Read'
    db.session.commit()
    return jsonify({'ok': True, 'notification': n.to_dict()})

@api.patch('/notifications/read-all')
@api.post('/notifications/read-all')
@jwt_required()
def mark_all_notifications_read():
    u = current_user()
    if not u:
        return jsonify({'message': 'Unauthorized'}), 401

    Notification.query.filter_by(user_id=u.id, status='Unread').update({'status': 'Read'})
    db.session.commit()
    return jsonify({'ok': True, 'message': 'All notifications marked as read.'})

# ==============================================================================
# 10. SYSTEM INFORMATION & HEALTH STATS
# ==============================================================================

@api.get('/system-info')
@api.get('/system/info')
def get_system_info():
    info = {
        'centerName': 'BUP Health Center (MediConnect)',
        'university': 'Bangladesh University of Professionals (BUP)',
        'location': 'Mirpur Cantonment, Dhaka-1216, Bangladesh',
        'operatingHours': 'Sunday – Thursday: 08:30 AM – 04:30 PM (Emergency 24/7)',
        'emergencyHotline': '+880 1769-021999 / Ext: 1111',
        'ambulanceService': '+880 1769-021999',
        'directorEmail': 'director@example.test',
        'supportEmail': 'support@example.test',
        'generalNotice': 'Students and Faculty members must carry their BUP Institutional ID card during clinic visits.'
    }
    # Check overrides in database
    db_items = SystemInfo.query.all()
    for item in db_items:
        info[item.key] = item.value
    return jsonify(info)

@api.get('/reports/statistics')
@api.get('/admin/stats')
def get_statistics():
    """Daily & monthly clinical statistics mirroring official BUP Medical Center whiteboard records"""
    total_users = User.query.count()
    total_appts = Appointment.query.count()
    total_meds = Medicine.query.count()
    low_stock_count = Medicine.query.filter(Medicine.stock_quantity <= Medicine.reorder_level).count()

    return jsonify({
        'overview': {
            'totalRegisteredUsers': total_users,
            'totalAppointments': total_appts,
            'medicinesInCatalog': total_meds,
            'medicinesNeedingRestock': low_stock_count
        },
        'whiteboardStats': {
            'monthlyPatientVolume': [
                {'month': 'JAN', 'patients': 1272},
                {'month': 'FEB', 'patients': 1754},
                {'month': 'MAR', 'patients': 1266},
                {'month': 'APR', 'patients': 2360},
                {'month': 'MAY', 'patients': 1808},
                {'month': 'JUN', 'patients': 1443},
                {'month': 'JUL', 'patients': 1111}
            ]
        }
    })
