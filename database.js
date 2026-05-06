const Database = require('better-sqlite3');
const path = require('path');
const DB_PATH = path.join(__dirname, 'healthcare.db');
const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─────────────────────────────────────────────
//  CREATE TABLES
// ─────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT    NOT NULL,
    email       TEXT    UNIQUE NOT NULL,
    phone       TEXT,
    dob         TEXT,
    gender      TEXT,
    blood_group TEXT,
    address     TEXT,
    created_at  TEXT    DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS doctors (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    specialization TEXT NOT NULL,
    email         TEXT UNIQUE NOT NULL,
    phone         TEXT,
    available_days TEXT DEFAULT 'Mon,Tue,Wed,Thu,Fri',
    start_time    TEXT DEFAULT '09:00',
    end_time      TEXT DEFAULT '17:00',
    fee           REAL DEFAULT 500,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    patient_id   INTEGER NOT NULL,
    doctor_id    INTEGER NOT NULL,
    appt_date    TEXT NOT NULL,
    appt_time    TEXT NOT NULL,
    reason       TEXT,
    status       TEXT DEFAULT 'Scheduled',
    notes        TEXT,
    reminder_sent INTEGER DEFAULT 0,
    created_at   TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
    FOREIGN KEY (doctor_id)  REFERENCES doctors(id)  ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id INTEGER NOT NULL,
    patient_id     INTEGER NOT NULL,
    doctor_id      INTEGER NOT NULL,
    medicine_name  TEXT NOT NULL,
    dosage         TEXT NOT NULL,
    duration       TEXT NOT NULL,
    instructions   TEXT,
    issued_date    TEXT DEFAULT (date('now')),
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id)     REFERENCES patients(id)     ON DELETE CASCADE,
    FOREIGN KEY (doctor_id)      REFERENCES doctors(id)      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reminders (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id INTEGER NOT NULL,
    reminder_time  TEXT NOT NULL,
    message        TEXT,
    is_sent        INTEGER DEFAULT 0,
    created_at     TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE CASCADE
  );
`);

// ─────────────────────────────────────────────
//  SEED DEMO DATA (only if tables are empty)
// ─────────────────────────────────────────────
const doctorCount = db.prepare('SELECT COUNT(*) as c FROM doctors').get().c;
if (doctorCount === 0) {
  const insertDoctor = db.prepare(`
    INSERT INTO doctors (name, specialization, email, phone, available_days, fee)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  [
    ['Dr. Arjun Mehta',    'Cardiologist',      'arjun.mehta@medclinic.com',   '9876543210', 'Mon,Wed,Fri',         1200],
    ['Dr. Priya Nair',     'Dermatologist',     'priya.nair@medclinic.com',    '9876543211', 'Tue,Thu,Sat',          800],
    ['Dr. Siddharth Rao',  'Neurologist',       'sid.rao@medclinic.com',       '9876543212', 'Mon,Tue,Wed,Thu,Fri', 1500],
    ['Dr. Kavya Sharma',   'General Physician', 'kavya.sharma@medclinic.com',  '9876543213', 'Mon,Tue,Wed,Thu,Fri',  500],
    ['Dr. Rohan Gupta',    'Orthopedist',       'rohan.gupta@medclinic.com',   '9876543214', 'Wed,Thu,Fri,Sat',     1000],
    ['Dr. Ananya Pillai',  'Pediatrician',      'ananya.pillai@medclinic.com', '9876543215', 'Mon,Wed,Fri,Sat',      700],
  ].forEach(d => insertDoctor.run(...d));

  const insertPatient = db.prepare(`
    INSERT INTO patients (name, email, phone, dob, gender, blood_group, address)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  [
    ['Aarav Kumar',  'aarav@demo.com',  '9123456780', '1990-04-15', 'Male',   'O+',  'Mumbai, MH'],
    ['Diya Patel',   'diya@demo.com',   '9123456781', '1985-08-22', 'Female', 'A+',  'Pune, MH'],
    ['Vikram Singh', 'vikram@demo.com', '9123456782', '1978-11-30', 'Male',   'B-',  'Delhi'],
  ].forEach(p => insertPatient.run(...p));

  const insertAppt = db.prepare(`
    INSERT INTO appointments (patient_id, doctor_id, appt_date, appt_time, reason, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertAppt.run(1, 1, '2026-05-10', '10:00', 'Chest pain checkup', 'Scheduled');
  insertAppt.run(2, 2, '2026-05-11', '14:00', 'Skin rash', 'Scheduled');
  insertAppt.run(3, 4, '2026-04-28', '09:30', 'General checkup', 'Completed');

  const insertRx = db.prepare(`
    INSERT INTO prescriptions (appointment_id, patient_id, doctor_id, medicine_name, dosage, duration, instructions)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertRx.run(3, 3, 4, 'Paracetamol 500mg', '1 tablet', '5 days', 'Take after meals');
  insertRx.run(3, 3, 4, 'Vitamin C',         '1 tablet', '30 days','Take in morning');
}

module.exports = db;
