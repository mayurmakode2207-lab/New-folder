// HealthFinder — Leaflet Map Integration Module

let map = null;
let markersGroup = null;
let routePolyline = null;
let userMarker = null;
let userCoords = { lat: 40.7128, lng: -74.0060 };

/**
 * Haversine distance (km) between two GPS points.
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return parseFloat((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

/**
 * Boot the Leaflet map canvas.
 */
function initMap(containerId, lat, lng, zoom = 13) {
  userCoords = { lat, lng };
  if (map) { map.remove(); map = null; }

  map = L.map(containerId, { zoomControl: false, scrollWheelZoom: true })
    .setView([lat, lng], zoom);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
    maxZoom: 19,
  }).addTo(map);

  L.control.zoom({ position: 'topright' }).addTo(map);
  markersGroup = L.layerGroup().addTo(map);
  _drawUserPin(lat, lng);
}

function _drawUserPin(lat, lng) {
  userCoords = { lat, lng };
  if (userMarker) map.removeLayer(userMarker);
  const icon = L.divIcon({
    className: 'custom-user-marker',
    html: '<div class="user-pulse-outer"></div><div class="user-pulse-inner"></div>',
    iconSize: [24, 24], iconAnchor: [12, 12],
  });
  userMarker = L.marker([lat, lng], { icon }).addTo(map);
  userMarker.bindPopup('<strong>You are here</strong>');
}

function _pinHTML(type) {
  const cls = type === 'hospital' ? 'marker-hospital'
            : type === 'blood_bank' ? 'marker-blood'
            : 'marker-doctor';
  const svgs = {
    hospital: `<svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z"/></svg>`,
    blood_bank: `<svg viewBox="0 0 24 24" width="16" height="16" fill="white"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>`,
    doctor: `<svg viewBox="0 0 24 24" width="16" height="16" stroke="white" stroke-width="2" fill="none"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`,
  };
  return `<div class="custom-pin ${cls}"><div class="pin-circle">${svgs[type] || svgs.doctor}</div><div class="pin-shadow"></div></div>`;
}

function _isOpen(open, close) {
  if (open === '00:00' && close === '24:00') return true;
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const [oh, om] = open.split(':').map(Number);
  const [ch, cm] = close.split(':').map(Number);
  const ov = oh * 60 + om, cv = ch * 60 + cm;
  return cv < ov ? (cur >= ov || cur <= cv) : (cur >= ov && cur <= cv);
}

/**
 * Plot markers for a list of services; call onSelect(id) when clicked.
 */
function plotServices(services, onSelect) {
  markersGroup.clearLayers();
  if (routePolyline) { map.removeLayer(routePolyline); routePolyline = null; }

  services.forEach(s => {
    const icon = L.divIcon({
      className: 'leaflet-custom-marker',
      html: _pinHTML(s.type),
      iconSize: [32, 42], iconAnchor: [16, 42], popupAnchor: [0, -42],
    });

    const isOpen = _isOpen(s.opening_time, s.closing_time);
    const bc = isOpen ? '#10b981' : '#ef4444';
    const bt = isOpen ? 'Open Now' : 'Closed';

    const popup = `
      <div style="font-family:'Outfit',sans-serif;">
        <h4 style="margin:0 0 4px;font-size:14px;font-weight:700;">${s.name}</h4>
        <small style="color:#6b7280">${s.category} · ${s.specialization}</small>
        <div style="display:flex;gap:8px;margin:8px 0;align-items:center;">
          <span style="background:${bc};color:white;font-size:10px;padding:2px 6px;border-radius:4px;font-weight:700">${bt}</span>
          <span style="font-size:11px;font-weight:600;color:var(--primary)">${s.distance} km</span>
        </div>
        <div style="font-size:11px;">★ <b>${s.rating}</b> (${s.reviews_count})</div>
      </div>`;

    L.marker([s.lat, s.lng], { icon })
      .bindPopup(popup)
      .on('click', () => onSelect && onSelect(s.id))
      .addTo(markersGroup);
  });
}

/**
 * Fly the camera to a service and draw a dashed route line.
 */
function focusService(id, list) {
  const s = list.find(x => x.id === id);
  if (!s) return;
  map.flyTo([s.lat, s.lng], 15, { duration: 1.5 });
  if (routePolyline) map.removeLayer(routePolyline);
  routePolyline = L.polyline(
    [[userCoords.lat, userCoords.lng], [s.lat, s.lng]],
    { color: '#3b82f6', weight: 4, opacity: 0.8, dashArray: '8,12', lineCap: 'round' },
  ).addTo(map);

  // Pulse animation
  let op = 0.8;
  const iv = setInterval(() => {
    op = op === 0.8 ? 0.3 : 0.8;
    if (routePolyline) routePolyline.setStyle({ opacity: op }); else clearInterval(iv);
  }, 400);
  setTimeout(() => { clearInterval(iv); if (routePolyline) routePolyline.setStyle({ opacity: 0.8 }); }, 2400);
}
