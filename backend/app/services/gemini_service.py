import google.generativeai as genai
from typing import Optional, List, Dict
import os
from PIL import Image
from ..core.config import get_settings

class GeminiService:
    """
    Service for interacting with Google's Gemini models
    Supports Gemini 2.5 Flash and Pro
    """
    def __init__(self, api_key: Optional[str] = None):
        settings = get_settings()
        self.api_key = api_key or settings.GOOGLE_API_KEY or settings.GOOGLE_MAPS_API_KEY
        
        if self.api_key:
            genai.configure(api_key=self.api_key)
            # Use reliable model names with fallbacks
            self.model_flash_name = 'gemini-2.5-flash'
            self.model_pro_name = 'gemini-2.5-pro'
            
            # Fallback models in case of quota or 404
            self.fallback_models = ['gemini-2.0-flash', 'gemini-flash-latest']
            
            self.model_flash = genai.GenerativeModel(self.model_flash_name)
            self.model_pro = genai.GenerativeModel(self.model_pro_name)
            print(f"[GeminiService] Initialized with {self.model_flash_name}.")
        else:
            self.model_flash = None
            self.model_pro = None
            print("[GeminiService] Warning: No API key found. Gemini features disabled.")

    def describe_image(self, image_path: str, prompt: str = None) -> Optional[str]:
        """Describe civic issues in an image using Gemini's vision capabilities"""
        if not self.model_flash or not os.path.exists(image_path):
            return None
            
        if not prompt:
            prompt = (
                "Identify and describe the PRIMARY civic or public issue visible in this image in one concise sentence. "
                "Focus on potholes, garbage piles, water leaks, broken lights, etc. "
                "Be specific but brief. If no civic issue is visible, say 'No civic issue visible'."
            )
            
        try:
            # Load fully into memory so the file handle is released immediately (Windows fix)
            _pil_img = Image.open(image_path)
            _pil_img.load()
            img = _pil_img.copy()
            _pil_img.close()
            response = self.model_flash.generate_content([prompt, img])
            return response.text.strip()
        except Exception as e:
            print(f"[GeminiService] Error in describe_image: {e}")
            return None

    def identify_issue(self, image_path: str) -> Optional[Dict]:
        """
        Identify civic issue type and confidence from image using Gemini 2.5 Flash
        Returns: Dict with {type: str, confidence: float, reason: str}
        """
        if not self.model_flash or not os.path.exists(image_path):
            return None

        prompt = (
            "CRITICAL AUTHENTICITY CHECK:\n"
            "You are a gatekeeper for a civic complaint system. You MUST reject any image that is NOT a real-world, authentic photograph of a physical location.\n"
            "If the image is AI-generated, digital art, concept art, a 3D render, highly stylized, cartoonish, or a collage, set 'is_valid' to false and 'type' to 'Invalid Image'.\n"
            "Even if the image clearly depicts a civic issue like garbage or potholes, if it is not a real camera-captured photo, you MUST reject it.\n"
            "Return EXACTLY this JSON format (no backticks, no markdown):\n"
            "{\n"
            "  \"is_valid\": boolean,\n"
            "  \"type\": \"string\",\n"
            "  \"confidence\": float,\n"
            "  \"reason\": \"Detailed explanation of why this is a real photo or why it is rejected as fake/AI.\"\n"
            "}\n"
            "Allowed types ONLY: ['Pothole', 'Road Crack', 'Damaged Road', 'Garbage Accumulation', 'Waste Management', 'Water Leak', 'Electrical Issue', 'Tree Obstruction', 'Drainage Problem', 'Traffic Issue', 'Fire Hazard', 'General Complaint', 'Invalid Image']\n"
            "GUIDELINES:\n"
            "- If there are discrete holes or pits in the road surface (even if water-filled), use 'Pothole'.\n"
            "- Water INSIDE a pothole or puddle on road = 'Pothole', NOT 'Water Leak'.\n"
            "- 'Water Leak' is ONLY for broken pipes, burst supply lines, or water spraying from infrastructure.\n"
            "- A wet or muddy road without pipe issues = 'Damaged Road', NOT 'Water Leak'.\n"
            "- Only use 'Damaged Road' for general surface deterioration without clear holes.\n"
            "- For garbage, trash, or waste bins, use 'Waste Management' or 'Garbage Accumulation'."
        )


        try:
            import json
            # Load image fully into memory to release the Windows file handle immediately
            _pil_img = Image.open(image_path)
            _pil_img.load()
            img = _pil_img.copy()
            _pil_img.close()
            
            # Try primary model first, then fallbacks
            response = None
            errors = []
            
            models_to_try = [self.model_flash_name] + self.fallback_models
            
            for model_name in models_to_try:
                try:
                    current_model = genai.GenerativeModel(model_name)
                    response = current_model.generate_content([prompt, img])
                    if response:
                        print(f"[GeminiService] Success with model: {model_name}")
                        break
                except Exception as e:
                    err_msg = str(e)
                    print(f"[GeminiService] Model {model_name} failed: {err_msg}")
                    errors.append(f"{model_name}: {err_msg}")
                    continue
            
            if not response:
                print(f"[GeminiService] All models failed for identify_issue. Errors: {errors}")
                return None
            
            # Clean response text if it contains markdown code blocks
            text = response.text.strip()
            if "```json" in text:
                text = text.split("```json")[1].split("```")[0].strip()
            elif "```" in text:
                text = text.split("```")[1].strip()
            
            print(f"[GeminiService] Raw identification response: {text}")
            result = json.loads(text)
            
            is_valid_val = result.get("is_valid", True)
            if isinstance(is_valid_val, str):
                is_valid_val = is_valid_val.lower() == "true"
                
            return {
                "is_valid": is_valid_val,
                "type": result.get("type", "General Complaint"),
                "confidence": float(result.get("confidence", 0.5)),
                "reason": result.get("reason", "Analyzed via Gemini Vision"),
                "method": "gemini_vision"
            }
        except Exception as e:
            print(f"[GeminiService] Error in identify_issue: {e}")
            return None

    def refine_text(self, text: str, context: str = None) -> Optional[str]:
        """Refine raw user input into a formal civic complaint (Detailed Paragraph)"""
        if not self.model_flash:
            return text
            
        prompt = (
            "You are a professional civic issue analyzer. Refine the user's input into ONE formal, analytical paragraph.\n\n"
            "GUIDELINES:\n"
            "1. DESCRIBE the specific issue (e.g., 'A deep pothole', 'Overflowing garbage').\n"
            "2. EXPLAIN the risk/danger (safety threat, health hazard, traffic risk).\n"
            "3. ANALYZE the effect if left unresolved (accidents, damage, spread of disease).\n"
            "4. Start with 'A public issue has been reported: ...' and end with 'Kindly arrange immediate inspection.'\n"
            "5. DO NOT REPEAT phrases or words like 'since' or 'due to'. Keep prose natural but official.\n\n"
            f"User Input: {text}\n"
        )
        if context:
            prompt += f"Context: {context}\n"
            
        try:
            response = self.model_flash.generate_content(prompt)
            return response.text.strip()
        except Exception:
            return text

    def refine_caption(self, caption: str) -> Optional[str]:
        """Refine a short AI image caption into a concise civic keyword (Short Phrase)"""
        if not self.model_flash:
            return caption
            
        prompt = (
            "You are a civic issue analyzer. Rephrase the following image caption into a very concise, formal civic issue description (2-5 words).\n"
            "Avoid full sentences. Focus on keywords like 'pothole', 'garbage accumulation', 'water leak', etc.\n"
            f"Caption: {caption}\n"
            "Concise Refinement:"
        )
        
        try:
            response = self.model_flash.generate_content(prompt)
            return response.text.strip().replace('Refined: ', '').strip()
        except Exception:
            return caption


    def analyze_video(self, video_path: str) -> Dict:
        """Analyze a video file for civic issues (Gemini 1.5/2.5 Native Support)"""
        # Note: Native video upload is complex via SDK, often requires File API
        # For now, we'll keep the frame-based fallback or implement File API later
        return {"status": "unimplemented_native_video"}

_gemini_service = None

def get_gemini_service() -> GeminiService:
    global _gemini_service
    if _gemini_service is None:
        _gemini_service = GeminiService()
    return _gemini_service
