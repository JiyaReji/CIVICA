from pathlib import Path
import sys
import os
import re
from typing import Optional


# Add the original module paths to sys.path
BASE_DIR = Path(__file__).resolve().parent.parent.parent
if str(BASE_DIR) not in sys.path:
    sys.path.append(str(BASE_DIR))

# Add Media directory for media_processing imports
MEDIA_DIR = BASE_DIR / "Media"
if str(MEDIA_DIR) not in sys.path:
    sys.path.append(str(MEDIA_DIR))

# --- Lazy Loading Getters ---

_groq_client = None
def get_groq_client():
    global _groq_client
    if _groq_client is None:
        try:
            from groq import Groq
            from dotenv import load_dotenv
            dotenv_path = os.path.join(os.path.dirname(__file__), "..", "..", "email_module", ".env")
            load_dotenv(dotenv_path)
            api_key = os.getenv("GROQ_API_KEY")
            if api_key:
                _groq_client = Groq(api_key=api_key)
            else:
                print("Warning: GROQ_API_KEY not found in .env")
                _groq_client = False
        except Exception as e:
            print(f"Warning: Could not initialize Groq: {e}")
            _groq_client = False
    return _groq_client

_image_processor = None
def get_image_processor():
    global _image_processor
    if _image_processor is None:
        try:
            from media_processing.image_to_text import ImageToText
            _image_processor = ImageToText()
        except Exception as e:
            print(f"Warning: Could not load ImageToText: {e}")
            _image_processor = False 
    return _image_processor

_ai_detector = None
def get_ai_detector():
    global _ai_detector
    if _ai_detector is None:
        try:
            from media_processing.ai_detector import AIDetector
            _ai_detector = AIDetector()
        except Exception as e:
            print(f"Warning: Could not load AIDetector: {e}")
            _ai_detector = False
    return _ai_detector

# --- Circuit Breakers ---
from ..core.circuit_breaker import get_groq_circuit_breaker

_gemini_service = None
def get_gemini_service():
    global _gemini_service
    if _gemini_service is None:
        try:
            from .gemini_service import get_gemini_service as _get_gemini
            _gemini_service = _get_gemini()
        except Exception as e:
            print(f"Warning: Could not load GeminiService: {e}")
            _gemini_service = False
    return _gemini_service

# --- Wrapper Classes/Functions ---

# Groq vision model for image description (civic-focused)
GROQ_VISION_MODEL = "llama-3.2-11b-vision-preview"

def clean_hallucinations(text: str, custom_prompt: str = None, current_city: str = None) -> str:
    """Strip common AI vision hallucinations and formatting artifacts."""
    if not text:
        return text
    # 1. Deduplicate first
    text = deduplicate_words(text)
    
    # 2. Strip common BLIP/Vision hallucinations
    hallucinations = [
        "road, which has been closed since",
        "road which has been closed since",
        "road is closed since",
        "has been closed since",
        "a civic infrastructure problem such as a damaged road, pothole, garbage, or water leak",
        "civic infrastructure problem such as a damaged road, pothole, garbage, or water leak",
        "a civic infrastructure problem such as a damaged road, pothole, or garbage",
        "civic infrastructure problem such as a damaged road, pothole, or garbage",
        "a photo of a damaged road, pothole, or garbage",
        "damaged road, pothole, or garbage",
        "damaged road, pothole, garbage, or water leak",
        ":s, in the city of",
        ":s, in the town of",
        "s, in the city of",
        "s, in the town of",
        "in the city of",
        "in the town of",
        "a civic problem :",
        "a civic infrastructure problem :",
        "a photo of a civic problem :",
        "a photo of a civic infrastructure problem :",
        "a photo of a",
        "an image of a",
        "photo showing a",
        "a photo of",
        "an image of",
        "photo of",
        "a street scene with ",
        "photo by person",
        "photographed by person",
        "parked according to ",
        "parked in front of ",
        "a blurry image of ",
        "a close up of "
    ]
    if custom_prompt:
        hallucinations.append(custom_prompt.strip(": "))
        
    for h in hallucinations:
        # Case insensitive strip of the phrase
        text = re.sub(re.escape(h), "", text, flags=re.IGNORECASE)
    
    # 2b. Location Consistency Check: Strip hallucinated locations that don't match current city
    # Common Indian city hallucinations
    hallucinated_cities = ["bangalore", "bengaluru", "chennai", "mumbai", "delhi", "pune", "kochi", "coimbatore", "kerala"]
    for city in hallucinated_cities:
        # If the hallucinated city is not the current city, strip it
        if not current_city or city.lower() != current_city.lower():
            text = re.sub(rf"\b{city}\b", "", text, flags=re.IGNORECASE).strip()
    
    # 3. Terminology alignment (User requested 'damaged road')

    # Add common prefixes to hallucinations list to be stripped
    common_prefixes = [
        "a photo of a", "an image of a", "photo showing a", 
        "a photo of", "an image of", "photo of", "this is a",
        "stock photo", "stock photos", "photography", "stock image", "stock images",
    ]
    for p in common_prefixes:
        # We replace anywhere in the string for things like 'stock photo', not just prefix
        if "stock" in p or "photography" in p:
            text = re.sub(re.escape(p), "", text, flags=re.IGNORECASE).strip()
        else:
            text = re.sub(f"^{re.escape(p)}", "", text, flags=re.IGNORECASE).strip()

    # Clean up repetitive commas or isolated commas left behind
    text = re.sub(r'(\s*,\s*)+', ', ', text).strip(' ,')

    # 3. Terminology alignment (User requested 'damaged road')
    clean_text = text.lower().strip(": ,. ")
    
    # If the text is now just a fragment or too generic, use safe defaults
    if clean_text in ["road", "the road", "street", "path", ""]:
        text = "damaged road"
    elif clean_text in ["pothole", "hole", "poyhole"]:
        text = "pothole in road"
    elif clean_text in ["garbage", "trash", "waste"] or "garbage, waste" in clean_text:
        text = "garbage accumulation"
    elif len(clean_text) < 12: # "a photo of" is 10 chars, if it's the only thing left, it's a hallucination
        text = "damaged road" # Safe default for road issues
    
    return text.strip(": ,. ").capitalize()


