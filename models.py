"""
HealthFinder — Database Models & Access Layer
Uses Python's built-in sqlite3 module for zero-dependency persistence.
"""

import sqlite3
import os
import math
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "healthfinder.db")

# ---------------------------------------------------------------------------
# Connection helper
# ---------------------------------------------------------------------------

def get_db():
    """Create a new database connection with row factory for dict-like access."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

# ---------------------------------------------------------------------------
# Schema initialisation
# ---------------------------------------------------------------------------

def init_db():
    """Create all tables if they don't already exist."""
    conn = get_db()
    cursor = conn.cursor()

    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS services (
            id          TEXT PRIMARY KEY,
            city        TEXT NOT NULL,
            name        TEXT NOT NULL,
            type        TEXT NOT NULL,
            category    TEXT NOT NULL,
            specialization TEXT NOT NULL,
            rating      REAL DEFAULT 0,
            reviews_count  INTEGER DEFAULT 0,
            address     TEXT NOT NULL,
            lat         REAL NOT NULL,
            lng         REAL NOT NULL,
            phone       TEXT NOT NULL,
            opening_time TEXT NOT NULL,
            closing_time TEXT NOT NULL,
            is_emergency INTEGER DEFAULT 0,
            consultation_fee TEXT DEFAULT '',
            slots_per_day    INTEGER DEFAULT 8
        );

        CREATE TABLE IF NOT EXISTS blood_stock (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            service_id  TEXT NOT NULL,
            blood_group TEXT NOT NULL,
            units       INTEGER DEFAULT 0,
            FOREIGN KEY (service_id) REFERENCES services(id)
        );

        CREATE TABLE IF NOT EXISTS bookings (
            id          TEXT PRIMARY KEY,
            ref_code    TEXT UNIQUE NOT NULL,
            service_id  TEXT NOT NULL,
            doctor_name TEXT NOT NULL,
            doctor_category TEXT NOT NULL,
            doctor_address  TEXT NOT NULL,
            patient_name    TEXT NOT NULL,
            patient_age     INTEGER,
            patient_gender  TEXT,
            date        TEXT NOT NULL,
            time_slot   TEXT NOT NULL,
            reason      TEXT DEFAULT 'General Checkup',
            created_at  TEXT NOT NULL,
            FOREIGN KEY (service_id) REFERENCES services(id)
        );
    """)

    conn.commit()
    conn.close()

# ---------------------------------------------------------------------------
# Service CRUD
# ---------------------------------------------------------------------------

def insert_service(service: dict):
    conn = get_db()
    conn.execute("""
        INSERT OR REPLACE INTO services
        (id, city, name, type, category, specialization, rating, reviews_count,
         address, lat, lng, phone, opening_time, closing_time, is_emergency,
         consultation_fee, slots_per_day)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        service["id"], service["city"], service["name"], service["type"],
        service["category"], service["specialization"], service["rating"],
        service["reviews_count"], service["address"], service["lat"],
        service["lng"], service["phone"], service["opening_time"],
        service["closing_time"], 1 if service.get("is_emergency") else 0,
        service.get("consultation_fee", ""), service.get("slots_per_day", 8),
    ))
    conn.commit()
    conn.close()


def get_all_services(city=None, category=None, search=None, min_rating=0, open_now=False):
    """Retrieve services with optional filtering."""
    conn = get_db()
    query = "SELECT * FROM services WHERE 1=1"
    params = []

    if city:
        query += " AND city = ?"
        params.append(city)

    if category:
        query += " AND category = ?"
        params.append(category)

    if min_rating and float(min_rating) > 0:
        query += " AND rating >= ?"
        params.append(float(min_rating))

    if search:
        query += " AND (LOWER(name) LIKE ? OR LOWER(specialization) LIKE ? OR LOWER(address) LIKE ? OR LOWER(category) LIKE ?)"
        term = f"%{search.lower()}%"
        params.extend([term, term, term, term])

    query += " ORDER BY is_emergency DESC, rating DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()

    results = [dict(r) for r in rows]

    # Filter by open-now status in Python (needs time comparison)
    if open_now:
        results = [s for s in results if _is_open(s["opening_time"], s["closing_time"])]

    return results


