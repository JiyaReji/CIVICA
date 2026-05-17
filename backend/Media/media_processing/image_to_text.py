# media_processing/image_to_text.py
from typing import Optional
from PIL import Image
import torch
from transformers import BlipProcessor, BlipForConditionalGeneration

class ImageToText:
    def __init__(self, model_name: str = "Salesforce/blip-image-captioning-base", device: Optional[str] = None):
        if device is None:
            # Force CPU for BLIP to save VRAM for YOLO and other models
            device = "cpu" 
        self.device = device
        print(f"[ImageToText] Loading model '{model_name}' on {self.device}...")
        self.processor = BlipProcessor.from_pretrained(model_name)
        self.model = BlipForConditionalGeneration.from_pretrained(model_name).to(self.device)
        print("[ImageToText] Model loaded successfully.")

    def image_to_text(self, image_path: str, prompt: Optional[str] = None, max_length: int = 75) -> str:
        try:
            with Image.open(image_path) as img:
                image = img.convert("RGB")
                if prompt:
                    inputs = self.processor(images=image, text=prompt, return_tensors="pt").to(self.device)
                else:
                    inputs = self.processor(images=image, return_tensors="pt").to(self.device)

                output_ids = self.model.generate(**inputs, max_length=max_length, num_beams=5, num_return_sequences=1)
                caption = self.processor.decode(output_ids[0], skip_special_tokens=True)
                return caption
        except Exception as e:
            raise RuntimeError(f"Error processing image: {e}")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("image", help="Path to image file")
    args = parser.parse_args()
    it = ImageToText()
    print("Caption:", it.image_to_text(args.image))
