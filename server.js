const express    = require('express');
const bodyParser = require('body-parser');
const cors       = require('cors');
const path       = require('path');
const cron       = require('node-cron');
const db         = require('./database');

const app  = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// ══════════════════════════════════════════════
//  PATIENTS
// ══════════════════════════════════════════════

// GET all patients
app.get('/api/patients', (req, res) => {
  const rows = db.prepare('SELECT * FROM patients ORDER BY created_at DESC').all();
  res.json(rows);
});

// GET single patient
app.get('/api/patients/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM patients WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Patient not found' });
  res.json(row);
});

// POST create patient
app.post('/api/patients', (req, res) => {
  const { name, email, phone, dob, gender, blood_group, address } = req.body;
  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });
  try {
    const info = db.prepare(`
      INSERT INTO patients (name, email, phone, dob, gender, blood_group, address)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(name, email, phone, dob, gender, blood_group, address);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Patient registered successfully' });
  } catch (e) {
    res.status(409).json({ error: 'Email already exists' });
  }
});

// PUT update patient
app.put('/api/patients/:id', (req, res) => {
  const { name, phone, dob, gender, blood_group, address } = req.body;
  db.prepare(`
    UPDATE patients SET name=?, phone=?, dob=?, gender=?, blood_group=?, address=?
    WHERE id=?
  `).run(name, phone, dob, gender, blood_group, address, req.params.id);
  res.json({ message: 'Patient updated' });
});

// DELETE patient
app.delete('/api/patients/:id', (req, res) => {
  db.prepare('DELETE FROM patients WHERE id = ?').run(req.params.id);
  res.json({ message: 'Patient deleted' });
});

// ══════════════════════════════════════════════
//  DOCTORS
// ══════════════════════════════════════════════

app.get('/api/doctors', (req, res) => {
  const rows = db.prepare('SELECT * FROM doctors ORDER BY specialization').all();
  res.json(rows);
});

app.get('/api/doctors/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM doctors WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Doctor not found' });
  res.json(row);
});

app.post('/api/doctors', (req, res) => {
  const { name, specialization, email, phone, available_days, start_time, end_time, fee } = req.body;
  try {
    const info = db.prepare(`
      INSERT INTO doctors (name, specialization, email, phone, available_days, start_time, end_time, fee)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(name, specialization, email, phone, available_days, start_time || '09:00', end_time || '17:00', fee || 500);
    res.status(201).json({ id: info.lastInsertRowid, message: 'Doctor added' });
  } catch (e) {
    res.status(409).json({ error: 'Email already exists' });
  }
});

// ══════════════════════════════════════════════
//  APPOINTMENTS
// ══════════════════════════════════════════════

// GET all appointments (with joins)
app.get('/api/appointments', (req, res) => {
  const rows = db.prepare(`
    SELECT a.*,
           p.name  AS patient_name, p.phone AS patient_phone,
           d.name  AS doctor_name,  d.specialization
    FROM appointments a
    JOIN patients p ON a.patient_id = p.id
    JOIN doctors  d ON a.doctor_id  = d.id
    ORDER BY a.appt_date DESC, a.appt_time DESC
  `).all();
  res.json(rows);
});

// GET appointments for a specific patient
app.get('/api/appointments/patient/:pid', (req, res) => {
  const rows = db.prepare(`
    SELECT a.*,
           d.name AS doctor_name, d.specialization
    FROM appointments a
    JOIN doctors d ON a.doctor_id = d.id
    WHERE a.patient_id = ?
    ORDER BY a.appt_date DESC
  `).all(req.params.pid);
  res.json(rows);
});

// POST book appointment
app.post('/api/appointments', (req, res) => {
  const { patient_id, doctor_id, appt_date, appt_time, reason } = req.body;
  if (!patient_id || !doctor_id || !appt_date || !appt_time) {
    return res.status(400).json({ error: 'patient_id, doctor_id, appt_date, appt_time are required' });
  }

  // Conflict check
  const conflict = db.prepare(`
    SELECT id FROM appointments
    WHERE doctor_id=? AND appt_date=? AND appt_time=? AND status != 'Cancelled'
  `).get(doctor_id, appt_date, appt_time);
  if (conflict) return res.status(409).json({ error: 'This slot is already booked' });

  const info = db.prepare(`
    INSERT INTO appointments (patient_id, doctor_id, appt_date, appt_time, reason)
    VALUES (?, ?, ?, ?, ?)
  `).run(patient_id, doctor_id, appt_date, appt_time, reason);

  // Auto-create a reminder 1 day before
  const reminderDate = new Date(appt_date);
  reminderDate.setDate(reminderDate.getDate() - 1);
  const reminderTime = reminderDate.toISOString().split('T')[0] + ' ' + appt_time;
  db.prepare(`
    INSERT INTO reminders (appointment_id, reminder_time, message)
    VALUES (?, ?, ?)
  `).run(info.lastInsertRowid, reminderTime, `Reminder: You have an appointment on ${appt_date} at ${appt_time}`);

  res.status(201).json({ id: info.lastInsertRowid, message: 'Appointment booked successfully' });
});

