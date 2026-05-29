"""
HealthFinder — Flask Application
Main server with HTML page route and RESTful JSON API endpoints.
"""

from flask import Flask, render_template, request, jsonify
from models import (
    init_db, get_all_services, get_service_by_id,
    get_blood_stock, get_available_slots, create_booking,
    get_all_bookings, delete_booking, haversine,
)
from symptom_engine import analyze_symptoms
from seed_data import seed

# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------

app = Flask(__name__)

# City coordinate registry (used for distance calculations)
CITY_COORDS = {
    "New York": {"lat": 40.7128, "lng": -74.0060, "zoom": 13},
    "London":   {"lat": 51.5074, "lng": -0.1278,  "zoom": 13},
    "Mumbai":   {"lat": 19.0760, "lng": 72.8777,  "zoom": 13},
}

# ---------------------------------------------------------------------------
# Page routes
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    """Serve the main single-page application template."""
    return render_template("index.html", cities=CITY_COORDS)

# ---------------------------------------------------------------------------
# API — Services
# ---------------------------------------------------------------------------

@app.route("/api/services")
def api_services():
    """
    List medical services with optional filters.
    Query params: city, category, search, min_rating, open_now, max_distance
    """
    city       = request.args.get("city", "New York")
    category   = request.args.get("category")
    search     = request.args.get("search")
    min_rating = request.args.get("min_rating", 0, type=float)
    open_now   = request.args.get("open_now", "false").lower() == "true"
    max_dist   = request.args.get("max_distance", 25, type=float)

    services = get_all_services(
        city=city, category=category,
        search=search, min_rating=min_rating,
        open_now=open_now,
    )

    # Attach computed distance from city centre
    coords = CITY_COORDS.get(city, CITY_COORDS["New York"])
    for s in services:
        s["distance"] = haversine(coords["lat"], coords["lng"], s["lat"], s["lng"])

    # Filter by max distance
    services = [s for s in services if s["distance"] <= max_dist]

    # Sort: emergency first, then by distance
    services.sort(key=lambda s: (-s["is_emergency"], s["distance"]))

    return jsonify(services)


@app.route("/api/services/<service_id>")
def api_service_detail(service_id):
    """Get a single service by ID."""
    service = get_service_by_id(service_id)
    if not service:
        return jsonify({"error": "Service not found"}), 404
    return jsonify(service)

# ---------------------------------------------------------------------------
# API — Symptoms
# ---------------------------------------------------------------------------

@app.route("/api/symptoms", methods=["POST"])
def api_analyze_symptoms():
    """Analyze symptom text and return recommendations."""
    data = request.get_json(silent=True) or {}
    text = data.get("text", "")
    result = analyze_symptoms(text)
    return jsonify(result)

# ---------------------------------------------------------------------------
# API — Blood Stock
# ---------------------------------------------------------------------------

@app.route("/api/blood-stock/<service_id>")
def api_blood_stock(service_id):
    """Get blood inventory for a specific blood bank."""
    service = get_service_by_id(service_id)
    if not service:
        return jsonify({"error": "Service not found"}), 404

    stocks = get_blood_stock(service_id)
    return jsonify({
        "service": service,
        "stocks": stocks,
    })

# ---------------------------------------------------------------------------
# API — Bookings
# ---------------------------------------------------------------------------

@app.route("/api/bookings", methods=["GET"])
def api_list_bookings():
    """List all bookings."""
    return jsonify(get_all_bookings())


@app.route("/api/bookings/slots")
def api_available_slots():
    """Get available time slots for a service on a given date."""
    service_id = request.args.get("service_id", "")
    date       = request.args.get("date", "")
    if not service_id or not date:
        return jsonify({"error": "service_id and date are required"}), 400
    slots = get_available_slots(service_id, date)
    return jsonify(slots)


@app.route("/api/bookings", methods=["POST"])
def api_create_booking():
    """Create a new appointment booking."""
    data = request.get_json(silent=True) or {}
    required = ["service_id", "doctor_name", "doctor_category",
                "doctor_address", "patient_name", "date", "time_slot"]
    missing = [f for f in required if not data.get(f)]
    if missing:
        return jsonify({"error": f"Missing fields: {', '.join(missing)}"}), 400

    success, result = create_booking(data)
    if success:
        return jsonify({"success": True, "booking": result}), 201
    else:
        return jsonify({"success": False, "error": result}), 409


@app.route("/api/bookings/<booking_id>", methods=["DELETE"])
def api_delete_booking(booking_id):
    """Cancel an appointment."""
    deleted = delete_booking(booking_id)
    if deleted:
        return jsonify({"success": True})
    return jsonify({"success": False, "error": "Booking not found"}), 404

# ---------------------------------------------------------------------------
# API — City coordinates (for frontend map initialisation)
# ---------------------------------------------------------------------------

@app.route("/api/cities")
def api_cities():
    return jsonify(CITY_COORDS)

# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    init_db()
    seed()
    print("\n* HealthFinder is running at http://localhost:5000\n")
    app.run(debug=True, host="0.0.0.0", port=5000)
