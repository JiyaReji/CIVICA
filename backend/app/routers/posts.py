from fastapi import APIRouter, UploadFile, File, Form, Depends, BackgroundTasks, HTTPException, Header
from sqlalchemy.orm import Session
from .auth import get_current_user
from typing import Optional
import shutil
import os
import uuid
import json
from pathlib import Path
from datetime import datetime, timezone

print("DEBUG: Starting create_post function")

from ..models import models, database
from ..services import integration_service
from ..services.points_ledger_service import add_points_ledger_entry

router = APIRouter(tags=["posts"])

# Department display names for recipient field
AUTHORITY_DEPARTMENTS = {
    "pwd@gov.in": "Public Works Department (PWD)",
    "waterboard@gov.in": "Kerala Water Authority",
    "sanitation@gov.in": "Municipality", # Mapped sanitation to Municipality as requested
    "authority@gov.in": "General Authority",
}


def get_authority_email_for_issue_type(issue_type: str) -> str:
    """
    Determine the appropriate authority email based on issue type.
    Maps civic issue categories to their respective government departments.
    Order matters: more specific matches first.
    """
    if not issue_type or not str(issue_type).strip():
        return "authority@gov.in"

    issue_type_lower = str(issue_type).lower()

    # 1. Waste and Garbage → Municipality (via sanitation email)
    if any(k in issue_type_lower for k in ["waste", "garbage", "trash", "dump", "bin", "cleanup", "overflowing", "litter", "rubbish", "debris", "accumulation"]):
        return "sanitation@gov.in"

    # 2. Broken street light, Pothole, road, pavement, traffic signal → PWD
    if any(k in issue_type_lower for k in ["streetlight", "street light", "lamp", "pothole", "road", "street", "bridge", "crack", "pavement", "damaged road", "traffic", "signal"]):
        return "pwd@gov.in"

    # 3. Pipe leakage, water, drainage, sewer → Water Authority
    if any(k in issue_type_lower for k in ["pipe leakage", "pipe leak", "water", "drainage", "sewer", "leak", "supply", "sewage"]):
        return "waterboard@gov.in"

    # 4. Fire, Safety, Health → Municipality
    if any(k in issue_type_lower for k in ["fire", "safety", "security", "crime", "emergency", "hazard", "gas leak", "health", "hospital", "medical"]):
        return "sanitation@gov.in"

    return "authority@gov.in"


def get_department_display(authority_email: str) -> str:
    """Return display string: 'Department Name (email)' for recipient field."""
    dept = AUTHORITY_DEPARTMENTS.get(authority_email, "Relevant Authority")
    return f"{dept} – {authority_email}"

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def send_email_background(to_email: str, subject: str, content: str, issue_id: int, db: Session):
    # This runs in background
    try:
        status = integration_service.send_complaint_email(to_email, subject, content)
        # Update DB status
        issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
        if issue:
            issue.email_sent_at = datetime.now()
            db.commit()
    except Exception as e:
        print(f"Failed to send email for issue {issue_id}: {e}")

