"""
Scene Analyzer - Analyzes image characteristics for scene understanding
Provides color, texture, and scene type analysis without YOLO
"""
import io
from typing import Dict, List, Tuple
from dataclasses import dataclass
from enum import Enum

try:
    import numpy as np
    from PIL import Image
    _IMAGING_AVAILABLE = True
except ImportError:
    _IMAGING_AVAILABLE = False


class SceneType(Enum):
    """Detected scene types"""
    URBAN = "urban"
    URBAN_WATERFRONT = "urban_waterfront"
    FOREST = "forest"
    VEGETATION = "vegetation"
    WATER = "water"
    COASTAL = "coastal"
    WATERFRONT_NATURE = "waterfront_nature"
    MIXED_LANDSCAPE = "mixed_landscape"
    AERIAL_VIEW = "aerial_view"
    OUTDOOR_SCENE = "outdoor_scene"
    INDOOR = "indoor"
    UNKNOWN = "unknown"


@dataclass
class ColorAnalysis:
    """Color analysis results"""
    mean_rgb: Tuple[float, float, float]
    brightness: float
    color_variance: float
    has_blue: bool
    has_green: bool
    has_earth_tones: bool
    is_urban_gray: bool
    sky_percent: float
    vegetation_percent: float
    water_likely: bool
    brown_percent: float
    gray_percent: float


@dataclass
class TextureAnalysis:
    """Texture analysis results"""
    edge_density: float
    local_variance: float
    is_complex: bool
    has_structures: bool
    is_smooth: bool


@dataclass
class SceneAnalysisResult:
    """Complete scene analysis result"""
    scene_type: SceneType
    colors: ColorAnalysis
    texture: TextureAnalysis
    image_size: Tuple[int, int]
    aspect_ratio: float
    notable_features: List[str]
    description: str


