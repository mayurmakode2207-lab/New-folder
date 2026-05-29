// HealthFinder — Main Frontend Glue Controller

let currentCity = "New York";
let activeCategory = "";
let fetchedServices = [];

// Standard categories registry with custom icons
const CATEGORIES = [
  { name: "All", icon: "🩺", filterVal: "" },
  { name: "Hospital", icon: "🏥", filterVal: "Hospital" },
  { name: "Blood Bank", icon: "🩸", filterVal: "Blood Bank" },
  { name: "General Physician", icon: "👨‍⚕️", filterVal: "General Physician" },
  { name: "Eye Specialist", icon: "👁️", filterVal: "Eye Specialist" },
  { name: "Orthopedic", icon: "🦴", filterVal: "Orthopedic" },
  { name: "Dentist", icon: "🦷", filterVal: "Dentist" },
  { name: "Cardiologist", icon: "❤️", filterVal: "Cardiologist" },
  { name: "Gynecologist", icon: "🤰", filterVal: "Gynecologist" },
  { name: "Pediatrician", icon: "👶", filterVal: "Pediatrician" },
];

/**
 * Bootstraps the application once the DOM is loaded
 */
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  setupEventListeners();
  renderCategorySlider();
  
  // Set default city and boot map
  const citySelect = document.getElementById("city-select");
  if (citySelect) {
    currentCity = citySelect.value;
    const opt = citySelect.options[citySelect.selectedIndex];
    const lat = parseFloat(opt.getAttribute("data-lat"));
    const lng = parseFloat(opt.getAttribute("data-lng"));
    const zoom = parseInt(opt.getAttribute("data-zoom"), 10);
    
    // Launch Leaflet
    initMap("map-canvas", lat, lng, zoom);
  }

  // Load existing bookings from API
  loadBookings("my-bookings-list");
  
  // Bind callback to update float bookings count badge
  setBookingsCallback((count) => {
    const badge = document.getElementById("bookings-count");
    if (badge) badge.innerText = count;
  });

  // Pull initial medical services list
  fetchServicesList();
  
  // Attempt browser geolocation for premium exact GPS tracking
  tryGeolocateUser();
});

/**
 * Handle browser geolocation trigger
 */
function tryGeolocateUser() {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const uLat = position.coords.latitude;
        const uLng = position.coords.longitude;
        console.log("GPS Location acquired successfully:", uLat, uLng);
        
        // Re-draw pulse user pin at exact GPS coordinates
        if (typeof _drawUserPin === 'function') {
          _drawUserPin(uLat, uLng);
        }
        
        // Optional: Re-fetch services using user's real location is handled by calculating haversine in static map
        // We will compute distances based on these coords dynamically
        recalculateAndPlotDistances(uLat, uLng);
      },
      (error) => {
        console.log("Geolocation permission declined or failed. Defaulting to city center coordinates.");
      },
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }
}

/**
 * Recalculate distance elements locally if the user shares their actual GPS coordinates
 */
function recalculateAndPlotDistances(lat, lng) {
  if (!fetchedServices || fetchedServices.length === 0) return;

  fetchedServices.forEach(s => {
    s.distance = calculateDistance(lat, lng, s.lat, s.lng);
  });

  // Sort: emergency first, then by actual GPS distance
  fetchedServices.sort((a, b) => (-a.is_emergency) - (-b.is_emergency) || a.distance - b.distance);

  // Render cards and update pins
  renderServiceCards();
  plotServices(fetchedServices, highlightActiveCard);
}

/**
 * Theme Initialiser (Light / Dark mode persistent check)
 */
function initTheme() {
  const savedTheme = localStorage.getItem("hf-theme") || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  
  const sunIcon = document.getElementById("theme-sun-icon");
  const moonIcon = document.getElementById("theme-moon-icon");
  
  if (savedTheme === "dark") {
    sunIcon.style.display = "none";
    moonIcon.style.display = "block";
  } else {
    sunIcon.style.display = "block";
    moonIcon.style.display = "none";
  }
}