@router.post("/create")
async def create_post(
    background_tasks: BackgroundTasks,
    description: Optional[str] = Form(None),
    location_manual: Optional[str] = Form(None),
    file: UploadFile = File(None),
    username: str = Form("anonymous"), # For demo
    target_email: str = Form("authority@gov.in"), # In real app, derived from location/category
    db: Session = Depends(database.get_db),
    x_idempotency_key: Optional[str] = Header(None, alias="X-Idempotency-Key"),
):
    # Idempotency: return original response if key was already used (no breaking change)
    idempotency_key = (x_idempotency_key or "").strip() if x_idempotency_key else ""
    if idempotency_key:
        existing = db.query(models.IdempotencyKey).filter(models.IdempotencyKey.key == idempotency_key).first()
        if existing and existing.response_body:
            try:
                return json.loads(existing.response_body)
            except Exception:
                pass
    print(f"DEBUG: create_post called with username: {username}")
    try:
        # 1. Handle File Upload
        file_path = None
        media_text = ""
        detected_location = None
        detected_lat = None
        detected_lon = None
        detected_city = None
        detected_district = None
        final_location = "Unknown Location"
        original_text = None
        
        # Initialize AI detection variables
        ai_detection_passed = True
        ai_detection_score = None
        ai_detection_method = None
        video_detections = None  # Populated by video processing branch
        
        if file:
            file_ext = file.filename.split(".")[-1]
            filename = f"{uuid.uuid4()}.{file_ext}"
            file_path = UPLOAD_DIR / filename
            
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
                
            file_path_str = str(file_path.absolute())
            
            # 2. Media Processing
            try:
                if file.content_type.startswith("image/"):
                    # A. Quick AI Image Detection (Blocking) - Metadata & Variance check first
                    # We check without caption first to fail fast before expensive BLIP captioning
                    from ..services.ai_image_detector import get_ai_detector
                    from ..core.config import get_settings
                    
                    settings = get_settings()
                    ai_detector = get_ai_detector(
                        threshold=settings.AI_DETECTION_THRESHOLD,
                        strict_mode=settings.AI_DETECTION_STRICT_MODE
                    )
                    
                    detect_result_raw = ai_detector.detect(file_path_str, caption=None)
                    is_ai, reason = detect_result_raw["is_ai_generated"], detect_result_raw["primary_reason"]
                    detection_result = {
                        "is_ai_generated": is_ai,
                        "primary_reason": reason,
                        "confidence": 0.8,  # Default confidence
                        "detection_method": "metadata_heuristics"
                    }
                    
                    # Log detection attempt
                    if settings.AI_DETECTION_LOG_ALL:
                        try:
                            log_entry = models.AIDetectionLog(
                                image_path=file_path_str,
                                detection_result=is_ai,
                                detection_reason=detection_result["primary_reason"],
                                detection_method=detection_result["detection_method"],
                                confidence_score=detection_result["confidence"],
                                user_id=None  # Will be updated later after user creation
                            )
                            db.add(log_entry)
                            db.commit()
                        except Exception as log_err:
                            print(f"Failed to log AI detection: {log_err}")
                    
                    if is_ai:
                        from ..core.config import get_settings
                        if get_settings().MEDIA_AUDIT_LOG_REJECTIONS:
                            try:
                                log_rej = models.RejectedMediaLog(
                                    media_path=file_path_str,
                                    media_type="image",
                                    rejection_reason=detection_result.get("primary_reason", "AI-generated or manipulated"),
                                    confidence_score=detection_result.get("confidence"),
                                    detection_method=detection_result.get("detection_method"),
                                    user_id=None
                                )
                                db.add(log_rej)
                                db.commit()
                            except Exception as log_err:
                                print(f"Failed to log rejected media: {log_err}")
                        if os.path.exists(file_path_str):
                            os.remove(file_path_str)
                        raise HTTPException(
                            status_code=400, 
                            detail=f"⚠️ This image appears to be AI-generated or manipulated. Please upload an authentic image. Reason: {detection_result['primary_reason']}"
                        )
                    
                    # Store candidate heuristic result for later fail-safe
                    heuristic_result = {
                        "is_ai": is_ai,
                        "confidence": detection_result.get("confidence", 0.0),
                        "reason": detection_result.get("primary_reason")
                    }

                    # B. Location Extraction (Move up to help caption cleaning)
                    loc_data = integration_service.detect_location_from_image(file_path_str)
                    if loc_data:
                        if "full_address" in loc_data:
                            detected_location = loc_data["full_address"]
                        detected_lat = loc_data.get("latitude")
                        detected_lon = loc_data.get("longitude")
                        detected_city = loc_data.get("city")
                        detected_district = loc_data.get("district")
                        
                        if not detected_location and detected_lat and detected_lon:
                            try:
                                from ..services.maps_service import get_maps_service
                                maps_service = get_maps_service()
                                rev_result = maps_service.reverse_geocode(detected_lat, detected_lon)
                                if rev_result and rev_result.get("formatted_address"):
                                    detected_location = rev_result["formatted_address"]
                            except Exception as rev_err:
                                print(f"DEBUG: Secondary reverse geocode failed: {rev_err}")
                                
                        print(f"DEBUG: Extracted image location: {detected_location}, City: {detected_city}")

                    # C. Generate caption (Expensive BLIP model) - Pass city to strip hallucinations
                    media_text = integration_service.process_image_for_caption(file_path_str, current_city=detected_city)
                    
                    # C. Final AI catch with caption keywords
                    if media_text:
                        detect_result_raw = ai_detector.detect(file_path_str, caption=media_text)
                        is_ai, reason = detect_result_raw["is_ai_generated"], detect_result_raw["primary_reason"]
                        detection_result = {
                            "is_ai_generated": is_ai,
                            "primary_reason": reason,
                            "confidence": 0.8,  # Default confidence
                            "detection_method": "metadata_heuristics"
                        }
                        if is_ai:
                            from ..core.config import get_settings
                            if get_settings().MEDIA_AUDIT_LOG_REJECTIONS:
                                try:
                                    log_rej = models.RejectedMediaLog(
                                        media_path=file_path_str,
                                        media_type="image",
                                        rejection_reason=detection_result.get("primary_reason", "AI-generated or manipulated"),
                                        confidence_score=detection_result.get("confidence"),
                                        detection_method=detection_result.get("detection_method"),
                                        user_id=None
                                    )
                                    db.add(log_rej)
                                    db.commit()
                                except Exception as log_err:
                                    print(f"Failed to log rejected media: {log_err}")
                            if os.path.exists(file_path_str):
                                os.remove(file_path_str)
                            raise HTTPException(
                                status_code=400, 
                                detail=f"⚠️ This image appears to be AI-generated or manipulated. Please upload an authentic image. Reason: {detection_result['primary_reason']}"
                            )
                        
                        # Update heuristic result with caption info
                        heuristic_result["is_ai"] = is_ai
                        heuristic_result["confidence"] = max(heuristic_result["confidence"], detection_result.get("confidence", 0.0))
                        heuristic_result["reason"] = detection_result.get("primary_reason") or heuristic_result["reason"]
                    
                    # Store AI detection results in issue
                    ai_detection_passed = not is_ai
                    ai_detection_score = detection_result["confidence"]
                    ai_detection_method = detection_result["detection_method"]
                    
                    # Location was moved up to before captioning
                    pass
                        
                elif file.content_type.startswith("video/"):
                    # Video Processing - extract frames and detect issues
                    print(f"DEBUG: Processing video file: {file.filename}, type: {file.content_type}")
                    import time
                    start_v = time.time()
                    try:
                        from ..services.video_service import VideoService
                        from ..services.issue_detector import get_issue_detector
                        
                        video_service = VideoService()
                        # Extract frames from video
                        frame_paths = video_service.extract_frames(file_path_str)
                        
                        if frame_paths:
                            # === VIDEO SNAPSHOT ANALYSIS ===
                            # Try to extract location from first frame early to help cleanup
                            loc_data = integration_service.detect_location_from_image(frame_paths[0])
                            if loc_data:
                                if "full_address" in loc_data:
                                    detected_location = loc_data["full_address"]
                                detected_lat = loc_data.get("latitude")
                                detected_lon = loc_data.get("longitude")
                                detected_city = loc_data.get("city")
                                detected_district = loc_data.get("district")

                            try:
                                media_text = integration_service.process_image_for_caption(frame_paths[0], current_city=detected_city)
                                print(f"DEBUG: Video snapshot caption: {(media_text or '')[:80]}... (City: {detected_city})")
                            except Exception as cap_err:
                                print(f"DEBUG: Video frame captioning failed: {cap_err}")
                                # media_text stays "" — NLP will rely on description alone

                            # Detect issues in video frames
                            detector = get_issue_detector()
                            video_detections = video_service.detect_issues_in_frames(
                                frame_paths,
                                detector=detector
                            )
                            
                            if video_detections and video_detections.get("primary_issue") != "Unknown":
                                # Store video detection for later use in hybrid detection
                                # This will be combined with text detection if available
                                video_issue_type = video_detections["primary_issue"]
                                video_confidence = video_detections["confidence"]
                                print(f"DEBUG: Video detection result: {video_issue_type} (conf: {video_confidence:.2f})")
                                # Note: This will be used in the hybrid detection step below
                            
                            # Location extracted early
                            pass
                            
                            # Also try extracting location from video file itself
                            if not detected_location:
                                from location_extractor.extract_location import extract_location_from_video
                                video_loc = extract_location_from_video(file_path_str)
                                if video_loc:
                                    detected_lat = video_loc.get("latitude")
                                    detected_lon = video_loc.get("longitude")
                                    print(f"DEBUG: Extracted GPS from video metadata: {detected_lat}, {detected_lon}")
                    except Exception as e:
                        print(f"DEBUG: Video processing error: {e}")
                        # Continue without video-specific processing
                        pass
                
                elif file.content_type.startswith("audio/"):
                    # Voice Processing
                    print(f"DEBUG: Processing audio file: {file.filename}, type: {file.content_type}")
                    transcription = integration_service.process_audio_transcription(file_path_str)
                    media_text = transcription.get("translated_text", "")
                    original_text = transcription.get("original_text", "")
                    
                    # Fallback: if translated text is empty or an error, use original text
                    if not media_text or media_text.startswith("Error") or media_text.startswith("Voice input could not"):
                        media_text = original_text or ""
                        print(f"DEBUG: Using original_text as media_text fallback: {media_text[:50]}...")
                    
                    print(f"DEBUG: Audio transcription - translated: '{media_text[:60]}...', original: '{original_text[:60]}...'")
                    
                    # Extract location from transcribed text (audio has no EXIF GPS)
                    if media_text or original_text:
                        audio_text_for_loc = media_text or original_text
                        import re
                        location_patterns = [
                            r"(?:in|at|near|from)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)",  # "in Vazhakulam", "at Ernakulam"
                            r"(?:in|at|near|from)\s+([a-z]+(?:\s+[a-z]+)*)",  # lowercase: "in vazhakulam"
                        ]
                        for pattern in location_patterns:
                            match = re.search(pattern, audio_text_for_loc, re.IGNORECASE)
                            if match:
                                loc_candidate = match.group(1).strip()
                                # Filter out common false positives (issue keywords, generic words)
                                skip_words = {"the", "a", "an", "this", "that", "my", "our", "road", "street",
                                              "area", "place", "here", "there", "it", "front", "back", "side",
                                              "pothole", "garbage", "water", "drain", "wire", "light"}
                                if loc_candidate.lower() not in skip_words and len(loc_candidate) > 2:
                                    detected_location = loc_candidate
                                    print(f"DEBUG: Extracted location text from audio: {detected_location}")
                                    
                                    # Geocode the location string to get Lat/Lon
                                    try:
                                        from ..services.maps_service import get_maps_service
                                        from ..core.config import get_settings
                                        settings = get_settings()
                                        if settings.GOOGLE_MAPS_ENABLED and settings.GOOGLE_MAPS_API_KEY:
                                            maps_service = get_maps_service(api_key=settings.GOOGLE_MAPS_API_KEY)
                                            geo_data = maps_service.geocode(detected_location)
                                            if geo_data:
                                                detected_lat = geo_data.get("latitude")
                                                detected_lon = geo_data.get("longitude")
                                                # Use the more professional formatted address
                                                detected_location = geo_data.get("formatted_address", detected_location)
                                                print(f"DEBUG: Geocoded audio location to: {detected_lat}, {detected_lon} ({detected_location})")
                                    except Exception as geo_err:
                                        print(f"DEBUG: Geocoding audio location failed: {geo_err}")
                                    break
            except HTTPException:
                raise
            except Exception as e:
                print(f"CRITICAL ERROR in Media Processing: {e}")
                # Continue without media text/location if crash occurs (fail-open)
                pass
                
        # 3. Combine Inputs for final email body (BLIP captions + user text)
        combined_text = f"{description or ''} {media_text or ''}".strip()
        if not combined_text:
            if file:
                combined_text = "Photo or media uploaded for civic issue"
                print("[create_post] Captioning failed for uploaded file, using fallback - submission allowed")
            else:
                raise HTTPException(status_code=400, detail="No content provided (text or media)")
        
        # CRITICAL: For NLP classification, use ONLY user's typed description (NOT AI captions).
        # AI captions (BLIP/Groq) are unreliable and poison the NLP classifier.
        # Gemini Vision handles image classification independently via image_path_for_detection.
        user_text_for_nlp = f"{description or ''} {original_text or ''}".strip() or None
        description_for_detection = user_text_for_nlp

        # --- HYBRID ISSUE DETECTION ---
        print("DEBUG: About to import issue_detector")
        from ..services.issue_detector import detect_issue_type
        print("DEBUG: Imported issue_detector successfully")
        print("DEBUG: About to call detect_issue_type")
        print(f"DEBUG: User text for NLP: '{user_text_for_nlp}'")
        
        # For videos, use first extracted frame for detection
        image_path_for_detection = None
        if file:
            if file.content_type.startswith("image/"):
                image_path_for_detection = file_path_str
            elif file.content_type.startswith("video/"):
                # Use first frame from video for detection
                try:
                    from ..services.video_service import VideoService
                    video_service = VideoService()
                    frame_paths = video_service.extract_frames(file_path_str)
                    if frame_paths:
                        image_path_for_detection = frame_paths[0]
                        print(f"DEBUG: Using video frame for detection: {image_path_for_detection}")
                except Exception as e:
                    print(f"DEBUG: Could not extract video frame for detection: {e}")
        
        print(f"DEBUG: Combined text for detection: '{description_for_detection}'")
        detected_issue = detect_issue_type(
            image_path=image_path_for_detection,
            description=description_for_detection
        )
        
        print(f"[IssueDetection] Hybrid result: {detected_issue['type']} (conf: {detected_issue['confidence']:.2f}, method: {detected_issue['method']})")
        # CRITICAL DEBUG: Log exact content of detected_issue
        import json
        print(f"DEBUG_DETECTED_ISSUE: {json.dumps(detected_issue, default=str)}")

        
        # --- FAIL-SAFE: Rejection if Gemini returns None (error/quota) but heuristics are suspicious ---
        if file and file.content_type.startswith("image/") and detected_issue.get("method") == "media_upload":
            # If method is "media_upload", it means detect_issue_type fell back because identify_issue failed/None
            if 'heuristic_result' in locals() and heuristic_result["confidence"] > 0.4:
                 print(f"[CreatePost] Fail-safe rejection: Vision failed but heuristics highly suspicious ({heuristic_result['confidence']})")
                 if file_path_str and os.path.exists(file_path_str):
                     os.remove(file_path_str)
                 raise HTTPException(
                     status_code=400, 
                     detail=f"⚠️ {heuristic_result['reason']} (Image failed authenticity check)"
                 )
        # -----------------------------
            
        # Determine current best location for analysis
        current_loc_best = location_manual or detected_location
        if not current_loc_best or "Unknown" in current_loc_best:
            if detected_city and detected_district:
                current_loc_best = f"{detected_city}, {detected_district}"
            elif detected_city:
                current_loc_best = detected_city
            elif detected_district:
                current_loc_best = detected_district

        analysis = integration_service.analyze_complaint_text(combined_text, current_loc_best, original_text=original_text, current_city=detected_city)
        
        # Override classification with hybrid detection result
        analysis["category"] = detected_issue["type"]
        analysis["confidence"] = detected_issue["confidence"]
        analysis["detection_method"] = detected_issue["method"]
        
        if "detected_object" in detected_issue:
            analysis["detected_object"] = detected_issue["detected_object"]
            
        # Refine Issue Type: If Unknown, don't guess
        final_issue_type = detected_issue["type"]
        detection_suggestion = detected_issue.get("suggestion", "")
        
        if final_issue_type == "Invalid Image" or not detected_issue.get("is_valid", True):
            reason = detected_issue.get("reason", "This image appears to be AI-generated, an illustration, or not an authentic photograph.")
            if file_path_str and os.path.exists(file_path_str):
                 os.remove(file_path_str)
            raise HTTPException(
                 status_code=400, 
                 detail=f"⚠️ {reason} Please upload an authentic photograph of a real-world civic issue."
            )
        
        if final_issue_type == "Unknown":
             final_issue_type = None # Let user select
             # Add helpful message when detection fails
             if not detection_suggestion:
                 has_media = bool(file)
                 has_description = bool(description and description.strip())
                 if has_media and not has_description:
                     detection_suggestion = "Tip: Adding a description mentioning the issue type and location helps improve detection accuracy."
                 elif not has_media:
                     detection_suggestion = "Tip: Uploading a photo or video along with a description helps us detect the issue more accurately."
                 else:
                     detection_suggestion = "Tip: Please mention the issue type (e.g., pothole, water leak, garbage) and location for better accuracy."
        
        # Override analysis category
        analysis["category"] = final_issue_type or "General Complaint"
        analysis["detection_suggestion"] = detection_suggestion
        
        # Final resolution of location for the issue record
        final_location = location_manual or detected_location or analysis.get("extracted_location")
        
        if (not final_location or "Unknown" in final_location):
             if detected_city and detected_district:
                final_location = f"{detected_city}, {detected_district}"
             elif detected_city:
                final_location = detected_city
             elif detected_district:
                final_location = detected_district
        
        if not final_location:
            final_location = "Unknown Location"
        
        # Build location string for email: include both manual and media-extracted when available
        location_for_email = final_location
        if location_manual and (detected_location or (detected_city and detected_district)):
            manual_clean = (location_manual or "").strip()
            detected_str = detected_location or (f"{detected_city}, {detected_district}" if (detected_city and detected_district) else (detected_city or detected_district or ""))
            if manual_clean and detected_str and manual_clean != detected_str:
                location_for_email = f"{manual_clean} (Location from media: {detected_str})"
            elif manual_clean:
                location_for_email = manual_clean
            elif detected_str:
                location_for_email = detected_str
        elif detected_lat is not None and detected_lon is not None and (not location_manual or "Unknown" in (location_manual or "")):
            coords = f"Coordinates: {detected_lat:.6f}, {detected_lon:.6f}"
            location_for_email = f"{final_location}. {coords}" if final_location and "Unknown" not in final_location else coords
        
        print(f"DEBUG: Final resolved location for issue: {final_location}, location_for_email: {location_for_email[:80]}...")
        
        # 5. Determine authority email based on issue type
        determined_authority_email = get_authority_email_for_issue_type(analysis["category"])
        # Use provided target_email if it's not the default, otherwise use determined one
        if target_email and target_email != "authority@gov.in":
            final_authority_email = target_email
        else:
            final_authority_email = determined_authority_email
        
        # Complaint text for email: prefer AI refined description for detailed impact analysis
        complaint_for_email = analysis.get("refined_text", "").strip() or combined_text or (description or "").strip()
        complaint_for_email = (complaint_for_email or "").strip()
        # 6. Generate email body with issue type, location, and complaint (must appear in mail)
        try:
            email_body = integration_service.generate_official_email(
                issue_type=analysis["category"],
                location=location_for_email,
                description=complaint_for_email
            )
        except Exception as e:
            print(f"Error generating email: {e}")
            from email_module.generate_email import _fallback_email
            email_body = _fallback_email(analysis["category"], location_for_email, complaint_for_email)
        if not email_body or not email_body.strip():
            from email_module.generate_email import _fallback_email
            email_body = _fallback_email(analysis["category"], location_for_email, complaint_for_email)
        
        # 7. Workflow Decision
        if (not final_location or "Unknown" in final_location):
            status_msg = "Location not detected. Please provide a location."
            flow_status = "needs_location"
        else:
            status_msg = "Issue detected successfully. Email draft generated."
            flow_status = "success"

        # 7b. Duplicate complaint detection (same location + issue type)
        from ..core.config import get_settings
        settings_conf = get_settings()
        if settings_conf.DUPLICATE_DETECTION_ENABLED and flow_status == "success":
            from ..core.duplicate_detection import check_duplicate
            dup = check_duplicate(
                db,
                issue_type=analysis["category"],
                latitude=detected_lat,
                longitude=detected_lon,
                address=final_location,
                radius_km=settings_conf.DUPLICATE_RADIUS_KM,
                lookback_days=settings_conf.DUPLICATE_LOOKBACK_DAYS,
                same_issue_type_only=settings_conf.DUPLICATE_SAME_ISSUE_TYPE_ONLY,
            )
            if dup:
                existing_id, msg = dup
                raise HTTPException(status_code=409, detail={"message": msg, "existing_issue_id": existing_id})

        # Build a rich display description for the dashboard post
        _raw_desc = (analysis.get("refined_text") or "").strip()
        has_manual_desc = bool((description or "").strip() or (original_text or "").strip())
        _blip_like = any(p in _raw_desc.lower() for p in (
            "civic infrastructure problem", "photo of", "image of", "a public issue has been reported", "is seen in", "stock photo"
        ))
        if not has_manual_desc or _blip_like or not _raw_desc:
            # Generate a clean contextual description from issue type + location
            _loc_part = f" at {final_location}" if final_location and "Unknown" not in final_location else ""
            _context_map = {
                "Water Leak": f"A water pipe is actively leaking{_loc_part}. The uncontrolled water discharge is creating a slippery road surface, posing a risk of accidents. Persistent leakage may also erode the road foundation and contaminate the local water supply.",
                "Pothole": f"A dangerous pothole has been identified{_loc_part}. The road surface is severely damaged, posing a direct risk to vehicles and pedestrians. Without repair, the pothole will expand and cause further road deterioration.",
                "Waste Management": f"An accumulation of uncollected garbage has been reported{_loc_part}. The waste poses a public health hazard, breeding insects and blocking drains. Immediate waste collection and sanitisation is required.",
                "Garbage Accumulation": f"An accumulation of uncollected garbage has been reported{_loc_part}. The waste poses a public health hazard, breeding insects and blocking drains. Immediate waste collection and sanitisation is required.",
                "Overflowing Bin": f"An overflowing waste bin has been reported{_loc_part}. Scattered litter is attracting pests and creating an unsanitary environment. Timely clearing is essential to maintain local hygiene.",
                "Drainage Problem": f"A drainage blockage has been reported{_loc_part}. Stagnant water is spilling onto the road, creating a hazard for commuters and a breeding ground for mosquitoes.",
                "Sewage Issue": f"A sewage overflow has been reported{_loc_part}. This represents a serious biohazard and environmental contamination risk. Immediate sanitation and repair work is necessary.",
                "Electrical Issue": f"A dangerous electrical fault has been flagged{_loc_part}. Exposed or downed wires represent an extreme electrocution and fire risk to the public.",
                "Streetlight Issue": f"A non-functional streetlight has been reported{_loc_part}. Poor lighting at night increases the risk of accidents and compromised public safety.",
                "Road Crack": f"Significant cracks on the road surface have been detected{_loc_part}. The structural integrity of the road is compromised, and the damage will worsen with traffic and rainfall.",
                "Damaged Road": f"The road surface is severely damaged or deteriorated{_loc_part}. This affects smooth traffic flow and can lead to vehicle damage or accidents if not resurfaced.",
                "Fire Hazard": f"A fire hazard has been identified{_loc_part}. The situation poses an immediate risk to life, property, and surrounding infrastructure.",
                "Tree Obstruction": f"A fallen or overhanging tree has been reported{_loc_part}. The obstruction is blocking the road or footpath and may be entangled with power lines, creating a safety risk.",
                "Road Issue": f"A road infrastructure issue requiring attention has been identified{_loc_part}. Kindly arrange professional inspection to prevent further deterioration and ensure safe transit.",
            }
            
            # Simple match search
            post_description = None
            for cat_key, text in _context_map.items():
                if cat_key.lower() in analysis["category"].lower():
                    post_description = text
                    break
            
            if not post_description:
                post_description = f"A {analysis['category']} has been reported{_loc_part}. The situation requires immediate inspection by the relevant civic authority."
        else:
            post_description = _raw_desc

        # 8. Database Persistence
        # Create User if not exists (Simplified)
        user = db.query(models.User).filter(models.User.username == username).first()
        if not user:
            user = models.User(username=username, email=f"{username}@example.com")
            db.add(user)
            db.commit()
            db.refresh(user)

        new_issue = models.Issue(
            title=f"Reported {analysis['category']}",
            description=post_description,
            issue_type=analysis["category"],
            image_url=str(file_path) if file and file.content_type.startswith("image/") else None,
            audio_url=str(file_path) if file and file.content_type.startswith("audio/") else None,
            video_url=str(file_path) if file and file.content_type.startswith("video/") else None,
            latitude=detected_lat,
            longitude=detected_lon,
            city=detected_city,
            district=detected_district,
            address=final_location,
            status=models.IssueStatus.PENDING,
            confidence_score=analysis["confidence"],
            urgency_level=analysis["urgency"],
            sentiment_score=analysis["sentiment"]["score"],
            complaint_text=email_body,
            authority_email=final_authority_email,  # Use determined authority email
            reporter_id=user.id,
            ai_detection_passed=ai_detection_passed,
            ai_detection_score=ai_detection_score,
            ai_detection_method=ai_detection_method
        )
        
        db.add(new_issue)
        db.commit()
        db.refresh(new_issue)
        
        # Award points for submitting a complaint
        try:
            add_points_ledger_entry(
                db=db,
                user_id=user.id,
                reason="complaint_submitted",
                delta=10,
                issue_id=new_issue.id
            )
        except Exception as pts_err:
            print(f"Failed to award points: {pts_err}")

        # Save VideoAnalysis record when video was processed
        if file and file.content_type.startswith("video/") and video_detections:
            try:
                va = models.VideoAnalysis(
                    issue_id=new_issue.id,
                    video_path=str(file_path),
                    frames_extracted=video_detections.get("total_detections", 0),
                    primary_issue_type=video_detections.get("primary_issue"),
                    confidence_score=video_detections.get("confidence"),
                    severity_level=video_detections.get("severity"),
                    analysis_summary=json.dumps(video_detections),
                )
                db.add(va)
                db.commit()
            except Exception as va_err:
                print(f"Failed to save VideoAnalysis: {va_err}")

        # Urgency audit log (transparency)
        if settings_conf.URGENCY_AUDIT_LOG_ENABLED:
            try:
                import json
                components = {
                    "sentiment_score": analysis.get("sentiment", {}).get("score"),
                    "source": "nlp",
                    "category": analysis.get("category"),
                }
                audit = models.UrgencyAuditLog(
                    issue_id=new_issue.id,
                    urgency_level=analysis.get("urgency") or "NORMAL",
                    components_json=json.dumps(components),
                )
                db.add(audit)
                db.commit()
            except Exception as audit_err:
                print(f"Urgency audit log failed: {audit_err}")

        # Blockchain metadata hash (immutable audit)
        if settings_conf.BLOCKCHAIN_HASH_ENABLED:
            try:
                from ..services.blockchain_service import persist_issue_hash
                persist_issue_hash(
                    db,
                    new_issue,
                    retry_attempts=getattr(settings_conf, "BLOCKCHAIN_RETRY_ATTEMPTS", 3),
                    retry_delay_seconds=getattr(settings_conf, "BLOCKCHAIN_RETRY_DELAY_SECONDS", 2.0),
                )
            except Exception as bc_err:
                print(f"Blockchain hash failed (non-blocking): {bc_err}")

        response_payload = {
            "status": flow_status,
            "issue_id": new_issue.id,
            "analysis": analysis,
            "issue_type": analysis["category"],
            "generated_complaint": email_body,
            "detected_location": detected_location,
            "latitude": detected_lat,
            "longitude": detected_lon,
            "final_location": final_location,
            "authority_email": final_authority_email,
            "department_display": get_department_display(final_authority_email),
            "message": status_msg,
            "detection_suggestion": detection_suggestion
        }
        if idempotency_key:
            try:
                db.add(models.IdempotencyKey(
                    key=idempotency_key,
                    issue_id=new_issue.id,
                    response_body=json.dumps(response_payload),
                ))
                db.commit()
            except Exception as idem_err:
                print(f"Idempotency key save failed (non-blocking): {idem_err}")
        return response_payload
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        import datetime
        error_msg = f"FATAL ERROR in create_post at {datetime.datetime.now()}:\n{e}\n{traceback.format_exc()}\n"
        print(error_msg)
        with open("logs/posts_error.log", "a") as f:
            f.write(error_msg)
        raise HTTPException(
            status_code=500,
            detail=f"Backend Error: {str(e)}"
        )

