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
    """Detected scene types - comprehensive for all environments"""
    # Urban & Built
    URBAN = "urban"
    URBAN_WATERFRONT = "urban_waterfront"
    VILLAGE = "village"
    INDUSTRIAL = "industrial"
    STADIUM = "stadium"
    # Natural Landscapes
    FOREST = "forest"
    VEGETATION = "vegetation"
    MOUNTAIN = "mountain"
    DESERT = "desert"
    SNOW = "snow"
    AGRICULTURAL = "agricultural"
    # Water
    WATER = "water"
    COASTAL = "coastal"
    WATERFRONT_NATURE = "waterfront_nature"
    # Mixed / Other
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
    # New fields for expanded scene detection
    white_percent: float = 0.0       # Snow/ice/bright surfaces
    yellow_percent: float = 0.0      # Sand/desert/dry grass
    is_very_bright: bool = False     # Snow or overexposed
    is_very_dark: bool = False       # Night scene
    has_warm_tones: bool = False     # Sunset/desert/arid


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
                'white_percent': result.colors.white_percent,
                'yellow_percent': result.colors.yellow_percent,
                'is_very_bright': result.colors.is_very_bright,
                'is_very_dark': result.colors.is_very_dark,
                'has_warm_tones': result.colors.has_warm_tones,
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
            gray_percent=hsv_data['gray_percent'],
            # New fields
            white_percent=hsv_data.get('white_percent', 0),
            yellow_percent=hsv_data.get('yellow_percent', 0),
            is_very_bright=brightness > 200,
            is_very_dark=brightness < 50,
            has_warm_tones=(r > 150 and g > 100 and b < 120),
        )
    
    def _analyze_hsv(self, img_array: np.ndarray) -> Dict[str, float]:
        """Analyze HSV color distribution for comprehensive scene detection"""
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
            # New: white (snow, ice, bright surfaces) = very low saturation + very high value
            white_mask = (s < 25) & (v > 200)
            # New: yellow/sand (desert, dry grass, sand) = warm hue + moderate saturation
            yellow_mask = (h >= 20) & (h <= 45) & (s > 40) & (v > 100)
            
            return {
                'blue_percent': float(np.sum(blue_mask) / total_pixels * 100),
                'green_percent': float(np.sum(green_mask) / total_pixels * 100),
                'brown_percent': float(np.sum(brown_mask) / total_pixels * 100),
                'gray_percent': float(np.sum(gray_mask) / total_pixels * 100),
                'white_percent': float(np.sum(white_mask) / total_pixels * 100),
                'yellow_percent': float(np.sum(yellow_mask) / total_pixels * 100),
            }
        except Exception:
            return {
                'blue_percent': 0, 'green_percent': 0, 'brown_percent': 0,
                'gray_percent': 0, 'white_percent': 0, 'yellow_percent': 0
            }
    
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
        """
        Infer scene type from color and texture analysis.
        Expanded to cover: snow, desert, mountain, agricultural, village, 
        industrial, stadium, plus all existing types.
        """
        # 1. Snow/Ice: very bright, high white percentage, low saturation
        if colors.white_percent > 35 and colors.is_very_bright:
            return SceneType.SNOW
        if colors.white_percent > 25 and colors.gray_percent > 20 and not texture.has_structures:
            return SceneType.SNOW
        
        # 2. Desert/Arid: warm tones, high yellow/brown, low green, low blue
        if (colors.yellow_percent > 25 and colors.vegetation_percent < 10 
            and colors.sky_percent < 20):
            return SceneType.DESERT
        if (colors.brown_percent > 30 and colors.has_warm_tones 
            and colors.vegetation_percent < 8):
            return SceneType.DESERT
        
        # 3. Urban scene: gray tones with structured patterns
        if colors.is_urban_gray and texture.has_structures:
            if colors.water_likely or colors.sky_percent > 15:
                return SceneType.URBAN_WATERFRONT
            return SceneType.URBAN
        
        # 4. Industrial: very high structure density, gray, low vegetation
        if (texture.edge_density > 25 and colors.gray_percent > 35 
            and colors.vegetation_percent < 10):
            return SceneType.INDUSTRIAL
        
        # 5. Agricultural: moderate green with regular patterns, brown earth visible
        if (colors.vegetation_percent > 15 and colors.brown_percent > 15 
            and texture.edge_density > 8 and texture.edge_density < 20):
            return SceneType.AGRICULTURAL
        
        # 6. Natural landscape with water
        if colors.water_likely and colors.has_green:
            return SceneType.WATERFRONT_NATURE
        
        # 7. Forest/dense vegetation
        if colors.vegetation_percent > 35 and texture.has_structures:
            return SceneType.FOREST
        elif colors.vegetation_percent > 25:
            return SceneType.VEGETATION
        
        # 8. Mountain: blue sky + gray/brown rock + moderate edge density
        if (colors.sky_percent > 20 and colors.gray_percent > 15 
            and colors.vegetation_percent < 20 and not texture.is_smooth):
            return SceneType.MOUNTAIN
        
        # 9. Coastal: water + some land features
        if colors.sky_percent > 30:
            if colors.has_green or colors.brown_percent > 10:
                return SceneType.COASTAL
            return SceneType.WATER
        
        # 10. Village: moderate structures, earth tones, some vegetation
        if (texture.has_structures and colors.brown_percent > 15 
            and colors.vegetation_percent > 10 and not colors.is_urban_gray):
            return SceneType.VILLAGE
        
        # 11. Mixed urban-nature
        if texture.has_structures and (colors.has_green or colors.has_blue):
            return SceneType.MIXED_LANDSCAPE
        
        # 12. Aerial view: high sky, structured below
        if colors.sky_percent > 15 and texture.has_structures:
            return SceneType.AERIAL_VIEW
        
        # 13. Indoor: low saturation, no sky/vegetation
        if (colors.gray_percent > 40 and not colors.has_blue 
            and colors.vegetation_percent < 5):
            return SceneType.INDOOR
        
        # 14. Night scene
        if colors.is_very_dark:
            if texture.has_structures:
                return SceneType.URBAN  # Night city
            return SceneType.OUTDOOR_SCENE
        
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
        """Extract notable features from analysis with natural names"""
        features = []
        
        # Vegetation
        if colors.vegetation_percent > 40:
            features.append('dense trees and forest')
        elif colors.vegetation_percent > 20:
            features.append('trees and green vegetation')
        elif colors.vegetation_percent > 10:
            features.append('some vegetation')
        
        # Water
        if colors.water_likely:
            features.append('water (river, lake, or sea)')
        elif colors.sky_percent > 30:
            features.append('open sky')
        
        # Snow/Ice
        if colors.white_percent > 25:
            features.append('snow or ice')
        
        # Desert/Sand
        if colors.yellow_percent > 20 and colors.vegetation_percent < 10:
            features.append('sand or desert terrain')
        
        # Earth/Agriculture
        if colors.brown_percent > 25 and colors.vegetation_percent > 10:
            features.append('agricultural or farmland')
        
        # Built environment
        if scene_type in [SceneType.URBAN, SceneType.URBAN_WATERFRONT]:
            features.append('buildings and city infrastructure')
        elif scene_type == SceneType.VILLAGE:
            features.append('village houses and rural structures')
        elif scene_type == SceneType.INDUSTRIAL:
            features.append('factories and industrial buildings')
        elif scene_type in [SceneType.FOREST, SceneType.VEGETATION]:
            features.append('natural landscape')
        elif scene_type == SceneType.MOUNTAIN:
            features.append('mountains and hills')
        elif scene_type == SceneType.DESERT:
            features.append('desert landscape')
        elif scene_type == SceneType.SNOW:
            features.append('snowy landscape')
        elif scene_type == SceneType.AGRICULTURAL:
            features.append('agricultural fields and farmland')
        
        if texture.has_structures and scene_type not in [SceneType.URBAN, SceneType.VILLAGE, SceneType.INDUSTRIAL]:
            features.append('structures or buildings')
        
        # Lighting
        if colors.is_very_bright:
            features.append('bright daylight')
        elif colors.is_very_dark:
            features.append('low light or night')
        
        return features if features else ['outdoor scene']
    
    def _generate_description(
        self, 
        scene_type: SceneType, 
        colors: ColorAnalysis,
        features: List[str]
    ) -> str:
        """Generate a natural language description of the scene"""
        scene_names = {
            SceneType.URBAN: 'An urban area with buildings, roads, and city infrastructure',
            SceneType.URBAN_WATERFRONT: 'An urban waterfront area with buildings near water',
            SceneType.VILLAGE: 'A village or rural settlement with houses and natural surroundings',
            SceneType.INDUSTRIAL: 'An industrial area with factories, warehouses, or processing plants',
            SceneType.STADIUM: 'A sports stadium, arena, or playing field',
            SceneType.FOREST: 'A forest area with dense trees and natural vegetation',
            SceneType.VEGETATION: 'A green landscape with trees, plants, and vegetation',
            SceneType.MOUNTAIN: 'A mountainous landscape with hills, peaks, and rocky terrain',
            SceneType.DESERT: 'A desert or arid landscape with sand, rocks, and sparse vegetation',
            SceneType.SNOW: 'A snowy landscape covered in snow and ice',
            SceneType.AGRICULTURAL: 'Agricultural farmland with crop fields and farming activity',
            SceneType.WATER: 'A scene dominated by water (river, lake, or sea)',
            SceneType.COASTAL: 'A coastal area near the sea with shoreline and water',
            SceneType.WATERFRONT_NATURE: 'A natural waterfront area with vegetation near water',
            SceneType.MIXED_LANDSCAPE: 'A mixed landscape with both urban and natural elements',
            SceneType.AERIAL_VIEW: 'An aerial or elevated view of the area',
            SceneType.OUTDOOR_SCENE: 'An outdoor scene',
            SceneType.INDOOR: 'An indoor environment',
            SceneType.UNKNOWN: 'Scene analyzed',
        }
        
        base = scene_names.get(scene_type, 'A scene')
        
        if features:
            return f"{base}. Visible features: {', '.join(features)}."
        return f"{base}."