/**
 * Theme toggle handler
 */
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("hf-theme", next);
  
  const sunIcon = document.getElementById("theme-sun-icon");
  const moonIcon = document.getElementById("theme-moon-icon");
  
  if (next === "dark") {
    sunIcon.style.display = "none";
    moonIcon.style.display = "block";
  } else {
    sunIcon.style.display = "block";
    moonIcon.style.display = "none";
  }
}

/**
 * Set up DOM event listener bindings
 */
function setupEventListeners() {
  // Theme Switch
  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);

  // City Selector
  document.getElementById("city-select").addEventListener("change", (e) => {
    currentCity = e.target.value;
    const opt = e.target.options[e.target.selectedIndex];
    const lat = parseFloat(opt.getAttribute("data-lat"));
    const lng = parseFloat(opt.getAttribute("data-lng"));
    const zoom = parseInt(opt.getAttribute("data-zoom"), 10);
    
    // Focus map to new city center coords
    initMap("map-canvas", lat, lng, zoom);
    
    // Clear triage alert warning on city swap
    clearSOSAlert();
    
    // Pull city listing
    fetchServicesList();
  });

  // Search input with 300ms bounce delay
  let searchTimeout = null;
  document.getElementById("main-search").addEventListener("input", (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      fetchServicesList();
    }, 300);
  });

  // Distance range slider
  const distRange = document.getElementById("distance-range");
  const distVal = document.getElementById("distance-val");
  distRange.addEventListener("input", (e) => {
    distVal.innerText = e.target.value;
  });
  distRange.addEventListener("change", () => {
    fetchServicesList();
  });

  // Rating range slider
  const rateRange = document.getElementById("rating-range");
  const rateVal = document.getElementById("rating-val");
  rateRange.addEventListener("input", (e) => {
    rateVal.innerText = parseFloat(e.target.value).toFixed(1);
  });
  rateRange.addEventListener("change", () => {
    fetchServicesList();
  });

  // Open Now Checkbox
  document.getElementById("open-now-check").addEventListener("change", () => {
    fetchServicesList();
  });

  // Clear Filters
  document.getElementById("clear-filters").addEventListener("click", () => {
    document.getElementById("main-search").value = "";
    document.getElementById("distance-range").value = 25;
    document.getElementById("distance-val").innerText = "25";
    document.getElementById("rating-range").value = 0;
    document.getElementById("rating-val").innerText = "0.0";
    document.getElementById("open-now-check").checked = false;
    
    // Reset category
    activeCategory = "";
    const chips = document.querySelectorAll(".category-card");
    chips.forEach(c => {
      if (c.getAttribute("data-cat") === "") c.classList.add("active");
      else c.classList.remove("active");
    });

    clearSOSAlert();
    fetchServicesList();
  });
}

/**
 * Dynamic Categories Slider Drawer setup
 */
function renderCategorySlider() {
  const container = document.getElementById("categories-slider-container");
  if (!container) return;

  container.innerHTML = CATEGORIES.map(c => `
    <div class="category-card ${activeCategory === c.filterVal ? 'active' : ''}" data-cat="${c.filterVal}" onclick="selectCategory(this)">
      <div class="category-icon">${c.icon}</div>
      <span>${c.name}</span>
    </div>
  `).join('');
}

/**
 * Handles choosing/switching filter categories from chips list
 */
function selectCategory(element) {
  const siblings = element.parentNode.querySelectorAll('.category-card');
  siblings.forEach(s => s.classList.remove('active'));
  
  element.classList.add('active');
  activeCategory = element.getAttribute("data-cat");
  
  fetchServicesList();
}

/**
 * Pull and query listings from the Python Flask Backend API `/api/services`
 */