@router.post("/{issue_id}/generate_report")
async def generate_report(
    issue_id: int,
    location: str = Form(""),
    description: Optional[str] = Form(None),
    issue_type: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    db: Session = Depends(database.get_db)
):
    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    location_clean = (location or "").strip()
    if not location_clean:
        raise HTTPException(status_code=400, detail="Location is required to generate the report.")

    # Update location
    issue.address = location_clean
    if description:
        issue.description = description

    # Use provided coordinates or attempt to geocode
    if latitude is not None and longitude is not None:
        issue.latitude = latitude
        issue.longitude = longitude
        print(f"DEBUG: [generate_report] Coordinates from frontend: {latitude}, {longitude}")
    else:
        # Fallback to backend geocoding (now includes Nominatim/OSM fallback)
        try:
            from ..services.maps_service import get_maps_service
            from ..core.config import get_settings
            settings = get_settings()
            # Try geocoding regardless of Google key being present (MapsService handles fallback)
            maps_service = get_maps_service(api_key=settings.GOOGLE_MAPS_API_KEY)
            geo_data = maps_service.geocode(location_clean)
            if geo_data:
                issue.latitude = geo_data.get("latitude")
                issue.longitude = geo_data.get("longitude")
                print(f"DEBUG: [generate_report] Backend geocoded to: {issue.latitude}, {issue.longitude}")
        except Exception as geo_err:
            print(f"DEBUG: [generate_report] Geocoding failed: {geo_err}")

    # Update issue type if provided (manual override)
    if issue_type:
        issue.issue_type = issue_type

    # Re-determine authority email from issue type (always correct)
    authority_email = get_authority_email_for_issue_type(issue.issue_type)
    issue.authority_email = authority_email

    # Generate email body (never fail - integration_service has fallback)
    try:
        reporter_name = (issue.reporter.full_name or issue.reporter.username) if issue.reporter else None
        email_body = integration_service.generate_official_email(
            issue_type=issue.issue_type,
            location=location_clean,
            description=issue.description or description or "",
            user_name=reporter_name
        )
    except Exception as e:
        print(f"[generate_report] Email generation error: {e}")
        from email_module.generate_email import _fallback_email
        reporter_name = (issue.reporter.full_name or issue.reporter.username) if issue.reporter else None
        email_body = _fallback_email(issue.issue_type, location_clean, description or issue.description or "", user_name=reporter_name)

    if not email_body or not email_body.strip():
        from email_module.generate_email import _fallback_email
        reporter_name = (issue.reporter.full_name or issue.reporter.username) if issue.reporter else None
        email_body = _fallback_email(issue.issue_type, location_clean, description or issue.description or "", user_name=reporter_name)

    issue.complaint_text = email_body
    db.commit()

    return {
        "status": "success",
        "generated_complaint": email_body,
        "location": location_clean,
        "authority_email": authority_email,
        "department_display": get_department_display(authority_email),
    }

