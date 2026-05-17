# auto_translate.py
# ----------------------------------------
# Audio → Text → Language Detect → English Translation
# ----------------------------------------

from audio_to_text import transcribe_audio
from deep_translator import GoogleTranslator
from langdetect import detect


def auto_transcribe_with_translation(audio_path):
    """
    Returns:
    - original_text : spoken text (any language)
    - translated_text : English text
    - language : detected language code
    """

    # transcribe_audio already returns ENGLISH text using Whisper translate
    transcription = transcribe_audio(audio_path)
    original_text = transcription["translated_text"]

    try:
        lang = detect(original_text)
    except:
        lang = "en"

    translated_text = original_text

    # If Whisper output is not English (rare case)
    if lang != "en":
        translated_text = GoogleTranslator(source=lang, target="en").translate(original_text)

    return {
        "original_text": original_text,
        "translated_text": translated_text,
        "language": lang
    }