def deduplicate_words(text: str) -> str:
    """Remove consecutive duplicate words (case-insensitive) to fix AI stuttering."""
    if not text:
        return text
    lines = []
    for line in text.split('\n'):
        words = line.split()
        if not words:
            lines.append('')
            continue
        result = [words[0]]
        for i in range(1, len(words)):
            if words[i].lower() != words[i-1].lower():
                result.append(words[i])
        lines.append(' '.join(result))
    return '\n'.join(lines)




def _encode_image_base64(image_path: str) -> Optional[str]:
    """Encode image to base64 for Groq vision API. Returns None on error."""
    try:
        import base64
        with open(image_path, "rb") as f:
            return base64.b64encode(f.read()).decode("utf-8")
    except Exception as e:
        print(f"[IntegrationService] Error encoding image: {e}")
        return None


def describe_image_with_groq_vision(image_path: str) -> Optional[str]:
    """
    Use Groq vision (Llama 4 Scout) to describe civic issues in an image.
    Returns a concise description focused on waste, potholes, water, etc., or None on failure.
    """
    client = get_groq_client()
    if not client:
        return None

    base64_image = _encode_image_base64(image_path)
    if not base64_image:
        return None

    # Resize/compress if too large (Groq limit 4MB for base64)
    try:
        import base64
        from PIL import Image
        import io
        with Image.open(image_path) as img:
            img = img.convert("RGB")
            w, h = img.size
            if w * h > 2000 * 2000:  # Resize if > ~4MP to stay under 4MB
                ratio = (2000 * 2000 / (w * h)) ** 0.5
                new_w, new_h = int(w * ratio), int(h * ratio)
                img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            img.save(buf, format="JPEG", quality=85)
            base64_image = base64.b64encode(buf.getvalue()).decode("utf-8")
    except Exception as e:
        print(f"[IntegrationService] Image resize for Groq failed: {e}")

    prompt = (
        "Identify and describe the PRIMARY civic or public issue visible in this image in one concise sentence. "
        "Prioritize significant issues like deep potholes, large craters, active water leaks, fire, smoke, or major garbage accumulation. "
        "Ignore background objects like cars, people, or small pieces of litter unless they ARE the problem. "
        "If you see a pothole, say 'pothole'. If you see a water leak, say 'water leak'. "
        "Return ONLY the description of the main problem. If no civic issue is visible, say 'No civic issue visible'."
    )

    breaker = get_groq_circuit_breaker()
    
    def fallback():
        print("[IntegrationService] Groq circuit breaker is open, falling back.")
        return None
        
    def execute():
        # --- NEW: Try Gemini 2.5 first (User requested) ---
        gemini = get_gemini_service()
        if gemini and gemini.model_flash:
            print("[IntegrationService] Attempting vision with Gemini 2.5...")
            desc = gemini.describe_image(image_path, prompt)
            if desc and "no civic issue visible" not in desc.lower() and len(desc) > 5:
                return desc
                
        # --- Fallback to Groq if Gemini fails or is unavailable ---
        if client:
            print("[IntegrationService] Falling back to Groq Vision...")
            completion = client.chat.completions.create(
                model=GROQ_VISION_MODEL,
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {
                                "type": "image_url",
                                "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"},
                            },
                        ],
                    }
                ],
                max_tokens=256,
                temperature=0.3,
            )
            desc = (completion.choices[0].message.content or "").strip()
            if desc and "no civic issue visible" not in desc.lower() and len(desc) > 5:
                return desc
        return None

    try:
        res = breaker.call(execute, fallback)
        if res:
            print(f"[IntegrationService] Groq Vision Description: {res}")
        return res
    except Exception as e:
        print(f"[IntegrationService] Groq vision error: {e}")
        return None


