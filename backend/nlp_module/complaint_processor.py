# complaint_processor.py
# ----------------------------------------
# Complaint Refinement & Classification
# Supports English and Malayalam (and code-mixed) for audio/text inputs
# ----------------------------------------

# Malayalam keywords for civic issues (Unicode). Used when audio leaves Malayalam or mixed text.
_ML = {
    "pothole": ["കുഴി", "റോഡിലെ കുഴി", "പോത്തോൾ", "കുഴിപ്പാട്"],
    "road": ["റോഡ്", "വഴി", "പാത", "റോഡ് പൊട്ടി"],
    "crack": ["ചിരിവ്", "പൊട്ടല്", "വിള്ളല്"],
    "waste": ["കുപ്പ", "മാലിന്യം", "ചവറ്", "കൊട്ട", "അടുക്കള മാലിന്യം"],
    "water": ["വെള്ളം", "വെള്ളം ഒഴുകുന്നു", "ലീക്ക്", "പൈപ്പ്", "വെള്ളപ്പൊക്കം"],
    "drainage": ["ഡ്രെയിൻ", "മലിനജലം", "തടഞ്ഞ", "ചാല്", "മുഴുകി"],
    "electricity": ["വൈദ്യുതി", "വയർ", "ലൈറ്റ്", "കറന്റ്", "വൈദ്യുത"],
    "safety": ["അപകടം", "ആപത്ത്", "ഗുരുതരം", "അടിയന്തിരം"],
}


def _has_any(text, keywords):
    """Check if text (lowercased) contains any of the keywords."""
    t = text.lower()
    for k in keywords:
        k_lower = k.lower()
        if k_lower in t:
            return True
    return False


