# media_processing/mock_processing.py
import os

def mock_image_to_text(image_path: str) -> str:
    name = os.path.basename(image_path).lower()
    if "garbage" in name:
        return "Garbage dumped on the roadside."
    elif "streetlight" in name:
        return "Streetlight not working at night."
    elif "pothole" in name:
        return "Large pothole on the road."
    else:
        return "Public infrastructure issue detected."

def mock_audio_to_text(audio_path: str) -> str:
    return "User reported a problem through audio input."
