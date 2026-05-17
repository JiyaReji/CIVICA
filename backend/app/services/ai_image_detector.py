"""
AI Image Authenticity Detection Service
Detects AI-generated, manipulated, or deepfake images
"""
import os
import logging
from pathlib import Path
from typing import Tuple, Dict, Optional
from PIL import Image
from PIL.ExifTags import TAGS
import numpy as np
from skimage import io, color
from skimage.measure import shannon_entropy
import exifread

logger = logging.getLogger(__name__)


class AIImageDetector:
    """Detect AI-generated and manipulated images"""
    
    def __init__(self, threshold: float = 0.7, strict_mode: bool = False):
        """
        Initialize AI image detector
        
        Args:
            threshold: Detection confidence threshold (0.0 to 1.0)
            strict_mode: If True, reject on any suspicion
        """
        self.threshold = threshold
        self.strict_mode = strict_mode
        
        # AI generation software signatures
        self.ai_software_signatures = [
            "midjourney", "dall-e", "dalle", "stable diffusion", "stablediffusion",
            "artificial intelligence", "synthetic",
            "gpt", "openai", "runway", "leonardo", "firefly",
            "ai generated", "ai-generated"
        ]
        
        # Suspicious metadata patterns
        self.suspicious_patterns = [
            "no exif", "missing camera", "no gps", "edited", "photoshop",
            "gimp", "modified", "manipulated"
        ]
    
    def check_exif_metadata(self, image_path: str) -> Tuple[bool, str, float]:
        """
        Check EXIF metadata for AI generation signatures
        
        Returns:
            Tuple of (is_ai, reason, confidence)
        """
        try:
            # Read EXIF data
            with open(image_path, 'rb') as f:
                tags = exifread.process_file(f, details=False)
            
            # Check for AI software signatures
            for tag_name, tag_value in tags.items():
                tag_str = str(tag_value).lower()
                for signature in self.ai_software_signatures:
                    if signature in tag_str:
                        return True, f"AI software detected in metadata: {signature}", 0.95
            
            # Check for missing critical metadata (suspicious)
            has_camera_model = any("model" in str(k).lower() for k in tags.keys())
            has_datetime = any("datetime" in str(k).lower() for k in tags.keys())
            
            if not has_camera_model and not has_datetime:
                if self.strict_mode:
                    return True, "Missing camera metadata (suspicious)", 0.6
                else:
                    return False, "Metadata incomplete but not conclusive", 0.3
            
            # Check for editing software
            software_tag = tags.get('Image Software', None)
            if software_tag:
                software_str = str(software_tag).lower()
                if any(pattern in software_str for pattern in ["photoshop", "gimp", "edited"]):
                    if self.strict_mode:
                        return True, f"Image editing software detected: {software_tag}", 0.5
            
            return False, "Metadata appears authentic", 0.1
            
        except Exception as e:
            logger.warning(f"EXIF check failed: {e}")
            return False, "Could not read metadata", 0.0
    
    def check_pixel_variance(self, image_path: str) -> Tuple[bool, str, float]:
        """
        Check pixel variance patterns (AI images often have unnatural smoothness)
        
        Returns:
            Tuple of (is_ai, reason, confidence)
        """
        try:
            # Load image
            img = io.imread(image_path)
            
            # Convert to grayscale if needed
            if len(img.shape) == 3:
                img_gray = color.rgb2gray(img)
            else:
                img_gray = img
            
            # Calculate entropy (measure of randomness)
            entropy = shannon_entropy(img_gray)
            
            # AI-generated images often have lower entropy (too smooth)
            # Natural photos typically have entropy > 6.5
            if entropy < 5.5:
                return True, f"Unusually low pixel entropy: {entropy:.2f} (AI images are often too smooth)", 0.7
            elif entropy < 6.0:
                return False, f"Slightly low entropy: {entropy:.2f} (borderline)", 0.4
            else:
                return False, f"Normal pixel variance: {entropy:.2f}", 0.1
            
        except Exception as e:
            logger.warning(f"Variance check failed: {e}")
            return False, "Could not analyze pixel variance", 0.0
    
    def check_caption_keywords(self, caption: Optional[str]) -> Tuple[bool, str, float]:
        """
        Check image caption for AI-related keywords
        
        Returns:
            Tuple of (is_ai, reason, confidence)
        """
        if not caption:
            return False, "No caption provided", 0.0
        
        caption_lower = caption.lower()
        
        # AI-related keywords in captions
        ai_keywords = [
            "ai generated", "ai-generated", "artificial intelligence",
            "computer generated", "cg", "digital art", "synthetic",
            "rendered", "3d render", "virtual", "simulated"
        ]
        
        for keyword in ai_keywords:
            if keyword in caption_lower:
                return True, f"AI-related keyword in caption: '{keyword}'", 0.85
        
        return False, "No AI keywords in caption", 0.0
    
    def detect(
        self,
        image_path: str,
        caption: Optional[str] = None,
        log_result: bool = True
    ) -> Dict:
        """
        Comprehensive AI image detection
        
        Args:
            image_path: Path to image file
            caption: Optional image caption/description
            log_result: Whether to log the detection result
            
        Returns:
            Dict with detection results
        """
        logger.info(f"Analyzing image: {image_path}")
        
        detections = []
        max_confidence = 0.0
        
        # Method 1: EXIF Metadata
        is_ai_exif, reason_exif, conf_exif = self.check_exif_metadata(image_path)
        detections.append({
            "method": "exif_metadata",
            "is_ai": is_ai_exif,
            "reason": reason_exif,
            "confidence": conf_exif
        })
        max_confidence = max(max_confidence, conf_exif if is_ai_exif else 0)
        
        # Method 2: Pixel Variance
        is_ai_var, reason_var, conf_var = self.check_pixel_variance(image_path)
        detections.append({
            "method": "pixel_variance",
            "is_ai": is_ai_var,
            "reason": reason_var,
            "confidence": conf_var
        })
        max_confidence = max(max_confidence, conf_var if is_ai_var else 0)
        
        # Method 3: Caption Keywords
        if caption:
            is_ai_cap, reason_cap, conf_cap = self.check_caption_keywords(caption)
            detections.append({
                "method": "caption_keywords",
                "is_ai": is_ai_cap,
                "reason": reason_cap,
                "confidence": conf_cap
            })
            max_confidence = max(max_confidence, conf_cap if is_ai_cap else 0)
        
        # Aggregate decision
        ai_detections = [d for d in detections if d["is_ai"]]
        is_ai_generated = len(ai_detections) > 0 and max_confidence >= self.threshold
        
        # Build result
        result = {
            "is_ai_generated": is_ai_generated,
            "confidence": max_confidence,
            "detections": detections,
            "primary_reason": ai_detections[0]["reason"] if ai_detections else "Image appears authentic",
            "detection_method": ai_detections[0]["method"] if ai_detections else "none"
        }
        
        if is_ai_generated:
            logger.warning(f"⚠️  AI image detected: {result['primary_reason']} (confidence: {max_confidence:.2f})")
        else:
            logger.info(f"✓ Image appears authentic (max suspicion: {max_confidence:.2f})")
        
        return result


# Singleton instance
_ai_detector = None

def get_ai_detector(threshold: float = 0.7, strict_mode: bool = False) -> AIImageDetector:
    """Get or create AI detector instance"""
    global _ai_detector
    if _ai_detector is None:
        _ai_detector = AIImageDetector(threshold, strict_mode)
    return _ai_detector


def is_image_ai_generated(
    image_path: str,
    caption: Optional[str] = None,
    threshold: float = 0.7
) -> Tuple[bool, str]:
    """
    Convenience function to check if image is AI-generated
    
    Returns:
        Tuple of (is_ai, reason)
    """
    detector = get_ai_detector(threshold=threshold)
    result = detector.detect(image_path, caption)
    return result["is_ai_generated"], result["primary_reason"]


if __name__ == "__main__":
    # Test the detector
    detector = get_ai_detector()
    print("AI Image Detector initialized")
    print(f"Threshold: {detector.threshold}")
    print(f"Strict mode: {detector.strict_mode}")
