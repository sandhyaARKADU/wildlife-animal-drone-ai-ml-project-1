#!/usr/bin/env python3
"""
Test script to verify backend can start successfully
Tests imports, config, and database connection
"""
import sys
import os

# Add current directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def test_imports():
    """Test all critical imports"""
    print("🧪 Testing imports...")
    
    try:
        import uvicorn
        print("  ✅ uvicorn imported")
    except ImportError as e:
        print(f"  ❌ uvicorn import failed: {e}")
        return False
    
    try:
        import fastapi
        print("  ✅ fastapi imported")
    except ImportError as e:
        print(f"  ❌ fastapi import failed: {e}")
        return False
    
    try:
        import sqlalchemy
        print(f"  ✅ sqlalchemy imported (version {sqlalchemy.__version__})")
    except ImportError as e:
        print(f"  ❌ sqlalchemy import failed: {e}")
        return False
    
    try:
        from config import settings
        print(f"  ✅ config imported (environment: {settings.ENVIRONMENT})")
    except Exception as e:
        print(f"  ❌ config import failed: {e}")
        return False
    
    return True


def test_models():
    """Test model imports"""
    print("\n🧪 Testing model imports...")
    
    try:
        from app.models import User, Mission, Detection, BoundingBox, Location, StorageConfig, MediaAsset
        print("  ✅ All models imported successfully")
        print(f"     - User: {User.__tablename__}")
        print(f"     - Mission: {Mission.__tablename__}")
        print(f"     - Detection: {Detection.__tablename__}")
        print(f"     - BoundingBox: {BoundingBox.__tablename__}")
        print(f"     - Location: {Location.__tablename__}")
        print(f"     - StorageConfig: {StorageConfig.__tablename__}")
        print(f"     - MediaAsset: {MediaAsset.__tablename__}")
        return True
    except Exception as e:
        print(f"  ❌ Model import failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def test_database_connection():
    """Test database connection"""
    print("\n🧪 Testing database connection...")
    
    try:
        from sqlalchemy import create_engine, text
        from config import settings
        
        # Try to connect
        engine = create_engine(settings.sync_database_url)
        with engine.connect() as conn:
            result = conn.execute(text("SELECT 1"))
            result.fetchone()
        
        print(f"  ✅ Database connection successful")
        print(f"     URL: {settings.sync_database_url.split('@')[1]}")
        
        # Check if tables exist
        with engine.connect() as conn:
            result = conn.execute(text("SHOW TABLES"))
            tables = [row[0] for row in result]
            if tables:
                print(f"     Tables: {', '.join(tables)}")
            else:
                print(f"     ⚠️  No tables found (will be created on first run)")
        
        return True
    except Exception as e:
        print(f"  ❌ Database connection failed: {e}")
        print(f"     Check your DATABASE_URL in .env file")
        return False


def test_app_creation():
    """Test FastAPI app creation"""
    print("\n🧪 Testing FastAPI app creation...")
    
    try:
        from app.main import app
        print(f"  ✅ FastAPI app loaded successfully")
        print(f"     Title: {app.title}")
        print(f"     Version: {app.version}")
        print(f"     Routes: {len(app.routes)} routes registered")
        return True
    except Exception as e:
        print(f"  ❌ App loading failed: {e}")
        import traceback
        traceback.print_exc()
        return False


def main():
    """Run all tests"""
    print("=" * 60)
    print("🚀 EcoScan Backend Startup Test")
    print("=" * 60)
    
    results = []
    
    # Run tests
    results.append(("Imports", test_imports()))
    results.append(("Models", test_models()))
    results.append(("Database", test_database_connection()))
    results.append(("App Creation", test_app_creation()))
    
    # Summary
    print("\n" + "=" * 60)
    print("📊 Test Summary")
    print("=" * 60)
    
    for test_name, passed in results:
        status = "✅ PASS" if passed else "❌ FAIL"
        print(f"{test_name:20} {status}")
    
    all_passed = all(result[1] for result in results)
    
    print("\n" + "=" * 60)
    if all_passed:
        print("🎉 All tests passed!")
        print("\n📌 Run the server with:")
        print("   uvicorn app.main:app --reload --host 0.0.0.0 --port 5000")
        print("\nOr use:")
        print("   python -m app.main")
    else:
        print("❌ Some tests failed. Please fix the issues above.")
    print("=" * 60)
    
    return 0 if all_passed else 1


if __name__ == '__main__':
    sys.exit(main())