class SceneAnalyzer:
    """
    Analyzes image characteristics for scene understanding.
    Used by the Decision Engine and for enhanced ML analysis.
    """
    
    def __init__(self):
        if not _IMAGING_AVAILABLE:
            raise ImportError("Required imaging libraries not available (numpy, PIL)")
    
    def analyze(self, image_data: bytes) -> SceneAnalysisResult:
        """
        Perform complete scene analysis on an image.
        
        Args:
            image_data: Raw image bytes
            
        Returns:
            SceneAnalysisResult with comprehensive analysis
        """
        # Load image
        image = Image.open(io.BytesIO(image_data))
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        width, height = image.size
        aspect_ratio = width / height if height > 0 else 1
        
        # Create thumbnail for faster processing
        thumb = image.copy()
        thumb.thumbnail((256, 256))
        thumb_array = np.array(thumb)
        
        # Perform analyses
        colors = self._analyze_colors(thumb_array)
        texture = self._analyze_texture(thumb_array)
        scene_type = self._infer_scene_type(colors, texture)
        
        # Extract notable features
        features = self._extract_features(colors, texture, scene_type)
        
        # Generate description
        description = self._generate_description(scene_type, colors, features)
        
        return SceneAnalysisResult(
            scene_type=scene_type,
            colors=colors,
            texture=texture,
            image_size=(width, height),
            aspect_ratio=aspect_ratio,
            notable_features=features,
            description=description
        )
    
    def analyze_for_dict(self, image_data: bytes) -> Dict:
        """
        Analyze and return as dictionary (for compatibility).
        
        Args:
            image_data: Raw image bytes
            
        Returns:
            Dictionary with analysis results
        """
        result = self.analyze(image_data)
        return {
            'scene_type': result.scene_type.value,
            'colors': {
                'mean_rgb': list(result.colors.mean_rgb),
                'brightness': result.colors.brightness,
                'color_variance': result.colors.color_variance,
                'has_blue': result.colors.has_blue,
                'has_green': result.colors.has_green,
                'has_earth_tones': result.colors.has_earth_tones,
                'is_urban_gray': result.colors.is_urban_gray,
                'sky_percent': result.colors.sky_percent,
                'vegetation_percent': result.colors.vegetation_percent,
                'water_likely': result.colors.water_likely,
            },
            'texture': {
                'edge_density': result.texture.edge_density,
                'local_variance': result.texture.local_variance,
                'is_complex': result.texture.is_complex,
                'has_structures': result.texture.has_structures,
                'is_smooth': result.texture.is_smooth,
            },
            'image_size': result.image_size,
            'aspect_ratio': result.aspect_ratio,
            'notable_features': result.notable_features,
            'description': result.description,
        }
    
    def _analyze_colors(self, img_array: np.ndarray) -> ColorAnalysis:
        """Analyze color distribution in image"""
        # Calculate mean colors
        mean_rgb = tuple(np.mean(img_array, axis=(0, 1)).tolist())
        r, g, b = mean_rgb
        
        # Brightness
        brightness = float(np.mean(mean_rgb))
        
        # Color variance
        color_std = np.std(img_array, axis=(0, 1))
        color_variance = float(np.mean(color_std))
        
        # Color characteristics
        blue_dominant = (b > r + 20) and (b > g + 10)
        green_dominant = (g > r + 10) and (g > b + 10)
        earth_tones = (r > g) and (r > b) and (g > b)
        is_grayish = (abs(r - g) < 20) and (abs(g - b) < 20) and (abs(r - b) < 20)
        
        # HSV analysis for percentages
        hsv_data = self._analyze_hsv(img_array)
        
        return ColorAnalysis(
            mean_rgb=mean_rgb,
            brightness=brightness,
            color_variance=color_variance,
            has_blue=blue_dominant or hsv_data['blue_percent'] > 15,
            has_green=green_dominant or hsv_data['green_percent'] > 15,
            has_earth_tones=earth_tones,
            is_urban_gray=is_grayish and brightness > 80,
            sky_percent=hsv_data['blue_percent'],
            vegetation_percent=hsv_data['green_percent'],
            water_likely=hsv_data['blue_percent'] > 20 and brightness > 100,
            brown_percent=hsv_data['brown_percent'],
            gray_percent=hsv_data['gray_percent']
        )
    
    def _analyze_hsv(self, img_array: np.ndarray) -> Dict[str, float]:
        """Analyze HSV color distribution"""
        try:
            img_pil = Image.fromarray(img_array)
            hsv_img = img_pil.convert('HSV')
            hsv_array = np.array(hsv_img)
            
            h, s, v = hsv_array[:, :, 0], hsv_array[:, :, 1], hsv_array[:, :, 2]
            total_pixels = h.size
            
            # Color ranges
            blue_mask = (h >= 140) & (h <= 180) & (s > 30)
            green_mask = (h >= 60) & (h <= 140) & (s > 30)
            brown_mask = (h >= 15) & (h <= 50) & (s > 20) & (s < 150)
            gray_mask = (s < 30) & (v > 50)
            
            return {
                'blue_percent': float(np.sum(blue_mask) / total_pixels * 100),
                'green_percent': float(np.sum(green_mask) / total_pixels * 100),
                'brown_percent': float(np.sum(brown_mask) / total_pixels * 100),
                'gray_percent': float(np.sum(gray_mask) / total_pixels * 100)
            }
        except Exception:
            return {'blue_percent': 0, 'green_percent': 0, 'brown_percent': 0, 'gray_percent': 0}
    
    def _analyze_texture(self, img_array: np.ndarray) -> TextureAnalysis:
        """Analyze texture complexity and patterns"""
        # Convert to grayscale
        if len(img_array.shape) == 3:
            gray = np.mean(img_array, axis=2).astype(np.uint8)
        else:
            gray = img_array
        
        # Calculate gradients
        gx = np.diff(gray.astype(float), axis=1)
        gy = np.diff(gray.astype(float), axis=0)
        
        # Pad to same size
        gx = np.pad(gx, ((0, 0), (0, 1)), mode='edge')
        gy = np.pad(gy, ((0, 1), (0, 0)), mode='edge')
        
        gradient_magnitude = np.sqrt(gx**2 + gy**2)
        edge_density = float(np.mean(gradient_magnitude))
        local_variance = float(np.std(gray))
        
        return TextureAnalysis(
            edge_density=edge_density,
            local_variance=local_variance,
            is_complex=edge_density > 15 or local_variance > 40,
            has_structures=edge_density > 20,
            is_smooth=edge_density < 10
        )
    
    def _infer_scene_type(self, colors: ColorAnalysis, texture: TextureAnalysis) -> SceneType:
        """Infer scene type from color and texture analysis"""
        # Urban scene
        if colors.is_urban_gray and texture.has_structures:
            if colors.water_likely or colors.sky_percent > 15:
                return SceneType.URBAN_WATERFRONT
            return SceneType.URBAN
        
        # Natural landscape with water
        if colors.water_likely and colors.has_green:
            return SceneType.WATERFRONT_NATURE
        
        # Forest/vegetation
        if colors.vegetation_percent > 30 and texture.has_structures:
            return SceneType.FOREST
        elif colors.vegetation_percent > 20:
            return SceneType.VEGETATION
        
        # Waterscape
        if colors.sky_percent > 30:
            if colors.has_green:
                return SceneType.COASTAL
            return SceneType.WATER
        
        # Mixed urban-nature
        if texture.has_structures and (colors.has_green or colors.has_blue):
            return SceneType.MIXED_LANDSCAPE
        
        # Aerial view
        if colors.sky_percent > 15 and texture.has_structures:
            return SceneType.AERIAL_VIEW
        
        # Indoor (low saturation, artificial lighting patterns)
        if colors.gray_percent > 40 and not colors.has_blue:
            return SceneType.INDOOR
        
        # Default
        if texture.has_structures:
            return SceneType.OUTDOOR_SCENE
        
        return SceneType.UNKNOWN
    
    def _extract_features(
        self, 
        colors: ColorAnalysis, 
        texture: TextureAnalysis,
        scene_type: SceneType
    ) -> List[str]:
        """Extract notable features from analysis"""
        features = []
        
        if colors.vegetation_percent > 20:
            features.append('vegetation')
        if colors.sky_percent > 25:
            features.append('sky or water')
        if colors.water_likely:
            features.append('water body')
        if scene_type in [SceneType.URBAN, SceneType.URBAN_WATERFRONT]:
            features.append('urban environment')
        if scene_type in [SceneType.FOREST, SceneType.VEGETATION]:
            features.append('natural landscape')
        if texture.has_structures:
            features.append('structures or buildings')
        if colors.brightness > 200:
            features.append('bright/daylight scene')
        elif colors.brightness < 80:
            features.append('low light or night scene')
        
        return features if features else ['outdoor scene']
    
    def _generate_description(
        self, 
        scene_type: SceneType, 
        colors: ColorAnalysis,
        features: List[str]
    ) -> str:
        """Generate a natural language description of the scene"""
        scene_names = {
            SceneType.URBAN: 'Urban scene with buildings and infrastructure',
            SceneType.URBAN_WATERFRONT: 'Urban waterfront area with water and city elements',
            SceneType.FOREST: 'Natural forest or heavily vegetated area',
            SceneType.VEGETATION: 'Scene with significant vegetation',
            SceneType.WATER: 'Water-dominated scene',
            SceneType.COASTAL: 'Coastal or waterside environment',
            SceneType.WATERFRONT_NATURE: 'Natural waterfront area with vegetation',
            SceneType.MIXED_LANDSCAPE: 'Mixed urban and natural landscape',
            SceneType.AERIAL_VIEW: 'Aerial or elevated view of the area',
            SceneType.OUTDOOR_SCENE: 'Outdoor scene',
            SceneType.INDOOR: 'Indoor environment',
            SceneType.UNKNOWN: 'Scene type undetermined'
        }
        
        base = scene_names.get(scene_type, 'Scene')
        
        if features:
            return f"{base}. Notable features: {', '.join(features)}."
        return f"{base}."
