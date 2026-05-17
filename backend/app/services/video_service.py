"""
Video Processing Service
Handles video upload, frame extraction, and civic issue detection
"""
import os
import cv2
import time
import json
import logging
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
import numpy as np
import importlib

# Lazy imports for services to avoid circular deps
def get_integration_service():
    from .integration_service import get_integration_service as get_int
    return get_int()


logger = logging.getLogger(__name__)


@dataclass
class DetectedObject:
    """Represents a detected object in a frame"""
    class_name: str
    confidence: float
    bbox: Tuple[int, int, int, int]  # x1, y1, x2, y2
    frame_number: int


class VideoService:
    """Process videos and detect civic issues"""
    
    def __init__(
        self,
        max_duration: int = 120,
        frames_per_second: int = 1,
        max_frames: int = 30
    ):
        """
        Initialize video service
        
        Args:
            max_duration: Maximum video duration in seconds
            frames_per_second: Frames to extract per second
            max_frames: Maximum total frames to extract
        """
        self.max_duration = max_duration
        self.frames_per_second = frames_per_second
        self.max_frames = max_frames
        
        # Civic issue object mapping
        self.civic_objects = {
            "pothole": ["pothole", "hole", "crack"],
            "garbage": ["garbage", "trash", "waste", "bin"],
            "tree": ["tree", "branch", "fallen tree"],
            "flood": ["water", "flood", "puddle"],
            "damage": ["damage", "broken", "debris"],
            "vehicle": ["car", "truck", "bus", "motorcycle"],
            "person": ["person", "people"]
        }
    
    def validate_video(self, video_path: str) -> Tuple[bool, str]:
        """
        Validate video file
        
        Returns:
            Tuple of (is_valid, error_message)
        """
        if not os.path.exists(video_path):
            return False, "Video file not found"
        
        # Check file size
        file_size_mb = os.path.getsize(video_path) / (1024 * 1024)
        if file_size_mb > 100:  # 100MB limit
            return False, f"Video file too large: {file_size_mb:.1f}MB (max 100MB)"
        
        # Try to open video
        try:
            cap = cv2.VideoCapture(video_path)
            if not cap.isOpened():
                return False, "Could not open video file"
            
            # Check duration
            fps = cap.get(cv2.CAP_PROP_FPS)
            frame_count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
            duration = frame_count / fps if fps > 0 else 0
            
            cap.release()
            
            if duration > self.max_duration:
                return False, f"Video too long: {duration:.1f}s (max {self.max_duration}s)"
            
            return True, "Video is valid"
            
        except Exception as e:
            return False, f"Video validation error: {str(e)}"
    
    def extract_frames(
        self,
        video_path: str,
        output_dir: Optional[str] = None
    ) -> List[str]:
        """
        Extract keyframes from video
        
        Args:
            video_path: Path to video file
            output_dir: Directory to save frames (temp if None)
            
        Returns:
            List of frame file paths
        """
        if output_dir is None:
            output_dir = Path(video_path).parent / "frames"
        
        output_dir = Path(output_dir)
        output_dir.mkdir(exist_ok=True, parents=True)
        
        logger.info(f"Extracting frames from: {video_path}")
        
        cap = cv2.VideoCapture(video_path)
        fps = cap.get(cv2.CAP_PROP_FPS)
        
        frame_paths = []
        frame_number = 0
        saved_count = 0
        
        # Calculate frame interval
        frame_interval = int(fps / self.frames_per_second) if fps > 0 else 30
        
        while cap.isOpened() and saved_count < self.max_frames:
            ret, frame = cap.read()
            if not ret:
                break
            
            # Save frame at intervals
            if frame_number % frame_interval == 0:
                frame_path = output_dir / f"frame_{saved_count:04d}.jpg"
                cv2.imwrite(str(frame_path), frame)
                frame_paths.append(str(frame_path))
                saved_count += 1
                logger.debug(f"Saved frame {saved_count}/{self.max_frames}")
            
            frame_number += 1
        
        cap.release()
        logger.info(f"Extracted {len(frame_paths)} frames")
        
        return frame_paths
    
    def detect_issues_in_frames(
        self,
        frame_paths: List[str],
        detector=None,
        confidence_threshold: float = 0.15
    ) -> Dict:
        """
        Detect civic issues in extracted frames using YOLO object detection
        
        Args:
            frame_paths: List of frame image paths
            detector: Object detector instance (uses YOLO if available)
            confidence_threshold: Minimum confidence for detection in frames
            
        Returns:
            Dict with detection results including object types, severity, and confidence
        """

        if detector is None:
            # Try to import and use existing detector
            try:
                from .issue_detector import get_issue_detector
                detector = get_issue_detector()
            except Exception as e:
                logger.warning(f"No detector available: {e}, using placeholder")
                return self._placeholder_detection(frame_paths)
        
        all_detections = []
        issue_counts = {}
        object_detections = {}  # Track specific objects detected
        
        for idx, frame_path in enumerate(frame_paths):
            try:
                # Detect issues in this frame with specified threshold
                result = detector.detect_from_image(frame_path, confidence_threshold=confidence_threshold)
                if result and result.get("type") != "Unknown":
                    issue_type = result["type"]
                    confidence = result.get("confidence", 0.0)
                    detected_object = result.get("detected_object", "Unknown")
                    
                    all_detections.append({
                        "frame": idx,
                        "frame_path": frame_path,
                        "issue_type": issue_type,
                        "confidence": confidence,
                        "bbox": result.get("bbox"),
                        "detected_object": detected_object
                    })
                else:
                    # FALLBACK: If Gemini fails, try BLIP caption + NLP for the frame
                    try:
                        int_service = get_integration_service()
                        frame_caption = int_service.process_image_for_caption(frame_path)
                        
                        if frame_caption and "unavailable" not in frame_caption.lower():
                            # Re-run detection using the caption
                            result = detector.detect_issue_type(description=frame_caption)
                            if result and result.get("type") != "Unknown":
                                issue_type = result["type"]
                                confidence = result.get("confidence", 0.0)
                                detected_object = frame_caption # Use caption as object name
                                
                                all_detections.append({
                                    "frame": idx,
                                    "frame_path": frame_path,
                                    "issue_type": issue_type,
                                    "confidence": confidence * 0.8, # Penalty for fallback
                                    "detected_object": detected_object
                                })
                                logger.info(f"Video Frame {idx} FALLBACK: detected '{issue_type}' from caption")
                            else:
                                continue # Skip this frame if still unknown
                        else:
                            continue # Skip
                    except Exception as fallback_err:
                        logger.warning(f"Fallback detection failed for frame {idx}: {fallback_err}")
                        continue
                
                # Count occurrences
                issue_counts[issue_type] = issue_counts.get(issue_type, 0) + 1
                
                # Track object types
                if detected_object not in object_detections:
                    object_detections[detected_object] = []
                object_detections[detected_object].append({
                    "frame": idx,
                    "confidence": confidence
                })
            
            except Exception as e:
                logger.warning(f"Detection failed for frame {idx}: {e}")
        
        # Determine primary issue (most frequent)
        if issue_counts:
            # Filter out generic noise if we have real civic issues
            meaningful_issues = {k: v for k, v in issue_counts.items() if k not in ["General Complaint", "Unknown"]}
            
            if meaningful_issues:
                primary_issue = max(meaningful_issues, key=meaningful_issues.get)
            else:
                primary_issue = max(issue_counts, key=issue_counts.get)
                
            primary_count = issue_counts[primary_issue]
            primary_confidence = sum(
                d["confidence"] for d in all_detections if d["issue_type"] == primary_issue
            ) / primary_count
        else:
            primary_issue = "Unknown"
            primary_confidence = 0.0

        
        # Determine severity based on frequency and issue type
        severity = self._calculate_severity(issue_counts, len(frame_paths), primary_issue)
        
        # Get most common detected object
        primary_object = None
        if object_detections:
            primary_object = max(object_detections, key=lambda k: len(object_detections[k]))
        
        return {
            "primary_issue": primary_issue,
            "primary_object": primary_object,
            "confidence": primary_confidence,
            "severity": severity,
            "total_detections": len(all_detections),
            "issue_counts": issue_counts,
            "object_detections": object_detections,
            "detections": all_detections,
            "frames_analyzed": len(frame_paths),
            "detection_rate": len(all_detections) / len(frame_paths) if frame_paths else 0.0
        }
    
    def _calculate_severity(self, issue_counts: Dict, total_frames: int, issue_type: str = None) -> str:
        """
        Calculate severity based on detection frequency and issue type
        
        Args:
            issue_counts: Dict of issue types and their counts
            total_frames: Total number of frames analyzed
            issue_type: Primary issue type (for type-specific severity)
        """
        if not issue_counts:
            return "Low"
        
        max_count = max(issue_counts.values())
        frequency = max_count / total_frames
        
        # Critical issues that are always high severity
        critical_types = ["Flood", "Fire", "Electrical Hazard", "Gas Leak"]
        if issue_type in critical_types:
            if frequency > 0.3:
                return "Critical"
            elif frequency > 0.1:
                return "High"
        
        # Road blocking issues
        blocking_types = ["Fallen Tree", "Road Damage", "Pothole"]
        if issue_type in blocking_types:
            if frequency > 0.5:
                return "High"
            elif frequency > 0.2:
                return "Medium"
        
        # General severity calculation
        if frequency > 0.7:
            return "Critical"
        elif frequency > 0.4:
            return "High"
        elif frequency > 0.2:
            return "Medium"
        else:
            return "Low"
    
    def _placeholder_detection(self, frame_paths: List[str]) -> Dict:
        """Placeholder detection when no detector available"""
        return {
            "primary_issue": "Unknown",
            "confidence": 0.0,
            "severity": "Medium",
            "total_detections": 0,
            "issue_counts": {},
            "detections": [],
            "frames_analyzed": len(frame_paths)
        }
    
    def process_video(
        self,
        video_path: str,
        detector=None
    ) -> Dict:
        """
        Complete video processing pipeline
        
        Args:
            video_path: Path to video file
            detector: Optional object detector
            
        Returns:
            Dict with complete analysis results
        """
        start_time = time.time()
        
        # Validate
        is_valid, message = self.validate_video(video_path)
        if not is_valid:
            return {
                "success": False,
                "error": message
            }
        
        try:
            # Extract frames
            frame_paths = self.extract_frames(video_path)
            
            # Detect issues
            detection_results = self.detect_issues_in_frames(frame_paths, detector)
            
            # Generate thumbnail (first frame)
            thumbnail_path = frame_paths[0] if frame_paths else None
            
            processing_time = time.time() - start_time
            
            return {
                "success": True,
                "video_path": video_path,
                "frames_extracted": len(frame_paths),
                "thumbnail": thumbnail_path,
                "analysis": detection_results,
                "processing_time": processing_time
            }
            
        except Exception as e:
            logger.error(f"Video processing failed: {e}")
            return {
                "success": False,
                "error": str(e)
            }


# Singleton instance
_video_service = None

def get_video_service() -> VideoService:
    """Get or create video service instance"""
    global _video_service
    if _video_service is None:
        _video_service = VideoService()
    return _video_service


if __name__ == "__main__":
    # Test the service
    service = get_video_service()
    print("Video service initialized")
    print(f"Max duration: {service.max_duration}s")
    print(f"Frames per second: {service.frames_per_second}")