// PATCH update appointment status
app.patch('/api/appointments/:id/status', (req, res) => {
  const { status, notes } = req.body;
  db.prepare('UPDATE appointments SET status=?, notes=? WHERE id=?').run(status, notes || '', req.params.id);
  res.json({ message: 'Status updated' });
});

// DELETE cancel appointment
app.delete('/api/appointments/:id', (req, res) => {
  db.prepare("UPDATE appointments SET status='Cancelled' WHERE id=?").run(req.params.id);
  res.json({ message: 'Appointment cancelled' });
});

// ══════════════════════════════════════════════
//  PRESCRIPTIONS
// ══════════════════════════════════════════════

// GET prescription history for a patient
app.get('/api/prescriptions/patient/:pid', (req, res) => {
  const rows = db.prepare(`
    SELECT pr.*,
           d.name AS doctor_name, d.specialization,
           a.appt_date, a.appt_time
    FROM prescriptions pr
    JOIN doctors      d ON pr.doctor_id      = d.id
    JOIN appointments a ON pr.appointment_id = a.id
    WHERE pr.patient_id = ?
    ORDER BY pr.issued_date DESC
  `).all(req.params.pid);
  res.json(rows);
});

// GET all prescriptions (admin)
app.get('/api/prescriptions', (req, res) => {
  const rows = db.prepare(`
    SELECT pr.*,
           p.name AS patient_name, d.name AS doctor_name,
           a.appt_date
    FROM prescriptions pr
    JOIN patients     p ON pr.patient_id     = p.id
    JOIN doctors      d ON pr.doctor_id      = d.id
    JOIN appointments a ON pr.appointment_id = a.id
    ORDER BY pr.issued_date DESC
  `).all();
  res.json(rows);
});

// POST add prescription
app.post('/api/prescriptions', (req, res) => {
  const { appointment_id, patient_id, doctor_id, medicine_name, dosage, duration, instructions } = req.body;
  const info = db.prepare(`
    INSERT INTO prescriptions (appointment_id, patient_id, doctor_id, medicine_name, dosage, duration, instructions)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(appointment_id, patient_id, doctor_id, medicine_name, dosage, duration, instructions);
  res.status(201).json({ id: info.lastInsertRowid, message: 'Prescription added' });
});

// ══════════════════════════════════════════════
//  REMINDERS
// ══════════════════════════════════════════════

app.get('/api/reminders', (req, res) => {
  const rows = db.prepare(`
    SELECT r.*, a.appt_date, a.appt_time,
           p.name AS patient_name, d.name AS doctor_name
    FROM reminders r
    JOIN appointments a ON r.appointment_id = a.id
    JOIN patients     p ON a.patient_id     = p.id
    JOIN doctors      d ON a.doctor_id      = d.id
    ORDER BY r.reminder_time ASC
  `).all();
  res.json(rows);
});

// ══════════════════════════════════════════════
//  DASHBOARD STATS
// ══════════════════════════════════════════════

app.get('/api/stats', (req, res) => {
  const totalPatients     = db.prepare("SELECT COUNT(*) AS c FROM patients").get().c;
  const totalDoctors      = db.prepare("SELECT COUNT(*) AS c FROM doctors").get().c;
  const totalAppointments = db.prepare("SELECT COUNT(*) AS c FROM appointments").get().c;
  const todayAppts        = db.prepare("SELECT COUNT(*) AS c FROM appointments WHERE appt_date = date('now') AND status='Scheduled'").get().c;
  const completedAppts    = db.prepare("SELECT COUNT(*) AS c FROM appointments WHERE status='Completed'").get().c;
  const pendingAppts      = db.prepare("SELECT COUNT(*) AS c FROM appointments WHERE status='Scheduled'").get().c;
  const totalPrescriptions= db.prepare("SELECT COUNT(*) AS c FROM prescriptions").get().c;

  res.json({ totalPatients, totalDoctors, totalAppointments, todayAppts, completedAppts, pendingAppts, totalPrescriptions });
});

// ══════════════════════════════════════════════
//  CRON – Reminder checker (every minute)
// ══════════════════════════════════════════════

cron.schedule('* * * * *', () => {
  const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const due = db.prepare(`
    SELECT * FROM reminders WHERE reminder_time <= ? AND is_sent = 0
  `).all(now);
  due.forEach(r => {
    console.log(`🔔 REMINDER [Appt #${r.appointment_id}]: ${r.message}`);
    db.prepare('UPDATE reminders SET is_sent=1 WHERE id=?').run(r.id);
  });
});

// ══════════════════════════════════════════════
//  SERVE SPA
// ══════════════════════════════════════════════

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🏥  Healthcare Appointment System`);
  console.log(`✅  Server running at http://localhost:${PORT}`);
  console.log(`📦  Database: healthcare.db\n`);
});
