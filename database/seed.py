#!/usr/bin/env python3
"""
BUP MediConnect - PostgreSQL Seed & Initialization Script
Populates synthetic demonstration data for BUP Medical Center:
- Sample Doctors & Duty Shifts (Dr. Demo One, Dr. Demo Two, Dr. Demo Three, etc.)
- Sample Paramedics & Medical Assistants (Demo Staff One, Demo Staff Two, Demo Staff Three, Demo Staff Four, Demo Staff Five)
- Official BUP Medicine Inventory Catalog
- Students, Faculty, Appointments, Digital Prescriptions, and Audit Logs
"""

import os
from datetime import datetime, date, timedelta
from app import create_app, db
from app.models import (
    Department, User, Doctor, MedicalStaff, Schedule, AppointmentSlot,
    Appointment, Consultation, Diagnosis, Medicine, Prescription,
    PrescriptionMedication, StockLog, Notification, SystemInfo
)

app = create_app()

def seed_database():
    with app.app_context():
        print("Initializing PostgreSQL database tables...")
        db.create_all()

        if User.query.filter_by(email='admin@example.test').first():
            print("Database already contains seed data. Skipping duplicate insertion.")
            return

        print("Seeding BUP Departments...")
        depts_data = [
            (1, 'General Medicine', 'BUP Health Center', 'Rooms 201-204', 'department.general@example.test', '+880 2 8000001', 'Dr. Demo Four'),
            (2, 'Dental', 'BUP Health Center', 'Dental Clinic 101', 'department.dental@example.test', '+880 2 8000002', 'Dr. Demo Five'),
            (3, 'Mental Health & Counseling', 'BUP Health Center', 'Counseling Unit 105', 'department.counseling@example.test', '+880 2 8000003', 'Dr. Demo Six'),
            (4, 'Eye & ENT Care', 'BUP Health Center', 'Room 206', 'department.eye-ent@example.test', '+880 2 8000004', 'Dr. Demo Three')
        ]
        for did, name, fac, room, email, phone, head in depts_data:
            dept = Department(id=did, name=name, faculty=fac, room_range=room, contact_email=email, contact_phone=phone, head=head)
            db.session.add(dept)
        db.session.commit()

        print("Seeding BUP Doctors (including Duty Roster doctors)...")
        doctors_data = [
            ('D001', 'Dr. Demo Three', 'doctor.three@example.test', '00000000000', 'General Medicine', 'Medical Officer', 'Room 201', 1, 'Primary care, fever, common illnesses, and preventive student health consultations.', 'Available', '8 years', 4.9, 'AR', '08:00 - 15:00'),
            ('D002', 'Dr. Demo Four', 'doctor.four@example.test', '00000000000', 'Internal Medicine', 'Senior Medical Officer', 'Room 203', 1, 'Adult medicine, hypertension, chronic disease monitoring, and follow-up care.', 'Available', '11 years', 4.8, 'MH', '08:00 - 15:00'),
            ('D003', 'Dr. Demo Five', 'doctor.five@example.test', '00000000000', 'Dental', 'Dental Surgeon', 'Dental Unit 101', 2, 'Routine dental scaling, oral health screening, and minor dental procedures.', 'Busy', '6 years', 4.7, 'NJ', '08:00 - 15:00'),
            ('D004', 'Dr. Demo Six', 'doctor.six@example.test', '00000000000', 'Mental Health & Counseling', 'Counseling Physician', 'Room 105', 3, 'Confidential student and staff counseling, stress and exam anxiety management.', 'Available', '7 years', 4.9, 'SK', '11:00 - 15:00'),
            ('D005', 'Dr. Demo One', 'doctor.one@example.test', '00000000000', 'General Medicine', 'On-Duty Medical Officer', 'Room 202', 1, 'Duty shift doctor for clinical emergencies and evening student outpatient care.', 'Available', '9 years', 4.9, 'AZ', '15:00 - 22:00'),
            ('D006', 'Dr. Demo Two', 'doctor.two@example.test', '00000000000', 'General Medicine', 'On-Duty Medical Officer', 'Room 204', 1, 'Duty shift physician managing daytime triage and acute student consultations.', 'Available', '10 years', 4.8, 'SS', '08:00 - 15:00')
        ]
        for did, name, email, phone, spec, desig, room, dept_id, bio, status, exp, rating, av, shift in doctors_data:
            doc = Doctor(id=did, name=name, email=email, phone=phone, specialization=spec, designation=desig, room=room, department_id=dept_id, bio=bio, status=status, experience=exp, rating=rating, avatar=av, duty_shift=shift)
            db.session.add(doc)
        db.session.commit()

        print("Seeding BUP Medical Staff (from official Duty Roster)...")
        staff_data = [
            ('STF001', 'Demo Staff One', 'staff.one@example.test', '00000000000', 'Paramedic / Medical Assistant', 'Medical Assistant', 'BUP Health Center', 'DEMO-MED-STAFF-001', '08:00 - 15:00'),
            ('STF002', 'Demo Staff Two', 'staff.two@example.test', '00000000000', 'Paramedic / Medical Assistant', 'Medical Assistant', 'BUP Health Center', 'DEMO-MED-STAFF-002', '08:00 - 15:00'),
            ('STF003', 'Demo Staff Three', 'staff.three@example.test', '00000000000', 'Paramedic / Medical Assistant', 'Medical Assistant (Evening)', 'BUP Health Center', 'DEMO-MED-STAFF-003', '15:00 - 22:00'),
            ('STF004', 'Demo Staff Four', 'staff.four@example.test', '00000000000', 'Paramedic / Medical Assistant', 'Medical Assistant', 'BUP Health Center', 'DEMO-MED-STAFF-004', '08:00 - 15:00'),
            ('STF005', 'Demo Staff Five', 'staff.five@example.test', '00000000000', 'Senior Medical Assistant & Dispensary Officer', 'Dispensary In-Charge', 'BUP Health Center Dispensary', 'DEMO-MED-STAFF-005', '08:00 - 15:00')
        ]
        for sid, name, email, phone, role_title, desig, dept, staff_id, shift in staff_data:
            stf = MedicalStaff(id=sid, name=name, email=email, phone=phone, role_title=role_title, designation=desig, department=dept, staff_id=staff_id, duty_shift=shift, status='Active')
            db.session.add(stf)
        db.session.commit()

        print("Seeding Users with hashed credentials...")
        users_seed = [
            ('U001', 'Demo Patient One', 'patient.one@example.test', '00000000000', 'patient', 'Student', 'arif', 'DEMO-STU-001', '', 'ICT', '2000-01-01', 'Male', 'B+', '00000000000 (Father)', 'Mirpur DOHS, Dhaka', 'AH'),
            ('U002', 'Demo Patient Two', 'patient.two@example.test', '00000000000', 'patient', 'Student', 'karima', 'DEMO-STU-002', '', 'ICT', '2000-02-02', 'Female', 'O+', '00000000000 (Mother)', 'Uttara, Dhaka', 'KN'),
            ('U005', 'Demo Faculty One', 'faculty.one@example.test', '00000000000', 'patient', 'Faculty', 'faculty.tariq', 'DEMO-FAC-001', '', 'Computer Science and Engineering', '1980-01-01', 'Male', 'A+', '00000000000 (Spouse)', 'Demo Address', 'TI'),
            ('U003', 'Dr. Demo Three', 'doctor.three@example.test', '00000000000', 'doctor', 'Doctor', 'dr.ayesha', '', '', 'General Medicine', '1980-03-03', 'Female', 'A+', '', 'Demo Location', 'AR'),
            ('U004', 'System Administrator', 'admin@example.test', '00000000000', 'admin', 'Administrator', 'admin', '', '', 'ICT & Healthcare Admin', '', 'Male', 'O+', '', 'BUP Admin Wing', 'AD'),
            ('U006', 'Demo Staff Five', 'staff.five@example.test', '00000000000', 'staff', 'Medical Staff', 'staff.rafiq', '', 'DEMO-MED-STAFF-005', 'BUP Health Center Dispensary', '1980-02-02', 'Male', 'B+', '00000000000', 'Demo Address', 'RI'),
            ('U007', 'Dr. Demo One', 'doctor.one@example.test', '00000000000', 'doctor', 'Doctor', 'dr.azizunnahar', '', '', 'General Medicine', '', 'Female', 'O+', '', 'Demo Location', 'AZ'),
            ('U008', 'Dr. Demo Two', 'doctor.two@example.test', '00000000000', 'doctor', 'Doctor', 'dr.sheela', '', '', 'General Medicine', '', 'Female', 'B+', '', 'Demo Location', 'SS'),
            ('U009', 'Demo Staff One', 'staff.one@example.test', '00000000000', 'staff', 'Medical Staff', 'staff.mamun', '', 'DEMO-MED-STAFF-001', 'BUP Health Center', '', 'Male', 'A+', '', 'Demo Location', 'AM'),
            ('U010', 'Demo Staff Two', 'staff.two@example.test', '00000000000', 'staff', 'Medical Staff', 'staff.shamima', '', 'DEMO-MED-STAFF-002', 'BUP Health Center', '', 'Female', 'O+', '', 'Demo Location', 'SA'),
            ('U011', 'Demo Staff Three', 'staff.three@example.test', '00000000000', 'staff', 'Medical Staff', 'staff.akash', '', 'DEMO-MED-STAFF-003', 'BUP Health Center', '', 'Male', 'B+', '', 'Demo Location', 'AA'),
            ('U012', 'Demo Staff Four', 'staff.four@example.test', '00000000000', 'staff', 'Medical Staff', 'staff.moshin', '', 'DEMO-MED-STAFF-004', 'BUP Health Center', '', 'Male', 'A+', '', 'Demo Location', 'MP')
        ]
        for uid_, name, email, phone, role, cat, uname, sid, stfid, dept, dob, gender, blood, emerg, addr, av in users_seed:
            u = User(
                id=uid_, name=name, email=email, phone=phone, role=role, user_category=cat, status='Active',
                username=uname, student_id=sid, staff_id=stfid, department=dept, dob=dob, gender=gender,
                blood_group=blood, emergency_contact=emerg, address=addr, avatar=av
            )
            u.set_password('demo123')
            db.session.add(u)
        db.session.commit()

        print("Seeding BUP Medicine Inventory Catalog...")
        meds_seed = [
            ('MED001', 'Napa 500mg', 'Paracetamol', 'Analgesic & Antipyretic', 'Tablet', '500mg', 240, 50, 'Tablets', date(2027, 12, 31), 'Rack A-1', 1.20, 'Beximco Pharma'),
            ('MED002', 'Napa Extra', 'Paracetamol + Caffeine', 'Analgesic & Antipyretic', 'Tablet', '500mg+65mg', 0, 40, 'Tablets', date(2027, 8, 31), 'Rack A-2', 2.50, 'Beximco Pharma'),
            ('MED003', 'Ace 500mg', 'Paracetamol', 'Analgesic & Antipyretic', 'Tablet', '500mg', 180, 40, 'Tablets', date(2027, 10, 15), 'Rack A-3', 1.20, 'Square Pharma'),
            ('MED004', 'Seclo 20mg', 'Omeprazole', 'Gastrointestinal & Antiulcerant', 'Capsule', '20mg', 0, 60, 'Capsules', date(2027, 5, 20), 'Rack B-1', 5.00, 'Square Pharma'),
            ('MED005', 'Losectil 20mg', 'Omeprazole', 'Gastrointestinal & Antiulcerant', 'Capsule', '20mg', 150, 40, 'Capsules', date(2027, 9, 30), 'Rack B-2', 5.00, 'SK+F'),
            ('MED006', 'Pantobex 20mg', 'Pantoprazole', 'Gastrointestinal & Antiulcerant', 'Tablet', '20mg', 90, 30, 'Tablets', date(2027, 11, 15), 'Rack B-3', 6.00, 'Beximco Pharma'),
            ('MED007', 'Fexo 120mg', 'Fexofenadine', 'Antihistamine & Allergy', 'Tablet', '120mg', 75, 25, 'Tablets', date(2027, 4, 18), 'Rack C-1', 8.00, 'Square Pharma'),
            ('MED008', 'Alatrol 10mg', 'Cetirizine', 'Antihistamine & Allergy', 'Tablet', '10mg', 120, 30, 'Tablets', date(2027, 6, 25), 'Rack C-2', 3.00, 'Square Pharma'),
            ('MED009', 'Moxacil 500mg', 'Amoxicillin', 'Antibiotic', 'Capsule', '500mg', 85, 30, 'Capsules', date(2027, 3, 10), 'Rack D-1', 6.50, 'Square Pharma'),
            ('MED010', 'A-Clox 500mg', 'Amoxicillin+ Clavulanic Acid', 'Antibiotic', 'Tablet', '625mg', 45, 20, 'Tablets', date(2027, 2, 28), 'Rack D-2', 25.00, 'ACME'),
            ('MED011', 'Azithromycin 500mg', 'Azithromycin', 'Antibiotic', 'Tablet', '500mg', 60, 25, 'Tablets', date(2027, 7, 14), 'Rack D-3', 35.00, 'Incepta Pharma'),
            ('MED012', 'Flamyd 400mg', 'Metronidazole', 'Antiprotozoal & Antibacterial', 'Tablet', '400mg', 110, 30, 'Tablets', date(2027, 9, 10), 'Rack E-1', 2.00, 'Square Pharma'),
            ('MED013', 'Bextram Gold', 'Vitamin + Mineral', 'Supplements & Vitamins', 'Tablet', 'Multivitamin', 130, 30, 'Tablets', date(2027, 8, 20), 'Rack F-1', 7.00, 'Beximco Pharma'),
            ('MED014', 'Ceevit 250mg', 'Vitamin C', 'Supplements & Vitamins', 'Tablet', '250mg', 200, 50, 'Tablets', date(2028, 1, 15), 'Rack F-2', 2.00, 'Square Pharma'),
            ('MED015', 'ORSaline-N', 'Neosaline (ORS)', 'Oral Rehydration Solution', 'Sachet', 'Single Sachet', 350, 100, 'Sachets', date(2028, 6, 30), 'Rack G-1', 6.00, 'SMC Enterprise'),
            ('MED016', 'Tofen 1mg', 'Ketotifen', 'Antihistamine & Respiratory', 'Tablet', '1mg', 80, 25, 'Tablets', date(2027, 4, 30), 'Rack C-3', 2.50, 'Beximco Pharma'),
            ('MED017', 'Montene 10mg', 'Montelukast', 'Respiratory & Anti-Asthmatic', 'Tablet', '10mg', 70, 20, 'Tablets', date(2027, 8, 15), 'Rack C-4', 16.00, 'Incepta Pharma')
        ]
        for mid, name, gen, cat, form, strg, qty, reorder, unit, exp, loc, price, mfg in meds_seed:
            med = Medicine(
                id=mid, name=name, generic_name=gen, category=cat, dosage_form=form, strength=strg,
                stock_quantity=qty, reorder_level=reorder, unit=unit, expiry_date=exp, location=loc,
                price=price, status='Out of Stock' if qty == 0 else ('Low Stock' if qty <= reorder else 'In Stock'),
                manufacturer=mfg
            )
            db.session.add(med)
        db.session.commit()

        print("Seeding Stock Audit Logs...")
        stock_logs = [
            ('LOG001', 'MED001', 300, 0, 300, 'Restocked / Shipment', 'Annual university medicine procurement 2026', 'Demo Staff Five'),
            ('LOG002', 'MED001', -60, 300, 240, 'Dispensed Out', 'Routine student outpatient dispensary issue', 'Demo Staff Five'),
            ('LOG003', 'MED002', -80, 80, 0, 'Dispensed Out', 'Exam week headache and fever demand spike', 'Demo Staff One'),
            ('LOG004', 'MED004', -100, 100, 0, 'Dispensed Out', 'Stock depleted. Requisition forwarded to procurement.', 'Demo Staff Two')
        ]
        for lid, mid, chg, prev, new, ctype, rsn, user in stock_logs:
            log = StockLog(id=lid, medicine_id=mid, change_amount=chg, previous_stock=prev, new_stock=new, change_type=ctype, reason=rsn, performed_by=user, created_at=datetime.utcnow() - timedelta(days=2))
            db.session.add(log)
        db.session.commit()

        print("Seeding Doctor Schedules & Slots...")
        today = date.today()
        schedules_seed = [
            ('S001', 'D001', today, 'Today', '09:00', '13:00', 15),
            ('S002', 'D001', today + timedelta(days=1), 'Tomorrow', '09:00', '13:00', 15),
            ('S003', 'D002', today + timedelta(days=1), 'Tomorrow', '10:00', '14:00', 20),
            ('S004', 'D003', today + timedelta(days=2), 'In 2 days', '10:00', '14:00', 20),
            ('S005', 'D004', today + timedelta(days=3), 'In 3 days', '11:00', '15:00', 30),
            ('S006', 'D005', today, 'Today', '15:00', '22:00', 20),
            ('S007', 'D006', today + timedelta(days=1), 'Tomorrow', '08:00', '15:00', 15)
        ]
        for sid, did, dt, day, st, en, stype in schedules_seed:
            s = Schedule(id=sid, doctor_id=did, date=dt, day=day, start_time=st, end_time=en, slot_type=stype, available=True)
            db.session.add(s)
        db.session.commit()

        print("Seeding Appointments & Appointments Slots...")
        a1 = Appointment(id='A1001', patient_id='U001', doctor_id='D001', date=today + timedelta(days=1), time='09:30', room='Room 201', reason='Seasonal fever, dry cough, and headache', status='Confirmed')
        a2 = Appointment(id='A1002', patient_id='U001', doctor_id='D002', date=today - timedelta(days=10), time='11:20', room='Room 203', reason='Routine checkup and blood pressure monitoring', status='Completed')
        a3 = Appointment(id='A1003', patient_id='U002', doctor_id='D004', date=today + timedelta(days=3), time='12:00', room='Room 105', reason='Stress counseling and exam anxiety consultation', status='Confirmed')
        a4 = Appointment(id='A1004', patient_id='U005', doctor_id='D001', date=today - timedelta(days=4), time='10:15', room='Room 201', reason='Acute pharyngitis and sore throat', status='Completed')
        db.session.add_all([a1, a2, a3, a4])
        db.session.commit()

        slots_seed = [
            ('D001', today + timedelta(days=1), '09:30', 'A1001'),
            ('D002', today - timedelta(days=10), '11:20', 'A1002'),
            ('D004', today + timedelta(days=3), '12:00', 'A1003'),
            ('D001', today - timedelta(days=4), '10:15', 'A1004')
        ]
        for did, dt, tm, aid in slots_seed:
            slot = AppointmentSlot(doctor_id=did, date=dt, time=tm, appointment_id=aid)
            db.session.add(slot)
        db.session.commit()

        print("Seeding Consultations, Diagnoses & Digital Prescriptions...")
        c1 = Consultation(id='C001', appointment_id='A1002', patient_id='U001', doctor_id='D002', date=today - timedelta(days=10), notes='Patient presented with tension headache. Blood pressure 120/80 mmHg. Advised rest.', follow_up_required=True)
        c2 = Consultation(id='C002', appointment_id='A1004', patient_id='U005', doctor_id='D001', date=today - timedelta(days=4), notes='Pharyngeal hyperemia observed. Advised warm saline gargling and oral antihistamines.', follow_up_required=False)
        db.session.add_all([c1, c2])
        db.session.commit()

        dx1 = Diagnosis(id='DX001', consultation_id='C001', icd_code='R51.9', name='Tension-Type Headache', description='Mild academic headache. Normal neurological response.', date=today - timedelta(days=10))
        dx2 = Diagnosis(id='DX002', consultation_id='C002', icd_code='J02.9', name='Acute Pharyngitis', description='Inflammation of pharynx with throat irritation.', date=today - timedelta(days=4))
        db.session.add_all([dx1, dx2])
        db.session.commit()

        p1 = Prescription(id='P001', consultation_id='C001', patient_id='U001', doctor_id='D002', date_issued=today - timedelta(days=10), instruction='Take tablets after meals. Maintain adequate hydration. Return if fever recurs.', follow_up_date=today + timedelta(days=20), dispensed=True, dispensed_at=datetime.utcnow() - timedelta(days=9), dispensed_by='Demo Staff Five')
        p2 = Prescription(id='P002', consultation_id='C002', patient_id='U005', doctor_id='D001', date_issued=today - timedelta(days=4), instruction='Gargle with warm saline twice daily. Avoid chilled drinks.', follow_up_date=None, dispensed=False)
        db.session.add_all([p1, p2])
        db.session.commit()

        pm1 = PrescriptionMedication(id='M001', prescription_id='P001', medicine_id='MED001', name='Napa 500mg', dosage='500mg', frequency='Twice daily after meals', duration='3 days', suggested_alternative='', alternative_reason='')
        pm2 = PrescriptionMedication(id='M002', prescription_id='P001', medicine_id='MED005', name='Losectil 20mg', dosage='20mg', frequency='Once daily before breakfast', duration='7 days', suggested_alternative='Pantobex 20mg', alternative_reason='Suggested alternative if Seclo 20mg is stock-out')
        pm3 = PrescriptionMedication(id='M003', prescription_id='P002', medicine_id='MED007', name='Fexo 120mg', dosage='120mg', frequency='Once daily at bedtime', duration='5 days', suggested_alternative='Alatrol 10mg', alternative_reason='Approved alternative antihistamine')
        db.session.add_all([pm1, pm2, pm3])
        db.session.commit()

        print("Seeding System Notifications...")
        notifs = [
            ('N001', 'U001', 'Your appointment with Dr. Demo Three is confirmed for tomorrow at 09:30 (Room 201).', 'Appointment', 'Unread'),
            ('N002', 'U001', 'Your digital prescription P001 has been dispensed by the BUP Health Center Dispensary.', 'Prescription', 'Read'),
            ('N003', 'U003', 'New appointment booked by Demo Patient One for tomorrow at 09:30 (Fever & Headache).', 'Appointment', 'Unread'),
            ('N004', 'U004', 'PostgreSQL System Health Check: Database and REST services operational.', 'System', 'Read'),
            ('N005', 'U006', 'Dispensary Alert: Napa Extra and Seclo 20mg are currently Out of Stock.', 'Medicine Inventory', 'Unread'),
            ('N006', 'U005', 'Digital Prescription P002 has been issued by Dr. Demo Three. Check dispensary stock status.', 'Prescription', 'Unread')
        ]
        for nid, uid_, msg, typ, st in notifs:
            n = Notification(id=nid, user_id=uid_, message=msg, type=typ, status=st, created_at=datetime.utcnow())
            db.session.add(n)
        db.session.commit()

        print("Seeding System Information...")
        sys_info = [
            ('centerName', 'BUP Health Center (MediConnect)'),
            ('university', 'Bangladesh University of Professionals (BUP)'),
            ('location', 'Mirpur Cantonment, Dhaka-1216, Bangladesh'),
            ('operatingHours', 'Sunday – Thursday: 08:30 AM – 04:30 PM (Emergency 24/7)'),
            ('emergencyHotline', '+880 1769-021999 / Ext: 1111'),
            ('ambulanceService', '+880 1769-021999'),
            ('directorEmail', 'director@example.test'),
            ('supportEmail', 'support@example.test')
        ]
        for k, v in sys_info:
            si = SystemInfo(key=k, value=v)
            db.session.add(si)
        db.session.commit()

        print("All PostgreSQL seed data initialized successfully!")

if __name__ == '__main__':
    seed_database()
