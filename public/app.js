(() => {
  'use strict';

  const STORAGE_KEY = 'hark.appointments.v1';
  const rates = { chip: 89, crack: 179, replacement: 349, side: 229, unsure: 89 };
  const windows = [
    ['08:00', '8:00–10:00 AM'],
    ['10:00', '10:00 AM–12:00 PM'],
    ['12:00', '12:00–2:00 PM'],
    ['14:00', '2:00–4:00 PM'],
    ['16:00', '4:00–6:00 PM'],
  ];
  const form = document.getElementById('booking-form');
  const dateInput = document.getElementById('date');
  const timeSelect = document.getElementById('time');
  const serviceSelect = document.getElementById('service');
  const message = document.getElementById('form-message');
  const list = document.getElementById('appointment-list');
  const clearButton = document.getElementById('clear-appointments');

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  dateInput.min = localDateString(new Date());
  dateInput.value = localDateString(new Date(Date.now() + 86400000));
  document.getElementById('year').textContent = new Date().getFullYear();

  function readAppointments() {
    try {
      const entries = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(entries) ? entries : [];
    } catch (error) {
      return [];
    }
  }

  function writeAppointments(appointments) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
      return true;
    } catch (error) {
      message.textContent = 'Could not save your appointment in this browser. Check available storage and try again.';
      return false;
    }
  }

  function formatDate(dateString) {
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    });
  }

  function fillTimeWindows() {
    const selected = timeSelect.value;
    const date = dateInput.value;
    const booked = new Set(readAppointments()
      .filter((appointment) => appointment.date === date)
      .map((appointment) => appointment.time));
    timeSelect.replaceChildren();
    windows.forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = booked.has(value) ? `${label} — already requested` : label;
      option.disabled = booked.has(value);
      timeSelect.append(option);
    });
    const available = Array.from(timeSelect.options).find((option) => !option.disabled);
    if (available) timeSelect.value = windows.some(([value]) => value === selected && !booked.has(value)) ? selected : available.value;
  }

  function updateEstimate() {
    document.getElementById('estimate').textContent = `$${rates[serviceSelect.value] || rates.unsure}`;
  }

  function safeText(value) {
    return String(value || '').replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[character]);
  }

  function renderAppointments() {
    const appointments = readAppointments().sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
    clearButton.hidden = appointments.length === 0;
    if (!appointments.length) {
      list.innerHTML = '<div class="empty-state">No appointments yet. Your confirmed requests will appear here.</div>';
      return;
    }
    list.innerHTML = appointments.map((appointment) => `
      <article class="appointment-card">
        <div><h3>${safeText(appointment.name)}</h3><p>${safeText(appointment.vehicle)} · ${safeText(appointment.serviceLabel)}</p></div>
        <span class="appointment-status">Requested</span>
        <div class="appointment-meta"><p>${safeText(formatDate(appointment.date))} · ${safeText(appointment.timeLabel)}<br>${safeText(appointment.address)}<br>${safeText(appointment.phone)}</p><button class="cancel-button" type="button" data-id="${safeText(appointment.id)}" aria-label="Remove appointment for ${safeText(appointment.name)}">Remove</button></div>
      </article>`).join('');
  }

  dateInput.addEventListener('change', fillTimeWindows);
  serviceSelect.addEventListener('change', updateEstimate);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    message.textContent = '';
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const date = String(data.get('date'));
    const time = String(data.get('time'));
    const appointments = readAppointments();
    if (date < localDateString(new Date())) {
      message.textContent = 'Choose today or a future date for your appointment.';
      return;
    }
    if (appointments.some((appointment) => appointment.date === date && appointment.time === time)) {
      message.textContent = 'That arrival window was just requested. Please select another time.';
      fillTimeWindows();
      return;
    }
    const service = String(data.get('service'));
    const appointment = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: String(data.get('name')).trim(),
      phone: String(data.get('phone')).trim(),
      vehicle: String(data.get('vehicle')).trim(),
      service,
      serviceLabel: serviceSelect.options[serviceSelect.selectedIndex].text,
      damage: String(data.get('damage') || '').trim(),
      date,
      time,
      timeLabel: windows.find(([value]) => value === time)?.[1] || time,
      address: String(data.get('address')).trim(),
      notes: String(data.get('notes') || '').trim(),
      estimate: rates[service] || rates.unsure,
    };
    appointments.push(appointment);
    if (!writeAppointments(appointments)) return;
    renderAppointments();
    fillTimeWindows();
    message.textContent = `Appointment request saved for ${formatDate(date)} (${appointment.timeLabel}). Hark has not been notified.`;
    form.reset();
    dateInput.value = date;
    dateInput.min = localDateString(new Date());
    updateEstimate();
    fillTimeWindows();
  });

  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    const appointments = readAppointments().filter((appointment) => appointment.id !== button.dataset.id);
    if (!writeAppointments(appointments)) return;
    message.textContent = 'Appointment removed from this browser.';
    renderAppointments();
    fillTimeWindows();
  });

  clearButton.addEventListener('click', () => {
    if (!window.confirm('Remove all appointments saved in this browser?')) return;
    if (!writeAppointments([])) return;
    message.textContent = 'All local appointments have been removed.';
    renderAppointments();
    fillTimeWindows();
  });

  updateEstimate();
  fillTimeWindows();
  renderAppointments();
})();
