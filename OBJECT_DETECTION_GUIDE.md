# Object Detection for Civic Issues - Usage Guide

## Overview
The system now uses **Hybrid Issue Detection**, combining state-of-the-art Computer Vision (YOLO) with Natural Language Processing (NLP) to automatically classify civic issues.

### How It Works
1. **Object Detection (Vision):** Scans uploaded image for objects like cars (traffic), potholes, cracks, garbage, etc.
2. **NLP Classification (Text):** Analyzes the text description for keywords.
3. **Hybrid Decision:** Combines both results.
   - If they agree → Boosts confidence (e.g., Image says "Pothole", Text says "Pothole" = 98% confidence)
   - If they disagree → Uses the one with higher confidence
   - If one is missing → Uses the available method

---

## Supported Detections

### Visual Detection (YOLO Model)
Current mapping from detected objects to civic issues:

| Detected Object | Mapped Issue Type | Confidence |
|-----------------|-------------------|------------|
| **pothole***    | Pothole           | 0.95       |
| **crack***      | Road Crack        | 0.93       |
| **garbage***    | Waste Management  | 0.90       |
| **car/bus/truck**| Traffic Issue    | 0.60       |
| **fire hydrant**| Water Supply Issue| 0.65       |
| **bench**       | Pavement Issue    | 0.50       |

*\*Note: Specific classes like "pothole" require fine-tuning or specialized models. Currently uses proxy classes from COCO dataset where applicable.*

---

## Implementation Details

### Files Created
- `backend/Media/media_processing/object_detector.py` - Core YOLO detector
- `backend/app/services/issue_detector.py` - Hybrid logic service
- `test_issue_detection.py` - Verification script

### Modifications
- `posts.py` - Integrated detection into upload workflow

---

## Testing the System

### Method 1: Upload via App
Just upload an image! The system automatically triggers detection.
- Check logs for: `[IssueDetection] Hybrid result: ...`

### Method 2: Run Verification Script
```bash
python test_issue_detection.py
```

### Method 3: Test CLI
```bash
python backend/app/services/issue_detector.py --image path/to/image.jpg --text "Description"
```

---

## Future Improvements (Phase 3)

To improve accuracy for specific issues like **potholes** and **broken streetlights**, we recommend:

1. **Collect Data:** Save uploaded images where users manually corrected the issue type.
2. **Fine-Tune YOLO:** Train the model on this specific dataset.
3. **Update Model:** Replace `yolov8n.pt` with `civic_issues_v1.pt`.

This will allow direct detection of "pothole", "broken_light", etc. with >90% accuracy without text description.
