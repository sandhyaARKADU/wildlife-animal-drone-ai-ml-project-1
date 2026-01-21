#!/usr/bin/env python3
"""
Database Migration Script
Adds missing columns to the detections table
"""
import os
import sys

# Add the backend directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import text
from app.database import engine

def get_existing_columns(connection, table_name):
    """Get list of existing columns for a table"""
    result = connection.execute(text(f"""
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = :table_name
    """), {"table_name": table_name})
    return [row[0] for row in result]

def add_column_if_not_exists(connection, table_name, column_name, column_def):
    """Add column if it doesn't exist"""
    existing = get_existing_columns(connection, table_name)
    if column_name not in existing:
        print(f"  Adding column: {table_name}.{column_name}")
        connection.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_def}"))
        return True
    else:
        print(f"  Column already exists: {table_name}.{column_name}")
        return False

def add_index_if_not_exists(connection, table_name, index_name, column_name):
    """Add index if it doesn't exist"""
    result = connection.execute(text("""
        SELECT COUNT(*) 
        FROM INFORMATION_SCHEMA.STATISTICS 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = :table_name 
        AND INDEX_NAME = :index_name
    """), {"table_name": table_name, "index_name": index_name})
    count = result.scalar()
    if count == 0:
        print(f"  Adding index: {index_name} on {table_name}.{column_name}")
        connection.execute(text(f"CREATE INDEX {index_name} ON {table_name}({column_name})"))
        return True
    else:
        print(f"  Index already exists: {index_name}")
        return False

def run_migration():
    """Run the migration to add missing columns"""
    print("Starting database migration...")
    print(f"Database: {engine.url}")
    
    with engine.connect() as connection:
        trans = connection.begin()
        try:
            # Detections table - new columns for comprehensive analysis
            print("\n[1] Updating 'detections' table...")
            add_column_if_not_exists(connection, "detections", "scene_summary", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "ecological_assessment", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "primary_objects", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "environment", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "notable_features", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "analysis_mode", "VARCHAR(20) DEFAULT 'llm'")
            add_column_if_not_exists(connection, "detections", "decision_method", "VARCHAR(20) NULL")
            add_column_if_not_exists(connection, "detections", "image_complexity", "FLOAT NULL")
            add_column_if_not_exists(connection, "detections", "batch_job_id", "VARCHAR(36) NULL")
            add_column_if_not_exists(connection, "detections", "created_at", "DATETIME DEFAULT CURRENT_TIMESTAMP")
            
            # Add index for batch_job_id
            add_index_if_not_exists(connection, "detections", "idx_detections_batch_job_id", "batch_job_id")
            
            # Bounding boxes table
            print("\n[2] Updating 'bounding_boxes' table...")
            add_column_if_not_exists(connection, "bounding_boxes", "category", "VARCHAR(50) NULL")
            
            trans.commit()
            print("\n✅ Migration completed successfully!")
            
        except Exception as e:
            trans.rollback()
            print(f"\n❌ Migration failed: {e}")
            raise

def show_current_schema():
    """Show current table schema"""
    print("\nCurrent detections table schema:")
    with engine.connect() as connection:
        result = connection.execute(text("""
            SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = DATABASE() 
            AND TABLE_NAME = 'detections'
            ORDER BY ORDINAL_POSITION
        """))
        for row in result:
            print(f"  {row[0]}: {row[1]} (nullable: {row[2]}, default: {row[3]})")

if __name__ == "__main__":
    try:
        run_migration()
        show_current_schema()
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)