def refine_image_caption_with_ai(caption: str):
    client = get_groq_client()
    if not client:
        return caption

    breaker = get_groq_circuit_breaker()
    
    def fallback():
        return caption
        
    def execute():
        # --- NEW: Try Gemini 2.5 first ---
        gemini = get_gemini_service()
        if gemini and gemini.model_flash:
            return gemini.refine_caption(caption)


        # --- Fallback to Groq ---
        if client:
            completion = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {
                        "role": "system",
                        "content": (
                            "You are a civic issue analyzer. Rephrase the image description to be a professional civic report.\n"
                            "GUIDELINES:\n"
                            "- Structural road damage (holes, pits, cracks): use 'pothole on road surface' or 'damaged road'.\n"
                            "- Only use 'pipe burst' or 'pipe leakage' for actual water utility problems (broken pipes, supply lines).\n"
                            "- Waste or litter: use 'garbage accumulation'.\n"
                            "- A wet or flooded road is 'waterlogged road', NOT a water leak.\n"
                            "Examples: 'I road' -> 'pothole on road surface'; 'hole in road' -> 'pothole on road surface'; "
                            "'road with water' -> 'waterlogged road'; 'broken pipe spraying water' -> 'pipe burst'; "
                            "'garbage' -> 'garbage accumulation'. "
                            "Be specific but concise. Return ONLY the refined description."
                        )
                    },
                    {
                        "role": "user",
                        "content": caption
                    }
                ]
            )
            return completion.choices[0].message.content.strip()
        return caption

    try:
        return breaker.call(execute, fallback)
    except Exception as e:
        print(f"Error refining caption with Groq: {e}")
        return caption

def deduplicate_words(text: str) -> str:
    """Remove consecutive duplicate words (case-insensitive) to fix AI stuttering."""
    if not text:
        return text
    lines = []
    for line in text.split('\n'):
        words = line.split()
        if not words:
            lines.append('')
            continue
        result = [words[0]]
        for i in range(1, len(words)):
            if words[i].lower() != words[i-1].lower():
                result.append(words[i])
        lines.append(' '.join(result))
    return '\n'.join(lines)

def process_image_for_caption(image_path: str, current_city: str = None):
    """
    Generate civic-focused image description. Tries Groq vision first (more accurate),
    then BLIP captioning as fallback.
    """
    # 1. Try Groq vision first (best for civic issues)
    groq_desc = describe_image_with_groq_vision(image_path)
    if groq_desc and len(groq_desc.strip()) > 10:
        return deduplicate_words(refine_image_caption_with_ai(groq_desc))

    # 2. Fallback to BLIP
    processor = get_image_processor()
    if not processor:
        return "Automatic image captioning unavailable."

    # Re-balanced prompt to avoid water-first bias
    prompt_str = "a photo of a civic infrastructure problem such as a damaged road, pothole, garbage, or water leak:"
    try:
        raw_caption = processor.image_to_text(image_path, prompt=prompt_str)
        
        # Robust stripping of the prompt, prefixes, and hallucinated locations
        refined = clean_hallucinations(raw_caption, custom_prompt=prompt_str, current_city=current_city)
        
        # If still too generic, try even harder (defaulting to road)
        if not refined or len(refined) < 5 or refined.lower() == "damaged road":
            fallback_prompt = "a photo of a damaged road, pothole, or garbage:"
            raw_caption = processor.image_to_text(image_path, prompt=fallback_prompt)
            refined = clean_hallucinations(raw_caption, custom_prompt=fallback_prompt, current_city=current_city)
        
        final_caption = refine_image_caption_with_ai(refined if refined else "damaged road")
        return clean_hallucinations(final_caption, current_city=current_city)


    except Exception as e:
        print(f"[process_image_for_caption] Error: {e}")
        return "Automatic image captioning unavailable."