def _extract_email_from_recipient(s: str) -> str:
    """Extract email address from recipient string (e.g. 'Dept Name – email@gov.in')."""
    if not s or not s.strip():
        return ""
    s = s.strip()
    import re
    match = re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', s)
    return match.group(0) if match else s


@router.post("/{issue_id}/finalize")
async def finalize_post(
    issue_id: int,
    background_tasks: BackgroundTasks,
    edited_email: str = Form(""),
    target_email: str = Form(""),
    location_manual: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    is_anonymous: bool = Form(False),
    db: Session = Depends(database.get_db)
):
    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    if not (edited_email or "").strip():
        raise HTTPException(status_code=400, detail="Email body is required.")
    if not (target_email or "").strip():
        raise HTTPException(status_code=400, detail="Recipient email is required.")

    to_email = _extract_email_from_recipient(target_email) or (target_email or "").strip()

    # Update issue with edited details
    issue.complaint_text = edited_email
    issue.authority_email = to_email
    if location_manual:
        issue.address = location_manual
    
    # Save anonymity preference
    issue.is_anonymous = is_anonymous
    
    if latitude is not None and longitude is not None:
        issue.latitude = latitude
        issue.longitude = longitude
    elif location_manual and (not issue.latitude or not issue.longitude):
        # Fallback to backend geocoding if missing
        try:
            from ..services.maps_service import get_maps_service
            from ..core.config import get_settings
            settings = get_settings()
            maps_service = get_maps_service(api_key=settings.GOOGLE_MAPS_API_KEY)
            geo_data = maps_service.geocode(location_manual)
            if geo_data:
                issue.latitude = geo_data.get("latitude")
                issue.longitude = geo_data.get("longitude")
        except Exception:
            pass
    
    issue.status = models.IssueStatus.PENDING # Or another status if needed
    
    db.commit()
    
    # Send email in background
    background_tasks.add_task(
        send_email_background,
        to_email,
        f"URGENT: Public Issue Report #{issue.id} - {issue.issue_type}",
        edited_email,
        issue.id,
        db
    )
    
    return {"status": "success", "message": "Email queued for sending"}

