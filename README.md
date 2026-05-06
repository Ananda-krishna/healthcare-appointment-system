# 🏥 MedConnect — Healthcare Appointment System

A full-stack **Healthcare Appointment System** built with **Node.js + Express + SQLite** backend and a premium **dark-mode HTML/CSS/JS** frontend. Runs entirely locally — no cloud setup required.

---

## 📁 Project Structure

```
healthcare-appointment-system/
├── server.js          ← Express REST API server
├── database.js        ← SQLite schema + seed data
├── package.json
├── healthcare.db      ← Auto-created SQLite database
├── public/
│   ├── index.html     ← Main SPA frontend
│   ├── styles.css     ← Premium dark-mode CSS
│   └── app.js         ← Frontend logic (routing, API calls)
└── .vscode/
    ├── launch.json    ← One-click run in VS Code
    └── settings.json  ← Editor preferences
```

---

## 🗄️ Database Tables

| Table           | Description                              |
|-----------------|------------------------------------------|
| `patients`      | Patient registration & profile info      |
| `doctors`       | Doctor profiles, specialization, schedule|
| `appointments`  | Bookings linking patients & doctors      |
| `prescriptions` | Medicines issued per appointment         |
| `reminders`     | Auto-generated appointment reminders     |

---

## ✨ Features

- 📊 **Dashboard** — Live stats: total patients, doctors, today's appointments
- 👤 **Patient Management** — Register, search, and delete patients
- 🩺 **Doctor Directory** — Card-based view with specialization, schedule & fee
- 📅 **Appointment Booking** — Slot conflict detection, auto-reminder creation
- 💊 **Prescription History** — Filter prescriptions by patient
- 🔔 **Reminders** — Auto-set 1 day before each appointment (checked every minute via cron)
- 🌙 **Premium Dark UI** — Glassmorphism, animations, fully responsive

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher
- [VS Code](https://code.visualstudio.com/)

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Server

**Option A — Terminal:**
```bash
npm start
```

**Option B — VS Code:**
Press `F5` or go to **Run → Start Debugging** → select **▶ Run MedConnect Server**

**Option C — Auto-reload during development:**
```bash
npm run dev
```

### 3. Open the App
Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🔌 REST API Endpoints

| Method | Endpoint                          | Description                   |
|--------|-----------------------------------|-------------------------------|
| GET    | `/api/stats`                      | Dashboard statistics          |
| GET    | `/api/patients`                   | List all patients             |
| POST   | `/api/patients`                   | Register new patient          |
| DELETE | `/api/patients/:id`               | Delete patient                |
| GET    | `/api/doctors`                    | List all doctors              |
| POST   | `/api/doctors`                    | Add new doctor                |
| GET    | `/api/appointments`               | List all appointments         |
| POST   | `/api/appointments`               | Book new appointment          |
| PATCH  | `/api/appointments/:id/status`    | Update status (Complete/Cancel)|
| GET    | `/api/prescriptions`              | All prescriptions             |
| GET    | `/api/prescriptions/patient/:id`  | Patient prescription history  |
| POST   | `/api/prescriptions`              | Add prescription              |
| GET    | `/api/reminders`                  | List all reminders            |

---

## 🛠️ Tech Stack

| Layer    | Technology                          |
|----------|-------------------------------------|
| Backend  | Node.js, Express.js                 |
| Database | SQLite via `better-sqlite3`         |
| Scheduler| `node-cron` (reminder checking)     |
| Frontend | Vanilla HTML, CSS, JavaScript       |
| Fonts    | Google Fonts — Inter                |

---

## 📸 Pages

- **Dashboard** — Stats overview + recent appointments table
- **Patients** — Searchable patient registry
- **Doctors** — Card grid with availability info
- **Appointments** — Full list with complete/cancel/prescription actions
- **Book Appointment** — Form with slot conflict check
- **Prescriptions** — Filterable medicine history
- **Reminders** — Status of all scheduled reminders

---

> Built for Visual Studio Code. All data stored locally in `healthcare.db`.