async function fetchServicesList() {
  const resultsCountEl = document.getElementById("results-count");
  if (resultsCountEl) resultsCountEl.innerText = "Searching...";

  const search = document.getElementById("main-search").value.trim();
  const maxDistance = document.getElementById("distance-range").value;
  const minRating = document.getElementById("rating-range").value;
  const openNow = document.getElementById("open-now-check").checked;

  let url = `/api/services?city=${encodeURIComponent(currentCity)}`;
  if (activeCategory) url += `&category=${encodeURIComponent(activeCategory)}`;
  if (search) url += `&search=${encodeURIComponent(search)}`;
  if (minRating > 0) url += `&min_rating=${minRating}`;
  if (openNow) url += `&open_now=true`;
  url += `&max_distance=${maxDistance}`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Search server returned an error state");
    
    fetchedServices = await res.json();
    
    // Update listings count
    if (resultsCountEl) {
      resultsCountEl.innerText = `${fetchedServices.length} found`;
    }

    // Render cards and pin Leaflet markers
    renderServiceCards();
    plotServices(fetchedServices, highlightActiveCard);
  } catch (err) {
    console.error("Fetch services error:", err);
    if (resultsCountEl) resultsCountEl.innerText = "Error";
    
    const list = document.getElementById("listings-list");
    if (list) {
      list.innerHTML = `
        <div class="empty-state">
          <span style="color: var(--danger); font-size: 2rem;">🚨</span>
          <p>Failed to load medical services from the server. Check if Flask is running.</p>
        </div>`;
    }
  }
}

/**
 * Check if opening times are active (JS client redundancy check)
 */
function _isServiceOpen(open, close) {
  if (open === '00:00' && close === '24:00') return true;
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = open.split(':').map(Number);
  const [ch, cm] = close.split(':').map(Number);
  const ov = oh * 60 + om, cv = ch * 60 + cm;
  return cv < ov ? (cur >= ov || cur <= cv) : (cur >= ov && cur <= cv);
}

/**
 * Injects service listing cards into the DOM
 */
function renderServiceCards() {
  const container = document.getElementById("listings-list");
  if (!container) return;

  if (fetchedServices.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <p>No listings match your selection criteria. Try adjusting the search filters or choosing a broader area.</p>
      </div>`;
    return;
  }

  container.innerHTML = fetchedServices.map(s => {
    const isEmerg = s.is_emergency;
    const cardClass = `medical-card ${isEmerg ? 'emergency-card' : ''}`;
    
    // Type badges
    let badgeHTML = '';
    if (s.type === 'hospital') {
      badgeHTML = `<span class="medical-badge badge-emergency">🚨 Emergency Hospital</span>`;
    } else if (s.type === 'blood_bank') {
      badgeHTML = `<span class="medical-badge badge-blood">🩸 Blood Bank</span>`;
    } else {
      badgeHTML = `<span class="medical-badge badge-doctor">👨‍⚕️ ${s.category}</span>`;
    }

    // Timings Open/Closed Status
    const openNow = _isServiceOpen(s.opening_time, s.closing_time);
    const statusHTML = openNow 
      ? `<span class="status-badge status-open"><span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--success); margin-right:3px;"></span>Open Now</span>`
      : `<span class="status-badge status-closed"><span style="display:inline-block; width:6px; height:6px; border-radius:50%; background:var(--danger); margin-right:3px;"></span>Closed</span>`;

    // Consultation booking / Blood stock buttons
    let actionBtnHTML = '';
    if (s.type === 'blood_bank') {
      actionBtnHTML = `<button class="btn-card btn-card-primary" onclick="event.stopPropagation(); checkBloodStock('${s.id}')">🩸 Stock Levels</button>`;
    } else if (s.slots_per_day > 0) {
      actionBtnHTML = `<button class="btn-card btn-card-primary" onclick="event.stopPropagation(); startBookingProcess('${s.id}')">🩺 Book Appointment</button>`;
    } else {
      actionBtnHTML = `<a href="tel:${s.phone}" class="btn-card btn-card-primary" style="text-decoration:none;" onclick="event.stopPropagation();">📞 Emergency Line</a>`;
    }

    return `
      <div class="${cardClass}" id="card-${s.id}" onclick="selectListingCard('${s.id}')">
        <div class="medical-card-header">
          <div>
            ${badgeHTML}
            <h4 class="medical-card-title">${s.name}</h4>
            <div class="medical-card-subtitle">${s.specialization}</div>
          </div>
          <div class="medical-rating">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
            ${s.rating.toFixed(1)} <span>(${s.reviews_count})</span>
          </div>
        </div>

        <div class="medical-details">
          <div class="detail-item">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <span>${s.address} · <strong style="color:var(--primary);">${s.distance} km</strong></span>
          </div>
          <div class="detail-item">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            <span>Hours: ${s.opening_time} - ${s.closing_time}</span>
            <span style="margin-left:auto;">${statusHTML}</span>
          </div>
        </div>

        <div class="medical-actions">
          <button class="btn-card" onclick="event.stopPropagation(); triggerDirections('${s.id}')">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
            Directions
          </button>
          ${actionBtnHTML}
        </div>
      </div>`;
  }).join('');
}

