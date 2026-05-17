# media_processing/audio_to_text.py
from typing import Optional
import os
import whisper

class AudioToText:
    def __init__(self, model_size: str = "small"):
        print(f"[AudioToText] Loading Whisper model '{model_size}'...")
        self.model = whisper.load_model(model_size)
        print("[AudioToText] Model loaded successfully.")

    def audio_to_text(self, audio_path: str, language: Optional[str] = None) -> str:
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
        options = {}
        if language:
            options["language"] = language
        result = self.model.transcribe(audio_path, **options)
        return result.get("text", "").strip()

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("audio", help="Path to audio file")
    args = parser.parse_args()
    at = AudioToText(model_size="small")
    print("Transcription:", at.audio_to_text(args.audio))
