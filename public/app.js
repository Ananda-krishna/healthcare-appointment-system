/* ════════════════════════════════════════════
   MedConnect — Frontend Application Logic
════════════════════════════════════════════ */

const API = '';  // same-origin, express serves /api

// ─────────────────────────────────────────────
//  ROUTER
// ─────────────────────────────────────────────
const pages   = document.querySelectorAll('.page');
const navItems= document.querySelectorAll('.nav-item');

function showPage(name) {
  pages.forEach(p => p.classList.remove('active'));
  navItems.forEach(n => n.classList.remove('active'));
  const page = document.getElementById('page-' + name);
  const nav  = document.getElementById('nav-'  + name);
  if (page) page.classList.add('active');
  if (nav)  nav.classList.add('active');
  document.getElementById('page-title').textContent =
    nav ? nav.querySelector('span:last-child').textContent : name;

  // Load data for the page
  const loaders = {
    dashboard:    loadDashboard,
    patients:     loadPatients,
    doctors:      loadDoctors,
    appointments: loadAppointments,
    book:         loadBookForm,
    prescriptions:loadPrescriptions,
    reminders:    loadReminders,
  };
  if (loaders[name]) loaders[name]();
}

navItems.forEach(item => {
  item.addEventListener('click', e => {
    e.preventDefault();
    showPage(item.dataset.page);
    if (window.innerWidth <= 768) sidebar.classList.remove('open');
  });
});

// Sidebar toggle (mobile)
const sidebar = document.getElementById('sidebar');
document.getElementById('menu-toggle').addEventListener('click', () => {
  sidebar.classList.toggle('open');
});

// ─────────────────────────────────────────────
//  LIVE CLOCK
// ─────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  document.getElementById('live-time').textContent =
    now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) +
    '  ' + now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
setInterval(updateClock, 1000);
updateClock();

// ─────────────────────────────────────────────
//  TOAST
// ─────────────────────────────────────────────
let toastTimer;
function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast toast-${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3500);
}

// ─────────────────────────────────────────────
//  MODALS
// ─────────────────────────────────────────────
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

document.querySelectorAll('.modal-close, [data-modal]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.modal));
});

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.add('hidden');
  });
});