@router.post("/{issue_id}/react")
async def react_to_issue(
    issue_id: int,
    reaction_type: models.ReactionType = Form(...),
    username: str = Form("anonymous"),
    db: Session = Depends(database.get_db)
):
    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        user = models.User(username=username, email=f"{username}@example.com")
        db.add(user)
        db.commit()
        db.refresh(user)
    
    # Check if reaction already exists
    existing_reaction = db.query(models.Reaction).filter(
        models.Reaction.issue_id == issue_id,
        models.Reaction.user_id == user.id
    ).first()
    
    if existing_reaction:
        if existing_reaction.reaction_type == reaction_type:
            # Toggle off if same
            db.delete(existing_reaction)
            db.commit()
            return {"status": "success", "message": "Reaction removed"}
        else:
            # Update if different
            existing_reaction.reaction_type = reaction_type
            db.commit()
            return {"status": "success", "message": "Reaction updated"}
    
    new_reaction = models.Reaction(
        issue_id=issue_id,
        user_id=user.id,
        reaction_type=reaction_type
    )
    db.add(new_reaction)
    db.commit()
    
    # Award point for reaction
    try:
        add_points_ledger_entry(
            db=db,
            user_id=user.id,
            reason="reaction_added",
            delta=1,
            issue_id=issue_id
        )
    except Exception as pts_err:
        pass
        
    return {"status": "success", "message": "Reaction added"}

