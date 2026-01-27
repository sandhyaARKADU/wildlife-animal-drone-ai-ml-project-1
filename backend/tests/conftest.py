"""
Pytest Configuration and Fixtures
"""
import pytest
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Set test environment
os.environ["ENVIRONMENT"] = "testing"
os.environ["DEBUG"] = "true"


@pytest.fixture
def sample_jpeg_data():
    """Sample JPEG file data with valid magic number"""
    # JPEG header + some padding
    return b'\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00' + b'\x00' * 100


@pytest.fixture
def sample_png_data():
    """Sample PNG file data with valid magic number"""
    # PNG header + some padding
    return b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR' + b'\x00' * 100


@pytest.fixture
def sample_detections():
    """Sample detection results"""
    return [
        {
            "label": "person",
            "category": "person",
            "confidence": 0.95,
            "xmin": 0.1,
            "ymin": 0.1,
            "xmax": 0.3,
            "ymax": 0.5
        },
        {
            "label": "car",
            "category": "vehicle",
            "confidence": 0.88,
            "xmin": 0.5,
            "ymin": 0.4,
            "xmax": 0.8,
            "ymax": 0.7
        }
    ]


@pytest.fixture
def sample_frame_sequence(sample_detections):
    """Sample sequence of frames for video analysis"""
    frames = []
    for i in range(10):
        frames.append({
            "frame_number": i,
            "timestamp": i * 0.5,
            "detections": sample_detections
        })
    return frames
