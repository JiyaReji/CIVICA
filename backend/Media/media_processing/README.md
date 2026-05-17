# Media Processing Module (Member 2)
Processes image and audio files to generate descriptive text using BLIP and Whisper models.

## Setup
pip install -r requirements.txt

## Run API
python api_server.py

## Endpoints
POST /image -> returns caption
POST /audio -> returns transcription

Example:
curl -X POST "http://localhost:8001/image" -F "file=@tests/sample_garbage.jpg"
curl -X POST "http://localhost:8001/audio" -F "file=@tests/sample_streetlight.mp3"