@router.post("/{issue_id}/vote")
async def vote_on_issue(
    issue_id: int,
    choice: str = Form(..., alias="choice"),
    username: str = Form("anonymous"),
    db: Session = Depends(database.get_db)
):
    """Record or update a user's poll vote. Choice must be: Resolved, Under Construction, or Not Resolved."""
    # Normalize choice to match PollChoice enum values
    choice_clean = (choice or "").strip()
    choice_map = {
        "resolved": models.PollChoice.RESOLVED,
        "under construction": models.PollChoice.UNDER_CONSTRUCTION,
        "not resolved": models.PollChoice.NOT_RESOLVED,
    }
    poll_choice = choice_map.get(choice_clean.lower())
    if poll_choice is None:
        raise HTTPException(
            status_code=422,
            detail="Invalid choice. Use one of: Resolved, Under Construction, Not Resolved"
        )
    choice = poll_choice

    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    user = db.query(models.User).filter(models.User.username == username).first()
    if not user:
        user = models.User(username=username, email=f"{username}@example.com")
        db.add(user)
        db.commit()
        db.refresh(user)

    # One vote per user per issue
    existing_vote = db.query(models.PollVote).filter(
        models.PollVote.issue_id == issue_id,
        models.PollVote.user_id == user.id
    ).first()

    if existing_vote:
        existing_vote.choice = choice
    else:
        new_vote = models.PollVote(
            issue_id=issue_id,
            user_id=user.id,
            choice=choice
        )
        db.add(new_vote)
        
        # Award points for voting (only on first vote)
        try:
            add_points_ledger_entry(
                db=db,
                user_id=user.id,
                reason="poll_vote",
                delta=2,
                issue_id=issue_id
            )
        except Exception as pts_err:
            pass

    db.commit()
    return {"status": "success", "message": "Vote recorded"}

