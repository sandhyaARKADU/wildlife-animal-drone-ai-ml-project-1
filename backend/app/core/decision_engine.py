"""
Decision Engine - Intelligently selects the best analysis method based on image characteristics

Analyzes image properties to determine whether to use:
- ML only (fast, good for simple scenes)
- LLM only (detailed descriptions, good for complex wildlife/nature)
- Hybrid (combines ML detection with LLM descriptions)
"""
import io
from enum import Enum
from dataclasses import dataclass
from typing import Optional, Tuple

try:
    import numpy as np
    from PIL import Image
    import cv2
    _IMAGING_AVAILABLE = True
except ImportError:
    _IMAGING_AVAILABLE = False

from app.core.exceptions import DecisionEngineError, ImageProcessingError


class AnalysisMethod(Enum):
    """Available analysis methods"""
    ML_ONLY = "ml"
    LLM_ONLY = "llm"
    HYBRID = "hybrid"


class SceneType(Enum):
    """Detected scene types"""
    NATURE = "nature"
    WILDLIFE = "wildlife"
    FOREST = "forest"
    URBAN = "urban"
    INDOOR = "indoor"
    INDUSTRIAL = "industrial"
    AERIAL = "aerial"
    UNDERWATER = "underwater"
    UNKNOWN = "unknown"


@dataclass
class ImageAnalysisInfo:
    """Information about image characteristics for decision making"""
    size: int  # File size in bytes
    width: int
    height: int
    complexity: float  # 0-1 score based on edge density
    color_variance: float  # Color diversity score
    edge_density: float  # Edge density for complexity
    brightness: float  # Average brightness 0-255
    contrast: float  # Contrast level
    scene_type: SceneType
    estimated_objects: int  # Preliminary object count from ML
    is_grayscale: bool
    has_text_indicators: bool  # High contrast regions that might be text


