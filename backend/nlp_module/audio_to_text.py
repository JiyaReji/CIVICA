import os
from dotenv import load_dotenv

# Load env from the email_module directory where it currently resides
dotenv_path = os.path.join(os.path.dirname(__file__), "..", "email_module", ".env")
load_dotenv(dotenv_path)

# Try to import Groq client
try:
    from groq import Groq
    _groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
    GROQ_AVAILABLE = bool(os.getenv("GROQ_API_KEY"))
except Exception:
    _groq_client = None
    GROQ_AVAILABLE = False

# Local Whisper fallback
try:
    import whisper as local_whisper
    LOCAL_WHISPER_AVAILABLE = True
except ImportError:
    local_whisper = None
    LOCAL_WHISPER_AVAILABLE = False

# Prompt to bias Whisper toward civic issue vocabulary (Malayalam + English)
WHISPER_PROMPT = (
    "Civic complaints and public issues in Kerala. "
    "Malayalam and English. Common terms: "
    "pothole, road, water leak, garbage, waste, drainage, electricity, wire, "
    "കുഴി, റോഡ്, വെള്ളം, ലീക്ക്, കുപ്പ, മാലിന്യം, ഡ്രെയിൻ, വൈദ്യുതി, വയർ, "
    "traffic, street light, sewer, pipe, accident, safety."
)

# Cache for local whisper model (avoid reloading)
_local_model = None


def _transcribe_with_local_whisper(audio_path):
    """Fallback: transcribe using local Whisper model."""
    global _local_model
    if not LOCAL_WHISPER_AVAILABLE:
        return None
    try:
        if _local_model is None:
            print("[audio_to_text] Loading local Whisper model (base)...")
            _local_model = local_whisper.load_model("base")
        result = _local_model.transcribe(audio_path, fp16=False)
        text = (result.get("text") or "").strip()
        print(f"[audio_to_text] Local Whisper transcription: {text[:80]}...")
        if text:
            return {"original_text": text, "translated_text": text}
    except Exception as e:
        print(f"[audio_to_text] Local Whisper fallback error: {e}")
    return None


def transcribe_audio(audio_path):
    """
    Two-step process:
    1. Transcribe audio in original language (Malayalam/English) with civic-issue prompt.
    2. Translate to English preserving issue-type terms for accurate classification.
    Falls back to local Whisper model if Groq API is unavailable.
    """
    # Try Groq cloud API first
    if GROQ_AVAILABLE and _groq_client:
        try:
            return _transcribe_with_groq(audio_path)
        except Exception as e:
            print(f"[audio_to_text] Groq API failed: {e}, trying local Whisper...")

    # Fallback to local Whisper
    local_result = _transcribe_with_local_whisper(audio_path)
    if local_result:
        return local_result

    return {
        "original_text": "",
        "translated_text": "",
        "error": "Both Groq API and local Whisper failed"
    }


def _transcribe_with_groq(audio_path):
    """Transcribe using Groq cloud Whisper API + LLM translation."""
    print(f"[audio_to_text] Transcribing {audio_path} with Groq Whisper-Large-V3...")

    # 1. Transcribe with vocabulary prompt for better accuracy
    with open(audio_path, "rb") as file:
        transcription = _groq_client.audio.transcriptions.create(
            file=(os.path.basename(audio_path), file.read()),
            model="whisper-large-v3",
            prompt=WHISPER_PROMPT,
            response_format="json",
        )

    original_text = (transcription.text or "").strip()
    print(f"[audio_to_text] Original Transcription: {original_text[:80]}...")

    if not original_text:
        return {"original_text": "", "translated_text": ""}

    # 2. Translate to English with consistent civic-issue terminology
    try:
        completion = _groq_client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a translator for civic complaints. Translate from Malayalam (or mixed Malayalam/English) "
                        "into clear English suitable for automated complaint classification. "
                        "Use these standard terms when relevant: pothole, road crack, water leak, drainage, garbage, "
                        "waste, sewage, electricity, wire, streetlight, traffic, accident, safety hazard. "
                        "Keep place names and numbers as-is. Output ONLY the English translation, no explanations."
                    )
                },
                {
                    "role": "user",
                    "content": original_text
                }
            ]
        )
        translated_text = (completion.choices[0].message.content or "").strip()
        print(f"[audio_to_text] Translated Text: {translated_text[:80]}...")
    except Exception as e:
        print(f"[audio_to_text] Translation failed, using original text: {e}")
        translated_text = original_text

    return {
        "original_text": original_text,
        "translated_text": translated_text
    }
