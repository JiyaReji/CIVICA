# Civica Platform - Deployment Checklist

## Pre-Deployment

### Backend Setup
- [ ] Install Python dependencies: `pip install -r requirements.txt`
- [ ] Download spaCy models:
  ```bash
  python -m spacy download en_core_web_sm
  python -m spacy download xx_ent_wiki_sm
  ```
- [ ] Configure `.env` file with all required variables
- [ ] Verify Google Maps API key is set
- [ ] Check database migrations (auto-creates on first run)
- [ ] Test all API endpoints

### Frontend Setup
- [ ] Install Node dependencies: `npm install`
- [ ] Configure `.env` file with Google Maps API key
- [ ] Build production bundle: `npm run build`
- [ ] Test all routes and components

## Environment Variables Checklist

### Backend (.env)
```env
# Required
GOOGLE_MAPS_API_KEY=your_key_here
DATABASE_URL=sqlite:///./civica.db
SECRET_KEY=your-strong-secret-key

# Recommended
AI_DETECTION_ENABLED=true
VIDEO_ENABLED=true
WHISPER_MODEL_SIZE=base
```

### Frontend (.env)
```env
VITE_GOOGLE_MAPS_API_KEY=your_key_here
```

## Feature Verification

### Voice Input
- [ ] Test Malayalam transcription
- [ ] Test Hindi transcription
- [ ] Test English transcription
- [ ] Verify structured data extraction
- [ ] Test low confidence confirmation flow

### AI Image Detection
- [ ] Test with AI-generated image (should reject)
- [ ] Test with real photo (should accept)
- [ ] Verify detection logging
- [ ] Check warning messages

### Maps Visualization
- [ ] Load map with issues
- [ ] Verify markers display correctly
- [ ] Test marker clustering
- [ ] Test nearby issues endpoint
- [ ] Verify route safety checking

### Video Processing
- [ ] Upload video file
- [ ] Verify frame extraction
- [ ] Test issue detection
- [ ] Check severity calculation
- [ ] Verify preview functionality

## Performance Checks

- [ ] API response times < 2s for most endpoints
- [ ] Video processing handles large files gracefully
- [ ] Maps load without lag
- [ ] Voice transcription completes in reasonable time
- [ ] Database queries are optimized

## Security Checks

- [ ] SECRET_KEY is strong and unique
- [ ] API keys are not exposed in code
- [ ] File uploads are validated
- [ ] CORS is properly configured
- [ ] Input validation on all endpoints

## Documentation

- [ ] README updated
- [ ] API documentation accessible at /docs
- [ ] Environment variables documented
- [ ] Testing guide available

## Production Deployment

### Backend
```bash
# Using uvicorn
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Or with gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

### Frontend
```bash
# Serve built files
npm run build
# Serve with nginx or similar
```

## Monitoring

- [ ] Error logging configured
- [ ] Health check endpoints working
- [ ] Database backups scheduled
- [ ] API usage monitoring

## Post-Deployment

- [ ] Test all features in production
- [ ] Monitor error logs
- [ ] Check performance metrics
- [ ] Verify user feedback channels

