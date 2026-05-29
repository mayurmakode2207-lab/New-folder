"""
HealthFinder — AI-Powered Symptom Triage Engine
Server-side rule-based NLP symptom analyzer with emergency detection.
"""


# ---------------------------------------------------------------------------
# Symptom-to-Specialty mapping rules
# ---------------------------------------------------------------------------

SYMPTOM_RULES = [
    {
        "category": "General Physician",
        "keywords": [
            "fever", "feverish", "cough", "cold", "flu", "stomach pain",
            "nausea", "headache", "weakness", "vomiting", "sore throat",
            "diarrhea", "chills", "fatigue", "body ache", "congestion",
            "infection", "rash", "runny nose", "sneezing", "malaise",
            "dizziness", "dehydration", "loss of appetite",
        ],
        "advice": (
            "A General Physician is highly recommended for primary diagnosis, "
            "systemic health concerns, and broad-spectrum treatment planning."
        ),
    },
    {
        "category": "Eye Specialist",
        "keywords": [
            "eye", "eyes", "vision", "blurry", "red eye", "itchy eye",
            "glasses", "cataract", "glaucoma", "blindness", "squint",
            "dry eye", "double vision", "spectacles", "watery eyes",
            "eye pain", "swollen eyelid", "night blindness",
        ],
        "advice": (
            "An Ophthalmologist (Eye Specialist) can test visual acuity, "
            "diagnose retinal conditions, and prescribe corrective lenses."
        ),
    },
    {
        "category": "Orthopedic",
        "keywords": [
            "bone", "fracture", "joint", "back pain", "knee", "spine",
            "arthritis", "sprain", "neck pain", "shoulder pain", "dislocation",
            "ligament", "skeletal", "limp", "hip pain", "wrist pain",
            "muscle tear", "broken bone", "slipped disc", "sciatica",
        ],
        "advice": (
            "An Orthopedic Specialist handles bone, muscle, joint, and "
            "spinal injuries along with reconstructive surgery."
        ),
    },
    {
        "category": "Dentist",
        "keywords": [
            "tooth", "teeth", "gum", "cavity", "bleeding gums", "denture",
            "root canal", "braces", "wisdom tooth", "bad breath", "oral pain",
            "toothache", "jaw pain", "swollen gum", "mouth ulcer",
        ],
        "advice": (
            "A Dentist can address localized dental pain, gum disease, "
            "root canal procedures, and orthodontic alignment."
        ),
    },
    {
        "category": "Cardiologist",
        "keywords": [
            "chest pain", "heart", "palpitation", "breathing difficulty",
            "high bp", "cholesterol", "stroke", "arrhythmia",
            "shortness of breath", "tight chest", "blood pressure",
            "irregular heartbeat", "angina", "cardiac", "coronary",
        ],
        "advice": (
            "A Cardiologist specializes in coronary disease, arrhythmias, "
            "and heart failure management. Severe chest pain may be an emergency."
        ),
    },
    {
        "category": "Gynecologist",
        "keywords": [
            "pregnancy", "periods", "menstrual", "uterus", "infertility",
            "female health", "ovary", "pcos", "pregnancy test", "vaginal",
            "pms", "cramps", "miscarriage", "prenatal", "postpartum",
        ],
        "advice": (
            "An Obstetrician-Gynecologist (OB-GYN) provides maternity care, "
            "menstrual disorder treatment, and reproductive health services."
        ),
    },
    {
        "category": "Pediatrician",
        "keywords": [
            "child", "baby", "pediatric", "vaccination", "infant", "newborn",
            "toddler", "childhood fever", "pediatric growth", "child rash",
            "baby crying", "teething", "immunization",
        ],
        "advice": (
            "A Pediatrician is specialized for physical, behavioral, and "
            "developmental health care for children and adolescents."
        ),
    },
]

# Phrases that indicate a genuine medical emergency
EMERGENCY_SYMPTOMS = [
    "chest pain", "heart attack", "unconscious", "stroke",
    "severe bleeding", "difficulty breathing", "poisoning",
    "major fracture", "choking", "deep cut", "seizure",
    "anaphylaxis", "cardiac arrest", "not breathing",
]

# ---------------------------------------------------------------------------
# Public analysis function
# ---------------------------------------------------------------------------

def analyze_symptoms(text: str) -> dict:
    """
    Parse free-form symptom text and return:
      - matched_category (str | None)
      - recommendations  (list[dict])
      - is_emergency     (bool)
      - message          (str — HTML-safe advice)
    """
    if not text or len(text.strip()) < 3:
        return {
            "matched_category": None,
            "recommendations": [],
            "is_emergency": False,
            "message": (
                "Please enter more details (e.g. 'I have a high fever and headache') "
                "so the symptom engine can suggest a matching department."
            ),
        }

    query = text.lower().strip()

    # --- Emergency detection ---
    emergency_trigger = None
    for sym in EMERGENCY_SYMPTOMS:
        if sym in query:
            emergency_trigger = sym
            break

    # --- Score each rule ---
    matches = []
    for rule in SYMPTOM_RULES:
        score = 0
        found_keywords = []
        for kw in rule["keywords"]:
            if kw in query:
                score += 1
                found_keywords.append(kw)
        if score > 0:
            matches.append({
                "category": rule["category"],
                "score": score,
                "found": found_keywords,
                "advice": rule["advice"],
            })

    matches.sort(key=lambda m: m["score"], reverse=True)

    # --- Build response ---
    if emergency_trigger:
        return {
            "matched_category": matches[0]["category"] if matches else "Hospital",
            "recommendations": matches,
            "is_emergency": True,
            "message": (
                f'🚨 <strong>Emergency Alert:</strong> We detected a potential '
                f'critical symptom (<strong>"{emergency_trigger}"</strong>). '
                f'Please contact emergency services immediately or visit the '
                f'nearest Hospital / ER. <em>Do not wait for an appointment.</em>'
            ),
        }

    if not matches:
        return {
            "matched_category": None,
            "recommendations": [],
            "is_emergency": False,
            "message": (
                "We couldn't confidently match your symptoms to a specialty. "
                "Consider starting with a <strong>General Physician</strong> "
                "for a broad diagnostic review, or browse our categories."
            ),
        }

    primary = matches[0]
    msg = (
        f'Based on your description, we identified keywords relating to '
        f'<strong>{primary["category"]}</strong> '
        f'({", ".join(primary["found"])}). {primary["advice"]}'
    )
    if len(matches) > 1:
        alts = ", ".join(m["category"] for m in matches[1:])
        msg += f"<br><br><small>Alternative considerations: {alts}</small>"

    return {
        "matched_category": primary["category"],
        "recommendations": matches,
        "is_emergency": False,
        "message": msg,
    }
