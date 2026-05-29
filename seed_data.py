"""
HealthFinder — Database Seeder
Populates the SQLite database with 25+ realistic medical service entries
across New York, London, and Mumbai.
"""

from models import init_db, insert_service, insert_blood_stock, get_db

# ---------------------------------------------------------------------------
# Seed data
# ---------------------------------------------------------------------------

SERVICES = [
    # ======================== NEW YORK ========================
    {
        "id": "ny-hosp-1", "city": "New York", "name": "Mount Sinai Hospital ER",
        "type": "hospital", "category": "Hospital",
        "specialization": "24/7 Emergency & Multi-Specialty Care",
        "rating": 4.8, "reviews_count": 1420,
        "address": "1468 Madison Ave, New York, NY 10029",
        "lat": 40.7899, "lng": -73.9528,
        "phone": "+1 (212) 241-6500",
        "opening_time": "00:00", "closing_time": "24:00",
        "is_emergency": True, "consultation_fee": "$150", "slots_per_day": 0,
    },
    {
        "id": "ny-hosp-2", "city": "New York", "name": "NYU Langone Medical Center",
        "type": "hospital", "category": "Hospital",
        "specialization": "General Hospital & Intensive Care",
        "rating": 4.7, "reviews_count": 980,
        "address": "550 1st Ave, New York, NY 10016",
        "lat": 40.7420, "lng": -73.9739,
        "phone": "+1 (212) 263-7300",
        "opening_time": "00:00", "closing_time": "24:00",
        "is_emergency": True, "consultation_fee": "$180", "slots_per_day": 0,
    },
    {
        "id": "ny-blood-1", "city": "New York",
        "name": "New York Blood Center — Manhattan",
        "type": "blood_bank", "category": "Blood Bank",
        "specialization": "Blood Donation & Supply Depot",
        "rating": 4.9, "reviews_count": 310,
        "address": "310 E 67th St, New York, NY 10065",
        "lat": 40.7656, "lng": -73.9602,
        "phone": "+1 (800) 933-2566",
        "opening_time": "08:00", "closing_time": "20:00",
        "is_emergency": True, "consultation_fee": "Free (Donor Center)",
        "slots_per_day": 12,
    },
    {
        "id": "ny-doc-1", "city": "New York", "name": "Dr. Sarah Jenkins, MD",
        "type": "doctor", "category": "General Physician",
        "specialization": "Family Medicine & Internal Health",
        "rating": 4.9, "reviews_count": 342,
        "address": "245 E 54th St, New York, NY 10022",
        "lat": 40.7578, "lng": -73.9680,
        "phone": "+1 (212) 555-0192",
        "opening_time": "09:00", "closing_time": "18:00",
        "is_emergency": False, "consultation_fee": "$120", "slots_per_day": 8,
    },
    {
        "id": "ny-doc-2", "city": "New York", "name": "Dr. Arthur Vance, MD",
        "type": "doctor", "category": "Eye Specialist",
        "specialization": "Ophthalmology & Laser Eye Surgery",
        "rating": 4.6, "reviews_count": 188,
        "address": "800 Second Ave, New York, NY 10017",
        "lat": 40.7505, "lng": -73.9712,
        "phone": "+1 (212) 555-0144",
        "opening_time": "08:30", "closing_time": "17:00",
        "is_emergency": False, "consultation_fee": "$140", "slots_per_day": 8,
    },
    {
        "id": "ny-doc-3", "city": "New York", "name": "Dr. Michael Chen, MD",
        "type": "doctor", "category": "Orthopedic",
        "specialization": "Joint Replacement & Sports Medicine",
        "rating": 4.8, "reviews_count": 295,
        "address": "320 E 42nd St, New York, NY 10017",
        "lat": 40.7490, "lng": -73.9718,
        "phone": "+1 (212) 555-0211",
        "opening_time": "09:00", "closing_time": "17:30",
        "is_emergency": False, "consultation_fee": "$160", "slots_per_day": 8,
    },
    {
        "id": "ny-doc-4", "city": "New York", "name": "Dr. Elena Rostova",
        "type": "doctor", "category": "Dentist",
        "specialization": "Cosmetic & General Dentistry",
        "rating": 4.7, "reviews_count": 154,
        "address": "115 Broadway, New York, NY 10006",
        "lat": 40.7082, "lng": -74.0118,
        "phone": "+1 (212) 555-0320",
        "opening_time": "09:00", "closing_time": "19:00",
        "is_emergency": False, "consultation_fee": "$95", "slots_per_day": 8,
    },
    {
        "id": "ny-doc-5", "city": "New York", "name": "Dr. Robert D. Blake",
        "type": "doctor", "category": "Cardiologist",
        "specialization": "Preventative Cardiology & Angiography",
        "rating": 4.9, "reviews_count": 412,
        "address": "680 Park Ave, New York, NY 10021",
        "lat": 40.7684, "lng": -73.9654,
        "phone": "+1 (212) 555-0810",
        "opening_time": "08:00", "closing_time": "16:00",
        "is_emergency": False, "consultation_fee": "$220", "slots_per_day": 6,
    },
    {
        "id": "ny-doc-6", "city": "New York", "name": "Dr. Anita Patel",
        "type": "doctor", "category": "Gynecologist",
        "specialization": "Obstetrics & Women's Reproductive Health",
        "rating": 4.8, "reviews_count": 220,
        "address": "100 Lafayette St, New York, NY 10013",
        "lat": 40.7176, "lng": -74.0012,
        "phone": "+1 (212) 555-0912",
        "opening_time": "10:00", "closing_time": "18:00",
        "is_emergency": False, "consultation_fee": "$130", "slots_per_day": 8,
    },
    {
        "id": "ny-doc-7", "city": "New York", "name": "Dr. Marcus Vance",
        "type": "doctor", "category": "Pediatrician",
        "specialization": "Child Healthcare & Immunization",
        "rating": 4.7, "reviews_count": 180,
        "address": "200 West End Ave, New York, NY 10023",
        "lat": 40.7779, "lng": -73.9854,
        "phone": "+1 (212) 555-0722",
        "opening_time": "08:30", "closing_time": "17:00",
        "is_emergency": False, "consultation_fee": "$110", "slots_per_day": 8,
    },
    # ======================== LONDON ========================
    {
        "id": "ldn-hosp-1", "city": "London", "name": "St Thomas' Hospital A&E",
        "type": "hospital", "category": "Hospital",
        "specialization": "24-hour Emergency (A&E) & Major Trauma",
        "rating": 4.7, "reviews_count": 1950,
        "address": "Westminster Bridge Rd, London SE1 7EH",
        "lat": 51.4988, "lng": -0.1190,
        "phone": "+44 20 7188 7188",
        "opening_time": "00:00", "closing_time": "24:00",
        "is_emergency": True, "consultation_fee": "£0 (NHS) / £120 (Private)",
        "slots_per_day": 0,
    },
    {
        "id": "ldn-hosp-2", "city": "London",
        "name": "University College Hospital A&E",
        "type": "hospital", "category": "Hospital",
        "specialization": "24-hour Critical Care & Trauma",
        "rating": 4.6, "reviews_count": 1100,
        "address": "235 Euston Rd, London NW1 2BU",
        "lat": 51.5249, "lng": -0.1343,
        "phone": "+44 20 3456 7890",
        "opening_time": "00:00", "closing_time": "24:00",
        "is_emergency": True, "consultation_fee": "£0 (NHS) / £150 (Private)",
        "slots_per_day": 0,
    },
    {
        "id": "ldn-blood-1", "city": "London",
        "name": "NHS Donor Center — West End",
        "type": "blood_bank", "category": "Blood Bank",
        "specialization": "National Blood & Platelet Donor Center",
        "rating": 4.9, "reviews_count": 450,
        "address": "26 Margaret St, London W1W 8RI",
        "lat": 51.5168, "lng": -0.1432,
        "phone": "+44 300 123 2323",
        "opening_time": "08:30", "closing_time": "19:30",
        "is_emergency": True, "consultation_fee": "Free Donation",
        "slots_per_day": 8,
    },
    {
        "id": "ldn-doc-1", "city": "London", "name": "Dr. Alistair Graham",
        "type": "doctor", "category": "General Physician",
        "specialization": "General Practice (GP) & Geriatric Health",
        "rating": 4.8, "reviews_count": 228,
        "address": "10 Harley St, London W1G 9PF",
        "lat": 51.5195, "lng": -0.1455,
        "phone": "+44 20 7555 0102",
        "opening_time": "09:00", "closing_time": "18:00",
        "is_emergency": False, "consultation_fee": "£90", "slots_per_day": 8,
    },
    {
        "id": "ldn-doc-2", "city": "London", "name": "Dr. Fiona Gallagher",
        "type": "doctor", "category": "Eye Specialist",
        "specialization": "Retinal Care & Laser Refraction",
        "rating": 4.7, "reviews_count": 130,
        "address": "112 Marylebone High St, London W1U 4SA",
        "lat": 51.5198, "lng": -0.1511,
        "phone": "+44 20 7555 0129",
        "opening_time": "09:00", "closing_time": "17:30",
        "is_emergency": False, "consultation_fee": "£110", "slots_per_day": 8,
    },
    {
        "id": "ldn-doc-3", "city": "London", "name": "Dr. Simon Patel",
        "type": "doctor", "category": "Orthopedic",
        "specialization": "Spine & Reconstructive Bone Surgery",
        "rating": 4.9, "reviews_count": 198,
        "address": "88 Wimpole St, London W1G 9SR",
        "lat": 51.5190, "lng": -0.1478,
        "phone": "+44 20 7555 0188",
        "opening_time": "08:30", "closing_time": "17:00",
        "is_emergency": False, "consultation_fee": "£140", "slots_per_day": 8,
    },
    {
        "id": "ldn-doc-4", "city": "London", "name": "Dr. Chloe Sterling",
        "type": "doctor", "category": "Dentist",
        "specialization": "Orthodontics & Gum Wellness",
        "rating": 4.5, "reviews_count": 88,
        "address": "45 Fleet St, London EC4Y 1BP",
        "lat": 51.5140, "lng": -0.1082,
        "phone": "+44 20 7555 0145",
        "opening_time": "09:00", "closing_time": "18:00",
        "is_emergency": False, "consultation_fee": "£75", "slots_per_day": 8,
    },
    {
        "id": "ldn-doc-5", "city": "London", "name": "Dr. Charles Kingsford",
        "type": "doctor", "category": "Cardiologist",
        "specialization": "Coronary Artery Diseases & Arrhythmia",
        "rating": 4.9, "reviews_count": 310,
        "address": "14 London Wall, London EC2M 5QD",
        "lat": 51.5180, "lng": -0.0890,
        "phone": "+44 20 7555 0998",
        "opening_time": "08:00", "closing_time": "16:00",
        "is_emergency": False, "consultation_fee": "£180", "slots_per_day": 6,
    },
    # ======================== MUMBAI ========================
    {
        "id": "bom-hosp-1", "city": "Mumbai",
        "name": "KEM Hospital Emergency ER",
        "type": "hospital", "category": "Hospital",
        "specialization": "24/7 Public Multi-Specialty & Trauma Care",
        "rating": 4.6, "reviews_count": 4210,
        "address": "Acharya Donde Marg, Parel, Mumbai, MH 400012",
        "lat": 19.0033, "lng": 72.8422,
        "phone": "+91 22 2410 7000",
        "opening_time": "00:00", "closing_time": "24:00",
        "is_emergency": True, "consultation_fee": "₹10 (OPD) / Free (ER)",
        "slots_per_day": 0,
    },
    {
        "id": "bom-hosp-2", "city": "Mumbai",
        "name": "Lilavati Hospital & Research Centre",
        "type": "hospital", "category": "Hospital",
        "specialization": "Super Specialty Tertiary Care Center",
        "rating": 4.7, "reviews_count": 3180,
        "address": "A-791, Bandra Reclamation, Bandra West, Mumbai 400050",
        "lat": 19.0505, "lng": 72.8275,
        "phone": "+91 22 2675 1000",
        "opening_time": "00:00", "closing_time": "24:00",
        "is_emergency": True, "consultation_fee": "₹1,500",
        "slots_per_day": 0,
    },
    {
        "id": "bom-blood-1", "city": "Mumbai",
        "name": "Red Cross Blood Bank — Fort",
        "type": "blood_bank", "category": "Blood Bank",
        "specialization": "Emergency Blood Component Distribution",
        "rating": 4.8, "reviews_count": 220,
        "address": "Jehangir Building, MG Road, Fort, Mumbai 400001",
        "lat": 18.9304, "lng": 72.8315,
        "phone": "+91 22 2266 1500",
        "opening_time": "08:00", "closing_time": "22:00",
        "is_emergency": True, "consultation_fee": "Processing Charges Vary",
        "slots_per_day": 15,
    },
    {
        "id": "bom-doc-1", "city": "Mumbai", "name": "Dr. Rajesh Sharma",
        "type": "doctor", "category": "General Physician",
        "specialization": "General Medicine & Infectious Diseases",
        "rating": 4.9, "reviews_count": 890,
        "address": "Shop 4, Linking Road, Santacruz West, Mumbai 400054",
        "lat": 19.0820, "lng": 72.8350,
        "phone": "+91 22 5550 4910",
        "opening_time": "10:00", "closing_time": "20:00",
        "is_emergency": False, "consultation_fee": "₹800", "slots_per_day": 8,
    },
    {
        "id": "bom-doc-2", "city": "Mumbai", "name": "Dr. Anjali Mehta",
        "type": "doctor", "category": "Eye Specialist",
        "specialization": "Cataract Surgery & Pediatric Ophthalmology",
        "rating": 4.8, "reviews_count": 420,
        "address": "201, Maker Chambers, Nariman Point, Mumbai 400021",
        "lat": 18.9272, "lng": 72.8210,
        "phone": "+91 22 5550 9182",
        "opening_time": "09:30", "closing_time": "18:30",
        "is_emergency": False, "consultation_fee": "₹1,000", "slots_per_day": 8,
    },
    {
        "id": "bom-doc-3", "city": "Mumbai", "name": "Dr. Sandeep Patwardhan",
        "type": "doctor", "category": "Orthopedic",
        "specialization": "Pediatric Orthopedics & Trauma Medicine",
        "rating": 4.9, "reviews_count": 730,
        "address": "LBS Marg, Ghatkopar West, Mumbai 400086",
        "lat": 19.0880, "lng": 72.9090,
        "phone": "+91 22 5550 1192",
        "opening_time": "11:00", "closing_time": "19:00",
        "is_emergency": False, "consultation_fee": "₹1,200", "slots_per_day": 8,
    },
    {
        "id": "bom-doc-4", "city": "Mumbai", "name": "Dr. Vikram Deshmukh",
        "type": "doctor", "category": "Dentist",
        "specialization": "Root Canal Specialist & Dental Implants",
        "rating": 4.7, "reviews_count": 310,
        "address": "Pioneer House, Shivaji Park, Dadar West, Mumbai 400028",
        "lat": 19.0255, "lng": 72.8375,
        "phone": "+91 22 5550 2001",
        "opening_time": "09:00", "closing_time": "21:00",
        "is_emergency": False, "consultation_fee": "₹600", "slots_per_day": 8,
    },
    {
        "id": "bom-doc-5", "city": "Mumbai", "name": "Dr. Smita Tambe",
        "type": "doctor", "category": "Gynecologist",
        "specialization": "High Risk Pregnancy & Infertility Treatment",
        "rating": 4.9, "reviews_count": 560,
        "address": "Dr. Ambedkar Road, Parel, Mumbai 400012",
        "lat": 19.0065, "lng": 72.8445,
        "phone": "+91 22 5550 8822",
        "opening_time": "10:30", "closing_time": "18:30",
        "is_emergency": False, "consultation_fee": "₹1,000", "slots_per_day": 8,
    },
]