@router.delete("/{issue_id}")
async def delete_post(issue_id: int, db: Session = Depends(database.get_db)):
    issue = db.query(models.Issue).filter(models.Issue.id == issue_id).first()
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    
    # Delete media files if they exist
    if issue.image_url and os.path.exists(issue.image_url):
        try:
            os.remove(issue.image_url)
        except:
            pass
    if issue.audio_url and os.path.exists(issue.audio_url):
        try:
            os.remove(issue.audio_url)
        except:
            pass
            
    db.delete(issue)
    db.commit()
    return {"status": "success", "message": "Post deleted successfully"}

@router.get("/")
def get_feed(db: Session = Depends(database.get_db)):
    issues = db.query(models.Issue).order_by(models.Issue.created_at.desc()).all()
    
    result = []
    for issue in issues:
        likes = db.query(models.Reaction).filter(models.Reaction.issue_id == issue.id, models.Reaction.reaction_type == models.ReactionType.LIKE).count()
        dislikes = db.query(models.Reaction).filter(models.Reaction.issue_id == issue.id, models.Reaction.reaction_type == models.ReactionType.DISLIKE).count()
        
        votes = {
            "Resolved": db.query(models.PollVote).filter(models.PollVote.issue_id == issue.id, models.PollVote.choice == models.PollChoice.RESOLVED).count(),
            "Under Construction": db.query(models.PollVote).filter(models.PollVote.issue_id == issue.id, models.PollVote.choice == models.PollChoice.UNDER_CONSTRUCTION).count(),
            "Not Resolved": db.query(models.PollVote).filter(models.PollVote.issue_id == issue.id, models.PollVote.choice == models.PollChoice.NOT_RESOLVED).count(),
        }
        
        # Merge issue data with engagement counts
        issue_dict = {}
        for column in issue.__table__.columns:
            val = getattr(issue, column.name)
            if isinstance(val, datetime):
                # Ensure UTC awareness for serialization
                if val.tzinfo is None:
                    val = val.replace(tzinfo=timezone.utc)
                issue_dict[column.name] = val.isoformat()
            else:
                issue_dict[column.name] = val

        issue_dict["likes"] = likes
        issue_dict["dislikes"] = dislikes
        issue_dict["poll_results"] = votes
        issue_dict["comments_count"] = len(issue.comments)

        # Respect reporter privacy settings when exposing to the public feed
        if issue.reporter:
            reporter = issue.reporter
            if issue.is_anonymous or reporter.privacy_anonymous or not reporter.privacy_show_name:
                display_name = "Anonymous Citizen"
            else:
                display_name = reporter.full_name or reporter.username
        else:
            display_name = "Anonymous Citizen"

        issue_dict["reporter_username"] = issue.reporter.username if issue.reporter else "Anonymous"
        issue_dict["reporter_display_name"] = display_name
        
        result.append(issue_dict)
        
    return result

