# sentiment_analysis.py
# ----------------------------------------
# Sentiment Analysis
# ----------------------------------------

def analyze_sentiment(text):
    text = text.lower()

    negative_words = [
        "danger", "leak", "accident", "fire",
        "broken", "overflow", "damage", "risk",
        "urgent", "immediately", "emergency"
    ]

    if any(word in text for word in negative_words):
        return {
            "emotion": "negative",
            "score": 0.75
        }

    return {
        "emotion": "neutral",
        "score": 0.65
    }