def get_service_by_id(service_id):
    conn = get_db()
    row = conn.execute("SELECT * FROM services WHERE id = ?", (service_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

# ---------------------------------------------------------------------------
# Blood Stock CRUD
# ---------------------------------------------------------------------------

def insert_blood_stock(service_id: str, blood_group: str, units: int):
    conn = get_db()
    conn.execute(
        "INSERT INTO blood_stock (service_id, blood_group, units) VALUES (?, ?, ?)",
        (service_id, blood_group, units),
    )
    conn.commit()
    conn.close()


def get_blood_stock(service_id: str):
    conn = get_db()
    rows = conn.execute(
        "SELECT blood_group, units FROM blood_stock WHERE service_id = ?",
        (service_id,),
    ).fetchall()
    conn.close()
    return [{"blood_group": r["blood_group"], "units": r["units"]} for r in rows]

# ---------------------------------------------------------------------------
# Booking CRUD
# ---------------------------------------------------------------------------

STANDARD_TIME_SLOTS = [
    "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
    "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM",
]


def get_available_slots(service_id: str, date: str):
    """Return all standard slots with availability flags for a given service+date."""
    conn = get_db()
    rows = conn.execute(
        "SELECT time_slot FROM bookings WHERE service_id = ? AND date = ?",
        (service_id, date),
    ).fetchall()
    conn.close()

    reserved = {r["time_slot"] for r in rows}
    return [{"time": s, "is_available": s not in reserved} for s in STANDARD_TIME_SLOTS]


def create_booking(data: dict):
    """Create a new booking. Returns (success:bool, booking_or_error)."""
    conn = get_db()

    # Check for conflicts
    conflict = conn.execute(
        "SELECT id FROM bookings WHERE service_id = ? AND date = ? AND time_slot = ?",
        (data["service_id"], data["date"], data["time_slot"]),
    ).fetchone()

    if conflict:
        conn.close()
        return False, "This time slot is no longer available. Please select another slot."

    import random, string
    booking_id = "book-" + str(int(datetime.now().timestamp() * 1000))
    ref_code = "HF-" + str(random.randint(100000, 999999))

    conn.execute("""
        INSERT INTO bookings
        (id, ref_code, service_id, doctor_name, doctor_category, doctor_address,
         patient_name, patient_age, patient_gender, date, time_slot, reason, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        booking_id, ref_code, data["service_id"], data["doctor_name"],
        data["doctor_category"], data["doctor_address"],
        data["patient_name"], data.get("patient_age", 0),
        data.get("patient_gender", ""), data["date"], data["time_slot"],
        data.get("reason", "General Checkup"), datetime.now().isoformat(),
    ))
    conn.commit()

    row = conn.execute("SELECT * FROM bookings WHERE id = ?", (booking_id,)).fetchone()
    conn.close()
    return True, dict(row)


def get_all_bookings():
    conn = get_db()
    rows = conn.execute("SELECT * FROM bookings ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]


def delete_booking(booking_id: str):
    conn = get_db()
    cursor = conn.execute("DELETE FROM bookings WHERE id = ?", (booking_id,))
    conn.commit()
    deleted = cursor.rowcount > 0
    conn.close()
    return deleted

# ---------------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------------

def haversine(lat1, lon1, lat2, lon2):
    """Calculate distance in km between two GPS points."""
    R = 6371
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (math.sin(d_lat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(d_lon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 1)


def _is_open(opening_time: str, closing_time: str) -> bool:
    """Check whether a service is currently open based on local time."""
    if opening_time == "00:00" and closing_time == "24:00":
        return True
    now = datetime.now()
    current = now.hour * 60 + now.minute
    oh, om = map(int, opening_time.split(":"))
    ch, cm = map(int, closing_time.split(":"))
    open_val = oh * 60 + om
    close_val = ch * 60 + cm
    if close_val < open_val:
        return current >= open_val or current <= close_val
    return open_val <= current <= close_val
