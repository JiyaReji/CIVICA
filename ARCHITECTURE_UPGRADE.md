# Civica Platform - Architecture Upgrade Summary

## Overview
This document summarizes the comprehensive upgrade to the Civica civic issue reporting platform, implementing all requested features end-to-end with production-ready, scalable, and modular architecture.

## New Features Implemented

### 1. Enhanced Voice Input (Malayalam/Hindi/English)
**Location**: `backend/app/services/voice_service.py`

**Features**:
- High-accuracy multilingual speech-to-text using OpenAI Whisper
- Automatic language detection before transcription
- Structured data extraction using NER (spaCy) + keyword matching:
  - Issue type detection
  - Location extraction (NER + pattern matching)
  - Severity prediction
  - Confidence scoring
- Code-mixed input handling (supports mixed language inputs)
- User confirmation flow for low-confidence transcriptions (< threshold)
- Async processing with non-blocking UI

**API Endpoints**:
- `POST /api/voice/transcribe` - Transcribe audio with structured extraction
- `POST /api/voice/confirm` - Confirm and save transcription data

**Configuration**:
- `WHISPER_MODEL_SIZE`: Model size (tiny, base, small, medium, large)
- `NLP_CONFIDENCE_THRESHOLD`: Minimum confidence for auto-acceptance (default: 0.6)

### 2. AI Image Authenticity Detection
**Location**: `backend/app/services/ai_image_detector.py`

**Features**:
- Multi-method detection:
  - EXIF metadata analysis (AI software signatures)
  - Pixel variance analysis (entropy-based)
  - Caption keyword detection
- Deepfake and manipulated metadata detection
- Configurable threshold and strict mode
- Comprehensive logging of all detection attempts
- Graceful fallback if detection fails
- Warning message: "⚠️ This image appears to be AI-generated or manipulated. Please upload an authentic image."

**Database**:
- `AIDetectionLog` table stores all detection attempts
- Logs include: image path, detection result, reason, method, confidence, user tracking

**Configuration**:
- `AI_DETECTION_ENABLED`: Enable/disable detection
- `AI_DETECTION_THRESHOLD`: Confidence threshold (default: 0.7)
- `AI_DETECTION_STRICT_MODE`: Reject on any suspicion
- `AI_DETECTION_LOG_ALL`: Log all attempts

### 3. Google Maps Visualization
**Location**: `backend/app/services/maps_service.py`, `backend/app/routers/maps.py`

