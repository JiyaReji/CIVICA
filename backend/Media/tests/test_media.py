# tests/test_media.py
from media_processing.image_to_text import ImageToText
from media_processing.audio_to_text import AudioToText

def test_image_caption():
    print("\n[TEST] Running image captioning test...")
    it = ImageToText()
    result = it.image_to_text("tests/sample_garbage.jpg")
    print("Image Caption:", result)

def test_audio_transcription():
    print("\n[TEST] Running audio transcription test...")
    at = AudioToText(model_size="small")
    result = at.audio_to_text("tests/sample_streetlight.mp3")
    print("Audio Transcription:", result)

if __name__ == "__main__":
    test_image_caption()
    test_audio_transcription()
