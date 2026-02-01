"""
Analysis Orchestrator - Unified analysis pipeline (Enhanced v2)

Coordinates between the Decision Engine, ML services, and LLM services
to provide comprehensive analysis with intelligent fallback.
"""
import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List
from dataclasses import dataclass

from app.core.decision_engine import DecisionEngine, AnalysisMethod, ImageAnalysisInfo
from app.core.exceptions import AnalysisError, ServiceUnavailableError


@dataclass
class AnalysisOptions:
    """Options for analysis"""
    min_confidence: float = 0.15  # Lower default for better detection
    sensitivity: str = 'high'  # Default to high for comprehensive detection
    extract_gps: bool = True
    detect_all_objects: bool = True
    include_text: bool = True
    detailed_analysis: bool = True
    prefer_speed: bool = False
    prefer_detail: bool = False
    analysis_mode: str = 'general'  # 'general', 'survey', 'cctv', 'environmental'
    enable_anomaly_detection: bool = False


@dataclass
class AnalysisResult:
    """Unified analysis result with comprehensive object detection"""
    id: str
    # New generalized fields
    scene_overview: str  # Comprehensive scene overview
    time_of_day: str  # dawn, morning, midday, afternoon, golden_hour, evening, dusk, night
    lighting_conditions: str  # Lighting analysis
    scene_explanation: str  # Detailed scene explanation paragraph
    detected_objects: Dict  # New structure with counts and confidence per category
    anomalies_detected: list  # Detected anomalies for survey/CCTV
    
    # Existing fields for compatibility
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
        # Try detected_objects first (new format)
        if self.detected_objects:
            total = sum(
                obj.get('count', 0) for obj in self.detected_objects.values()
                if isinstance(obj, dict)
            )
            if total > 0:
                return total
        
        # Try high confidence counts
        if self.high_confidence_counts:
            total = sum(v for v in self.high_confidence_counts.values() if isinstance(v, int))
            if total > 0:
                return total
        
        animals = self.primary_objects.get('animals', [])
        if animals:
            return sum(a.get('count', 0) for a in animals)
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
        return self.scene_explanation or self.scene_summary
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary for API response"""
        return {
            'id': self.id,
            # New generalized fields
            'scene_overview': self.scene_overview,
            'time_of_day': self.time_of_day,
            'lighting_conditions': self.lighting_conditions,
            'scene_explanation': self.scene_explanation,
            'detected_objects': self.detected_objects,
            'anomalies_detected': self.anomalies_detected,
            # Existing fields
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
            'scene_type': self.image_info.scene_type.value if self.image_info else None,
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
    
    Key improvements in v2:
    - Better hybrid logic that uses LLM when ML finds nothing
    - Smart fallback between services
    - Enhanced object counting from LLM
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
            prefer_detail=options.prefer_detail,
            analysis_mode=options.analysis_mode
        )
        
        # Step 2: Execute analysis based on decided method
        if method == AnalysisMethod.ML_ONLY:
            result = self._analyze_ml_with_fallback(image_data, options)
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
            'analysis_mode': options.analysis_mode,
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
            result = self._analyze_ml_with_fallback(image_data, options)
        elif method == AnalysisMethod.LLM_ONLY:
            result = self._analyze_llm(image_data, options)
        else:
            result = self._analyze_hybrid(image_data, options)
        
        result.analysis_method = method
        return result
    
    def _analyze_ml_with_fallback(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """Perform ML analysis with LLM fallback if no objects found"""
        try:
            ml_result = self.ml_service.detect(
                image_data,
                min_confidence=options.min_confidence
            )
            
            # If ML found nothing, try LLM
            if ml_result.get('objects_count', 0) == 0:
                try:
                    return self._analyze_llm(image_data, options)
                except Exception:
                    pass  # Fall through to ML result
            
            return self._build_result_from_ml(ml_result)
            
        except Exception as e:
            # Fallback to LLM
            try:
                return self._analyze_llm(image_data, options)
            except Exception:
                raise AnalysisError(f"Both ML and LLM analysis failed: {str(e)}")
    
    def _analyze_ml(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """Perform ML-only analysis"""
        try:
            ml_result = self.ml_service.detect(
                image_data,
                min_confidence=options.min_confidence
            )
            return self._build_result_from_ml(ml_result)
        except Exception as e:
            raise AnalysisError(f"ML analysis failed: {str(e)}")
    
    def _build_result_from_ml(self, ml_result: Dict) -> AnalysisResult:
        """Build AnalysisResult from ML detection results"""
        # Generate scene brief from ML results
        scene_brief = ml_result.get('scene_brief', '')
        if not scene_brief:
            objects_count = ml_result.get('objects_count', 0)
            categories = ml_result.get('detected_categories', [])
            scene_brief = f"ML analysis detected {objects_count} objects"
            if categories:
                scene_brief += f" including {', '.join(categories[:3])}"
            scene_brief += "."
        
        # Build detected_objects from ML results for new format
        detected_objects = ml_result.get('detected_objects', {})
        if not detected_objects:
            # Convert from high_confidence_counts if available
            high_conf = ml_result.get('high_confidence_counts', {})
            for key, count in high_conf.items():
                if isinstance(count, int) and count > 0:
                    detected_objects[key] = {'count': count, 'confidence': 0.9, 'types': []}
        
        return AnalysisResult(
            id=str(uuid.uuid4()),
            # New generalized fields
            scene_overview=ml_result.get('scene_overview', scene_brief),
            time_of_day=ml_result.get('time_of_day', 'unknown'),
            lighting_conditions=ml_result.get('lighting_conditions', 'unknown'),
            scene_explanation=ml_result.get('scene_explanation', ml_result.get('scene_summary', '')),
            detected_objects=detected_objects,
            anomalies_detected=ml_result.get('anomalies_detected', []),
            # Existing fields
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
    
    def _analyze_llm(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """Perform LLM-only analysis"""
        try:
            llm_result = self.llm_service.analyze(
                image_data,
                min_confidence=options.min_confidence,
                sensitivity=options.sensitivity,
                include_text=options.include_text,
                detailed=options.detailed_analysis,
                analysis_mode=options.analysis_mode,
                enable_anomaly_detection=options.enable_anomaly_detection
            )
            
            # Calculate objects count from detected_objects (new format)
            detected_objects = llm_result.get('detected_objects', {})
            total_from_detected = sum(
                obj.get('count', 0) for obj in detected_objects.values()
                if isinstance(obj, dict)
            )
            
            # Also check high confidence counts for backward compatibility
            high_conf_counts = llm_result.get('high_confidence_counts', {})
            total_objects = sum(
                v for v in high_conf_counts.values() 
                if isinstance(v, (int, float))
            )
            
            # If no counts, try bounding boxes
            if total_from_detected == 0 and total_objects == 0:
                total_objects = len(llm_result.get('bounding_boxes', []))
            
            # Ensure we have a proper objects_count
            objects_count = max(
                llm_result.get('objects_count', 0),
                total_from_detected,
                total_objects,
                len(llm_result.get('bounding_boxes', []))
            )
            
            return AnalysisResult(
                id=str(uuid.uuid4()),
                # New generalized fields
                scene_overview=llm_result.get('scene_overview', llm_result.get('scene_brief', '')),
                time_of_day=llm_result.get('time_of_day', 'unknown'),
                lighting_conditions=llm_result.get('lighting_conditions', 'unknown'),
                scene_explanation=llm_result.get('scene_explanation', llm_result.get('scene_summary', '')),
                detected_objects=detected_objects,
                anomalies_detected=llm_result.get('anomalies_detected', []),
                # Existing fields
                scene_brief=llm_result.get('scene_brief', llm_result.get('scene_overview', '')),
                scene_classification=llm_result.get('scene_classification', 'mixed_other'),
                scene_summary=llm_result.get('scene_summary', llm_result.get('scene_explanation', '')),
                high_confidence_counts=high_conf_counts,
                primary_objects=llm_result.get('primary_objects', {}),
                environment=llm_result.get('environment', {}),
                notable_features=llm_result.get('notable_features', []),
                ecological_assessment=llm_result.get('ecological_assessment', ''),
                confidence=llm_result.get('confidence', 0.0),
                bounding_boxes=llm_result.get('bounding_boxes', []),
                detected_categories=llm_result.get('detected_categories', []),
                objects_count=objects_count,
                analysis_method=AnalysisMethod.LLM_ONLY,
                image_info=None,
                analysis_metadata={
                    'model': 'gemini-1.5-flash', 
                    'mode': 'llm',
                    'analysis_mode': options.analysis_mode,
                    'anomaly_detection_enabled': options.enable_anomaly_detection
                },
                timestamp=datetime.utcnow()
            )
        except Exception as e:
            raise AnalysisError(f"LLM analysis failed: {str(e)}")
    
    def _analyze_hybrid(self, image_data: bytes, options: AnalysisOptions) -> AnalysisResult:
        """
        Perform hybrid ML+LLM analysis.
        
        Strategy:
        1. Run both ML and LLM in parallel conceptually
        2. If ML finds objects, use ML boxes + LLM descriptions
        3. If ML finds nothing, use LLM completely (it understands scenes better)
        """
        try:
            # Run ML detection first
            ml_result = self.ml_service.detect(
                image_data,
                min_confidence=options.min_confidence
            )
            ml_found_objects = ml_result.get('objects_count', 0) > 0
            
            # Run LLM for detailed analysis with analysis mode and anomaly detection
            llm_result = self.llm_service.analyze(
                image_data,
                min_confidence=options.min_confidence,
                sensitivity=options.sensitivity,
                include_text=options.include_text,
                detailed=options.detailed_analysis,
                analysis_mode=options.analysis_mode,
                enable_anomaly_detection=options.enable_anomaly_detection
            )
            
            # Decide which source to prioritize based on results
            if ml_found_objects:
                # ML found objects - use ML boxes with LLM descriptions
                return self._merge_ml_llm_results(ml_result, llm_result, ml_primary=True, options=options)
            else:
                # ML found nothing - use LLM as primary (it can detect buildings, etc.)
                return self._merge_ml_llm_results(ml_result, llm_result, ml_primary=False, options=options)
            
        except Exception as e:
            # Fallback: try each individually
            try:
                return self._analyze_llm(image_data, options)
            except Exception:
                try:
                    return self._analyze_ml(image_data, options)
                except Exception:
                    raise AnalysisError(f"Hybrid analysis failed: {str(e)}")
    
    def _merge_ml_llm_results(
        self, 
        ml_result: Dict, 
        llm_result: Dict, 
        ml_primary: bool = True,
        options: AnalysisOptions = None
    ) -> AnalysisResult:
        """
        Merge ML and LLM results intelligently.
        
        Args:
            ml_result: ML detection results
            llm_result: LLM analysis results  
            ml_primary: If True, use ML bounding boxes. If False, use LLM as primary.
            options: Analysis options for metadata
        """
        options = options or AnalysisOptions()
        
        # Use LLM's rich descriptions always
        scene_brief = llm_result.get('scene_brief', '')
        scene_summary = llm_result.get('scene_summary', ml_result.get('scene_summary', ''))
        scene_classification = llm_result.get('scene_classification', 'mixed_other')
        
        # New generalized fields from LLM
        scene_overview = llm_result.get('scene_overview', scene_brief)
        time_of_day = llm_result.get('time_of_day', 'unknown')
        lighting_conditions = llm_result.get('lighting_conditions', 'unknown')
        scene_explanation = llm_result.get('scene_explanation', scene_summary)
        anomalies_detected = llm_result.get('anomalies_detected', [])
        
        # Merge detected_objects from both sources (prefer LLM for comprehensiveness)
        ml_detected = ml_result.get('detected_objects', {})
        llm_detected = llm_result.get('detected_objects', {})
        merged_detected_objects = {**ml_detected}
        for key, value in llm_detected.items():
            if key in merged_detected_objects:
                # Take higher count between ML and LLM
                ml_count = merged_detected_objects[key].get('count', 0) if isinstance(merged_detected_objects[key], dict) else 0
                llm_count = value.get('count', 0) if isinstance(value, dict) else 0
                merged_detected_objects[key] = value if llm_count >= ml_count else merged_detected_objects[key]
            else:
                merged_detected_objects[key] = value
        
        # High confidence counts - prefer LLM (more comprehensive)
        llm_counts = llm_result.get('high_confidence_counts', {})
        ml_counts = ml_result.get('high_confidence_counts', {})
        merged_counts = {**ml_counts, **llm_counts}  # LLM overwrites ML
        
        # Calculate total objects from detected_objects
        total_from_detected = sum(
            obj.get('count', 0) for obj in merged_detected_objects.values()
            if isinstance(obj, dict)
        )
        
        # Calculate total objects from counts
        total_from_counts = sum(
            v for v in merged_counts.values() 
            if isinstance(v, (int, float))
        )
        
        # Bounding boxes: ML if available and ML is primary, else LLM
        if ml_primary and ml_result.get('bounding_boxes'):
            bounding_boxes = ml_result.get('bounding_boxes', [])
        else:
            bounding_boxes = llm_result.get('bounding_boxes', [])
        
        # Objects count: take maximum to ensure we report all found objects
        objects_count = max(
            ml_result.get('objects_count', 0),
            llm_result.get('objects_count', 0),
            total_from_detected,
            total_from_counts,
            len(bounding_boxes)
        )
        
        # Merge primary_objects
        merged_objects = self._merge_objects(
            ml_result.get('primary_objects', {}),
            llm_result.get('primary_objects', {})
        )
        
        # Categories: combine both
        categories = list(set(
            ml_result.get('detected_categories', []) + 
            llm_result.get('detected_categories', [])
        ))
        
        # Confidence: weighted average favoring LLM for scene understanding
        ml_conf = ml_result.get('confidence', 0)
        llm_conf = llm_result.get('confidence', 0)
        if ml_primary:
            confidence = (ml_conf * 0.6 + llm_conf * 0.4) if ml_conf > 0 else llm_conf
        else:
            confidence = (llm_conf * 0.7 + ml_conf * 0.3) if llm_conf > 0 else ml_conf
        
        return AnalysisResult(
            id=str(uuid.uuid4()),
            # New generalized fields
            scene_overview=scene_overview,
            time_of_day=time_of_day,
            lighting_conditions=lighting_conditions,
            scene_explanation=scene_explanation,
            detected_objects=merged_detected_objects,
            anomalies_detected=anomalies_detected,
            # Existing fields
            scene_brief=scene_brief,
            scene_classification=scene_classification,
            scene_summary=scene_summary,
            high_confidence_counts=merged_counts,
            primary_objects=merged_objects,
            environment=llm_result.get('environment', ml_result.get('environment', {})),
            notable_features=llm_result.get('notable_features', []),
            ecological_assessment=llm_result.get('ecological_assessment', ''),
            confidence=confidence,
            bounding_boxes=bounding_boxes,
            detected_categories=categories,
            objects_count=objects_count,
            analysis_method=AnalysisMethod.HYBRID,
            image_info=None,
            analysis_metadata={
                'mode': 'hybrid',
                'ml_model': 'yolo11m',
                'llm_model': 'gemini-1.5-flash',
                'ml_confidence': ml_conf,
                'llm_confidence': llm_conf,
                'ml_objects_found': ml_result.get('objects_count', 0),
                'llm_objects_found': llm_result.get('objects_count', 0),
                'primary_source': 'ml' if ml_primary else 'llm',
                'analysis_mode': options.analysis_mode,
                'anomaly_detection_enabled': options.enable_anomaly_detection
            },
            timestamp=datetime.utcnow()
        )
    
    def _merge_objects(self, ml_objects: Dict, llm_objects: Dict) -> Dict:
        """Merge ML and LLM detected objects, preferring LLM for richness"""
        merged = {}
        
        # Animals: prefer LLM (better species identification)
        ml_animals = ml_objects.get('animals', [])
        llm_animals = llm_objects.get('animals', [])
        merged['animals'] = llm_animals if llm_animals else ml_animals
        
        # Trees: prefer LLM (can identify tree types)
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
        
        # Other objects: prefer LLM (more categories)
        merged['objects'] = llm_objects.get('objects', ml_objects.get('objects', []))
        merged['people'] = llm_objects.get('people', ml_objects.get('people', []))
        merged['plants'] = llm_objects.get('plants', ml_objects.get('plants', []))
        merged['text_detected'] = llm_objects.get('text_detected', [])
        
        # Buildings (LLM can detect, ML cannot)
        merged['buildings'] = llm_objects.get('buildings', [])
        merged['vehicles'] = llm_objects.get('vehicles', ml_objects.get('vehicles', []))
        
        # Infrastructure (new category for survey mode)
        merged['infrastructure'] = llm_objects.get('infrastructure', ml_objects.get('infrastructure', []))
        
        return merged


# Singleton orchestrator instance
_orchestrator: Optional[AnalysisOrchestrator] = None


def get_orchestrator() -> AnalysisOrchestrator:
    """Get the singleton orchestrator instance"""
    global _orchestrator
    if _orchestrator is None:
        _orchestrator = AnalysisOrchestrator()
    return _orchestrator
