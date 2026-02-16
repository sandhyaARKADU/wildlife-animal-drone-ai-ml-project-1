"""
Anomaly Detection Services
Provides anomaly detection for survey and CCTV analysis modes
"""
from app.services.anomaly.anomaly_detector import AnomalyDetector, get_anomaly_detector

__all__ = ['AnomalyDetector', 'get_anomaly_detector']
