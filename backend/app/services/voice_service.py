"""
Multilingual Voice Input Service
Supports Malayalam, Hindi, and English with automatic language detection
Enhanced with NER, structured data extraction, and code-mixed input handling
"""
import os
import tempfile
from pathlib import Path
from typing import Dict, Optional, Tuple, List
import whisper
from langdetect import detect, LangDetectException
import logging
import re
logger = logging.getLogger(__name__)

try:
    import spacy
    from spacy.lang.en import English
    try:
        from spacy.lang.hi import Hindi
    except ImportError:
        Hindi = None
    try:
        from spacy.lang.xx import MultiLanguage
    except ImportError:
        MultiLanguage = None
    SPACY_AVAILABLE = True
except ImportError:
    spacy = None
    English = None
    Hindi = None
    MultiLanguage = None
    SPACY_AVAILABLE = False


class VoiceService:
    """Handle multilingual speech-to-text with language detection, NER, and structured extraction"""
    
    def __init__(self, model_size: str = "base", confidence_threshold: float = 0.6):
        """
        Initialize voice service
        
        Args:
            model_size: Whisper model size (tiny, base, small, medium, large)
            confidence_threshold: Minimum confidence for auto-acceptance
        """
        self.model_size = model_size
        self.model = None
        self.confidence_threshold = confidence_threshold
        self._load_model()
        self._load_nlp_models()
        
        # Language mapping
        self.lang_map = {
            "en": "English",
            "hi": "Hindi",
            "ml": "Malayalam"
        }
        
        # Issue type keywords (multilingual) – aligned with complaint_processor for Malayalam/English accuracy
        self.issue_keywords = {
            "pothole": {
                "en": ["pothole", "pit", "hole in road", "road hole", "cavity", "crater"],
                "hi": ["गड्ढा", "सड़क में गड्ढा", "खड्डा"],
                "ml": ["കുഴി", "റോഡിലെ കുഴി", "പോത്തോൾ", "കുഴിപ്പാട്"]
            },
            "garbage": {
                "en": ["garbage", "waste", "trash", "litter", "rubbish", "dump", "overflowing bin"],
                "hi": ["कचरा", "गंदगी", "कूड़ा"],
                "ml": ["കുപ്പ", "മാലിന്യം", "ചവറ്", "കൊട്ട", "അടുക്കള മാലിന്യം"]
            },
            "water": {
                "en": ["water", "leak", "leakage", "pipe", "flood", "overflow", "burst pipe", "seeping"],
                "hi": ["पानी", "लीक", "पाइप", "बाढ़"],
                "ml": ["വെള്ളം", "ലീക്ക്", "പൈപ്പ്", "വെള്ളപ്പൊക്കം", "വെള്ളം ഒഴുകുന്നു"]
            },
            "electricity": {
                "en": ["electricity", "power", "light", "wire", "electrical", "streetlight", "street light", "hanging wire", "spark", "short circuit"],
                "hi": ["बिजली", "विद्युत", "तार", "लाइट"],
                "ml": ["വൈദ്യുതി", "വൈദ്യുത", "വയർ", "ലൈറ്റ്", "കറന്റ്"]
            },
            "road": {
                "en": ["road", "street", "pavement", "sidewalk", "crack", "cracked", "traffic", "accident"],
                "hi": ["सड़क", "रास्ता", "मार्ग"],
                "ml": ["റോഡ്", "വഴി", "പാത", "പൊട്ടല്", "വിള്ളല്"]
            },
            "drainage": {
                "en": ["drain", "drainage", "sewer", "blocked", "clogged", "sewage"],
                "hi": ["नाली", "सीवर", "अवरुद्ध"],
                "ml": ["ഡ്രെയിൻ", "മലിനജലം", "തടഞ്ഞ", "ചാല്", "മുഴുകി"]
            },
            "safety": {
                "en": ["danger", "hazard", "unsafe", "risk", "fire", "gas leak", "injury"],
                "hi": [],
                "ml": ["അപകടം", "ആപത്ത്", "ഗുരുതരം", "അടിയന്തിരം"]
            }
        }
        
        # Severity keywords
        self.severity_keywords = {
            "high": {
                "en": ["urgent", "emergency", "danger", "serious", "critical", "immediate"],
                "hi": ["जरूरी", "आपातकाल", "खतरनाक", "गंभीर"],
                "ml": ["അടിയന്തിരം", "ആപത്ത്", "അപകടം", "ഗുരുതരം"]
            },
            "low": {
                "en": ["minor", "small", "little", "slight"],
                "hi": ["छोटा", "मामूली", "थोड़ा"],
                "ml": ["ചെറിയ", "ലഘു", "സാധാരണ"]
            }
        }
    
    def _load_model(self):
        """Lazy load Whisper model"""
        try:
            logger.info(f"Loading Whisper model: {self.model_size}")
            self.model = whisper.load_model(self.model_size)
            logger.info("Whisper model loaded successfully")
        except Exception as e:
            logger.error(f"Failed to load Whisper model: {e}")
            self.model = None
    
    def _load_nlp_models(self):
        """Load spaCy models for NER (with fallback)"""
        self.nlp_models = {}
        
        if not SPACY_AVAILABLE:
            logger.warning("spaCy not available, NER features disabled")
            self.nlp_models = {}
            return
        
        try:
            # Try to load English model
            try:
                self.nlp_models["en"] = spacy.load("en_core_web_sm")
                logger.info("Loaded English spaCy model")
            except (OSError, Exception) as e:
                logger.warning(f"English spaCy model not found: {e}, using blank model")
                if English:
                    self.nlp_models["en"] = English()
                else:
                    self.nlp_models["en"] = None
            
            # Try to load multi-language model for Hindi/Malayalam
            try:
                multi_model = spacy.load("xx_ent_wiki_sm")
                self.nlp_models["hi"] = multi_model
                self.nlp_models["ml"] = multi_model
                logger.info("Loaded multi-language spaCy model")
            except (OSError, Exception) as e:
                logger.warning(f"Multi-language spaCy model not found: {e}")
                if MultiLanguage:
                    self.nlp_models["hi"] = MultiLanguage()
                    self.nlp_models["ml"] = MultiLanguage()
                else:
                    self.nlp_models["hi"] = None
                    self.nlp_models["ml"] = None
            
        except Exception as e:
            logger.warning(f"Failed to load spaCy models: {e}, NER disabled")
            self.nlp_models = {}
    
    def detect_language(self, audio_path: str) -> Tuple[str, float]:
        """
        Detect language from audio file
        
        Args:
            audio_path: Path to audio file
            
        Returns:
            Tuple of (language_code, confidence)
        """
        if not self.model:
            return "en", 0.0
        
        try:
            # Use Whisper's built-in language detection
            audio = whisper.load_audio(audio_path)
            audio = whisper.pad_or_trim(audio)
            
            # Make log-Mel spectrogram
            mel = whisper.log_mel_spectrogram(audio).to(self.model.device)
            
            # Detect language
            _, probs = self.model.detect_language(mel)
            detected_lang = max(probs, key=probs.get)
            confidence = probs[detected_lang]
            
            logger.info(f"Detected language: {detected_lang} (confidence: {confidence:.2f})")
            return detected_lang, confidence
            
        except Exception as e:
            logger.error(f"Language detection failed: {e}")
            return "en", 0.0
    
    def transcribe(
        self,
        audio_path: str,
        language: Optional[str] = None,
        task: str = "transcribe"
    ) -> Dict:
        """
        Transcribe audio to text
        
        Args:
            audio_path: Path to audio file
            language: Language code (auto-detect if None)
            task: 'transcribe' or 'translate' (to English)
            
        Returns:
            Dict with transcription results
        """
        if not self.model:
            return {
                "success": False,
                "error": "Whisper model not loaded",
                "text": "",
                "language": "en",
                "confidence": 0.0
            }
        
        try:
            # Detect language if not provided
            if not language:
                language, lang_confidence = self.detect_language(audio_path)
            else:
                lang_confidence = 1.0
            
            # Transcribe with circuit breaker
            logger.info(f"Transcribing audio in {language}...")
            
            from ..core.circuit_breaker import get_voice_circuit_breaker
            breaker = get_voice_circuit_breaker()
            
            def fallback():
                logger.warning("Voice circuit breaker is open, falling back.")
                return {
                    "text": "Voice transcription temporarily unavailable",
                    "segments": [],
                    "duration": 0
                }
                
            def execute():
                return self.model.transcribe(
                    audio_path,
                    language=language,
                    task=task,
                    fp16=False  # Use FP32 for CPU compatibility
                )
                
            result = breaker.call(execute, fallback)
            
            transcribed_text = result["text"].strip()
            
            # Calculate confidence from segment probabilities
            segments = result.get("segments", [])
            if segments:
                avg_confidence = sum(seg.get("no_speech_prob", 0.5) for seg in segments) / len(segments)
                avg_confidence = 1.0 - avg_confidence  # Invert no_speech_prob
            else:
                avg_confidence = 0.8
            
            logger.info(f"Transcription complete: {transcribed_text[:50]}...")
            
            return {
                "success": True,
                "text": transcribed_text,
                "language": language,
                "language_name": self.lang_map.get(language, language),
                "confidence": avg_confidence,
                "segments": len(segments),
                "duration": result.get("duration", 0)
            }
            
        except Exception as e:
            logger.error(f"Transcription failed: {e}")
            return {
                "success": False,
                "error": str(e),
                "text": "",
                "language": language or "en",
                "confidence": 0.0
            }
    
    def transcribe_multilingual(
        self,
        audio_path: str,
        translate_to_english: bool = True,
        extract_structured: bool = True
    ) -> Dict:
        """
        Transcribe with automatic language detection, translation, and structured extraction
        
        Args:
            audio_path: Path to audio file
            translate_to_english: If True, also provide English translation
            extract_structured: If True, extract structured data (issue_type, location, severity)
            
        Returns:
            Dict with original text, translation, structured data, and confidence
        """
        # Get original transcription
        original = self.transcribe(audio_path, task="transcribe")
        
        if not original["success"]:
            return original
        
        result = {
            "success": True,
            "original_text": original["text"],
            "original_language": original["language"],
            "language_name": original["language_name"],
            "confidence": original["confidence"],
            "translated_text": None,
            "structured_data": None,
            "needs_confirmation": False
        }
        
        # Translate if requested and not already English
        if translate_to_english and original["language"] != "en":
            try:
                translated = self.transcribe(audio_path, task="translate")
                if translated["success"]:
                    result["translated_text"] = translated["text"]
                    logger.info(f"Translation: {translated['text'][:50]}...")
            except Exception as e:
                logger.warning(f"Translation failed: {e}")
        
        # Extract structured data
        if extract_structured:
            # Use original text for extraction (preserves language-specific entities)
            text_for_extraction = result["translated_text"] or result["original_text"]
            structured = self.extract_structured_data(
                text_for_extraction,
                language=original["language"],
                use_ner=True
            )
            result["structured_data"] = structured
            
            # Check if confirmation needed
            combined_confidence = min(
                original["confidence"],
                structured["confidence_score"]
            )
            result["needs_confirmation"] = self.needs_confirmation(combined_confidence)
            result["extraction_confidence"] = structured["confidence_score"]
        
        return result
    
    def extract_structured_data(
        self, 
        text: str, 
        language: str = "en",
        use_ner: bool = True
    ) -> Dict:
        """
        Extract structured data from transcribed text using NER + keyword matching
        
        Args:
            text: Transcribed text
            language: Language code
            use_ner: Whether to use spaCy NER
            
        Returns:
            Dict with extracted entities: issue_type, description, location, severity, confidence_score
        """
        if not text or not text.strip():
            return {
                "issue_type": "Unknown",
                "description": "",
                "location": None,
                "severity": "Medium",
                "confidence_score": 0.0
            }
        
        text_lower = text.lower()
        extracted_data = {
            "issue_type": "Unknown",
            "description": text,
            "location": None,
            "severity": "Medium",
            "confidence_score": 0.0
        }
        
        # Method 1: NER for location extraction (if available)
        if use_ner and language in self.nlp_models and self.nlp_models[language] is not None:
            try:
                nlp = self.nlp_models[language]
                doc = nlp(text)
                
                # Extract locations (GPE, LOC entities)
                locations = []
                for ent in doc.ents:
                    if ent.label_ in ["GPE", "LOC", "FAC"]:
                        locations.append(ent.text)
                
                if locations:
                    extracted_data["location"] = locations[0]  # Use first location found
                    logger.info(f"NER extracted location: {extracted_data['location']}")
            except Exception as e:
                logger.warning(f"NER extraction failed: {e}")
        
        # Method 2: Keyword-based issue type detection (multilingual)
        issue_scores = {}
        lang_keywords = self.issue_keywords
        
        for issue_type, lang_dict in lang_keywords.items():
            score = 0.0
            keywords = lang_dict.get(language, lang_dict.get("en", []))
            
            for keyword in keywords:
                if keyword.lower() in text_lower:
                    score += 1.0
            
            # Also check English keywords as fallback
            if language != "en":
                for keyword in lang_dict.get("en", []):
                    if keyword.lower() in text_lower:
                        score += 0.5  # Lower weight for cross-language match
            
            if score > 0:
                issue_scores[issue_type] = score
        
        if issue_scores:
            best_issue = max(issue_scores, key=issue_scores.get)
            extracted_data["issue_type"] = best_issue.capitalize()
            extracted_data["confidence_score"] = min(0.95, issue_scores[best_issue] / 3.0)
        
        # Method 3: Severity detection (multilingual)
        high_severity_score = sum(
            1.0 for kw in self.severity_keywords["high"].get(language, self.severity_keywords["high"]["en"])
            if kw.lower() in text_lower
        )
        low_severity_score = sum(
            1.0 for kw in self.severity_keywords["low"].get(language, self.severity_keywords["low"]["en"])
            if kw.lower() in text_lower
        )
        
        if high_severity_score > 0:
            extracted_data["severity"] = "High"
        elif low_severity_score > 0:
            extracted_data["severity"] = "Low"
        
        # Method 4: Location extraction from patterns (fallback if NER didn't work)
        if not extracted_data["location"]:
            # Look for location patterns
            location_patterns = [
                r"near\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)",  # "near Main Street"
                r"at\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)",   # "at Central Park"
                r"in\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)",   # "in New York"
            ]
            
            for pattern in location_patterns:
                match = re.search(pattern, text, re.IGNORECASE)
                if match:
                    extracted_data["location"] = match.group(1)
                    break
        
        # Update confidence based on extraction quality
        confidence_factors = []
        if extracted_data["issue_type"] != "Unknown":
            confidence_factors.append(0.4)
        if extracted_data["location"]:
            confidence_factors.append(0.3)
        if extracted_data["severity"] != "Medium":
            confidence_factors.append(0.1)
        
        extracted_data["confidence_score"] = max(
            extracted_data["confidence_score"],
            sum(confidence_factors)
        )
        
        logger.info(f"Extracted: {extracted_data['issue_type']} ({extracted_data['severity']}) "
                   f"at {extracted_data['location'] or 'unknown location'} "
                   f"(confidence: {extracted_data['confidence_score']:.2f})")
        
        return extracted_data
    
    def needs_confirmation(self, confidence: float) -> bool:
        """
        Check if user confirmation is needed based on confidence threshold
        
        Args:
            confidence: Confidence score (0.0 to 1.0)
            
        Returns:
            True if confirmation needed
        """
        return confidence < self.confidence_threshold


# Singleton instance
_voice_service = None

def get_voice_service(model_size: str = "base", confidence_threshold: float = 0.6) -> VoiceService:
    """Get or create voice service instance"""
    global _voice_service
    if _voice_service is None:
        _voice_service = VoiceService(model_size, confidence_threshold)
    return _voice_service


if __name__ == "__main__":
    # Test the service
    service = get_voice_service()
    print("Voice service initialized")
    print(f"Supported languages: {service.lang_map}")