/**
 * Handle selection of card listings
 */
function selectListingCard(id) {
  highlightActiveCard(id);
  
  // Fly Leaflet view
  if (typeof focusService === 'function') {
    focusService(id, fetchedServices);
  }
}

/**
 * Toggle visual active highlight ring on cards
 */
function highlightActiveCard(id) {
  const cards = document.querySelectorAll('.medical-card');
  cards.forEach(c => c.classList.remove('active'));

  const activeCard = document.getElementById(`card-${id}`);
  if (activeCard) {
    activeCard.classList.add('active');
    activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

/**
 * Focus and draw paths towards listing
 */
function triggerDirections(id) {
  if (typeof focusService === 'function') {
    focusService(id, fetchedServices);
  }
  highlightActiveCard(id);
}

/**
 * Triggers Blood Stocks Inventory Check from Endpoint
 */
async function checkBloodStock(serviceId) {
  const titleEl = document.getElementById("blood-bank-name");
  const addressEl = document.getElementById("blood-bank-address");
  const container = document.getElementById("blood-stocks-container");
  
  if (!container) return;
  
  titleEl.innerText = "Loading Inventory...";
  addressEl.innerText = "";
  container.innerHTML = `<div style="grid-column:span 4; text-align:center; padding:1.5rem; color:var(--text-muted);">Fetching live stocks...</div>`;
  
  openModal("blood-stock-modal");

  try {
    const res = await fetch(`/api/blood-stock/${serviceId}`);
    if (!res.ok) throw new Error("Blood stocks offline");

    const data = await res.json();
    titleEl.innerText = data.service.name;
    addressEl.innerText = data.service.address;

    container.innerHTML = data.stocks.map(s => {
      const low = s.units < 10;
      return `
        <div class="blood-stock-badge ${low ? 'low-stock' : ''}">
          <span class="blood-group-name">${s.blood_group}</span>
          <span class="blood-stock-units">${s.units} Units</span>
          ${low ? '<span class="low-stock-flag">LOW</span>' : ''}
        </div>`;
    }).join('');
  } catch (err) {
    container.innerHTML = `<div style="grid-column:span 4; text-align:center; padding:1.5rem; color:var(--danger);">Error loading inventory.</div>`;
  }
}

/**
 * Initialize appointment bookings scheduler values
 */
function startBookingProcess(serviceId) {
  const service = fetchedServices.find(x => x.id === serviceId);
  if (!service) return;

  // Set booking modal info
  document.getElementById("booking-doc-name").innerText = service.name;
  document.getElementById("booking-doc-desc").innerText = `${service.category} · ${service.specialization}`;
  document.getElementById("booking-doc-fee").innerText = service.consultation_fee || "Free";
  document.getElementById("booking-doc-hours").innerText = `${service.opening_time} - ${service.closing_time}`;

  // Reset form inputs
  const form = document.getElementById("appointment-form");
  form.reset();

  // Set default date as tomorrow
  const dateInput = document.getElementById("booking-date");
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const formattedTomorrow = tomorrow.toISOString().split('T')[0];
  
  // Prevent booking past dates
  dateInput.min = formattedTomorrow;
  dateInput.value = formattedTomorrow;

  // Fetch slots for default date
  loadAvailableSlots(service.id, formattedTomorrow, 'booking-slots-grid');

  // Listen for datepicker modifications to reload slots dynamically
  const dateChangeHandler = () => {
    loadAvailableSlots(service.id, dateInput.value, 'booking-slots-grid');
  };
  
  // Remove existing listeners by clone to avoid leaks
  const newDateInput = dateInput.cloneNode(true);
  dateInput.parentNode.replaceChild(newDateInput, dateInput);
  newDateInput.addEventListener("change", dateChangeHandler);

  // Bind Submit Booking Button Click
  const submitBtn = document.getElementById("submit-booking-btn");
  const newSubmitBtn = submitBtn.cloneNode(true);
  submitBtn.parentNode.replaceChild(newSubmitBtn, submitBtn);
  
  newSubmitBtn.addEventListener("click", () => {
    submitBooking(
      form, 
      service, 
      'booking-slots-grid', 
      'ticket-modal', 
      'digital-ticket-wrapper',
      'my-bookings-list'
    );
  });

  openModal("booking-modal");
}

/**
 * Handle AI Symptom analysis
 */
async function performSymptomAnalysis() {
  const txtInput = document.getElementById("symptom-text");
  const txtVal = txtInput.value.trim();
  const outputPanel = document.getElementById("symptom-result");
  const analyzeBtn = document.getElementById("symptom-analyze-btn");

  if (!txtVal || txtVal.length < 3) {
    alert("Please enter a few detailed descriptions about your symptoms.");
    return;
  }

  analyzeBtn.innerText = "Analyzing Symptoms...";
  analyzeBtn.disabled = true;

  try {
    const res = await fetch('/api/symptoms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: txtVal })
    });

    if (!res.ok) throw new Error("Symptom analyzer API down");
    const data = await res.json();

    outputPanel.classList.add("active");
    
    // Style panels: red warning if emergency, primary blue if normal advice
    if (data.is_emergency) {
      outputPanel.style.background = "var(--danger-bg)";
      outputPanel.style.border = "1px solid var(--danger)";
      
      // Trigger main UI emergency sticky SOS alert ticker
      triggerSOSAlert(data.message);
    } else {
      outputPanel.style.background = "var(--primary-glow)";
      outputPanel.style.border = "1px solid var(--primary)";
    }

    // Set inner content
    let actionHTML = '';
    if (data.matched_category) {
      actionHTML = `
        <button class="btn btn-primary" style="margin-top:0.5rem; font-size:0.8rem; width:100%" onclick="applySymptomFilter('${data.matched_category}')">
          📍 Filter Clinics for ${data.matched_category} Nearby
        </button>`;
    }

    outputPanel.innerHTML = `
      <div class="symptom-output-text">${data.message}</div>
      ${actionHTML}
    `;

  } catch (err) {
    console.error("Symptom analysis error:", err);
    outputPanel.classList.add("active");
    outputPanel.style.background = "var(--danger-bg)";
    outputPanel.innerHTML = `<div style="color:var(--danger); font-size:0.8rem;">Symptom analysis server is offline. Please try broad search.</div>`;
  } finally {
    analyzeBtn.innerText = "Analyze Symptoms";
    analyzeBtn.disabled = false;
  }
}

/**
 * Apply AI Symptom analysis filter selection to listings
 */
function applySymptomFilter(category) {
  closeModal('symptom-modal');
  
  // Set category dropdown selector filter chip
  activeCategory = category;
  
  // Sync category active CSS on slider
  const chips = document.querySelectorAll(".category-card");
  chips.forEach(c => {
    if (c.getAttribute("data-cat") === category) c.classList.add("active");
    else c.classList.remove("active");
  });

  fetchServicesList();
}

/**
 * Floating sticky emergency alert routines
 */
function triggerSOSAlert(htmlMessage) {
  const ticker = document.getElementById("sos-ticker");
  const msgEl = document.getElementById("sos-ticker-message");
  
  if (ticker && msgEl) {
    msgEl.innerHTML = htmlMessage;
    ticker.style.display = "flex";
    
    // Play alert pulse visual cues
    ticker.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function clearSOSAlert() {
  const ticker = document.getElementById("sos-ticker");
  if (ticker) {
    ticker.style.display = "none";
  }
}
