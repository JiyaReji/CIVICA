# audio_emotion.py
# ----------------------------------------
# Audio Tone Estimation
# ----------------------------------------

def estimate_tone_from_audio(audio_path, text=None):
    """
    Rule-based audio tone estimation.
    Returns a stable, consistent dictionary.
    """

    stressed_keywords = [
        "urgent", "immediately", "danger", "fire",
        "leak", "accident", "emergency", "help"
    ]

    tone = "neutral"

    if text:
        lower_text = text.lower()
        if any(word in lower_text for word in stressed_keywords):
            tone = "stressed"

    return {
        "audio_tone": tone
    }