@router.get("/me")
def get_my_issues(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(get_current_user)
):
    issues = db.query(models.Issue).filter(models.Issue.reporter_id == current_user.id).order_by(models.Issue.created_at.desc()).all()
    
    result = []
    for issue in issues:
        likes = db.query(models.Reaction).filter(models.Reaction.issue_id == issue.id, models.Reaction.reaction_type == models.ReactionType.LIKE).count()
        dislikes = db.query(models.Reaction).filter(models.Reaction.issue_id == issue.id, models.Reaction.reaction_type == models.ReactionType.DISLIKE).count()
        
        votes = {
            "Resolved": db.query(models.PollVote).filter(models.PollVote.issue_id == issue.id, models.PollVote.choice == models.PollChoice.RESOLVED).count(),
            "Under Construction": db.query(models.PollVote).filter(models.PollVote.issue_id == issue.id, models.PollVote.choice == models.PollChoice.UNDER_CONSTRUCTION).count(),
            "Not Resolved": db.query(models.PollVote).filter(models.PollVote.issue_id == issue.id, models.PollVote.choice == models.PollChoice.NOT_RESOLVED).count(),
        }
        
        # Merge issue data with engagement counts
        issue_dict = {}
        for column in issue.__table__.columns:
            val = getattr(issue, column.name)
            if isinstance(val, datetime):
                # Ensure UTC awareness for serialization
                if val.tzinfo is None:
                    val = val.replace(tzinfo=timezone.utc)
                issue_dict[column.name] = val.isoformat()
            else:
                issue_dict[column.name] = val

        issue_dict["likes"] = likes
        issue_dict["dislikes"] = dislikes
        issue_dict["poll_results"] = votes
        issue_dict["comments_count"] = len(issue.comments)
        
        # For the user's own profile, we can show their real name
        issue_dict["reporter_username"] = current_user.username
        issue_dict["reporter_display_name"] = current_user.full_name or current_user.username
        
        result.append(issue_dict)
        
    return result

@router.patch("/{issue_id}/status")
async def update_issue_status(
    issue_id: int,
    status: str = Form(...),
    db: Session = Depends(database.get_db)
):
    from sqlalchemy.orm import joinedload
    from ..core.status_transition import normalize_status, validate_status_transition, InvalidStateTransitionError

    # Load issue with reporter eagerly to avoid lazy-load failures
    issue = (
        db.query(models.Issue)
        .options(joinedload(models.Issue.reporter))
        .filter(models.Issue.id == issue_id)
        .first()
    )
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")

    new_status = normalize_status(status)
    previous_status = str(issue.status)

    try:
        validate_status_transition(issue.status, new_status)
    except InvalidStateTransitionError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Apply status change
    issue.status = new_status

    # Reward Logic: Award 1 star when issue is first resolved
    star_awarded = False
    if new_status == models.IssueStatus.RESOLVED and previous_status != models.IssueStatus.RESOLVED:
        if issue.reporter_id:
            reporter = db.query(models.User).filter(models.User.id == issue.reporter_id).first()
            if reporter is not None:
                reporter.stars = (reporter.stars or 0) + 1
                star_awarded = True

                # Coupon eligibility: every 10 stars
                if reporter.stars > 0 and reporter.stars % 10 == 0:
                    reporter.is_coupon_eligible = True

                print(f"[REWARD] Awarded star to user '{reporter.username}' (id={reporter.id}). Total stars: {reporter.stars}")

                # Log to points ledger (no commit inside)
                try:
                    from ..services.points_ledger_service import add_points_ledger_entry
                    add_points_ledger_entry(
                        db=db,
                        user_id=reporter.id,
                        reason="issue_resolved_reward",
                        delta=1,
                        issue_id=issue.id
                    )
                except Exception as ledger_err:
                    print(f"[REWARD] Failed to log ledger entry: {ledger_err}")
            else:
                print(f"[REWARD] Reporter id={issue.reporter_id} not found; skipping star award.")
        else:
            print(f"[REWARD] Issue #{issue_id} has no reporter_id; skipping star award.")

    # Single atomic commit
    db.commit()

    return {
        "status": "success",
        "message": f"Issue status updated to {new_status}",
        "star_awarded": star_awarded
    }
