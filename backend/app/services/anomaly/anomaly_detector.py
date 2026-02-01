"""
Anomaly Detection Service
Detects anomalies in images for survey and CCTV analysis modes

Supports:
- Survey mode: Infrastructure damage, vegetation encroachment, obstructions
- CCTV mode: Intrusion, unusual activity, abandoned objects, crowd anomalies
"""
from typing import Dict, List, Optional, Any
from datetime import datetime
import uuid


class AnomalyDetector:
    """
    Anomaly detection service for survey and CCTV analysis.
    
    Works with Gemini Vision API results to identify and categorize anomalies.
    Can also perform rule-based anomaly detection on detection results.
    """
    
    # Anomaly type definitions
    ANOMALY_TYPES = {
        'obstruction': {
            'description': 'Object blocking path, road, or infrastructure',
            'modes': ['survey', 'general'],
            'severity_default': 'medium'
        },
        'damage': {
            'description': 'Structural damage, wear, or deterioration',
            'modes': ['survey'],
            'severity_default': 'high'
        },
        'intrusion': {
            'description': 'Unauthorized access or presence',
            'modes': ['cctv'],
            'severity_default': 'high'
        },
        'hazard': {
            'description': 'Safety hazard or dangerous condition',
            'modes': ['survey', 'cctv', 'general'],
            'severity_default': 'high'
        },
        'unusual_activity': {
            'description': 'Unusual or suspicious activity patterns',
            'modes': ['cctv'],
            'severity_default': 'medium'
        },
        'unexpected_object': {
            'description': 'Object that should not be present',
            'modes': ['cctv', 'survey'],
            'severity_default': 'medium'
        },
        'environmental_change': {
            'description': 'Significant environmental or condition change',
            'modes': ['survey', 'environmental'],
            'severity_default': 'low'
        },
        'vegetation_encroachment': {
            'description': 'Vegetation growing into infrastructure zones',
            'modes': ['survey'],
            'severity_default': 'medium'
        },
        'crowd_anomaly': {
            'description': 'Unusual crowd density or behavior',
            'modes': ['cctv'],
            'severity_default': 'medium'
        }
    }
    
    # Severity levels
    SEVERITY_LEVELS = ['low', 'medium', 'high', 'critical']
    
    def __init__(self):
        """Initialize the anomaly detector."""
        self._rules = self._build_detection_rules()
    
    def _build_detection_rules(self) -> Dict[str, List[Dict]]:
        """Build rule-based anomaly detection rules."""
        return {
            'survey': [
                {
                    'name': 'vegetation_near_powerlines',
                    'check': lambda result: self._check_vegetation_near_infrastructure(result),
                    'type': 'vegetation_encroachment',
                    'severity': 'high'
                },
                {
                    'name': 'road_obstruction',
                    'check': lambda result: self._check_road_obstruction(result),
                    'type': 'obstruction',
                    'severity': 'high'
                },
                {
                    'name': 'structural_damage',
                    'check': lambda result: self._check_structural_indicators(result),
                    'type': 'damage',
                    'severity': 'high'
                }
            ],
            'cctv': [
                {
                    'name': 'crowd_threshold',
                    'check': lambda result: self._check_crowd_threshold(result),
                    'type': 'crowd_anomaly',
                    'severity': 'medium'
                },
                {
                    'name': 'unusual_time_activity',
                    'check': lambda result: self._check_time_activity(result),
                    'type': 'unusual_activity',
                    'severity': 'medium'
                }
            ],
            'general': [
                {
                    'name': 'safety_hazard',
                    'check': lambda result: self._check_safety_hazard(result),
                    'type': 'hazard',
                    'severity': 'high'
                }
            ]
        }
    
    def detect_anomalies(
        self,
        analysis_result: Dict,
        analysis_mode: str = 'general',
        enable_llm_anomalies: bool = True
    ) -> List[Dict]:
        """
        Detect anomalies in an analysis result.
        
        Args:
            analysis_result: Result from Gemini Vision or ML analysis
            analysis_mode: 'general', 'survey', 'cctv', 'environmental'
            enable_llm_anomalies: Whether to include LLM-detected anomalies
            
        Returns:
            List of detected anomalies
        """
        anomalies = []
        
        # 1. Get LLM-detected anomalies if available
        if enable_llm_anomalies:
            llm_anomalies = analysis_result.get('anomalies_detected', [])
            for anomaly in llm_anomalies:
                if self._validate_anomaly(anomaly):
                    anomalies.append(self._normalize_anomaly(anomaly))
        
        # 2. Apply rule-based detection
        mode_rules = self._rules.get(analysis_mode, [])
        general_rules = self._rules.get('general', [])
        
        for rule in mode_rules + general_rules:
            try:
                rule_result = rule['check'](analysis_result)
                if rule_result:
                    anomalies.append({
                        'id': str(uuid.uuid4()),
                        'type': rule['type'],
                        'severity': rule_result.get('severity', rule['severity']),
                        'location': rule_result.get('location', 'detected via rule'),
                        'description': rule_result.get('description', f"Detected by rule: {rule['name']}"),
                        'confidence': rule_result.get('confidence', 0.75),
                        'source': 'rule',
                        'rule_name': rule['name'],
                        'detected_at': datetime.utcnow().isoformat()
                    })
            except Exception as e:
                # Skip rule if it fails
                print(f"Rule {rule['name']} failed: {e}")
                continue
        
        # 3. Deduplicate and sort by severity
        anomalies = self._deduplicate_anomalies(anomalies)
        anomalies = self._sort_by_severity(anomalies)
        
        return anomalies
    
    def _validate_anomaly(self, anomaly: Dict) -> bool:
        """Validate that an anomaly has required fields."""
        required = ['type', 'description']
        return all(key in anomaly for key in required)
    
    def _normalize_anomaly(self, anomaly: Dict) -> Dict:
        """Normalize anomaly to standard format."""
        return {
            'id': str(uuid.uuid4()),
            'type': anomaly.get('type', 'unknown'),
            'severity': anomaly.get('severity', 'medium'),
            'location': anomaly.get('location', 'unknown'),
            'description': anomaly.get('description', ''),
            'confidence': anomaly.get('confidence', 0.8),
            'source': 'llm',
            'detected_at': datetime.utcnow().isoformat()
        }
    
    def _deduplicate_anomalies(self, anomalies: List[Dict]) -> List[Dict]:
        """Remove duplicate anomalies."""
        seen = set()
        unique = []
        for anomaly in anomalies:
            key = (anomaly['type'], anomaly.get('location', '')[:50])
            if key not in seen:
                seen.add(key)
                unique.append(anomaly)
        return unique
    
    def _sort_by_severity(self, anomalies: List[Dict]) -> List[Dict]:
        """Sort anomalies by severity (critical first)."""
        severity_order = {'critical': 0, 'high': 1, 'medium': 2, 'low': 3}
        return sorted(
            anomalies, 
            key=lambda x: severity_order.get(x.get('severity', 'medium'), 2)
        )
    
    # =========================================================================
    # Rule-based detection methods
    # =========================================================================
    
    def _check_vegetation_near_infrastructure(self, result: Dict) -> Optional[Dict]:
        """Check if vegetation is detected near power lines or towers."""
        detected_objects = result.get('detected_objects', {})
        
        # Check for trees and power lines in same image
        trees = detected_objects.get('trees', {})
        power_lines = detected_objects.get('power_lines', {})
        
        tree_count = trees.get('count', 0) if isinstance(trees, dict) else 0
        power_line_count = power_lines.get('count', 0) if isinstance(power_lines, dict) else 0
        
        if tree_count > 5 and power_line_count > 0:
            return {
                'severity': 'high',
                'location': 'near power infrastructure',
                'description': f'Dense vegetation ({tree_count} trees) detected near power lines. Potential encroachment risk.',
                'confidence': 0.7
            }
        return None
    
    def _check_road_obstruction(self, result: Dict) -> Optional[Dict]:
        """Check for obstructions on roads."""
        detected_objects = result.get('detected_objects', {})
        
        roads = detected_objects.get('roads', {})
        road_count = roads.get('count', 0) if isinstance(roads, dict) else 0
        
        # Check scene for obstruction keywords
        scene = result.get('scene_explanation', '').lower()
        obstruction_keywords = ['blocked', 'obstruction', 'debris', 'fallen', 'accident']
        
        if road_count > 0 and any(kw in scene for kw in obstruction_keywords):
            return {
                'severity': 'high',
                'location': 'on road',
                'description': 'Potential road obstruction detected in scene.',
                'confidence': 0.65
            }
        return None
    
    def _check_structural_indicators(self, result: Dict) -> Optional[Dict]:
        """Check for structural damage indicators."""
        scene = result.get('scene_explanation', '').lower()
        damage_keywords = ['damage', 'broken', 'collapsed', 'crack', 'deterioration', 'rust', 'corrosion']
        
        if any(kw in scene for kw in damage_keywords):
            return {
                'severity': 'high',
                'location': 'structure in scene',
                'description': 'Potential structural damage indicators detected in scene description.',
                'confidence': 0.6
            }
        return None
    
    def _check_crowd_threshold(self, result: Dict) -> Optional[Dict]:
        """Check if crowd density exceeds threshold."""
        detected_objects = result.get('detected_objects', {})
        
        people = detected_objects.get('people', {})
        crowds = detected_objects.get('crowds', {})
        
        people_count = people.get('count', 0) if isinstance(people, dict) else 0
        crowd_count = crowds.get('count', 0) if isinstance(crowds, dict) else 0
        
        if people_count > 20 or crowd_count > 0:
            return {
                'severity': 'medium',
                'location': 'scene area',
                'description': f'High crowd density detected: {people_count} people identified.',
                'confidence': 0.75
            }
        return None
    
    def _check_time_activity(self, result: Dict) -> Optional[Dict]:
        """Check for unusual activity based on time of day."""
        time_of_day = result.get('time_of_day', 'unknown')
        detected_objects = result.get('detected_objects', {})
        
        people = detected_objects.get('people', {})
        people_count = people.get('count', 0) if isinstance(people, dict) else 0
        
        # Flag activity during unusual hours
        if time_of_day in ['night', 'dusk'] and people_count > 3:
            return {
                'severity': 'medium',
                'location': 'scene area',
                'description': f'Activity detected during {time_of_day}: {people_count} people present.',
                'confidence': 0.6
            }
        return None
    
    def _check_safety_hazard(self, result: Dict) -> Optional[Dict]:
        """Check for general safety hazards."""
        scene = result.get('scene_explanation', '').lower()
        hazard_keywords = ['fire', 'smoke', 'flood', 'explosion', 'danger', 'hazard', 'emergency']
        
        for keyword in hazard_keywords:
            if keyword in scene:
                return {
                    'severity': 'critical',
                    'location': 'scene area',
                    'description': f'Potential safety hazard detected: {keyword} mentioned in scene.',
                    'confidence': 0.7
                }
        return None
    
    def save_anomalies(
        self,
        db,
        detection_id: str,
        anomalies: List[Dict],
        frame_number: Optional[int] = None,
        frame_timestamp: Optional[float] = None
    ) -> List[Any]:
        """
        Save detected anomalies to database.
        
        Args:
            db: Database session
            detection_id: Associated detection ID
            anomalies: List of anomaly dictionaries
            frame_number: Video frame number (optional)
            frame_timestamp: Video frame timestamp (optional)
            
        Returns:
            List of saved Anomaly objects
        """
        from app.models.detection import Anomaly
        
        saved = []
        for anomaly_data in anomalies:
            anomaly = Anomaly(
                id=anomaly_data.get('id', str(uuid.uuid4())),
                detection_id=detection_id,
                anomaly_type=anomaly_data['type'],
                severity=anomaly_data.get('severity', 'medium'),
                location_description=anomaly_data.get('location', ''),
                location_bbox=anomaly_data.get('location_bbox'),
                description=anomaly_data['description'],
                confidence=anomaly_data.get('confidence', 0.5),
                metadata={
                    'source': anomaly_data.get('source', 'unknown'),
                    'rule_name': anomaly_data.get('rule_name')
                },
                frame_number=frame_number,
                frame_timestamp=frame_timestamp,
                detected_at=datetime.utcnow()
            )
            db.add(anomaly)
            saved.append(anomaly)
        
        return saved


# Singleton instance
_detector: Optional[AnomalyDetector] = None


def get_anomaly_detector() -> AnomalyDetector:
    """Get singleton anomaly detector instance."""
    global _detector
    if _detector is None:
        _detector = AnomalyDetector()
    return _detector
