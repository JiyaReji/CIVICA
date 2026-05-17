# Civica Platform - Testing Guide

## Prerequisites

1. **Backend Setup**:
   ```bash
   cd backend
   pip install -r requirements.txt
   python -m spacy download en_core_web_sm
   python -m spacy download xx_ent_wiki_sm
   ```

2. **Frontend Setup**:
   ```bash
   cd front_end
   npm install
   ```

3. **Environment Configuration**:
   - Copy `backend/.env.example` to `backend/.env`
   - Copy `front_end/.env.example` to `front_end/.env`
   - Add your Google Maps API key

4. **Start Services**:
   ```bash
   # Terminal 1: Backend
   cd backend
   uvicorn app.main:app --reload --port 8000

   # Terminal 2: Frontend
   cd front_end
   npm run dev
   ```

## Test Cases

### 1. Voice Input - Multilingual Transcription

**Test Case 1.1: Malayalam Voice Input**
```bash
# Record audio: "കോഴിക്കോട് റോഡിൽ ഒരു വലിയ കുഴിയുണ്ട്"
curl -X POST http://localhost:8000/api/voice/transcribe \
  -F "file=@test_audio_malayalam.wav" \
  -F "translate=true" \
  -F "extract_structured=true"
```

**Expected Result**:
```json
{
  "success": true,
  "original_text": "കോഴിക്കോട് റോഡിൽ ഒരു വലിയ കുഴിയുണ്ട്",
  "original_language": "ml",
  "language_name": "Malayalam",
  "translated_text": "There is a large pothole on Kozhikode road",
  "confidence": 0.85,
  "structured_data": {
    "issue_type": "Pothole",
    "location": "Kozhikode",
    "severity": "High",
    "confidence_score": 0.75
  },
  "needs_confirmation": false
}
```

**Test Case 1.2: Hindi Voice Input**
```bash
# Record audio: "मुंबई में सड़क पर एक बड़ा गड्ढा है"
curl -X POST http://localhost:8000/api/voice/transcribe \
  -F "file=@test_audio_hindi.wav" \
  -F "translate=true" \
  -F "extract_structured=true"
```

**Test Case 1.3: Low Confidence - Needs Confirmation**
```bash
# Record unclear audio
curl -X POST http://localhost:8000/api/voice/transcribe \
  -F "file=@test_audio_unclear.wav" \
  -F "extract_structured=true"
```

**Expected**: `needs_confirmation: true` if confidence < threshold

### 2. AI Image Authenticity Detection

**Test Case 2.1: Reject AI-Generated Image**
```bash
# Upload AI-generated image (e.g., from DALL-E, Midjourney)
curl -X POST http://localhost:8000/api/posts/create \
  -F "file=@ai_generated_image.jpg" \
  -F "description=Test issue" \
  -F "username=testuser"
```

**Expected Result**:
- Status: 400 Bad Request
- Error message: "⚠️ This image appears to be AI-generated or manipulated..."
- Entry logged in `AIDetectionLog` table

**Test Case 2.2: Accept Authentic Image**
```bash
# Upload real photo
curl -X POST http://localhost:8000/api/posts/create \
  -F "file=@real_photo.jpg" \
  -F "description=Pothole on Main Street" \
  -F "username=testuser"
```

**Expected Result**:
- Status: 200 OK
- Issue created successfully
- `ai_detection_passed: true` in database

**Test Case 2.3: Check Detection Logs**
```bash
# Query database for detection logs
sqlite3 backend/civica.db "SELECT * FROM ai_detection_logs ORDER BY created_at DESC LIMIT 10;"
```

### 3. Google Maps Visualization

**Test Case 3.1: Get Issues for Map**
```bash
curl "http://localhost:8000/api/maps/issues?lat=10.8505&lng=76.2711&radius_km=5"
```

**Expected Result**:
```json
{
  "markers": [
    {
      "id": 1,
      "lat": 10.8505,
      "lng": 76.2711,
      "type": "Pothole",
      "severity": "High",
      "description": "Large pothole...",
      "status": "Pending",
      "color": "#DC2626"
    }
  ],
  "nearby_issues": [...],
  "user_location": {"lat": 10.8505, "lng": 76.2711}
}
```

**Test Case 3.2: Route Safety Check**
```bash
curl -X POST "http://localhost:8000/api/maps/route-safety?origin_lat=10.8505&origin_lng=76.2711&dest_lat=10.8600&dest_lng=76.2800"
```

**Expected Result**:
```json
{
  "is_safe": false,
  "route_blocked": true,
  "warnings": [...],
  "blocked_roads": [
    {
      "issue_id": 1,
      "type": "Pothole",
      "severity": "High",
      "distance_km": 0.3,
      "description": "..."
    }
  ],
  "total_issues": 2
}
```

**Test Case 3.3: Geocoding**
```bash
curl "http://localhost:8000/api/maps/geocode?address=Kozhikode, Kerala"
```

