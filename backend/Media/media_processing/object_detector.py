"""
Object Detection Module for Civic Issue Classification
Uses YOLO (You Only Look Once) for real-time object detection
"""
from typing import Dict, List, Optional, Tuple
from pathlib import Path
import cv2
import torch
from PIL import Image

# Check if ultralytics is available
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False
    print("[ObjectDetector] Warning: ultralytics not installed. Object detection disabled.")


class ObjectDetector:
    """
    Detects civic infrastructure issues in images using YOLO
    """
    
    # Mapping from detected objects to civic issue types
    # Enhanced with more civic-relevant objects and better confidence scores
    CIVIC_ISSUE_MAPPING = {
        # Direct civic issues (will be available after fine-tuning)
        "pothole": ("Pothole", 0.98),
        "crack": ("Road Crack", 0.95),
        "road_crack": ("Road Crack", 0.95),
        "garbage": ("Waste Management", 0.98),
        "trash_pile": ("Waste Management", 0.98),
        "damaged_road": ("Damaged Road", 0.95),
        "hanging_wire": ("Electrical Issue", 0.98),
        "sewage": ("Drainage Issue", 0.95),
        
        # Enhanced COCO model mappings with unified civic context
        # Background objects should have VERY LOW weights so they don't override direct issues
        "car": ("Traffic Issue", 0.15),
        "truck": ("Traffic Issue", 0.15),
        "bus": ("Traffic Issue", 0.15),
        "motorcycle": ("Traffic Issue", 0.15),
        "fire hydrant": ("Water Supply Issue", 0.75),
        "fire_hydrant": ("Water Supply Issue", 0.75),
        "stop sign": ("General Complaint", 0.30),
        "traffic light": ("Traffic Issue", 0.30),
        "traffic_light": ("Traffic Issue", 0.30),
        "bench": ("General Complaint", 0.20),
        "backpack": ("Waste Management", 0.10),
        "bottle": ("Waste Management", 0.10),
        "wine glass": ("Waste Management", 0.10),
        "wine_glass": ("Waste Management", 0.10),
        "cup": ("Waste Management", 0.10),
        "fork": ("Waste Management", 0.05),
        "knife": ("Waste Management", 0.05),
        "spoon": ("Waste Management", 0.05),
        "bowl": ("Waste Management", 0.10),
        "banana": ("Waste Management", 0.10),
        "apple": ("Waste Management", 0.10),
        "sandwich": ("Waste Management", 0.10),
        "orange": ("Waste Management", 0.10),
        "broccoli": ("Waste Management", 0.10),
        "carrot": ("Waste Management", 0.10),
        "hot dog": ("Waste Management", 0.10),
        "hot_dog": ("Waste Management", 0.10),
        "pizza": ("Waste Management", 0.10),
        "donut": ("Waste Management", 0.10),
        "cake": ("Waste Management", 0.10),
        "handbag": ("Waste Management", 0.10),
        "umbrella": ("Waste Management", 0.10),
        "chair": ("Damaged Road", 0.15),  # Obstruction mapped to road
        "couch": ("Damaged Road", 0.15),  # Obstruction mapped to road
        "potted plant": ("General Complaint", 0.10),
        "potted_plant": ("General Complaint", 0.10),
        "tv": ("Waste Management", 0.15),  # E-waste
        "laptop": ("Waste Management", 0.15),  # E-waste
        "cell phone": ("Waste Management", 0.10),  # E-waste
        "cell_phone": ("Waste Management", 0.10),
        "sink": ("Water Supply Issue", 0.20),
        "refrigerator": ("Waste Management", 0.15),
        "book": ("Waste Management", 0.10),
        "clock": ("Waste Management", 0.10),
        "vase": ("Waste Management", 0.10),
        "teddy bear": ("Waste Management", 0.10),
        "teddy_bear": ("Waste Management", 0.10),
        "bird": ("Waste Management", 0.05),
        "dog": ("Waste Management", 0.05),
        "cat": ("Waste Management", 0.05),
        "person": ("General Complaint", 0.05),
        "bicycle": ("Traffic Issue", 0.15),
        "sports ball": ("Waste Management", 0.10),
        "sports_ball": ("Waste Management", 0.10),
        "kite": ("Waste Management", 0.10),
        "baseball bat": ("Waste Management", 0.10),
        "baseball_bat": ("Waste Management", 0.10),
        "skateboard": ("Traffic Issue", 0.15),
        "surfboard": ("Waste Management", 0.10),
        "tennis racket": ("Waste Management", 0.10),
        "tennis_racket": ("Waste Management", 0.10),
        "dining table": ("Waste Management", 0.10),
        "dining_table": ("Waste Management", 0.10),
        "toilet": ("Drainage Issue", 0.75),
        "microwave": ("Waste Management", 0.15),
        "oven": ("Waste Management", 0.15),
        "toaster": ("Waste Management", 0.10),
        "mouse": ("Waste Management", 0.10),
        "remote": ("Waste Management", 0.10),
        "keyboard": ("Waste Management", 0.10),
        "scissors": ("Waste Management", 0.10),
        "hair drier": ("Waste Management", 0.10),
        "hair_drier": ("Waste Management", 0.10),
        "toothbrush": ("Waste Management", 0.10),
        "suitcase": ("Waste Management", 0.15),
        "tie": ("Waste Management", 0.05),
        "frisbee": ("Waste Management", 0.10),
        "baseball glove": ("Waste Management", 0.10),
        "baseball_glove": ("Waste Management", 0.10),
        "bed": ("Waste Management", 0.15),
        "parking meter": ("Traffic Issue", 0.35),
        "parking_meter": ("Traffic Issue", 0.35),
        "fire": ("Fire Hazard", 0.95),
        "puddle": ("Water Leak", 0.70),
    }
    
    def __init__(self, model_path: str = "yolov8n.pt", device: Optional[str] = None):
        """
        Initialize YOLO object detector
        
        Args:
            model_path: Path to YOLO model (default: yolov8n.pt - nano model)
            device: Device to run on ('cuda', 'cpu', or None for auto)
        """
        if not YOLO_AVAILABLE:
            self.model = None
            self.device = "cpu"
            print("[ObjectDetector] YOLO not available - object detection disabled")
            return
        
        if device is None:
            device = "cuda" if torch.cuda.is_available() else "cpu"
        
        self.device = device
        self.model_path = model_path
        
        print(f"[ObjectDetector] Loading YOLO model '{model_path}' on {self.device}...")
        try:
            self.model = YOLO(model_path)
            self.model.to(self.device)
            print("[ObjectDetector] Model loaded successfully")
        except Exception as e:
            print(f"[ObjectDetector] Error loading model: {e}")
            self.model = None
    
    def detect_objects(self, image_path: str, confidence_threshold: float = 0.5) -> List[Dict]:
        """
        Detect objects in an image with enhanced accuracy
        
        Args:
            image_path: Path to image file
            confidence_threshold: Minimum confidence for detections
            
        Returns:
            List of detections with class, confidence, and bounding box
        """
        if self.model is None:
            return []
        
        try:
            # Run inference with improved settings for better accuracy
            # Use augment=True for test-time augmentation (slight rotation/flip)
            # Use imgsz=640 for better resolution (default is 640)
            results = self.model(
                image_path,
                conf=confidence_threshold,
                verbose=False,
                augment=False,  # Can enable for better accuracy but slower
                imgsz=640  # Standard YOLO input size
            )
            
            detections = []
            for result in results:
                boxes = result.boxes
                for box in boxes:
                    # Get detection info
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    bbox = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
                    
                    # Get class name
                    class_name = result.names[cls_id]
                    
                    detections.append({
                        "class": class_name,
                        "confidence": conf,
                        "bbox": bbox,
                        "class_id": cls_id
                    })
            
            # Sort by confidence (highest first) for better prioritization
            detections.sort(key=lambda x: x["confidence"], reverse=True)
            
            return detections
            
        except Exception as e:
            print(f"[ObjectDetector] Error during detection: {e}")
            return []
    
    def classify_issue_type(self, detections: List[Dict]) -> Optional[Dict]:
        """
        Map detected objects to civic issue types with improved accuracy
        
        Args:
            detections: List of object detections
            
        Returns:
            Dict with issue type, confidence, method, and detections
        """
        if not detections:
            return None
        
        # Non-civic objects that should not influence classification if a civic hazard is present
        NON_CIVIC_OBJECTS = {
            "car", "truck", "bus", "motorcycle", "bicycle", "person", "dog", "cat", 
            "bird", "tree", "building", "bench", "potted plant", "chair", "couch"
        }
        
        # 1. Confidence Validation: Ignore detections below 0.45 confidence
        valid_detections = [d for d in detections if d["confidence"] >= 0.45]
        
        # If no detections meet the 0.45 threshold, we return None (no reliable detection)
        if not valid_detections:
            return None
            
        # Find civic-related detections
        civic_detections = []
        non_civic_detections = []
        
        for det in valid_detections:
            class_name = det["class"].lower()
            
            is_civic = False
            issue_type = None
            base_confidence = 0.0
            
            # Check exact match first in mapping
            if class_name in self.CIVIC_ISSUE_MAPPING:
                issue_type, base_confidence = self.CIVIC_ISSUE_MAPPING[class_name]
                is_civic = class_name not in NON_CIVIC_OBJECTS
            
            if is_civic:
                # Adjust confidence based on detection confidence
                adjusted_confidence = det["confidence"] * base_confidence
                civic_detections.append({
                    "issue_type": issue_type,
                    "confidence": adjusted_confidence,
                    "detected_object": det["class"],
                    "bbox": det["bbox"],
                    "raw_confidence": det["confidence"]
                })
            elif class_name in NON_CIVIC_OBJECTS or class_name in self.CIVIC_ISSUE_MAPPING:
                # Keep tracked non-civic objects for fallback
                i_type, b_conf = self.CIVIC_ISSUE_MAPPING.get(class_name, ("General Complaint", 0.05))
                non_civic_detections.append({
                    "issue_type": i_type,
                    "confidence": det["confidence"] * b_conf,
                    "detected_object": det["class"],
                    "bbox": det["bbox"],
                    "raw_confidence": det["confidence"]
                })

        # Final Decision Rule: Objects like car/person should NOT influence classification
        # unless NO civic hazard is detected.
        detections_to_process = civic_detections if civic_detections else non_civic_detections
        
        if not detections_to_process:
            return None
        
        # Group by issue type and aggregate confidence
        issue_groups = {}
        for det in detections_to_process:
            i_type = det["issue_type"]
            if i_type not in issue_groups:
                issue_groups[i_type] = []
            issue_groups[i_type].append(det)
        
        # Calculate weighted average confidence per issue type
        best_issue = None
        best_confidence = 0.0
        
        for issue_type, group_dets in issue_groups.items():
            # Use max confidence from the group (most confident detection)
            # But boost if multiple detections of same type (more evidence)
            max_conf = max(d["confidence"] for d in group_dets)
            count_boost = min(1.1, 1.0 + (len(group_dets) - 1) * 0.05)  # 5% boost per additional detection
            final_conf = min(0.98, max_conf * count_boost)
            
            if final_conf > best_confidence:
                best_confidence = final_conf
                best_issue = {
                    "type": issue_type,
                    "confidence": final_conf,
                    "method": "object_detection",
                    "detected_object": group_dets[0]["detected_object"],  # Use first detection's object name
                    "bbox": group_dets[0]["bbox"],
                    "all_detections": civic_detections,
                    "detection_count": len(group_dets)
                }
        
        return best_issue
    
    def detect_issue(self, image_path: str, confidence_threshold: float = 0.08) -> Optional[Dict]:
        """
        Detect civic issue from image (convenience method)
        
        Args:
            image_path: Path to image file
            confidence_threshold: Minimum confidence for detections (lowered to 0.25)
            
        Returns:
            Dict with issue type and metadata, or None if no issue detected
        """
        print(f"[ObjectDetector] Analyzing image: {image_path}")
        
        # Detect objects
        detections = self.detect_objects(image_path, confidence_threshold)
        
        if not detections:
            print("[ObjectDetector] No objects detected")
            return None
        
        print(f"[ObjectDetector] Found {len(detections)} objects")
        
        # Classify issue type
        result = self.classify_issue_type(detections)
        
        if result:
            print(f"[ObjectDetector] Detected issue: {result['type']} "
                  f"(confidence: {result['confidence']:.2f}, "
                  f"object: {result['detected_object']})")
        else:
            print("[ObjectDetector] No civic issues detected in objects")
        
        return result