def classify_complaint(text):
    """
    Classify complaint into specific issue types.
    Supports English and Malayalam (and code-mixed) for better audio input accuracy.
    Returns: (issue_type, confidence_score)
    """
    if not (text and text.strip()):
        return "General Complaint", 0.50
    text = text.lower()
    text_ml = text  # same string; Malayalam chars remain for Unicode checks
    
    # 1. Fire and Immediate Safety Hazards (MOST CRITICAL)
    if _has_any(text_ml, ["fire", "burning", "smoke", "fire hazard", "active fire", "building on fire", "flame", "flames"]):
        return "Fire Hazard", 0.96
    if _has_any(text_ml, ["gas leak", "lpg", "cylinder", "gas smell"]):
        return "Gas Leak", 0.95
    if _has_any(text_ml, ["hanging wire", "loose wire", "dangling", "spark", "short circuit", "electric shock", "exposed wire"] + _ML["electricity"]):
        return "Electrical Issue", 0.94

    # 1.5 Obstructions
    if _has_any(text_ml, ["fallen tree", "branches", "tree fallen", "fallen branch", "blocking road", "tree blocking"]):
        return "Tree Obstruction", 0.94

    # 2. Waste and Garbage
    if _has_any(text_ml, ["garbage pile", "trash heap", "waste accumulation", "pile of garbage", "heap of trash", "dumping yard", "scattered waste", "illegal dumping", "trash dump"]):
        return "Garbage Accumulation", 0.95
    if _has_any(text_ml, ["overflowing", "overflow", "bin full", "dustbin", "trash bin", "garbage bin", "waste bin", "bin", "bins", "container", "containers"]):
        return "Overflowing Bin", 0.92

    if _has_any(text_ml, [
        "garbage", "waste", "trash", "dump", "litter", "rubbish", "refuse", "debris",
        "bottle", "bottles", "plastic", "plastic bag", "scattered", "discarded",
        "packaging", "wrapper", "container", "accumulation", "pile", "heap",
        "cups", "cans", "wrappers", "littered", "dumped", "strewn", "glass", "paper waste", "littering", "scrap", "scraps"
    ] + _ML["waste"]):
        return "Waste Management", 0.92


    # 3. Potholes and Major Road Damage (HIGH PRIORITY)
    if _has_any(text_ml, ["pothole", "potholes", "pit", "pits", "hole in road", "holes in road", "crater", "craters", "road hole", "deep hole", "hole"] + _ML["pothole"]):
        return "Pothole", 0.94
    if _has_any(text_ml, ["crack", "cracks", "cracked", "fissure", "split"] + _ML["crack"]):
        return "Road Crack", 0.90


    # 4. Water and Sewage Issues (Flowing Water) - SPECIFIC KEYWORDS ONLY
    if _has_any(text_ml, [
        "water leak", "pipe leakage", "pipe leak", "pipe leaks",
        "leaking pipe", "seeping", "seepage", "burst pipe", "pipe burst",
        "broken pipe", "water gushing", "water spraying", "water supply broken",
        "tap leak", "pipeline burst", "underground leak"
    ] + _ML["water"]):
        return "Water Leak", 0.92
    if _has_any(text_ml, ["sewage", "sewer", "drainage overflow", "drainage leakage"]):
        return "Sewage Issue", 0.92
    if _has_any(text_ml, ["drain", "drains", "drainage", "clogged", "blocked"] + _ML["drainage"]):
        return "Drainage Problem", 0.90

    # 5. General Road Issues (Priority over generic water)
    if _has_any(text_ml, ["damaged road", "broken road", "damaged", "broken", "deteriorated", "worn", "road damage", "surface damage", "damaged road surface", "road", "street", "asphalt", "path"] + _ML["road"]):
        return "Damaged Road", 0.85

    # 6. Generic Water/Utility (Lowest Priority)
    if _has_any(text_ml, ["pipeline", "water pipe", "pipes", "water supply", "water board"]):
        return "Water Supply Issue", 0.82
    # 7. Lighting and Traffic Signals
    if _has_any(text_ml, ["broken street light", "street light broken", "streetlight broken", "street light not working",
        "faulty street light", "lamp broken", "light out", "street light out", "damaged street light",
        "streetlight", "street light", "lamp post", "broken light"]):
        return "Streetlight Issue", 0.90
    if _has_any(text_ml, ["traffic signal", "signals", "signal malfunction", "broken signal", "signal not working",
        "traffic light not working", "traffic light broken", "signal out", "malfunctioning signal"]):
        return "Traffic Signal Malfunction", 0.90

    # 8. Traffic and Police
    if _has_any(text_ml, ["traffic", "congestion", "jam", "jams", "signal"]):
        return "Traffic Issue", 0.88
    if _has_any(text_ml, ["lack of police", "no police", "need police", "police required", "crowd control", "traffic control", "uncontrolled crowd", "crowd", "no one to control", "traffic not controlled"]):
        return "Lack of Police", 0.88

    # 9. Other Infrastructure and Safety
    if _has_any(text_ml, ["broken bench", "damaged bench", "bench", "benches"]):
        return "Broken Bench", 0.88
    if _has_any(text_ml, ["broken signboard", "damaged signboard", "signboard", "signboards"]):
        return "Broken Signboard", 0.88
    if _has_any(text_ml, ["accident", "accidents", "collision", "crash"]):
        return "Road Accident", 0.93
    if _has_any(text_ml, ["danger", "hazard", "unsafe", "risk"]):
        return "Safety Hazard", 0.88
    if _has_any(text_ml, ["injury", "hurt", "wounded"]):
        return "Public Safety", 0.88
    if _has_any(text_ml, ["infrastructure damage", "structural damage", "damaged infrastructure"]):
        return "Public Infrastructure Damage", 0.82

    # 8. General Road Issues
    if _has_any(text_ml, ["damaged road", "broken road", "damaged", "broken", "deteriorated", "worn", "road damage", "surface damage", "damaged road surface", "road", "street", "asphalt", "path"] + _ML["road"]):
        return "Damaged Road", 0.85
    if _has_any(text_ml, ["pavement", "sidewalk", "sidewalks", "footpath", "walkway", "walkways"]):
        return "Pavement Issue", 0.87


    # 9. Generic fallbacks (CHECK THESE LAST)
    if "automatic image captioning unavailable" in text or "photo or media uploaded" in text or "image uploaded" in text:
        return "General Complaint", 0.30

    return "General Complaint", 0.50



def refine_complaint(raw_text, location=None):
    """
    Refine and format the complaint text
    """
    raw_text = raw_text.strip()
    
    # Capitalize first letter if not already
    if raw_text and not raw_text[0].isupper():
        raw_text = raw_text[0].upper() + raw_text[1:]

    refined = f"A public issue has been reported: {raw_text}."
    if location:
        refined += f" The issue is observed at {location}."

    refined += " Kindly arrange immediate inspection and necessary action."

    return refined
