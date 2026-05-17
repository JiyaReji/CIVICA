"""
Hybrid Issue Detection Service
Combines object detection (computer vision) and NLP for robust issue classification
"""
import sys
from pathlib import Path
from typing import Dict, Optional

# Add paths
backend_dir = Path(__file__).parent.parent.parent
sys.path.insert(0, str(backend_dir / "Media" / "media_processing"))
sys.path.insert(0, str(backend_dir / "nlp_module"))

from ..services.gemini_service import get_gemini_service
from complaint_processor import classify_complaint


class IssueDetector:
    """
    Hybrid issue detection combining:
    1. Object detection from images (primary)
    2. NLP classification from text (fallback)
    3. Hybrid mode (combines both for higher confidence)
    """
    
    def __init__(self):
        """Initialize detectors"""
        self.gemini_service = get_gemini_service()
        print("[IssueDetector] Initialized with Gemini Vision")
    
    def detect_from_image(self, image_path: str, confidence_threshold: float = 0.25) -> Optional[Dict]:
        """
        Identify issue type from image using Gemini Vision API
        
        Args:
            image_path: Path to image file
            confidence_threshold: Minimum confidence for detection
            
        Returns:
            Dict with type, confidence, method, or None if no detection
        """
        if not self.gemini_service:
            return None
        
        try:
            result = self.gemini_service.identify_issue(image_path)
            if result and result.get("confidence", 0) >= confidence_threshold:
                return result
            return None

        except Exception as e:
            print(f"[IssueDetector] Gemini vision error: {e}")
            return None
    
    def detect_from_text(self, description: str) -> Dict:
        """
        Detect issue type from text using NLP
        
        Args:
            description: Text description of the issue
            
        Returns:
            Dict with type, confidence, method
        """
        if not description or not description.strip():
            return {
                "type": "Unknown",
                "confidence": 0.0,
                "method": "nlp_empty"
            }
        
        issue_type, confidence = classify_complaint(description)
        
        return {
            "type": issue_type,
            "confidence": confidence,
            "method": "nlp",
            "source_text": description
        }
    
    def combine_detections(self, vision_result: Dict, nlp_result: Dict) -> Dict:
        """
        Combine vision and NLP results with strict reliability rules.
        Selection Priority:
        1. Hard Category Lock (specific keywords in any source)
        2. Detection + NLP Agreement (Locked Classification)
        3. Highest confidence civic hazard (Non-noise priority)
        """
        vision_type = vision_result.get("type", "Unknown")
        nlp_type = nlp_result.get("type", "Unknown")
        vision_conf = vision_result.get("confidence", 0.0)
        nlp_conf = nlp_result.get("confidence", 0.0)
        
        vision_obj = vision_result.get("detected_object", "").lower()
        source_text = nlp_result.get("source_text", "").lower()
        
        # 1. Hard Category Lock
        # Build context from both vision and NLP source text
        combined_context = f"{vision_obj} {source_text}".lower()
        
        # IMPORTANT: Check Pothole BEFORE Water Leak in this ordered dict.
        # Python 3.7+ dicts maintain insertion order — first match wins.
        hard_locks = {
            "Fire Hazard": ["fire", "flame", "smoke", "burning", "blaze"],
            "Electrical Issue": ["electric wire", "spark", "pole damage", "hanging wire", "transformer", "power line"],
            "Pothole": ["pothole", "road hole", "crater", "craters", "pit in road", "hole in the road", "hole in road"],
            "Waste Management": ["garbage", "trash", "waste", "litter", "dump", "rubbish", "scraps", "debris", "plastic bags", "trash bin", "garbage bin", "waste bin"],
            "Damaged Road": ["damaged road", "broken road", "pavement damage", "road damage", "re-surfacing", "road break", "bad road"],
            "Tree Obstruction": ["fallen tree", "branches blocking", "tree fallen", "tree on road"],
            "Water Leak": ["water leak", "pipe burst", "burst pipe", "seepage", "water gushing", "pipe leakage", "leaking pipe", "broken pipe"],
            "Pothole Low-Priority": ["hole"]
        }

        for category, keywords in hard_locks.items():
            if any(k in combined_context for k in keywords):
                final_category = category.replace(" Low-Priority", "")
                return {
                    "type": final_category,
                    "confidence": 0.99,
                    "method": "hard_category_lock",
                    "locked_by": "keyword_match"
                }


        # 2. Source Agreement
        # If sources agree on a civic issue (even broadly), lock the classification.
        # Threshold lowered to 0.2 to ensure specific categories (Pothole) win even with lower NLP confidence.
        types_agree = (vision_type == nlp_type) or self._types_similar(vision_type, nlp_type)
        
        if types_agree and vision_conf > 0.2 and nlp_conf > 0.2:
            # Specificity check: specific type always wins over its generics
            # CRITICAL: Pothole wins over Water Leak (water in a pothole = Pothole, not Water Leak)
            specific_priority = {
                "Pothole": ["Damaged Road", "Road Issue", "General Complaint", "Road Crack", "Unknown"],
                "Damaged Road": ["Road Issue", "General Complaint", "Unknown"],
                "Garbage Accumulation": ["Waste Management", "General Complaint", "Overflowing Bin", "Unknown"],
                "Overflowing Bin": ["Waste Management", "General Complaint", "Unknown"],
                "Water Leak": ["Water Supply Issue", "Drainage Problem", "General Complaint", "Unknown"]
            }
            
            # Default to higher confidence
            final_type = nlp_type if nlp_conf > vision_conf else vision_type
            
            # Specificity check: If one is a known specific for the other, pick the specific
            for spec, generics in specific_priority.items():
                if (nlp_type == spec and vision_type in generics) or (vision_type == spec and nlp_type in generics):
                    print(f"DEBUG_SPECIFICITY: Found '{spec}' as more specific than '{nlp_type if nlp_type != spec else vision_type}'")
                    final_type = spec
                    # Boost confidence as we found a specific match
                    result_conf = max(nlp_conf, vision_conf, 0.90)
                    break
            else:
                result_conf = max(nlp_conf, vision_conf)
            
            return {
                "type": final_type,
                "confidence": result_conf,
                "method": "source_agreement_lock"
            }



        # 3. Final Decision Rule Priority
        noise_categories = ["General Complaint", "Unknown", "Traffic Issue"]
        v_is_civic = vision_type not in noise_categories
        n_is_civic = nlp_type not in noise_categories

        
        # If both are civic, pick highest confidence
        if v_is_civic and n_is_civic:
            return nlp_result if nlp_conf >= vision_conf else vision_result
        
        # Priority: Civic detected > Noise detected
        if v_is_civic and vision_conf >= 0.40:
            return vision_result
        if n_is_civic and nlp_conf >= 0.40:
            return nlp_result
            
        # Fallback to highest confidence
        return nlp_result if nlp_conf >= vision_conf else vision_result
    
    def _types_similar(self, type1: str, type2: str) -> bool:
        """Check if two issue types are similar/related"""
        # Normalize
        t1 = (type1 or "").lower()
        t2 = (type2 or "").lower()
        
        # Same base category - expanded groups
        similar_groups = [
            {"pothole", "road crack", "damaged road", "road hole", "crater", "road issue", "surface damage"},
            {"waste management", "garbage accumulation", "overflowing bin", "garbage", "trash", "litter"},
            {"water supply issue", "drainage issue", "water leak", "sewage issue", "drainage problem"},
            {"streetlight issue", "electrical issue", "hanging wire", "power fault"},
            {"traffic issue", "traffic signal malfunction", "road accident"},
            {"general complaint", "road issue", "unknown"}
        ]
        
        for group in similar_groups:
            if any(g in t1 for g in group) and any(g in t2 for g in group):
                return True
        
        return False
    
    def detect_issue_type(
        self,
        image_path: Optional[str] = None,
        description: Optional[str] = None,
        vision_threshold: float = 0.25,
        nlp_threshold: float = 0.5
    ) -> Dict:
        """
        Detect issue type using hybrid approach
        
        Args:
            image_path: Path to image file (optional)
            description: Text description (optional)
            vision_threshold: Minimum confidence for object detection (lowered for media-only)
            nlp_threshold: Minimum confidence for NLP classification
            
        Returns:
            Dict with type, confidence, method, and metadata
        """
        # Treat generic fallbacks as no meaningful text - rely on vision
        _generic_fallbacks = (
            "photo or media uploaded for civic issue",
            "automatic image captioning unavailable",
            "photo or media uploaded",
        )
        _desc_lower = (description or "").strip().lower()
        has_text = bool(description and description.strip()) and not any(
            g in _desc_lower for g in _generic_fallbacks
        )
        has_image = bool(image_path)

        print(f"[IssueDetector] Detecting issue (image: {has_image}, meaningful_text: {has_text})")

        # For media-only or generic fallback, use lower threshold and vision-first
        if has_image and not has_text:
            vision_threshold = 0.05  # Very low to catch waste (bottles, cups, scattered items)
            print(f"[IssueDetector] Media-only mode: vision-first, threshold={vision_threshold}")
        
        vision_result = None
        nlp_result = None
        
        # Method 1: Gemini Vision Identification
        if image_path:
            vision_result = self.detect_from_image(image_path, vision_threshold)
            
            if vision_result and (vision_result.get("type") == "Invalid Image" or not vision_result.get("is_valid", True)):
                print(f"[IssueDetector] Vision flagged image as Invalid Image/AI Generated.")
                return vision_result
            
            # If Gemini identification fails, it's likely a generic media upload
            if not vision_result:
                print(f"[IssueDetector] Gemini vision failed or low confidence, returning media result...")
                vision_result = {
                    "type": "General Complaint",
                    "confidence": 0.3,
                    "method": "media_upload"
                }
        
        # Method 2: NLP (if description provided)
        if description:
            nlp_result = self.detect_from_text(description)
            if nlp_result and nlp_result["confidence"] >= nlp_threshold:
                print(f"[IssueDetector] NLP detected: {nlp_result['type']} "
                      f"(conf: {nlp_result['confidence']:.2f})")
        
        # Combine results
        if vision_result and nlp_result:
            # Hybrid: Both available
            result = self.combine_detections(vision_result, nlp_result)
            print(f"[IssueDetector] Hybrid decision: '{result['type']}' (method: {result['method']}, conf: {result['confidence']:.2f})")
            print(f"  - Vision said: '{vision_result['type']}' ({vision_result['method']}, conf: {vision_result['confidence']:.2f})")
            print(f"  - NLP said: '{nlp_result['type']}' ({nlp_result['method']}, conf: {nlp_result['confidence']:.2f})")
            return result
        
        elif vision_result:
            # Vision only
            print(f"[IssueDetector] Using vision-only result: '{vision_result['type']}' (conf: {vision_result['confidence']:.2f})")
            return vision_result
        
        elif nlp_result:
            # NLP only (from description or caption)
            print(f"[IssueDetector] Using NLP-only result: '{nlp_result['type']}' (conf: {nlp_result['confidence']:.2f})")
            return nlp_result
        
        else:
            # No detection - add helpful message
            print("[IssueDetector] No issue detected, returning Unknown")
            suggestion = ""
            if has_image and not has_text:
                suggestion = "Tip: Adding a description mentioning the issue type and location helps improve detection accuracy."
            elif not has_image and not has_text:
                suggestion = "Tip: Uploading a photo or video along with a description helps us detect the issue more accurately."
            
            return {
                "type": "Unknown",
                "confidence": 0.0,
                "method": "default",
                "suggestion": suggestion
            }


