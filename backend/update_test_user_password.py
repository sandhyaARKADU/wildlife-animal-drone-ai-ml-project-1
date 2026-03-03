#!/usr/bin/env python3
"""
Script to update the test user's password to a valid bcrypt hash.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from config import settings
from app.models import User
from app.auth_utils import get_password_hash


def main():
    print("Updating test user password...")
    
    # Create database engine
    engine = create_engine(settings.DATABASE_URL)
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = SessionLocal()
    
    try:
        # Find test user
        test_user = db.query(User).filter(User.email == "test@test.com").first()
        
        if test_user:
            # Update password with valid bcrypt hash
            test_user.password_hash = get_password_hash("test123")
            db.commit()
            print("✓ Test user password updated successfully!")
        else:
            print("✗ Test user not found")
    
    except Exception as e:
        print(f"✗ Error: {e}")
        db.rollback()
    
    finally:
        db.close()


if __name__ == "__main__":
    main()