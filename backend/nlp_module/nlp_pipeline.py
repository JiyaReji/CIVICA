import re
from audio_to_text import transcribe_audio
from complaint_processor import classify_complaint, refine_complaint
from sentiment_analysis import analyze_sentiment
from urgency_detection import detect_urgency

def extract_location(text):
    """
    Simple heuristic to extract location using prepositions like 'in', 'at', 'near'.
    """
    # Look for patterns like "in [Location]", "at [Location]"
    # Improved to handle "in the [Location]" and both Capitalized/lowercase
    match = re.search(r'\b(in|at|near|from)\s+(?:the\s+)?([A-Za-z]+(?:\s+[A-Za-z]+){0,3})', text)
    if match:
        # cleanup trailing punctuation if picked up (though \w usually doesn't pick up .)
        return match.group(2).strip()
    return None

def process_text_input(text, location=None):
    if not location:
        location = extract_location(text)

    refined = refine_complaint(text, location)
    category, confidence = classify_complaint(refined)
    sentiment = analyze_sentiment(refined)
    urgency = detect_urgency(refined, sentiment)

    return {
        "original_text": text,
        "refined_text": refined,
        "location": location,
        "category": category,
        "confidence": confidence,
        "sentiment": sentiment["emotion"],
        "sentiment_score": sentiment["score"],
        "urgency": urgency
    }


def process_audio_file(audio_path, location=None):
    transcription = transcribe_audio(audio_path)

    original_text = transcription["original_text"]
    translated_text = transcription["translated_text"]
    
    # If location is not provided (or empty string), try to extract from text
    if not location:
        location = extract_location(translated_text)
        # Fallback to original text if translated didn't have it (optional)
        if not location:
             location = extract_location(original_text)

    refined = refine_complaint(translated_text, location)

    category, confidence = classify_complaint(refined)
    sentiment = analyze_sentiment(refined)
    urgency = detect_urgency(refined, sentiment)

    return {
        "original_text": original_text,
        "translated_text": translated_text,
        "refined_text": refined,
        "location": location,
        "category": category,
        "confidence": confidence,
        "sentiment": sentiment["emotion"],
        "sentiment_score": sentiment["score"],
        "urgency": urgency
    }