**Expected Result**:
```json
{
  "latitude": 11.2588,
  "longitude": 75.7804,
  "formatted_address": "Kozhikode, Kerala, India",
  "place_id": "..."
}
```

### 4. Video Processing

**Test Case 4.1: Upload Video with Issue**
```bash
curl -X POST http://localhost:8000/api/video/upload \
  -F "file=@test_video_pothole.mp4" \
  -F "description=Road damage video" \
  -F "username=testuser"
```

**Expected Result**:
```json
{
  "success": true,
  "issue_id": 123,
  "analysis": {
    "primary_issue": "Pothole",
    "primary_object": "pothole",
    "severity": "High",
    "confidence": 0.82,
    "total_detections": 15,
    "frames_analyzed": 30,
    "detection_rate": 0.5
  },
  "frames_extracted": 30,
  "processing_time": 12.5
}
```

**Test Case 4.2: Get Video Preview**
```bash
curl http://localhost:8000/api/video/preview/123
```

**Expected Result**:
```json
{
  "issue_id": 123,
  "video_path": "uploads/video_123.mp4",
  "frames_extracted": 30,
  "primary_issue": "Pothole",
  "severity": "High",
  "confidence": 0.82,
  "detected_objects": {
    "pothole": [
      {"frame": 5, "confidence": 0.85},
      {"frame": 12, "confidence": 0.78}
    ]
  }
}
```

**Test Case 4.3: Invalid Video (Too Large)**
```bash
curl -X POST http://localhost:8000/api/video/upload \
  -F "file=@large_video.mp4" \
  -F "description=Test"
```

**Expected**: 400 error - "Video file too large"

### 5. Integration Tests

**Test Case 5.1: Complete Workflow - Voice to Issue**
1. Record voice: "There's a pothole on Main Street, urgent"
2. Transcribe via `/api/voice/transcribe`
3. Confirm via `/api/voice/confirm`
4. Verify issue created in database

**Test Case 5.2: Complete Workflow - Video to Issue**
1. Upload video showing garbage
2. Verify frames extracted
3. Verify issue detected: "Garbage"
4. Verify severity calculated
5. Check video analysis record in database

**Test Case 5.3: Maps Integration**
1. Create multiple issues with locations
2. Load map view
3. Verify markers displayed
4. Click marker, verify popup
5. Check route safety between two points

## Frontend Testing

### Manual UI Tests

1. **Voice Recording**:
   - Click microphone button
   - Record audio in Malayalam/Hindi/English
   - Verify transcription appears
   - Verify structured data extracted
   - If low confidence, verify confirmation modal

2. **Image Upload**:
   - Upload AI-generated image
   - Verify rejection with warning
   - Upload real image
   - Verify acceptance

3. **Maps View**:
   - Navigate to maps page
   - Verify markers displayed
   - Click marker, verify sidebar
   - Check route safety button
   - Verify warnings if route blocked

4. **Video Upload**:
   - Select video file
   - Verify upload progress
   - Verify frame extraction preview
   - Verify issue detection results
   - Submit and verify issue created

## Performance Tests

**Test Case P.1: Concurrent Voice Requests**
```bash
# Run 10 concurrent transcription requests
for i in {1..10}; do
  curl -X POST http://localhost:8000/api/voice/transcribe \
    -F "file=@test_audio.wav" &
done
wait
```

**Test Case P.2: Large Video Processing**
- Upload 100MB video
- Monitor processing time
- Verify timeout handling

**Test Case P.3: Maps with Many Markers**
- Create 100+ issues
- Load map view
- Verify clustering works
- Check performance

## Database Verification

```sql
-- Check voice transcriptions
SELECT id, language_detected, transcription_confidence, original_transcription 
FROM issues 
WHERE language_detected IS NOT NULL;

-- Check AI detection logs
SELECT * FROM ai_detection_logs 
ORDER BY created_at DESC 
LIMIT 20;

-- Check video analyses
SELECT va.*, i.issue_type, i.urgency_level 
FROM video_analysis va
JOIN issues i ON va.issue_id = i.id;

-- Check issues with locations
SELECT id, issue_type, latitude, longitude, address, urgency_level 
FROM issues 
WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
```

## Troubleshooting

### Issue: Voice transcription fails
- Check Whisper model is loaded
- Verify audio file format
- Check logs for errors

### Issue: Maps not loading
- Verify Google Maps API key
- Check browser console for errors
- Verify API key has correct permissions

### Issue: Video processing timeout
- Reduce video duration
- Check `MAX_VIDEO_DURATION_SECONDS` setting
- Verify YOLO model is loaded

### Issue: AI detection false positives
- Adjust `AI_DETECTION_THRESHOLD`
- Disable `AI_DETECTION_STRICT_MODE`
- Check detection logs for patterns

## Success Criteria

✅ All test cases pass
✅ No errors in logs
✅ UI is responsive
✅ Database integrity maintained
✅ All features work end-to-end
✅ Performance is acceptable (< 5s for most operations)

