# Media/media_processing/ai_detector.py
import os
from typing import Optional
from PIL import Image
from PIL.ExifTags import TAGS
from pathlib import Path

class AIDetector:
    def __init__(self):
        # We use metadata heuristics and keyword-based filtering 
        # as a fast, blocking layer while heavier models are unavailable.
        self.loaded = True
        
        # Known AI generation software and markers
        self.AI_SOFTWARE_MARKERS = [
            "startAI", "Automatic1111", "ComfyUI", "Midjourney", "DALL-E", 
            "Stable Diffusion", "NovelAI", "Artbreeder", "DreamStudio",
            "Bing Image Creator", "Adobe Firefly", "NightCafe",
            "Flux.1", "Leonardo.ai", "Civitai", "Ideogram", "Pika", "Sora",
            "Google", "Gemini", "MakerSuite", "Google AI"
        ]
        
        # Common parameters found in AI-generated image metadata
        self.AI_PARAM_MARKERS = [
            "Steps:", "Sampler:", "CFG scale:", "Model hash:", "Seed:", 
            "Negative prompt:", "Denoising strength:", "Hires upscale:",
            "prompt_expansion", "magic_prompt", "realvisxl", "sdxl",
            "google_gemini", "gemini_pro"
        ]
        
        print("[AIDetector] Initialized with Enhanced Multi-Layered Heuristics (2026 Edition).")

    def _check_exif_authenticity(self, image_path: str) -> tuple[bool, Optional[str]]:
        """
        Refined check: 
        1. Returns (False, reason) if explicit AI markers are found (Blocking).
        2. Returns (True, None) if valid camera metadata is found (Safe).
        3. Returns (True, None) if no metadata, to avoid false positives.
        """
        try:
            with Image.open(image_path) as img:
                # 1. Check 'info' dictionary
                info_str = str(img.info)
                for marker in self.AI_SOFTWARE_MARKERS + self.AI_PARAM_MARKERS:
                    if marker.lower() in info_str.lower():
                        reason = f"Found AI marker '{marker}' in image info."
                        print(f"[AIDetector] Blocked: {reason}")
                        return False, reason

                # 2. Check standard EXIF
                get_exif = getattr(img, '_getexif', None)
                if not get_exif:
                    return True, None 
                
                exif_data = get_exif()
                if not exif_data:
                    return True, None
                
                # Check for explicit AI software tags in EXIF
                for tag_id, value in exif_data.items():
                    tag_name = TAGS.get(tag_id, tag_id)
                    val_str = str(value)
                    
                    if tag_name == 'Software':
                        if any(s.lower() in val_str.lower() for s in self.AI_SOFTWARE_MARKERS):
                            reason = f"Found AI software tag '{val_str}' in metadata."
                            print(f"[AIDetector] Blocked: {reason}")
                            return False, reason
                            
                    if tag_name in ['UserComment', 'ImageDescription', 'MakerNote']:
                        if any(p.lower() in val_str.lower() for p in self.AI_PARAM_MARKERS):
                             reason = f"Found AI generation parameters in {tag_name}."
                             print(f"[AIDetector] Blocked: {reason}")
                             return False, reason

                return True, None
                
        except Exception as e:
            print(f"[AIDetector] EXIF Check Error: {e}")
            return True, None

    def _check_image_variance(self, image_path: str) -> bool:
        """
        Calculates Laplacian variance.
        Low variance (< 80) indicates synthetic smoothness.
        """
        try:
            import cv2
            import numpy as np
            
            img = cv2.imread(image_path)
            if img is None:
                return False
                
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            variance = cv2.Laplacian(gray, cv2.CV_64F).var()
            
            print(f"[AIDetector] Image Variance: {variance:.2f}")
            
            # Stricter threshold for images with NO metadata
            if variance < 80:
                return True
                
            return False
            
        except ImportError:
            return False
        except Exception:
            return False

    def is_ai_generated(self, image_path: str, caption: Optional[str] = None) -> tuple[bool, Optional[str]]:
        """
        Detects if an image is AI-generated.
        Returns: (is_ai, reason)
        """
        # Layer 1: Metadata Analysis (Strict)
        is_authentic, metadata_reason = self._check_exif_authenticity(image_path)
        if not is_authentic:
            return True, metadata_reason

        # Layer 2: Visual Signal Analysis (for images with NO metadata)
        has_camera_info = False
        try:
            with Image.open(image_path) as img:
                get_exif = getattr(img, '_getexif', None)
                if get_exif:
                    exif_data = get_exif()
                    if exif_data:
                        for tag_id in exif_data:
                            tag = TAGS.get(tag_id, tag_id)
                            if tag in ['Make', 'Model']:
                                has_camera_info = True
                                break
        except:
            pass
            
        if not has_camera_info:
            if self._check_image_variance(image_path):
                reason = "Image lacks camera metadata and appears unnaturally smooth/synthetic."
                print(f"[AIDetector] Blocked: {reason}")
                return True, reason

        # Layer 3: Caption Analysis
        if caption:
            ai_keywords = [
                "digital art", "illustration", "painting", "render", 
                "cg", "graphics", "surreal", "cartoon", "anime",
                "computer generated", "artificial", "generative", "stable diffusion"
            ]
            caption_lower = caption.lower()
            for kw in ai_keywords:
                if kw in caption_lower:
                    reason = f"Image content described as '{kw}', suggesting non-original photography."
                    print(f"[AIDetector] Blocked: {reason}")
                    return True, reason
        
        return False, None

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("image", help="Path to image file")
    parser.add_argument("--caption", help="Optional caption from BLIP")
    args = parser.parse_args()
    detector = AIDetector()
    is_ai = detector.is_ai_generated(args.image, caption=args.caption)
    print(f"Is AI Generated: {is_ai}")
