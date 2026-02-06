"""
Object Detector - YOLO-based universal object detection with enhanced scene analysis

Improved v4.1:
- Configurable confidence thresholds by use case
- Sensitivity modes (low, medium, high)
- Better accuracy with optimized defaults
- Support for custom trained models
"""
import io
from typing import Dict, List, Optional, Any
from enum import Enum

try:
    import numpy as np
    from PIL import Image
    _IMAGING_AVAILABLE = True
except ImportError:
    _IMAGING_AVAILABLE = False


class DetectionSensitivity(Enum):
    """Detection sensitivity modes"""
    LOW = "low"           # High precision, fewer false positives
    MEDIUM = "medium"     # Balanced (recommended)
    HIGH = "high"         # High recall, may have more false positives


# Confidence thresholds by sensitivity and use case
CONFIDENCE_THRESHOLDS = {
    'general': {
        DetectionSensitivity.LOW: 0.50,
        DetectionSensitivity.MEDIUM: 0.35,
        DetectionSensitivity.HIGH: 0.20,
    },
    'wildlife': {
        DetectionSensitivity.LOW: 0.50,
        DetectionSensitivity.MEDIUM: 0.35,
        DetectionSensitivity.HIGH: 0.20,
    },
    'security': {
        DetectionSensitivity.LOW: 0.60,
        DetectionSensitivity.MEDIUM: 0.40,
        DetectionSensitivity.HIGH: 0.25,
    },
    'cctv': {
        DetectionSensitivity.LOW: 0.55,
        DetectionSensitivity.MEDIUM: 0.40,
        DetectionSensitivity.HIGH: 0.25,
    },
    'retail': {
        DetectionSensitivity.LOW: 0.50,
        DetectionSensitivity.MEDIUM: 0.35,
        DetectionSensitivity.HIGH: 0.25,
    },
    'survey': {
        DetectionSensitivity.LOW: 0.45,
        DetectionSensitivity.MEDIUM: 0.30,
        DetectionSensitivity.HIGH: 0.18,
    },
}


def get_confidence_threshold(
    use_case: str = 'general',
    sensitivity: str = 'medium'
) -> float:
    """
    Get the recommended confidence threshold.
    
    Args:
        use_case: Use case (general, wildlife, security, cctv, retail, survey)
        sensitivity: Sensitivity level (low, medium, high)
    
    Returns:
        Confidence threshold (0-1)
    """
    try:
        sens = DetectionSensitivity(sensitivity.lower())
    except ValueError:
        sens = DetectionSensitivity.MEDIUM
    
    thresholds = CONFIDENCE_THRESHOLDS.get(use_case.lower(), CONFIDENCE_THRESHOLDS['general'])
    return thresholds.get(sens, 0.35)


# COCO class names (80 classes used by YOLO)
COCO_CLASSES = [
    'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck',
    'boat', 'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench',
    'bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra',
    'giraffe', 'backpack', 'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee',
    'skis', 'snowboard', 'sports ball', 'kite', 'baseball bat', 'baseball glove',
    'skateboard', 'surfboard', 'tennis racket', 'bottle', 'wine glass', 'cup',
    'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple', 'sandwich', 'orange',
    'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair', 'couch',
    'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
    'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
    'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier',
    'toothbrush'
]

# Category mapping for detected objects
CATEGORY_MAP = {
    'person': 'person',
    'bicycle': 'vehicle', 'car': 'vehicle', 'motorcycle': 'vehicle', 'airplane': 'vehicle',
    'bus': 'vehicle', 'train': 'vehicle', 'truck': 'vehicle', 'boat': 'vehicle',
    'bird': 'animal', 'cat': 'animal', 'dog': 'animal', 'horse': 'animal',
    'sheep': 'animal', 'cow': 'animal', 'elephant': 'animal', 'bear': 'animal',
    'zebra': 'animal', 'giraffe': 'animal',
    'potted plant': 'plant',
    'traffic light': 'infrastructure', 'fire hydrant': 'infrastructure',
    'stop sign': 'infrastructure', 'parking meter': 'infrastructure', 'bench': 'object',
    'backpack': 'object', 'umbrella': 'object', 'handbag': 'object', 'tie': 'object',
    'suitcase': 'object', 'frisbee': 'object', 'skis': 'object', 'snowboard': 'object',
    'sports ball': 'object', 'kite': 'object', 'baseball bat': 'object',
    'baseball glove': 'object', 'skateboard': 'object', 'surfboard': 'object',
    'tennis racket': 'object', 'bottle': 'object', 'wine glass': 'object',
    'cup': 'object', 'fork': 'object', 'knife': 'object', 'spoon': 'object',
    'bowl': 'object', 'banana': 'food', 'apple': 'food', 'sandwich': 'food',
    'orange': 'food', 'broccoli': 'food', 'carrot': 'food', 'hot dog': 'food',
    'pizza': 'food', 'donut': 'food', 'cake': 'food', 'chair': 'furniture',
    'couch': 'furniture', 'bed': 'furniture', 'dining table': 'furniture',
    'toilet': 'furniture', 'tv': 'electronics', 'laptop': 'electronics',
    'mouse': 'electronics', 'remote': 'electronics', 'keyboard': 'electronics',
    'cell phone': 'electronics', 'microwave': 'appliance', 'oven': 'appliance',
    'toaster': 'appliance', 'sink': 'appliance', 'refrigerator': 'appliance',
    'book': 'object', 'clock': 'object', 'vase': 'object', 'scissors': 'object',
    'teddy bear': 'object', 'hair drier': 'object', 'toothbrush': 'object'
}


