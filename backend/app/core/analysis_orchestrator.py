"""
Analysis Orchestrator - Unified analysis pipeline

Coordinates between the Decision Engine, ML services, and LLM services
to provide a seamless analysis experience.
"""
import uuid
from datetime import datetime
from typing import Optional, Dict, Any
from dataclasses import dataclass

from app.core.decision_engine import DecisionEngine, AnalysisMethod, ImageAnalysisInfo
from app.core.exceptions import AnalysisError, ServiceUnavailableError


@dataclass
class AnalysisOptions:
    """Options for analysis"""
    min_confidence: float = 0.2
    sensitivity: str = 'medium'  # low, medium, high
    extract_gps: bool = True
    detect_all_objects: bool = True
    include_text: bool = True
    detailed_analysis: bool = True
    prefer_speed: bool = False
    prefer_detail: bool = False


@dataclass
class AnalysisResult:
    """Unified analysis result"""
    id: str
    scene_brief: str
    scene_classification: str
    scene_summary: str
    high_confidence_counts: Dict
    primary_objects: Dict
    environment: Dict
    notable_features: list
    ecological_assessment: str
    confidence: float
    bounding_boxes: list
    detected_categories: list
    objects_count: int
    analysis_method: AnalysisMethod
    image_info: Optional[ImageAnalysisInfo]
    analysis_metadata: Dict
    timestamp: datetime
    
    # Legacy compatibility properties
    @property
    def species(self) -> str:
        """Get primary species for backward compatibility"""
        animals = self.primary_objects.get('animals', [])
        if animals and len(animals) > 0:
            result = animals[0].get('species', 'Various')
        elif self.primary_objects.get('trees', {}).get('total_count', 0) > 0:
            tree_types = self.primary_objects.get('trees', {}).get('types', [])
            result = tree_types[0].get('tree_type', 'Trees') if tree_types else 'Trees'
        else:
            other_objects = self.primary_objects.get('objects', [])
            result = other_objects[0].get('name', 'Objects') if other_objects else 'None'
        
        return result[:100] if len(result) > 100 else result
    
    @property
    def count(self) -> int:
        """Get primary object count for backward compatibility"""
        animals = self.primary_objects.get('animals', [])
        if animals:
            return animals[0].get('count', 0)
        trees = self.primary_objects.get('trees', {})
        if trees.get('total_count', 0) > 0:
            return trees.get('total_count', 0)
        return self.objects_count or 0
    
    @property
    def behavior(self) -> str:
        """Get behavior for backward compatibility"""
        animals = self.primary_objects.get('animals', [])
        return animals[0].get('behavior', '') if animals else ''
    
    @property
    def description(self) -> str:
        """Get description for backward compatibility"""
        return self.scene_summary
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API response"""
        return {
            'id': self.id,
            'scene_brief': self.scene_brief,
            'scene_classification': self.scene_classification,
            'scene_summary': self.scene_summary,
            'high_confidence_counts': self.high_confidence_counts,
            'primary_objects': self.primary_objects,
            'environment': self.environment,
            'notable_features': self.notable_features,
            'ecological_assessment': self.ecological_assessment,
            'confidence': self.confidence,
            'bounding_boxes': self.bounding_boxes,
            'detected_categories': self.detected_categories,
            'objects_count': self.objects_count,
            'analysis_method': self.analysis_method.value,
            'image_complexity': self.image_info.complexity if self.image_info else None,
            'analysis_metadata': self.analysis_metadata,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            # Legacy fields
            'species': self.species,
            'count': self.count,
            'behavior': self.behavior,
            'description': self.description,
        }


class AnalysisOrchestrator:
    """
    Orchestrates the analysis pipeline by coordinating between
    the Decision Engine, ML services, and LLM services.
    """
    
    def __init__(self):
        self._decision_engine = None
        self._ml_service = None
        self._llm_service = None
    
    @property
    def decision_engine(self) -> DecisionEngine:
        """Lazy load decision engine"""
        if self._decision_engine is None:
            self._decision_engine = DecisionEngine()
        return self._decision_engine
    
    @property
    def ml_service(self):
        """Lazy load ML service"""
        if self._ml_service is None:
            from app.services.ml.detector import ObjectDetector
            self._ml_service = ObjectDetector(model_name='yolo11m')
        return self._ml_service
    
    @property
    def llm_service(self):
        """Lazy load LLM service"""
        if self._llm_service is None:
            from app.services.llm.gemini_service import GeminiVisionService
            self._llm_service = GeminiVisionService()
        return self._llm_service
    
    def analyze(
        self, 
        image_data: bytes, 
        options: AnalysisOptions = None
    ) -> AnalysisResult:
        """
        Analyze an image using the optimal analysis method.
        
        The method is automatically selected based on image characteristics
        unless overridden by options.
        
        Args:
            image_data: Raw image bytes
            options: Analysis options
            
        Returns:
            AnalysisResult with comprehensive detection results
        """
        options = options or AnalysisOptions()
        
        # Step 1: Decision engine analyzes image and decides method
        method, image_info = self.decision_engine.decide(
            image_data,
            prefer_speed=options.prefer_speed,
            prefer_detail=options.prefer_detail
        )
        
        # Step 2: Execute analysis based on decided method
        if method == AnalysisMethod.ML_ONLY:
            result = self._analyze_ml(image_data, options)
        elif method == AnalysisMethod.LLM_ONLY:
            result = self._analyze_llm(image_data, options)
        else:  # HYBRID
            result = self._analyze_hybrid(image_data, options)
        
        # Attach metadata
        result.analysis_method = method
        result.image_info = image_info
        result.analysis_metadata['decision_factors'] = {
            'image_size': image_info.size,
            'complexity': image_info.complexity,
            'scene_type': image_info.scene_type.value,
            'estimated_objects': image_info.estimated_objects,
        }
        
        return result
    
    def analyze_with_method(
        self,
        image_data: bytes,
        method: AnalysisMethod,
        options: AnalysisOptions = None
    ) -> AnalysisResult:
        """
        Analyze using a specific method (bypass decision engine).
        
        Useful for testing or when the caller knows the best method.
        """
        options = options or AnalysisOptions()
        
        if method == AnalysisMethod.ML_ONLY:
            result = self._analyze_ml(image_data, options)
        elif method == AnalysisMethod.LLM_ONLY:
            result = self._analyze_llm(image_data, options)
        else:
            result = self._analyze_hybrid(image_data, options)
        
        result.analysis_method = method
        return result
    
    def _analyze_ml(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """Perform ML-only analysis"""
        try:
            ml_result = self.ml_service.detect(
                image_data,
                min_confidence=options.min_confidence
            )
            
            # Generate scene brief from ML results
            scene_brief = ml_result.get('scene_brief', '')
            if not scene_brief:
                objects_count = ml_result.get('objects_count', 0)
                categories = ml_result.get('detected_categories', [])
                scene_brief = f"ML analysis detected {objects_count} objects"
                if categories:
                    scene_brief += f" including {', '.join(categories[:3])}"
                scene_brief += "."
            
            return AnalysisResult(
                id=str(uuid.uuid4()),
                scene_brief=scene_brief,
                scene_classification=ml_result.get('scene_classification', 'mixed_other'),
                scene_summary=ml_result.get('scene_summary', ''),
                high_confidence_counts=ml_result.get('high_confidence_counts', {}),
                primary_objects=ml_result.get('primary_objects', {}),
                environment=ml_result.get('environment', {}),
                notable_features=ml_result.get('notable_features', []),
                ecological_assessment=ml_result.get('ecological_assessment', ''),
                confidence=ml_result.get('confidence', 0.0),
                bounding_boxes=ml_result.get('bounding_boxes', []),
                detected_categories=ml_result.get('detected_categories', []),
                objects_count=ml_result.get('objects_count', 0),
                analysis_method=AnalysisMethod.ML_ONLY,
                image_info=None,
                analysis_metadata={'model': 'yolo11m', 'mode': 'ml'},
                timestamp=datetime.utcnow()
            )
        except Exception as e:
            raise AnalysisError(f"ML analysis failed: {str(e)}")
    
    def _analyze_llm(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """Perform LLM-only analysis"""
        try:
            llm_result = self.llm_service.analyze(
                image_data,
                min_confidence=options.min_confidence,
                sensitivity=options.sensitivity,
                include_text=options.include_text,
                detailed=options.detailed_analysis
            )
            
            return AnalysisResult(
                id=str(uuid.uuid4()),
                scene_brief=llm_result.get('scene_brief', ''),
                scene_classification=llm_result.get('scene_classification', 'mixed_other'),
                scene_summary=llm_result.get('scene_summary', ''),
                high_confidence_counts=llm_result.get('high_confidence_counts', {}),
                primary_objects=llm_result.get('primary_objects', {}),
                environment=llm_result.get('environment', {}),
                notable_features=llm_result.get('notable_features', []),
                ecological_assessment=llm_result.get('ecological_assessment', ''),
                confidence=llm_result.get('confidence', 0.0),
                bounding_boxes=llm_result.get('bounding_boxes', []),
                detected_categories=llm_result.get('detected_categories', []),
                objects_count=llm_result.get('objects_count', 0),
                analysis_method=AnalysisMethod.LLM_ONLY,
                image_info=None,
                analysis_metadata={'model': 'gemini-2.0-flash-exp', 'mode': 'llm'},
                timestamp=datetime.utcnow()
            )
        except Exception as e:
            raise AnalysisError(f"LLM analysis failed: {str(e)}")
    
    def _analyze_hybrid(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """
        Perform hybrid ML+LLM analysis.
        Uses ML for accurate bounding boxes and LLM for rich descriptions.
        """
        try:
            # Run ML detection first for bounding boxes
            ml_result = self.ml_service.detect(
                image_data,
                min_confidence=options.min_confidence
            )
            
            # Run LLM for detailed analysis
            llm_result = self.llm_service.analyze(
                image_data,
                min_confidence=options.min_confidence,
                sensitivity=options.sensitivity,
                include_text=options.include_text,
                detailed=options.detailed_analysis
            )
            
            # Merge results: ML bounding boxes + LLM descriptions
            merged_objects = self._merge_objects(
                ml_result.get('primary_objects', {}),
                llm_result.get('primary_objects', {})
            )
            
            # Merge high confidence counts
            merged_counts = {**ml_result.get('high_confidence_counts', {}), **llm_result.get('high_confidence_counts', {})}
            
            return AnalysisResult(
                id=str(uuid.uuid4()),
                scene_brief=llm_result.get('scene_brief', ''),
                scene_classification=llm_result.get('scene_classification', 'mixed_other'),
                scene_summary=llm_result.get('scene_summary', ml_result.get('scene_summary', '')),
                high_confidence_counts=merged_counts,
                primary_objects=merged_objects,
                environment=llm_result.get('environment', ml_result.get('environment', {})),
                notable_features=llm_result.get('notable_features', []),
                ecological_assessment=llm_result.get('ecological_assessment', ''),
                confidence=max(
                    ml_result.get('confidence', 0),
                    llm_result.get('confidence', 0)
                ),
                bounding_boxes=ml_result.get('bounding_boxes', []),  # ML boxes are more accurate
                detected_categories=list(set(
                    ml_result.get('detected_categories', []) + 
                    llm_result.get('detected_categories', [])
                )),
                objects_count=max(
                    ml_result.get('objects_count', 0),
                    llm_result.get('objects_count', 0)
                ),
                analysis_method=AnalysisMethod.HYBRID,
                image_info=None,
                analysis_metadata={
                    'mode': 'hybrid',
                    'ml_model': 'yolo11m',
                    'llm_model': 'gemini-2.0-flash-exp',
                    'ml_confidence': ml_result.get('confidence', 0),
                    'llm_confidence': llm_result.get('confidence', 0),
                },
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            # Fallback to ML-only if hybrid fails
            try:
                return self._analyze_ml(image_data, options)
            except Exception:
                raise AnalysisError(f"Hybrid analysis failed: {str(e)}")
    
    def _merge_objects(self, ml_objects: Dict, llm_objects: Dict) -> Dict:
        """Merge ML and LLM detected objects, preferring LLM descriptions"""
        merged = {}
        
        # Animals: prefer LLM descriptions with ML counts
        ml_animals = ml_objects.get('animals', [])
        llm_animals = llm_objects.get('animals', [])
        merged['animals'] = llm_animals if llm_animals else ml_animals
        
        # Trees: combine data
        ml_trees = ml_objects.get('trees', {})
        llm_trees = llm_objects.get('trees', {})
        merged['trees'] = {
            'total_count': max(
                ml_trees.get('total_count', 0),
                llm_trees.get('total_count', 0)
            ),
            'types': llm_trees.get('types', ml_trees.get('types', [])),
            'density': llm_trees.get('density', ml_trees.get('density', 'unknown'))
        }
        
        # Other objects: prefer LLM for richness
        merged['objects'] = llm_objects.get('objects', ml_objects.get('objects', []))
        merged['people'] = llm_objects.get('people', ml_objects.get('people', []))
        merged['plants'] = llm_objects.get('plants', ml_objects.get('plants', []))
        merged['text_detected'] = llm_objects.get('text_detected', [])
        
        return merged


# Singleton orchestrator instance
_orchestrator: Optional[AnalysisOrchestrator] = None


def get_orchestrator() -> AnalysisOrchestrator:
    """Get the singleton orchestrator instance"""
    global _orchestrator
    if _orchestrator is None:
        _orchestrator = AnalysisOrchestrator()
    return _orchestrator
