# urgency_detection.py
# ----------------------------------------
# Urgency Detection
# ----------------------------------------

def detect_urgency(text, sentiment):
    # Life-threatening or severe infrastructure failure
    critical_keywords = [
        "fire", "collapse", "emergency", "accident", 
        "explosion", "gas leak", "injury", "spark"
    ]
    
    # Urgent but potentially not life-threatening immediate
    high_keywords = [
        "danger", "leak", "risk", "urgent", 
        "immediately", "broken", "current", "wire", "blocked"
    ]

    text = text.lower()

    if any(word in text for word in critical_keywords):
        return "CRITICAL"

    if any(word in text for word in high_keywords):
        return "HIGH"

    # If sentiment is very negative, treat as HIGH
    if sentiment.get("emotion") == "negative" and sentiment.get("score", 0) > 0.7:
        return "HIGH"

    return "NORMAL"