BLOOD_STOCKS = {
    "ny-blood-1": {"O+": 45, "O-": 12, "A+": 38, "A-": 8, "B+": 25, "B-": 5, "AB+": 18, "AB-": 3},
    "ldn-blood-1": {"O+": 60, "O-": 25, "A+": 48, "A-": 18, "B+": 32, "B-": 10, "AB+": 20, "AB-": 8},
    "bom-blood-1": {"O+": 32, "O-": 8, "A+": 24, "A-": 4, "B+": 48, "B-": 12, "AB+": 15, "AB-": 2},
}


# ---------------------------------------------------------------------------
# Seed runner
# ---------------------------------------------------------------------------

def seed():
    """Initialise the DB schema and insert all seed data."""
    print("[DB] Initialising database schema ...")
    init_db()

    # Check if already seeded
    conn = get_db()
    count = conn.execute("SELECT COUNT(*) FROM services").fetchone()[0]
    conn.close()

    if count > 0:
        print(f"  [DB] Database already contains {count} services -- skipping seed.")
        return

    print(f"[DB] Seeding {len(SERVICES)} medical services ...")
    for s in SERVICES:
        insert_service(s)

    print("[DB] Seeding blood bank stock levels ...")
    for bank_id, groups in BLOOD_STOCKS.items():
        for group, units in groups.items():
            insert_blood_stock(bank_id, group, units)

    print("[DB] Database seeded successfully!")


if __name__ == "__main__":
    seed()
