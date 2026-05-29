// HealthFinder — Appointment Booking & Digital Ticket Module

let activeBookings = [];
let onBookingsCountChangeCallback = null;

/**
 * Configure callback for bookings count change notification
 */
function setBookingsCallback(callback) {
  onBookingsCountChangeCallback = callback;
}

/**
 * Fetch all active bookings from API and render them in the DOM container
 */
async function loadBookings(containerId) {
  try {
    const res = await fetch('/api/bookings');
    if (!res.ok) throw new Error("Failed to load appointments");
    activeBookings = await res.ok ? await res.json() : [];
    
    if (onBookingsCountChangeCallback) {
      onBookingsCountChangeCallback(activeBookings.length);
    }

    renderBookingsList(containerId);
  } catch (err) {
    console.error("Booking error:", err);
  }
}

/**
 * Render bookings list into target container
 */
function renderBookingsList(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (activeBookings.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <p>No upcoming appointments booked.</p>
      </div>`;
    return;
  }

  container.innerHTML = activeBookings.map(b => {
    // Formatting date
    const d = new Date(b.date);
    const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    
    return `
      <div class="booking-item-card">
        <div class="booking-item-header">
          <span class="booking-ref">${b.ref_code}</span>
          <button class="btn-cancel-booking" title="Cancel Appointment" onclick="cancelBooking('${b.id}', '${containerId}')">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
        <h4 style="margin: 0.15rem 0; font-size:0.95rem;">${b.doctor_name}</h4>
        <small style="color:var(--text-muted);">${b.doctor_category} · ${b.doctor_address}</small>
        <div style="display:flex; justify-content:space-between; margin-top:0.4rem; font-size:0.8rem; font-weight:600; color:var(--primary);">
          <span>${dateStr}</span>
          <span>${b.time_slot}</span>
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">
          <b>Patient:</b> ${b.patient_name} (${b.patient_age}y, ${b.patient_gender})
        </div>
      </div>`;
  }).join('');
}

/**
 * Handle date input change to fetch and list available slots
 */
async function loadAvailableSlots(serviceId, date, slotsContainerId) {
  const container = document.getElementById(slotsContainerId);
  if (!container) return;

  container.innerHTML = `<div style="grid-column: span 4; text-align:center; font-size:0.8rem; padding: 1rem; color: var(--text-muted);">Loading slots...</div>`;

  try {
    const res = await fetch(`/api/bookings/slots?service_id=${serviceId}&date=${date}`);
    if (!res.ok) throw new Error("Failed to load slots");
    
    const slots = await res.json();
    container.innerHTML = slots.map(s => {
      if (s.is_available) {
        return `<div class="slot-option" data-slot="${s.time}" onclick="selectSlot(this)">${s.time}</div>`;
      } else {
        return `<div class="slot-option unavailable" title="Booked out">${s.time}</div>`;
      }
    }).join('');
  } catch (err) {
    container.innerHTML = `<div style="grid-column: span 4; text-align:center; color: var(--danger); font-size:0.8rem; padding: 1rem;">Failed to load time slots.</div>`;
  }
}

/**
 * Toggle active class on slots
 */
function selectSlot(element) {
  const siblings = element.parentNode.querySelectorAll('.slot-option');
  siblings.forEach(s => s.classList.remove('selected'));
  element.classList.add('selected');
}

/**
 * Submit booking form to the API and render receipt ticket
 */
async function submitBooking(formElement, service, slotsContainerId, successModalId, ticketContainerId, listContainerId) {
  const selectedSlotEl = formElement.querySelector('.slot-option.selected');
  if (!selectedSlotEl) {
    alert("Please select a convenient time slot.");
    return;
  }

  const patient_name = formElement.querySelector('#patient_name').value.trim();
  const patient_age = parseInt(formElement.querySelector('#patient_age').value, 10);
  const patient_gender = formElement.querySelector('#patient_gender').value;
  const date = formElement.querySelector('#booking_date').value;
  const reason = formElement.querySelector('#booking_reason').value.trim();
  const time_slot = selectedSlotEl.getAttribute('data-slot');

  if (!patient_name) {
    alert("Patient name is required.");
    return;
  }

  const body = {
    service_id: service.id,
    doctor_name: service.name,
    doctor_category: service.category,
    doctor_address: service.address,
    patient_name,
    patient_age,
    patient_gender,
    date,
    time_slot,
    reason: reason || "General Checkup"
  };

  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      alert(data.error || "Slot conflict detected. Please select another slot.");
      // Reload slots to refresh
      await loadAvailableSlots(service.id, date, slotsContainerId);
      return;
    }

    // Success! Render Digital Ticket
    renderDigitalTicket(ticketContainerId, data.booking);
    
    // Close booking modal, open success ticket modal
    closeModal(formElement.closest('.modal-overlay').id);
    openModal(successModalId);
    
    // Reload bookings list
    loadBookings(listContainerId);
  } catch (err) {
    console.error("Booking error:", err);
    alert("An error occurred while booking. Please try again.");
  }
}

/**
 * Cancel a booking
 */
async function cancelBooking(bookingId, listContainerId) {
  if (!confirm("Are you sure you want to cancel this appointment?")) return;

  try {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE'
    });

    if (res.ok) {
      loadBookings(listContainerId);
    } else {
      alert("Failed to cancel booking.");
    }
  } catch (err) {
    console.error("Cancel booking error:", err);
  }
}

/**
 * Generate a deterministic high-fidelity 11x11 Grid representing a QR Code offline
 */
function renderPseudoQRCode(containerId, refCode) {
  const container = document.getElementById(containerId);
  if (!container) return;

  // Let's clear container
  container.innerHTML = '';

  // 11x11 grid matrix
  const size = 11;
  const matrix = Array(size).fill(null).map(() => Array(size).fill(0));

  // Helper to draw standard 3x3 finder corner squares
  // Top-left finder (starts 0, 0)
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 0 || r === 2 || c === 0 || c === 2) matrix[r][c] = 1;
    }
  }
  matrix[1][1] = 1;

  // Top-right finder (starts 0, 8)
  for (let r = 0; r < 3; r++) {
    for (let c = 8; c < 11; c++) {
      const mc = c - 8;
      if (r === 0 || r === 2 || mc === 0 || mc === 2) matrix[r][c] = 1;
    }
  }
  matrix[1][9] = 1;

  // Bottom-left finder (starts 8, 0)
  for (let r = 8; r < 11; r++) {
    const mr = r - 8;
    for (let c = 0; c < 3; c++) {
      if (mr === 0 || mr === 2 || c === 0 || c === 2) matrix[r][c] = 1;
    }
  }
  matrix[9][1] = 1;

  // Simple string hashing to fill rest of the matrix deterministically
  let hash = 0;
  for (let i = 0; i < refCode.length; i++) {
    hash = refCode.charCodeAt(i) + ((hash << 5) - hash);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Don't overwrite finder patterns (corners)
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c > 6;
      const inBottomLeft = r > 6 && c < 4;

      if (!inTopLeft && !inTopRight && !inBottomLeft) {
        // Deterministic bit extraction
        const bitIndex = (r * size + c) % 32;
        const val = (hash >> bitIndex) & 1;
        matrix[r][c] = val;
      }
    }
  }

  // Draw into DOM
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const pixel = document.createElement('div');
      pixel.className = 'qr-pixel' + (matrix[r][c] === 1 ? ' active' : '');
      container.appendChild(pixel);
    }
  }
}

/**
 * Render the Digital Appointment Slip
 */
function renderDigitalTicket(containerId, booking) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const d = new Date(booking.date);
  const dateStr = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  container.innerHTML = `
    <div class="ticket">
      <div class="ticket-header">
        <h3>APPOINTMENT CONFIRMED</h3>
        <p>HealthFinder Digital Boarding Pass</p>
      </div>
      <div class="ticket-body">
        <div class="ticket-row">
          <span class="ticket-label">Ref Code</span>
          <span class="ticket-val ticket-ref-code" style="color:var(--primary); font-weight:800;">${booking.ref_code}</span>
        </div>
        <div class="ticket-row">
          <span class="ticket-label">Patient</span>
          <span class="ticket-val">${booking.patient_name} (${booking.patient_age}y, ${booking.patient_gender})</span>
        </div>
        <div class="ticket-row">
          <span class="ticket-label">Doctor</span>
          <span class="ticket-val">${booking.doctor_name}</span>
        </div>
        <div class="ticket-row">
          <span class="ticket-label">Specialty</span>
          <span class="ticket-val">${booking.doctor_category}</span>
        </div>
        <div class="ticket-row">
          <span class="ticket-label">Clinic Address</span>
          <span class="ticket-val" style="max-width: 200px;">${booking.doctor_address}</span>
        </div>
        <div class="ticket-row">
          <span class="ticket-label">Date & Time</span>
          <span class="ticket-val" style="color:#10b981; font-weight:700;">${dateStr}<br>${booking.time_slot}</span>
        </div>
        
        <div class="ticket-qr-section">
          <div class="qr-canvas-placeholder" id="ticket-qr-grid"></div>
          <small style="font-size:0.65rem; color:#64748b; font-weight:700; text-transform:uppercase;">Scan at clinic check-in desk</small>
        </div>
      </div>
      <div class="ticket-footer-cutout"></div>
    </div>`;

  // Render the high fidelity deterministic pseudo QR code in the grid
  renderPseudoQRCode('ticket-qr-grid', booking.ref_code);
}