def process_audio_transcription(audio_path: str):
    """Transcribe audio with retry and fallback for reliability."""
    import time
    try:
        from nlp_module.audio_to_text import transcribe_audio
        from ..core.config import get_settings
        conf = get_settings()
        attempts = max(1, getattr(conf, "VOICE_TRANSCRIPTION_RETRY_ATTEMPTS", 2))
        use_fallback = getattr(conf, "VOICE_FALLBACK_ON_FAILURE", True)
        last_err = None
        for attempt in range(attempts):
            try:
                out = transcribe_audio(audio_path)
                if out and (out.get("translated_text") or out.get("original_text")):
                    return out
                last_err = "Empty transcription"
            except Exception as e:
                last_err = e
                if attempt < attempts - 1:
                    time.sleep(1.0 * (attempt + 1))
        if use_fallback and last_err:
            return {
                "translated_text": "Voice input could not be transcribed. Please type your complaint or try again.",
                "original_text": "",
                "transcription_confidence": 0.0,
            }
        return {"translated_text": f"Error in transcription: {last_err}"}
    except Exception as e:
        return {"translated_text": f"Error in transcription: {e}"}

def detect_location_from_image(image_path: str):
    """
    Detect location from image GPS metadata
    Returns structured location data with coordinates and address
    """
    print(f"[IntegrationService] Attempting to detect location from: {image_path}")
    try:
        from location_extractor.process_image import auto_extract_location
        from location_extractor.location_validator import validate_location_data, validate_india_coordinates
        
        result = auto_extract_location(image_path)
        print(f"[IntegrationService] Location detection detailed result: {result}")
        
        if result.get("status") == "success" and result.get("data"):
            data = result.get("data")
            
            # If data is a string (address only), return it
            if isinstance(data, str):
                return {"full_address": data}
            
            # If data is a dict with coordinates
            if isinstance(data, dict):
                # Validate coordinates if present
                if 'latitude' in data and 'longitude' in data:
                    validation = validate_location_data(data)
                    if not validation['valid']:
                        print(f"[IntegrationService] GPS validation failed: {validation['errors']}")
                        return None
                    
                    # Additional India-specific validation (optional warning)
                    if not validate_india_coordinates(data['latitude'], data['longitude']):
                        print(f"[IntegrationService] Warning: Coordinates outside India bounds")
                        # Continue anyway - might be valid for border regions
                
                return data
            
            return data
            
    except Exception as e:
        import traceback
        print(f"[IntegrationService] Error in detect_location_from_image: {e}")
        print(traceback.format_exc())
    return None

def is_image_ai_generated(image_path: str, caption: str = None):
    detector = get_ai_detector()
    if not detector:
        print("[IntegrationService] AI Detector not loaded, allowing image.")
        return False, None
    return detector.is_ai_generated(image_path, caption=caption)

def analyze_complaint_text(text: str, location_str: str = None, original_text: str = None, current_city: str = None):
    # DEDUPLICATION & HALLUCINATION CLEANING: Fix AI stuttering and vision model inaccuracies
    text = clean_hallucinations(text, current_city=current_city)
    
    # If location is missing or placeholder, try to extract from text

    if not location_str or "Unknown" in location_str:

        extracted = extract_location_from_text_service(text)
        if extracted:
            location_str = extracted

    try:
        from nlp_module.complaint_processor import classify_complaint, refine_complaint
        from nlp_module.sentiment_analysis import analyze_sentiment
        from nlp_module.urgency_detection import detect_urgency
        
        # Try Gemini for refinement first
        gemini = get_gemini_service()
        if gemini and gemini.model_flash:
            print("[IntegrationService] Refining text with Gemini 2.5...")
            refined_text = gemini.refine_text(text, context=f"Issue location: {location_str}")
        else:
            refined_text = refine_complaint(text, location_str if location_str else "")
            
        # Fail-safe: Ensure location is in refined text if available
        if location_str and "Unknown" not in location_str:
            if location_str.lower() not in refined_text.lower():
                print(f"[IntegrationService] Fail-safe: Appending missing location '{location_str}' to refined text.")
                # Insert before the closing sentence if possible
                closing = "Kindly arrange immediate inspection"
                if closing in refined_text:
                    parts = refined_text.split(closing)
                    refined_text = f"{parts[0].strip()} The issue is observed at {location_str}. {closing}{parts[1]}"
                else:
                    refined_text = f"{refined_text.rstrip('. ')}. The issue is observed at {location_str}."

        category, confidence = classify_complaint(refined_text)
        sentiment = analyze_sentiment(refined_text)
        urgency = detect_urgency(refined_text, sentiment)
        
        return {
            "refined_text": refined_text,
            "category": category,
            "confidence": confidence,
            "sentiment": sentiment,
            "urgency": urgency,
            "original_text": original_text,
            "extracted_location": location_str if location_str and "Unknown" not in location_str else None
        }
    except Exception as e:
        print(f"Error in NLP analysis: {e}")
        return {
            "refined_text": text,
            "category": "General",
            "confidence": 0.5,
            "sentiment": {"score": 0},
            "urgency": "Medium",
            "extracted_location": location_str
        }

