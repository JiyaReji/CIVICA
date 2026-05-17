# audio_preprocess.py
# ----------------------------------------
# Audio Conversion Utility
# ----------------------------------------

import subprocess

def convert_to_wav(input_audio):
    output_audio = "temp_audio.wav"

    cmd = [
        "ffmpeg", "-y",
        "-i", input_audio,
        "-ac", "1",
        "-ar", "16000",
        output_audio
    ]

    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
    return output_audio