class ObjectDetector:
    """Universal object detector using YOLO11 with enhanced scene analysis"""
    
    def __init__(
        self, 
        model_manager=None, 
        model_name: str = None,
        custom_model_path: str = None
    ):
        """
        Initialize object detector.
        
        Args:
            model_manager: ModelManager instance
            model_name: Specific model to use (yolo11n, yolo11s, yolo11m, yolo11l, yolo11x)
            custom_model_path: Path to a custom trained model (.pt file)
        """
        if model_manager is None:
            from app.services.ml.model_manager import ModelManager
            model_manager = ModelManager()
        self.model_manager = model_manager
        self.model_name = model_name or 'yolo11m'
        self.custom_model_path = custom_model_path
        self._model = None
        self._scene_analyzer = None
        self._custom_classes = None  # Custom class names for trained model
    
    @property
    def scene_analyzer(self):
        """Lazy load scene analyzer"""
        if self._scene_analyzer is None:
            from app.services.ml.scene_analyzer import SceneAnalyzer
            self._scene_analyzer = SceneAnalyzer()
        return self._scene_analyzer
    
    def _ensure_model(self):
        """Lazy load model"""
        if self._model is None:
            if self.custom_model_path:
                # Load custom trained model
                try:
                    from ultralytics import YOLO
                    self._model = YOLO(self.custom_model_path)
                    # Get custom class names
                    if hasattr(self._model, 'names'):
                        self._custom_classes = self._model.names
                    print(f"Loaded custom model: {self.custom_model_path}")
                except Exception as e:
                    print(f"Failed to load custom model, falling back: {e}")
                    self._model = self.model_manager.get_model(self.model_name)
            else:
                self._model = self.model_manager.get_model(self.model_name)
    
    def set_custom_model(self, model_path: str, class_names: List[str] = None):
        """
        Switch to a custom trained model.
        
        Args:
            model_path: Path to custom model weights
            class_names: Optional list of class names for the model
        """
        self.custom_model_path = model_path
        self._model = None  # Reset to reload
        if class_names:
            self._custom_classes = {i: name for i, name in enumerate(class_names)}
        self._ensure_model()
    
    def detect(
        self,
        image_data: bytes,
        min_confidence: float = None,
        sensitivity: str = 'medium',
        use_case: str = 'general',
        classes: Optional[List[int]] = None,
        include_scene_analysis: bool = True,
        iou_threshold: float = 0.45
    ) -> Dict:
        """
        Detect objects in an image with enhanced scene analysis.
        
        Args:
            image_data: Raw image bytes
            min_confidence: Minimum confidence threshold (overrides sensitivity)
            sensitivity: Detection sensitivity (low, medium, high)
            use_case: Use case for threshold selection (general, wildlife, security, etc.)
            classes: Optional list of class indices to detect
            include_scene_analysis: Whether to include scene analysis
            iou_threshold: IoU threshold for NMS (Non-Maximum Suppression)
        
        Returns:
            Detection results dictionary with bounding boxes and classifications
        """
        if not _IMAGING_AVAILABLE:
            raise ImportError("Required imaging libraries not available")
        
        self._ensure_model()
        
        # Determine confidence threshold
        if min_confidence is None:
            min_confidence = get_confidence_threshold(use_case, sensitivity)
        
        # Convert bytes to PIL Image
        image = Image.open(io.BytesIO(image_data))
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Analyze scene characteristics
        scene_analysis = {}
        if include_scene_analysis:
            try:
                scene_analysis = self.scene_analyzer.analyze_for_dict(image_data)
            except Exception as e:
                print(f"Scene analysis failed: {e}")
                scene_analysis = {'scene_type': 'unknown'}
        
        # Run YOLO inference with improved settings
        results = self._model(
            image,
            conf=min_confidence,
            iou=iou_threshold,
            classes=classes,
            verbose=False,
            imgsz=640,
            max_det=300,           # Max detections per image
            agnostic_nms=False,    # Class-agnostic NMS
        )
        
        # Process results
        detection_result = self._process_results(results, image.size, scene_analysis)
        
        # Enhance with scene analysis if no YOLO detections
        if detection_result['objects_count'] == 0 and scene_analysis:
            detection_result = self._enhance_with_scene_analysis(detection_result, scene_analysis)
        
        return detection_result
    
    def _process_results(self, results, image_size: tuple, scene_analysis: Dict = None) -> Dict:
        """Process YOLO results into our format"""
        width, height = image_size
        scene_analysis = scene_analysis or {}
        
        bounding_boxes = []
        animals = []
        objects = []
        people = []
        vehicles = []
        plants = []
        
        object_counts = {}
        categories_detected = set()
        
        for result in results:
            boxes = result.boxes
            
            for i, box in enumerate(boxes):
                xyxy = box.xyxyn[0].cpu().numpy()
                xmin, ymin, xmax, ymax = float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3])
                
                cls_id = int(box.cls[0])
                confidence = float(box.conf[0])
                label = COCO_CLASSES[cls_id] if cls_id < len(COCO_CLASSES) else f'class_{cls_id}'
                category = CATEGORY_MAP.get(label, 'other')
                
                categories_detected.add(category)
                object_counts[label] = object_counts.get(label, 0) + 1
                
                bounding_boxes.append({
                    'xmin': xmin, 'ymin': ymin, 'xmax': xmax, 'ymax': ymax,
                    'label': label, 'confidence': confidence, 'category': category
                })
                
                # Categorize detections
                if category == 'animal':
                    animals.append({
                        'species': label.title(), 'count': 1,
                        'behavior': 'detected in image', 'confidence': confidence
                    })
                elif category == 'person':
                    people.append({
                        'count': 1, 'activity': 'present in image', 'confidence': confidence
                    })
                elif category == 'vehicle':
                    vehicles.append({
                        'name': label.title(), 'category': 'vehicle',
                        'count': 1, 'confidence': confidence
                    })
                elif category == 'plant':
                    plants.append({
                        'type': label, 'count': 1, 'confidence': confidence
                    })
                else:
                    objects.append({
                        'name': label.title(), 'category': category,
                        'count': 1, 'confidence': confidence
                    })
        
        # Consolidate
        consolidated_animals = self._consolidate_detections(animals, 'species')
        consolidated_people = self._consolidate_people(people)
        consolidated_vehicles = self._consolidate_detections(vehicles, 'name')
        consolidated_objects = self._consolidate_detections(objects, 'name')
        
        tree_count = object_counts.get('potted plant', 0)
        
        # Generate scene summary
        scene_summary = self._generate_scene_summary(object_counts, categories_detected, scene_analysis)
        
        # Build primary_objects
        primary_objects = {
            'animals': consolidated_animals,
            'trees': {
                'total_count': tree_count,
                'types': [{'tree_type': 'potted plant', 'count': tree_count}] if tree_count > 0 else [],
                'density': 'sparse' if tree_count < 3 else 'moderate' if tree_count < 10 else 'dense'
            },
            'plants': plants,
            'objects': consolidated_objects,
            'people': consolidated_people,
            'vehicles': consolidated_vehicles
        }
        
        # Environment info
        scene_type = scene_analysis.get('scene_type', 'unknown')
        colors = scene_analysis.get('colors', {})
        
        environment = {
            'scene_type': scene_type,
            'detected_objects': list(object_counts.keys()),
            'object_counts': object_counts,
            'has_vegetation': colors.get('has_green', False) or colors.get('vegetation_percent', 0) > 15,
            'has_water': colors.get('water_likely', False) or colors.get('sky_percent', 0) > 20,
            'is_urban': scene_type in ['urban', 'urban_waterfront', 'mixed_landscape'],
            'is_natural': scene_type in ['forest', 'vegetation', 'coastal', 'waterfront_nature']
        }
        
        avg_confidence = sum(box['confidence'] for box in bounding_boxes) / len(bounding_boxes) if bounding_boxes else 0.5
        eco_assessment = self._generate_ecological_assessment(scene_type, colors, object_counts)
        
        return {
            'scene_summary': scene_summary,
            'primary_objects': primary_objects,
            'environment': environment,
            'notable_features': list(set(box['label'] for box in bounding_boxes)) if bounding_boxes else scene_analysis.get('notable_features', []),
            'ecological_assessment': eco_assessment,
            'confidence': avg_confidence,
            'bounding_boxes': bounding_boxes,
            'detected_categories': list(categories_detected),
            'objects_count': len(bounding_boxes),
            'scene_analysis': scene_analysis
        }
    
    def _enhance_with_scene_analysis(self, result: Dict, scene_analysis: Dict) -> Dict:
        """Enhance detection result when no YOLO objects found"""
        scene_type = scene_analysis.get('scene_type', 'unknown')
        colors = scene_analysis.get('colors', {})
        
        scene_features = []
        if colors.get('has_green') or colors.get('vegetation_percent', 0) > 15:
            scene_features.append('vegetation')
        if colors.get('water_likely') or colors.get('sky_percent', 0) > 20:
            scene_features.append('water or sky')
        if colors.get('is_urban_gray') or scene_type in ['urban', 'urban_waterfront']:
            scene_features.append('urban structures')
        
        if scene_features:
            result['scene_summary'] = f"Scene analysis detected: {', '.join(scene_features)}. Scene type: {scene_type.replace('_', ' ')}."
        else:
            result['scene_summary'] = f"Scene appears to be {scene_type.replace('_', ' ')}. No specific COCO objects detected."
        
        result['notable_features'] = scene_analysis.get('notable_features', ['outdoor scene'])
        result['confidence'] = 0.6 if scene_features else 0.3
        result['environment']['scene_type'] = scene_type
        
        return result
    
    def _generate_scene_summary(
        self, object_counts: Dict, categories: set, scene_analysis: Dict
    ) -> str:
        """Generate natural language scene summary"""
        parts = []
        scene_type = scene_analysis.get('scene_type', 'unknown')
        
        scene_context = {
            'urban': 'Urban scene with buildings and infrastructure',
            'urban_waterfront': 'Urban waterfront area',
            'forest': 'Natural forest or vegetated area',
            'vegetation': 'Scene with significant vegetation',
            'water': 'Water-dominated scene',
            'coastal': 'Coastal environment',
            'waterfront_nature': 'Natural waterfront area',
            'mixed_landscape': 'Mixed urban and natural landscape',
            'aerial_view': 'Aerial view',
            'outdoor_scene': 'Outdoor scene'
        }.get(scene_type, 'Scene')
        
        if object_counts:
            person_count = object_counts.get('person', 0)
            if person_count > 0:
                parts.append(f"{person_count} person(s)")
            
            for label, count in object_counts.items():
                if label != 'person':
                    category = CATEGORY_MAP.get(label)
                    if category in ['animal', 'vehicle']:
                        parts.append(f"{count} {label}(s)" if count > 1 else f"a {label}")
        
        if parts:
            return f"{scene_context}. Detected: {', '.join(parts[:5])}."
        else:
            return f"{scene_context}. No COCO objects detected."
    
    def _generate_ecological_assessment(
        self, scene_type: str, colors: Dict, object_counts: Dict
    ) -> str:
        """Generate ecological assessment"""
        assessments = []
        
        veg_percent = colors.get('vegetation_percent', 0)
        if veg_percent > 30:
            assessments.append(f"High vegetation coverage ({veg_percent:.0f}%)")
        elif veg_percent > 15:
            assessments.append(f"Moderate vegetation ({veg_percent:.0f}%)")
        
        if colors.get('water_likely'):
            assessments.append("Water body detected")
        
        if scene_type in ['urban', 'urban_waterfront', 'mixed_landscape']:
            assessments.append("Urban environment with potential human impact")
        
        animal_count = sum(1 for k in object_counts if CATEGORY_MAP.get(k) == 'animal')
        if animal_count > 0:
            assessments.append(f"{animal_count} animal(s) detected")
        
        return ". ".join(assessments) if assessments else "ML analysis complete."
    
    def _consolidate_detections(self, detections: List[Dict], key: str) -> List[Dict]:
        """Consolidate detections by key field"""
        consolidated = {}
        for det in detections:
            name = det.get(key, 'unknown')
            if name in consolidated:
                consolidated[name]['count'] += det.get('count', 1)
            else:
                consolidated[name] = det.copy()
        return list(consolidated.values())
    
    def _consolidate_people(self, people: List[Dict]) -> List[Dict]:
        """Consolidate people detections"""
        if not people:
            return []
        total_count = sum(p.get('count', 1) for p in people)
        avg_confidence = sum(p.get('confidence', 0) for p in people) / len(people)
        return [{'count': total_count, 'activity': 'detected in image', 'confidence': avg_confidence}]