def generate_official_email(issue_type: str, location: str, description: str = None, user_name: str = None):
    """Generate official complaint email. Never fails - uses fallback on error. Complaint/description is always included."""
    issue_type = issue_type or "General Complaint"
    location = location or "Location not specified"
    description = description or ""
    try:
        # Try Gemini for drafting first (high quality, highly detailed impact analysis)
        gemini = get_gemini_service()
        if gemini and gemini.model_flash:
            print("[IntegrationService] Drafting official detailed email with Gemini...")
            prompt = (
                f"You are a civic authority liaison. Write a professional, formal, and highly detailed complaint email regarding a {issue_type} at {location}. "
                f"Based on the following description: {description}.\n"
                + (f"The reporter's name is {user_name}.\n" if user_name else "") +
                f"\nCRITICAL INSTRUCTIONS: You MUST use the EXACT format below. Produce DETAILED content for the complaint details section.\n\n"
                f"Respected Sir/Madam,\n\n"
                f"Subject: Formal Complaint – {issue_type} at {location}\n\n"
                f"This is to bring to your immediate attention that a critical civic issue has been reported "
                f"and is being forwarded to your department for prompt investigation and necessary action.\n\n"
                f"────────────────────────────────────────\n"
                f"ISSUE TYPE: {issue_type}\n"
                f"LOCATION:   {location}\n"
                f"────────────────────────────────────────\n\n"
                f"COMPLAINT DETAILS:\n"
                f"(A case of {issue_type} has been reported. {description})\n\n"
                f"[Insert 3-5 high-quality, analytical paragraphs here explaining exactly what the issue is, what may have caused it (e.g. weathering, neglect), the severe dangers it poses to public safety (e.g. accidents, health hazards), and the negative consequences if left unresolved. DO NOT use bullet points. Maintain a highly formal government report tone.]\n\n"
                f"In light of the above, we request your department to immediately depute officers for an on-site inspection and initiate necessary corrective action at the earliest. "
                f"Kindly inform our office regarding the status of action taken.\n\n"
                f"Thanking you,\n"
                f"CIVICA\n"
            )
            draft = gemini.model_flash.generate_content(prompt).text.strip()
            if draft and len(draft) > 50:
                return deduplicate_words(draft)

        from email_module.generate_email import generate_email, _fallback_email
        result = generate_email(issue_type, location, deduplicate_words(description), user_name)
        return deduplicate_words(result) if result and result.strip() else _fallback_email(issue_type, location, deduplicate_words(description), user_name)

    except Exception as e:
        print(f"Error generating email: {e}")
        from email_module.generate_email import _fallback_email
        return _fallback_email(issue_type, location, description, user_name)

def extract_location_from_text_service(text: str):
    try:
        from email_module.generate_email import extract_location_from_text
        return extract_location_from_text(text)
    except Exception:
        return None

def send_complaint_email(to_email: str, subject: str, content: str):
    """
    Enhanced email sending using the overhauled email_module.
    Handles HTML formatting, retries, and dual-port (TLS/SSL) fallback.
    """
    try:
        from email_module.email_sender import send_email
        # The new send_email returns a status string "Email sent successfully!" on success
        result = send_email(content, subject, to_email)
        if result == "Email sent successfully!":
            return True
        print(f"Email module returned error: {result}")
        return False
    except Exception as e:
        print(f"Critical error in integration_service.send_complaint_email: {e}")
        return False

def analyze_comments_resolution(comments_list: list[str]):
    try:
        from comment_status_analyzer.decision_engine import get_issue_status
        return get_issue_status(comments_list)
    except Exception:
        return "Unknown"
