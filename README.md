# Civica - Civic Issue Reporting Platform

A comprehensive, production-ready platform for reporting and tracking civic issues with advanced AI features.

## 🚀 Features

### 1. Multilingual Voice Input
- **Languages**: Malayalam, Hindi, English
- **Features**:
  - Automatic language detection
  - High-accuracy speech-to-text (Whisper)
  - Structured data extraction (NER + keyword matching)
  - Issue type, location, and severity detection
  - Confidence-based user confirmation

### 2. AI Image Authenticity Detection
- **Detection Methods**:
  - EXIF metadata analysis
  - Pixel variance analysis
  - Caption keyword detection
- **Features**:
  - Blocks AI-generated and manipulated images
  - Comprehensive logging
  - Graceful fallback

### 3. Google Maps Visualization
- **Features**:
  - Color-coded markers by severity
  - Marker clustering
  - Route safety checking
  - Nearby issues detection
  - Geocoding and reverse geocoding

### 4. Video Issue Detection
- **Features**:
  - Video upload and validation
  - Intelligent frame extraction
  - YOLO object detection
  - Issue classification
  - Severity prediction
  - Preview before submission

## 📋 Prerequisites

- Python 3.10+
- Node.js 18+
- Google Maps API key (for maps features)
- Optional: spaCy models for enhanced NER

## 🛠️ Installation

### Backend Setup

```bash
cd backend
pip install -r requirements.txt

# Optional: Download spaCy models for NER
python -m spacy download en_core_web_sm
python -m spacy download xx_ent_wiki_sm
```

### Frontend Setup

```bash
cd front_end
npm install
```

## ⚙️ Configuration

### Backend Environment

Create `backend/.env`:
```env
GOOGLE_MAPS_API_KEY=your_key_here
DATABASE_URL=sqlite:///./civica.db
SECRET_KEY=your-secret-key
AI_DETECTION_ENABLED=true
VIDEO_ENABLED=true
WHISPER_MODEL_SIZE=base
```

### Frontend Environment

Create `front_end/.env`:
```env
VITE_GOOGLE_MAPS_API_KEY=your_key_here
```

## 🚀 Running the System

### Start Backend
```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

### Start Frontend
```bash
cd front_end
npm run dev
```

### Access Points
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

## 📚 Documentation

- **Architecture**: See `ARCHITECTURE_UPGRADE.md`
- **Testing**: See `TESTING_GUIDE.md`
- **Deployment**: See `DEPLOYMENT_CHECKLIST.md`
- **System Status**: See `SYSTEM_STATUS.md`

## 🏗️ Architecture

```
Civica Platform
├── Backend (FastAPI)
│   ├── Services (voice, AI detection, maps, video)
│   ├── Routers (API endpoints)
│   └── Models (Database schema)
└── Frontend (React)
    ├── Components (Maps, Video, Voice)
    └── Pages (Dashboard, Maps)
```

## ✅ System Status

**Status**: ✅ PRODUCTION READY  
**Version**: 2.0.0  
**All Features**: ✅ IMPLEMENTED  
**Error Handling**: ✅ COMPLETE  
**Documentation**: ✅ COMPLETE

## 📝 License

[Your License Here]

## 👥 Contributors

- Aiswarya Reghunath
- Gouripriya P S
- Jiya Reji

---

For detailed information, see the documentation files in the root directory.