**Features**:
- Google Maps API integration
- Color-coded markers by severity:
  - Low = Yellow (#EAB308)
  - Medium = Orange (#F59E0B)
  - High/Critical = Red (#DC2626)
- Marker popups with issue details
- Sidebar summary panel with:
  - Location
  - Issue type
  - Severity badge
  - Distance from user
- Route safety checking:
  - Checks if route passes through issue locations
  - Warning: "⚠️ This route may be unsafe" if blocked
- Marker clustering for performance
- Geocoding and reverse geocoding
- Nearby issues detection

**API Endpoints**:
- `GET /api/maps/issues` - Get all issues for map visualization
- `GET /api/maps/issues/{issue_id}` - Get issue details
- `POST /api/maps/route-safety` - Check route safety
- `GET /api/maps/geocode` - Geocode address
- `GET /api/maps/reverse-geocode` - Reverse geocode coordinates

**Frontend Component**: `front_end/src/components/MapsView.jsx`

**Configuration**:
- `GOOGLE_MAPS_API_KEY`: Google Maps API key (required)
- `GOOGLE_MAPS_ENABLED`: Enable/disable maps features

### 4. Video Input Civic Issue Detection
**Location**: `backend/app/services/video_service.py`, `backend/app/routers/video.py`

**Features**:
- Video upload and validation
- Intelligent frame extraction (configurable FPS)
- YOLO object detection for:
  - Flood
  - Fallen trees
  - Road damage
  - Garbage
  - Traffic blockage
  - Other civic issues
- Issue classification and severity prediction
- Preview results before submission
- Background processing with progress tracking
- Async UI with progress bar
- Efficient file handling

**API Endpoints**:
- `POST /api/video/upload` - Upload and process video
- `GET /api/video/preview/{issue_id}` - Get video analysis preview

**Database**:
- `VideoAnalysis` table stores processing results
- Stores: frames extracted, detected objects, analysis summary, processing time

**Configuration**:
- `VIDEO_ENABLED`: Enable/disable video processing
- `MAX_VIDEO_DURATION_SECONDS`: Max video duration (default: 120)
- `VIDEO_FRAMES_PER_SECOND`: Frames to extract per second (default: 1)
- `MAX_FRAMES_PER_VIDEO`: Maximum frames to extract (default: 30)

## Architecture Changes

### Backend Structure
```
backend/
├── app/
│   ├── core/
│   │   └── config.py          # Enhanced configuration
│   ├── models/
│   │   └── models.py           # Updated with new fields
│   ├── routers/
│   │   ├── maps.py            # NEW: Maps API
│   │   ├── video.py            # NEW: Video processing API
│   │   ├── voice.py            # NEW: Voice transcription API
│   │   └── posts.py            # Enhanced with AI detection logging
│   └── services/
│       ├── voice_service.py    # Enhanced with NER
│       ├── ai_image_detector.py # Enhanced detection
│       ├── maps_service.py     # Enhanced with Google Maps
│       └── video_service.py    # Enhanced with YOLO
```

### Frontend Structure
```
front_end/
├── src/
│   ├── components/
│   │   └── MapsView.jsx       # NEW: Maps visualization component
│   └── pages/
│       └── Dashboard.jsx      # Enhanced with new features
```

### Database Schema Updates
**New Fields in `Issue` table**:
- `language_detected`: Detected language code (en, hi, ml)
- `transcription_confidence`: Confidence score for transcription
- `original_transcription`: Original language text
- `ai_detection_passed`: Boolean flag for AI detection
- `ai_detection_score`: AI detection confidence
- `ai_detection_method`: Detection method used
- `video_url`: Video file path

**New Tables**:
- `AIDetectionLog`: Logs all AI image detection attempts
- `VideoAnalysis`: Stores video processing results

## Dependencies

### Backend (Python)
**New Dependencies**:
- `spacy==3.7.2` - NER for structured extraction
- `googlemaps==4.10.0` - Google Maps API client
- `scikit-image==0.22.0` - Image analysis
- `exifread==3.0.0` - EXIF metadata reading
- `moviepy==1.0.3` - Video processing
- `scenedetect[opencv]==0.6.3` - Scene detection

**Note**: Download spaCy models separately:
```bash
python -m spacy download en_core_web_sm
python -m spacy download xx_ent_wiki_sm  # Multi-language model
```

### Frontend (Node.js)
**New Dependencies**:
- `@react-google-maps/api==^2.19.3` - Google Maps React integration

## Environment Variables

Create a `.env` file in the backend directory:

```env
# Google Maps
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
GOOGLE_MAPS_ENABLED=true

# Voice Processing
WHISPER_MODEL_SIZE=base
NLP_CONFIDENCE_THRESHOLD=0.6

# AI Image Detection
AI_DETECTION_ENABLED=true
AI_DETECTION_THRESHOLD=0.7
AI_DETECTION_STRICT_MODE=false
AI_DETECTION_LOG_ALL=true

# Video Processing
VIDEO_ENABLED=true
MAX_VIDEO_DURATION_SECONDS=120
VIDEO_FRAMES_PER_SECOND=1
MAX_FRAMES_PER_VIDEO=30

# Database
DATABASE_URL=sqlite:///./civica.db

# Security
SECRET_KEY=your-secret-key-change-in-production
```

Create a `.env` file in the frontend directory:

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

## Testing Instructions

### 1. Voice Input Testing
```bash
# Test Malayalam transcription
curl -X POST http://localhost:8000/api/voice/transcribe \
  -F "file=@test_audio_ml.wav" \
  -F "translate=true" \
  -F "extract_structured=true"

# Expected: Structured data with issue_type, location, severity
```

### 2. AI Image Detection Testing
```bash
# Test with AI-generated image
curl -X POST http://localhost:8000/api/posts/create \
  -F "file=@ai_generated_image.jpg" \
  -F "description=Test issue"

# Expected: 400 error with warning message
```

### 3. Maps Visualization Testing
```bash
# Get issues for map
curl http://localhost:8000/api/maps/issues?lat=10.8505&lng=76.2711&radius_km=5

# Check route safety
curl -X POST "http://localhost:8000/api/maps/route-safety?origin_lat=10.8505&origin_lng=76.2711&dest_lat=10.8600&dest_lng=76.2800"
```

### 4. Video Processing Testing
```bash
# Upload video
curl -X POST http://localhost:8000/api/video/upload \
  -F "file=@test_video.mp4" \
  -F "description=Road damage video"

# Expected: Analysis with detected issues, severity, confidence
```

## Example Test Cases

### Test Case 1: Multilingual Voice Input
1. Record audio in Malayalam: "കോഴിക്കോട് റോഡിൽ ഒരു വലിയ കുഴിയുണ്ട്"
2. Upload via `/api/voice/transcribe`
3. Verify:
   - Language detected: "ml"
   - Issue type extracted: "Pothole"
   - Location extracted: "Kozhikode"
   - Severity: "Medium" or "High"

### Test Case 2: AI Image Rejection
1. Upload AI-generated image (e.g., from DALL-E)
2. Verify:
   - Request rejected with 400 status
   - Error message contains warning
   - Detection logged in `AIDetectionLog` table

### Test Case 3: Maps Route Safety
1. Create issue at location A
2. Request route from location B to location C passing through A
3. Verify:
   - Route safety check returns warnings
   - If issue blocks road, `route_blocked: true`
   - Warning message displayed in UI

### Test Case 4: Video Issue Detection
1. Upload video showing pothole
2. Verify:
   - Frames extracted successfully
   - Issue detected: "Pothole"
   - Severity calculated based on frequency
   - Preview available before submission

## Performance Optimizations

1. **Async Processing**: Voice and video processing run asynchronously
2. **Marker Clustering**: Maps markers clustered for performance
3. **Lazy Loading**: spaCy models loaded on demand
4. **Caching**: Settings cached using `@lru_cache`
5. **Background Tasks**: Email sending and heavy processing in background

## Backward Compatibility

- All existing endpoints remain functional
- Database migrations are additive (no breaking changes)
- Existing features continue to work
- New features are opt-in via configuration

## Migration Guide

1. **Install Dependencies**:
   ```bash
   cd backend
   pip install -r requirements.txt
   python -m spacy download en_core_web_sm
   python -m spacy download xx_ent_wiki_sm
   ```

2. **Update Environment Variables**:
   - Add Google Maps API key
   - Configure detection thresholds
   - Set up video processing limits

3. **Run Database Migrations**:
   ```bash
   # Database schema auto-creates on first run
   # Or run migration script if provided
   ```

4. **Start Services**:
   ```bash
   # Backend
   cd backend
   uvicorn app.main:app --reload

   # Frontend
   cd front_end
   npm install
   npm run dev
   ```

## Known Limitations

1. **spaCy Models**: Requires manual download of language models
2. **Google Maps API**: Requires API key and billing enabled
3. **Video Processing**: Large videos may take time to process
4. **Whisper Model**: Large models require significant memory

## Future Enhancements

1. Real-time video processing with WebSocket
2. Advanced NER models for Indian languages
3. Machine learning-based severity prediction
4. Automated issue prioritization
5. Integration with government APIs

## Support

For issues or questions, refer to:
- Configuration: `backend/app/core/config.py`
- Service implementations: `backend/app/services/`
- API documentation: Available at `/docs` when server is running