# Singleton instance
_detector_instance = None

def get_detector() -> ObjectDetector:
    """Get or create singleton ObjectDetector instance"""
    global _detector_instance
    if _detector_instance is None:
        _detector_instance = ObjectDetector()
    return _detector_instance


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description="Detect civic issues in images")
    parser.add_argument("image", help="Path to image file")
    parser.add_argument("--confidence", type=float, default=0.5,
                       help="Confidence threshold (default: 0.5)")
    parser.add_argument("--show", action="store_true",
                       help="Show image with bounding boxes")
    
    args = parser.parse_args()
    
    detector = ObjectDetector()
    result = detector.detect_issue(args.image, args.confidence)
    
    if result:
        print(f"\n{'='*60}")
        print(f"Issue Type: {result['type']}")
        print(f"Confidence: {result['confidence']:.2%}")
        print(f"Detected Object: {result['detected_object']}")
        print(f"Bounding Box: {result['bbox']}")
        print(f"{'='*60}")
        
        if args.show:
            # Draw bounding box on image
            img = cv2.imread(args.image)
            bbox = result['bbox']
            x1, y1, x2, y2 = map(int, bbox)
            cv2.rectangle(img, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(img, result['type'], (x1, y1-10),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 255, 0), 2)
            cv2.imshow("Detection", img)
            cv2.waitKey(0)
    else:
        print("\nNo civic issues detected in image")