class DecisionEngine:
    """
    Intelligent decision engine that analyzes image characteristics
    to select the optimal analysis method.
    """
    
    # Thresholds for decision making
    SMALL_IMAGE_SIZE = 500_000  # 500KB
    LOW_COMPLEXITY_THRESHOLD = 0.3
    HIGH_COMPLEXITY_THRESHOLD = 0.7
    MANY_OBJECTS_THRESHOLD = 10
    
    def __init__(self):
        if not _IMAGING_AVAILABLE:
            raise DecisionEngineError(
                "Required imaging libraries not available",
                {"required": ["numpy", "PIL", "cv2"]}
            )
        self._quick_detector = None
    
    @property
    def quick_detector(self):
        """Lazy load a quick ML detector for preliminary object counting"""
        if self._quick_detector is None:
            try:
                from app.services.ml.detector import ObjectDetector
                self._quick_detector = ObjectDetector(model_name='yolo11n')  # Use fastest model
            except Exception:
                self._quick_detector = None
        return self._quick_detector
    
    def analyze_image_characteristics(self, image_data: bytes) -> ImageAnalysisInfo:
        """
        Analyze image to extract characteristics for decision making.
        
        Args:
            image_data: Raw image bytes
            
        Returns:
            ImageAnalysisInfo with all analyzed characteristics
        """
        try:
            # Load image
            image = Image.open(io.BytesIO(image_data))
            width, height = image.size
            
            # Convert to numpy array for analysis
            if image.mode != 'RGB':
                image = image.convert('RGB')
            img_array = np.array(image)
            
            # Calculate complexity metrics
            complexity, edge_density = self._calculate_complexity(img_array)
            color_variance = self._calculate_color_variance(img_array)
            brightness, contrast = self._calculate_brightness_contrast(img_array)
            is_grayscale = self._check_grayscale(img_array)
            has_text = self._detect_text_indicators(img_array)
            
            # Infer scene type from color and texture
            scene_type = self._infer_scene_type(img_array, color_variance, edge_density)
            
            # Quick object detection for count estimate
            estimated_objects = self._quick_object_count(image_data)
            
            return ImageAnalysisInfo(
                size=len(image_data),
                width=width,
                height=height,
                complexity=complexity,
                color_variance=color_variance,
                edge_density=edge_density,
                brightness=brightness,
                contrast=contrast,
                scene_type=scene_type,
                estimated_objects=estimated_objects,
                is_grayscale=is_grayscale,
                has_text_indicators=has_text
            )
            
        except Exception as e:
            raise ImageProcessingError(f"Failed to analyze image: {str(e)}")
    
    def decide_analysis_method(
        self, 
        image_info: ImageAnalysisInfo,
        prefer_speed: bool = False,
        prefer_detail: bool = False
    ) -> AnalysisMethod:
        """
        Decide the best analysis method based on image characteristics.
        
        Args:
            image_info: Analyzed image characteristics
            prefer_speed: If True, bias towards faster ML-only analysis
            prefer_detail: If True, bias towards detailed LLM analysis
            
        Returns:
            AnalysisMethod enum value
        """
        # Override preferences
        if prefer_speed:
            return AnalysisMethod.ML_ONLY
        if prefer_detail:
            return AnalysisMethod.LLM_ONLY
        
        # Decision logic based on image characteristics
        # NOTE: Prefer LLM/Hybrid for comprehensive scene understanding
        
        # 1. Images with text -> LLM for OCR capabilities
        if image_info.has_text_indicators:
            return AnalysisMethod.LLM_ONLY
        
        # 2. Complex scenes (high complexity OR many objects) -> Hybrid
        if (image_info.complexity > self.HIGH_COMPLEXITY_THRESHOLD or 
            image_info.estimated_objects > self.MANY_OBJECTS_THRESHOLD):
            return AnalysisMethod.HYBRID
        
        # 3. Medium complexity scenes -> LLM for better scene understanding
        if image_info.complexity > self.LOW_COMPLEXITY_THRESHOLD:
            return AnalysisMethod.LLM_ONLY
        
        # 4. Wildlife/nature/forest scenes -> LLM for better species identification
        if image_info.scene_type in [SceneType.NATURE, SceneType.WILDLIFE, SceneType.FOREST]:
            return AnalysisMethod.LLM_ONLY
        
        # 5. Urban scenes with moderate complexity -> LLM for building/landmark recognition
        if image_info.scene_type == SceneType.URBAN:
            return AnalysisMethod.LLM_ONLY
        
        # 6. Aerial/underwater -> Hybrid for specialized analysis
        if image_info.scene_type in [SceneType.AERIAL, SceneType.UNDERWATER]:
            return AnalysisMethod.HYBRID
        
        # 7. Low contrast or grayscale -> LLM handles better
        if image_info.is_grayscale or image_info.contrast < 30:
            return AnalysisMethod.LLM_ONLY
        
        # 8. Indoor scenes -> LLM for object identification
        if image_info.scene_type == SceneType.INDOOR:
            return AnalysisMethod.LLM_ONLY
        
        # 9. ONLY use ML for very simple, small images
        if (image_info.size < self.SMALL_IMAGE_SIZE and 
            image_info.complexity < self.LOW_COMPLEXITY_THRESHOLD and
            image_info.estimated_objects <= 3):
            return AnalysisMethod.ML_ONLY
        
        # Default: LLM for best scene understanding
        return AnalysisMethod.LLM_ONLY
    
    def decide(
        self, 
        image_data: bytes,
        prefer_speed: bool = False,
        prefer_detail: bool = False
    ) -> Tuple[AnalysisMethod, ImageAnalysisInfo]:
        """
        Full decision pipeline: analyze image and decide method.
        
        Args:
            image_data: Raw image bytes
            prefer_speed: Bias towards faster analysis
            prefer_detail: Bias towards detailed analysis
            
        Returns:
            Tuple of (AnalysisMethod, ImageAnalysisInfo)
        """
        image_info = self.analyze_image_characteristics(image_data)
        method = self.decide_analysis_method(image_info, prefer_speed, prefer_detail)
        return method, image_info
    
    def _calculate_complexity(self, img_array: np.ndarray) -> Tuple[float, float]:
        """Calculate image complexity using edge detection"""
        # Convert to grayscale
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        
        # Apply Canny edge detection
        edges = cv2.Canny(gray, 50, 150)
        
        # Calculate edge density
        edge_density = np.sum(edges > 0) / edges.size
        
        # Normalize to 0-1 complexity score
        complexity = min(edge_density * 10, 1.0)  # Scale up, cap at 1.0
        
        return complexity, edge_density
    
    def _calculate_color_variance(self, img_array: np.ndarray) -> float:
        """Calculate color variance/diversity"""
        # Calculate variance across color channels
        r_var = np.var(img_array[:, :, 0])
        g_var = np.var(img_array[:, :, 1])
        b_var = np.var(img_array[:, :, 2])
        
        # Normalize to 0-1 scale
        avg_variance = (r_var + g_var + b_var) / 3
        normalized = min(avg_variance / 10000, 1.0)
        
        return normalized
    
    def _calculate_brightness_contrast(self, img_array: np.ndarray) -> Tuple[float, float]:
        """Calculate average brightness and contrast"""
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        
        brightness = np.mean(gray)
        contrast = np.std(gray)
        
        return brightness, contrast
    
    def _check_grayscale(self, img_array: np.ndarray) -> bool:
        """Check if image is effectively grayscale"""
        # Check if R, G, B channels are nearly identical
        r, g, b = img_array[:, :, 0], img_array[:, :, 1], img_array[:, :, 2]
        
        rg_diff = np.mean(np.abs(r.astype(float) - g.astype(float)))
        rb_diff = np.mean(np.abs(r.astype(float) - b.astype(float)))
        
        # If average difference is very small, it's grayscale
        return rg_diff < 5 and rb_diff < 5
    
    def _detect_text_indicators(self, img_array: np.ndarray) -> bool:
        """Detect if image likely contains text (high contrast edges)"""
        gray = cv2.cvtColor(img_array, cv2.COLOR_RGB2GRAY)
        
        # Apply adaptive thresholding
        thresh = cv2.adaptiveThreshold(
            gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, 
            cv2.THRESH_BINARY, 11, 2
        )
        
        # Count high-contrast pixels
        high_contrast_ratio = np.sum(thresh == 255) / thresh.size
        
        # Text typically has 10-40% high contrast ratio
        return 0.1 < high_contrast_ratio < 0.4
    
    def _infer_scene_type(
        self, 
        img_array: np.ndarray, 
        color_variance: float,
        edge_density: float
    ) -> SceneType:
        """Infer scene type from color and texture analysis"""
        # Convert to HSV for color analysis
        hsv = cv2.cvtColor(img_array, cv2.COLOR_RGB2HSV)
        
        # Calculate color histograms
        h_hist = cv2.calcHist([hsv], [0], None, [180], [0, 180])
        s_hist = cv2.calcHist([hsv], [1], None, [256], [0, 256])
        v_hist = cv2.calcHist([hsv], [2], None, [256], [0, 256])
        
        # Normalize histograms
        h_hist = h_hist.flatten() / h_hist.sum()
        s_hist = s_hist.flatten() / s_hist.sum()
        v_hist = v_hist.flatten() / v_hist.sum()
        
        # Green dominance (nature/forest)
        green_range = h_hist[35:85].sum()  # Green hue range
        
        # Blue dominance (sky/water)
        blue_range = h_hist[90:130].sum()
        
        # Gray/low saturation 
        low_saturation = s_hist[:50].sum()
        
        # Average saturation and value (brightness)
        avg_saturation = np.mean(hsv[:, :, 1])
        avg_value = np.mean(hsv[:, :, 2])
        
        # Check for high brightness variation (skyline with lights)
        value_variance = np.var(hsv[:, :, 2])
        has_high_value_variance = value_variance > 2000
        
        # Check for presence of both dark and bright regions (city at night/dusk)
        dark_pixels = v_hist[:80].sum()  # Dark regions
        bright_pixels = v_hist[180:].sum()  # Bright regions
        has_contrast_regions = dark_pixels > 0.2 and bright_pixels > 0.1
        
        # Decision rules - improved for urban detection
        
        # Nature/Forest: High green, good saturation
        if green_range > 0.3 and avg_saturation > 80:
            if edge_density < 0.05:
                return SceneType.FOREST
            return SceneType.NATURE
        
        # Aerial: High blue (sky), low edge density
        if blue_range > 0.4 and edge_density < 0.03:
            return SceneType.AERIAL
        
        # Urban: Detect by edge density, structure, or night cityscape characteristics
        # - High edge density suggests buildings/structures
        # - High contrast with dark/bright regions suggests city lights
        # - High value variance suggests mixed lighting (buildings with lights)
        if edge_density > 0.05:
            return SceneType.URBAN
        
        if has_high_value_variance and has_contrast_regions:
            return SceneType.URBAN
        
        # Industrial: Very high edge density with low color variance
        if edge_density > 0.12 and color_variance < 0.3:
            return SceneType.INDUSTRIAL
        
        # Blue dominance with some edges -> could be waterfront
        if blue_range > 0.2 and edge_density > 0.03:
            return SceneType.URBAN  # Likely urban waterfront
        
        # Indoor: Low saturation AND low edge density AND uniform lighting
        if low_saturation > 0.6 and edge_density < 0.04 and not has_high_value_variance:
            return SceneType.INDOOR
        
        # Underwater: High blue, very low edge density
        if blue_range > 0.5 and edge_density < 0.02:
            return SceneType.UNDERWATER
        
        # Default to UNKNOWN - will trigger LLM analysis
        return SceneType.UNKNOWN
    
    def _quick_object_count(self, image_data: bytes) -> int:
        """Quick object count using fast ML model"""
        if self.quick_detector is None:
            return 0
        
        try:
            result = self.quick_detector.detect(image_data, min_confidence=0.3)
            return result.get('objects_count', 0)
        except Exception:
            return 0