# Singleton instance
_issue_detector_instance = None

def get_issue_detector() -> IssueDetector:
    """Get or create singleton IssueDetector instance"""
    global _issue_detector_instance
    if _issue_detector_instance is None:
        _issue_detector_instance = IssueDetector()
    return _issue_detector_instance


def detect_issue_type(
    image_path: Optional[str] = None,
    description: Optional[str] = None,
    **kwargs
) -> Dict:
    """
    Convenience function for issue detection
    
    Args:
        image_path: Path to image file (optional)
        description: Text description (optional)
        **kwargs: Additional arguments for detector
        
    Returns:
        Dict with type, confidence, method, and metadata
    """
    detector = get_issue_detector()
    return detector.detect_issue_type(image_path, description, **kwargs)


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Detect civic issues using hybrid approach")
    parser.add_argument("--image", help="Path to image file")
    parser.add_argument("--text", help="Text description")
    parser.add_argument("--vision-threshold", type=float, default=0.5,
                       help="Vision confidence threshold")
    parser.add_argument("--nlp-threshold", type=float, default=0.6,
                       help="NLP confidence threshold")
    
    args = parser.parse_args()
    
    if not args.image and not args.text:
        parser.error("At least one of --image or --text must be provided")
    
    result = detect_issue_type(
        image_path=args.image,
        description=args.text,
        vision_threshold=args.vision_threshold,
        nlp_threshold=args.nlp_threshold
    )
    
    print(f"\n{'='*60}")
    print(f"Issue Type: {result['type']}")
    print(f"Confidence: {result['confidence']:.2%}")
    print(f"Method: {result['method']}")
    if 'detected_object' in result:
        print(f"Detected Object: {result['detected_object']}")
    if 'source_text' in result:
        print(f"Source Text: {result['source_text']}")
    print(f"{'='*60}")