// ─────────────────────────────────────────────
//  API HELPERS
// ─────────────────────────────────────────────
async function apiFetch(path, opts = {}) {
  const res = await fetch(API + path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  return res.json();
}

function statusBadge(status) {
  const map = {
    Scheduled: 'badge-scheduled',
    Completed:  'badge-completed',
    Cancelled:  'badge-cancelled',
  };
  return `<span class="badge ${map[status] || 'badge-pending'}">${status}</span>`;
}

function emptyState(icon, msg) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><p>${msg}</p></div>`;
}

// ─────────────────────────────────────────────
//  DASHBOARD
// ─────────────────────────────────────────────
async function loadDashboard() {
  const [stats, appts] = await Promise.all([
    apiFetch('/api/stats'),
    apiFetch('/api/appointments'),
  ]);
  document.getElementById('s-patients').textContent  = stats.totalPatients;
  document.getElementById('s-doctors').textContent   = stats.totalDoctors;
  document.getElementById('s-today').textContent     = stats.todayAppts;
  document.getElementById('s-pending').textContent   = stats.pendingAppts;
  document.getElementById('s-completed').textContent = stats.completedAppts;
  document.getElementById('s-rx').textContent        = stats.totalPrescriptions;

  const recent = appts.slice(0, 8);
  const wrap = document.getElementById('dash-appt-table');
  if (!recent.length) { wrap.innerHTML = emptyState('📅','No appointments yet'); return; }
  wrap.innerHTML = `
    <table>
      <thead><tr>
        <th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Status</th>
      </tr></thead>
      <tbody>
        ${recent.map(a => `
          <tr>
            <td class="td-name">${a.patient_name}</td>
            <td>${a.doctor_name}</td>
            <td>${formatDate(a.appt_date)}</td>
            <td>${a.appt_time}</td>
            <td>${statusBadge(a.status)}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ─────────────────────────────────────────────
//  PATIENTS
// ─────────────────────────────────────────────
let allPatients = [];

async function loadPatients() {
  allPatients = await apiFetch('/api/patients');
  renderPatients(allPatients);
}

function renderPatients(list) {
  const wrap = document.getElementById('patients-table');
  if (!list.length) { wrap.innerHTML = emptyState('👤','No patients registered yet'); return; }
  wrap.innerHTML = `
    <table>
      <thead><tr>
        <th>#</th><th>Name</th><th>Email</th><th>Phone</th>
        <th>Gender</th><th>Blood Group</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${list.map(p => `
          <tr>
            <td>${p.id}</td>
            <td class="td-name">${p.name}</td>
            <td>${p.email}</td>
            <td>${p.phone || '—'}</td>
            <td>${p.gender || '—'}</td>
            <td><span class="badge badge-scheduled">${p.blood_group || '—'}</span></td>
            <td>
              <button class="action-btn btn-delete" onclick="deletePatient(${p.id})">🗑 Delete</button>
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

document.getElementById('patient-search').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  renderPatients(allPatients.filter(p =>
    p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)
  ));
});

document.getElementById('open-patient-modal').addEventListener('click', () => openModal('patient-modal'));

document.getElementById('patient-form').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {
    name: document.getElementById('p-name').value,
    email: document.getElementById('p-email').value,
    phone: document.getElementById('p-phone').value,
    dob: document.getElementById('p-dob').value,
    gender: document.getElementById('p-gender').value,
    blood_group: document.getElementById('p-blood').value,
    address: document.getElementById('p-address').value,
  };
  const res = await apiFetch('/api/patients', { method:'POST', body: JSON.stringify(body) });
  if (res.error) { showToast('❌ ' + res.error, 'error'); return; }
  showToast('✅ Patient registered!', 'success');
  closeModal('patient-modal');
  e.target.reset();
  loadPatients();
});

async function deletePatient(id) {
  if (!confirm('Delete this patient? All their appointments will also be removed.')) return;
  await apiFetch('/api/patients/' + id, { method: 'DELETE' });
  showToast('🗑 Patient deleted', 'info');
  loadPatients();
}

// ─────────────────────────────────────────────
//  DOCTORS
// ─────────────────────────────────────────────
async function loadDoctors() {
  const doctors = await apiFetch('/api/doctors');
  const grid = document.getElementById('doctors-grid');
  if (!doctors.length) { grid.innerHTML = emptyState('🩺','No doctors added yet'); return; }
  grid.innerHTML = doctors.map(d => `
    <div class="doctor-card">
      <div class="doc-avatar">${d.name.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>
      <div class="doc-name">${d.name}</div>
      <div class="doc-spec">${d.specialization}</div>
      <div class="doc-detail">📞 ${d.phone || 'N/A'}</div>
      <div class="doc-detail">📅 ${d.available_days}</div>
      <div class="doc-detail">🕐 ${d.start_time} – ${d.end_time}</div>
      <div class="doc-fee">₹${d.fee} / visit</div>
    </div>`).join('');
}

document.getElementById('open-doctor-modal').addEventListener('click', () => openModal('doctor-modal'));

document.getElementById('doctor-form').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {
    name:           document.getElementById('d-name').value,
    specialization: document.getElementById('d-spec').value,
    email:          document.getElementById('d-email').value,
    phone:          document.getElementById('d-phone').value,
    available_days: document.getElementById('d-days').value,
    fee:            parseFloat(document.getElementById('d-fee').value),
  };
  const res = await apiFetch('/api/doctors', { method:'POST', body: JSON.stringify(body) });
  if (res.error) { showToast('❌ ' + res.error, 'error'); return; }
  showToast('✅ Doctor added!', 'success');
  closeModal('doctor-modal');
  e.target.reset();
  loadDoctors();
});

// ─────────────────────────────────────────────
//  APPOINTMENTS
// ─────────────────────────────────────────────
let allAppointments = [];

async function loadAppointments() {
  allAppointments = await apiFetch('/api/appointments');
  renderAppointments(allAppointments);
}

function renderAppointments(list) {
  const wrap = document.getElementById('appointments-table');
  if (!list.length) { wrap.innerHTML = emptyState('📅','No appointments found'); return; }
  wrap.innerHTML = `
    <table>
      <thead><tr>
        <th>#</th><th>Patient</th><th>Doctor</th><th>Specialization</th>
        <th>Date</th><th>Time</th><th>Reason</th><th>Status</th><th>Actions</th>
      </tr></thead>
      <tbody>
        ${list.map(a => `
          <tr>
            <td>${a.id}</td>
            <td class="td-name">${a.patient_name}</td>
            <td>${a.doctor_name}</td>
            <td><span class="badge badge-pending">${a.specialization}</span></td>
            <td>${formatDate(a.appt_date)}</td>
            <td>${a.appt_time}</td>
            <td>${a.reason || '—'}</td>
            <td>${statusBadge(a.status)}</td>
            <td>
              ${a.status === 'Scheduled' ? `
                <button class="action-btn btn-complete" onclick="updateApptStatus(${a.id},'Completed')">✅</button>
                <button class="action-btn btn-cancel"   onclick="updateApptStatus(${a.id},'Cancelled')">✕</button>
                <button class="action-btn btn-rx"       onclick="openRxModal(${a.id},${a.patient_id},${a.doctor_id})">💊</button>
              ` : '—'}
            </td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

document.getElementById('appt-status-filter').addEventListener('change', e => {
  const val = e.target.value;
  renderAppointments(val ? allAppointments.filter(a => a.status === val) : allAppointments);
});

async function updateApptStatus(id, status) {
  await apiFetch(`/api/appointments/${id}/status`, {
    method: 'PATCH', body: JSON.stringify({ status })
  });
  showToast(`📋 Appointment marked as ${status}`, 'success');
  loadAppointments();
  loadDashboard();
}

// ─────────────────────────────────────────────
//  BOOK APPOINTMENT
// ─────────────────────────────────────────────
async function loadBookForm() {
  const [patients, doctors] = await Promise.all([
    apiFetch('/api/patients'),
    apiFetch('/api/doctors'),
  ]);

  const pSel = document.getElementById('b-patient');
  const dSel = document.getElementById('b-doctor');

  pSel.innerHTML = '<option value="">Select patient…</option>' +
    patients.map(p => `<option value="${p.id}">${p.name} (${p.email})</option>`).join('');

  dSel.innerHTML = '<option value="">Select doctor…</option>' +
    doctors.map(d => `<option value="${d.id}">Dr. ${d.name.replace(/^Dr\.\s*/i,'')} — ${d.specialization}</option>`).join('');

  // Set min date to today
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('b-date').min = today;
}

document.getElementById('book-form').addEventListener('submit', async e => {
  e.preventDefault();
  const feedback = document.getElementById('book-feedback');
  feedback.className = 'feedback-box hidden';

  const body = {
    patient_id: parseInt(document.getElementById('b-patient').value),
    doctor_id:  parseInt(document.getElementById('b-doctor').value),
    appt_date:  document.getElementById('b-date').value,
    appt_time:  document.getElementById('b-time').value,
    reason:     document.getElementById('b-reason').value,
  };

  const btn = document.getElementById('book-btn');
  btn.disabled = true;
  btn.textContent = '⏳ Booking…';

  const res = await apiFetch('/api/appointments', { method:'POST', body: JSON.stringify(body) });

  btn.disabled = false;
  btn.textContent = '📅 Confirm Booking';

  if (res.error) {
    feedback.className = 'feedback-box feedback-error';
    feedback.textContent = '❌ ' + res.error;
    return;
  }

  feedback.className = 'feedback-box feedback-success';
  feedback.textContent = `✅ Appointment booked! ID: #${res.id}. A reminder has been set for the day before.`;
  e.target.reset();
  showToast('🎉 Appointment confirmed!', 'success');
});

// ─────────────────────────────────────────────
//  PRESCRIPTIONS
// ─────────────────────────────────────────────
async function loadPrescriptions() {
  const [rxList, patients] = await Promise.all([
    apiFetch('/api/prescriptions'),
    apiFetch('/api/patients'),
  ]);

  // Populate filter
  const filter = document.getElementById('rx-patient-filter');
  filter.innerHTML = '<option value="">All Patients</option>' +
    patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('');

  renderPrescriptions(rxList);

  filter.onchange = async () => {
    const pid = filter.value;
    const data = pid
      ? await apiFetch('/api/prescriptions/patient/' + pid)
      : await apiFetch('/api/prescriptions');
    renderPrescriptions(data);
  };
}

function renderPrescriptions(list) {
  const wrap = document.getElementById('prescriptions-table');
  if (!list.length) { wrap.innerHTML = emptyState('💊','No prescriptions found'); return; }
  wrap.innerHTML = `
    <table>
      <thead><tr>
        <th>#</th><th>Patient</th><th>Doctor</th><th>Medicine</th>
        <th>Dosage</th><th>Duration</th><th>Instructions</th><th>Date</th>
      </tr></thead>
      <tbody>
        ${list.map(r => `
          <tr>
            <td>${r.id}</td>
            <td class="td-name">${r.patient_name || '—'}</td>
            <td>${r.doctor_name}</td>
            <td style="font-weight:600;color:#a78bfa">${r.medicine_name}</td>
            <td>${r.dosage}</td>
            <td>${r.duration}</td>
            <td>${r.instructions || '—'}</td>
            <td>${formatDate(r.issued_date)}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ─────────────────────────────────────────────
//  PRESCRIPTION MODAL (from Appointments page)
// ─────────────────────────────────────────────
function openRxModal(apptId, patientId, doctorId) {
  document.getElementById('rx-appt-id').value    = apptId;
  document.getElementById('rx-patient-id').value = patientId;
  document.getElementById('rx-doctor-id').value  = doctorId;
  openModal('rx-modal');
}

document.getElementById('rx-form').addEventListener('submit', async e => {
  e.preventDefault();
  const body = {
    appointment_id: parseInt(document.getElementById('rx-appt-id').value),
    patient_id:     parseInt(document.getElementById('rx-patient-id').value),
    doctor_id:      parseInt(document.getElementById('rx-doctor-id').value),
    medicine_name:  document.getElementById('rx-medicine').value,
    dosage:         document.getElementById('rx-dosage').value,
    duration:       document.getElementById('rx-duration').value,
    instructions:   document.getElementById('rx-instructions').value,
  };
  const res = await apiFetch('/api/prescriptions', { method:'POST', body: JSON.stringify(body) });
  if (res.error) { showToast('❌ ' + res.error, 'error'); return; }
  showToast('💊 Prescription saved!', 'success');
  closeModal('rx-modal');
  e.target.reset();
});

// ─────────────────────────────────────────────
//  REMINDERS
// ─────────────────────────────────────────────
async function loadReminders() {
  const reminders = await apiFetch('/api/reminders');
  const wrap = document.getElementById('reminders-table');
  if (!reminders.length) { wrap.innerHTML = emptyState('🔔','No reminders scheduled'); return; }
  wrap.innerHTML = `
    <table>
      <thead><tr>
        <th>#</th><th>Patient</th><th>Doctor</th>
        <th>Appointment</th><th>Reminder Time</th><th>Message</th><th>Status</th>
      </tr></thead>
      <tbody>
        ${reminders.map(r => `
          <tr>
            <td>${r.id}</td>
            <td class="td-name">${r.patient_name}</td>
            <td>${r.doctor_name}</td>
            <td>${formatDate(r.appt_date)} ${r.appt_time}</td>
            <td>${formatDateTime(r.reminder_time)}</td>
            <td>${r.message}</td>
            <td>${r.is_sent
              ? '<span class="badge badge-sent">✅ Sent</span>'
              : '<span class="badge badge-pending">⏳ Pending</span>'}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ─────────────────────────────────────────────
//  DATE FORMATTING
// ─────────────────────────────────────────────
function formatDate(str) {
  if (!str) return '—';
  const d = new Date(str + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' });
}

function formatDateTime(str) {
  if (!str) return '—';
  const d = new Date(str.replace(' ', 'T'));
  return d.toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

// ─────────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────────

// Wait for login
document.getElementById('login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const loginPage = document.getElementById('login-page');
  const appContainer = document.getElementById('app-container');
  
  // Basic mock authentication transition
  loginPage.style.opacity = '0';
  setTimeout(() => {
    loginPage.style.display = 'none';
    appContainer.style.display = 'flex';
    appContainer.style.animation = 'fadeIn 0.5s ease';
    appContainer.style.width = '100%';
    
    // Initialize Dashboard after login
    showPage('dashboard');
  }, 500);
});
