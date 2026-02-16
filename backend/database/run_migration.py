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

def get_table_charset(connection, table_name):
    """Get the character set and collation of a table"""
    result = connection.execute(text("""
        SELECT CCSA.character_set_name, CCSA.collation_name
        FROM information_schema.TABLES T
        JOIN information_schema.COLLATION_CHARACTER_SET_APPLICABILITY CCSA 
            ON T.table_collation = CCSA.collation_name
        WHERE T.table_schema = DATABASE() 
        AND T.table_name = :table_name
    """), {"table_name": table_name})
    row = result.fetchone()
    if row:
        return row[0], row[1]
    return 'utf8mb4', 'utf8mb4_unicode_ci'

def create_anomalies_table(connection):
    """Create anomalies table if it doesn't exist"""
    result = connection.execute(text("""
        SELECT COUNT(*) 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'anomalies'
    """))
    count = result.scalar()
    if count == 0:
        # Get the charset/collation from the detections table to match
        charset, collation = get_table_charset(connection, 'detections')
        print(f"  Creating 'anomalies' table (charset: {charset}, collation: {collation})...")
        
        # Create table matching detections table charset/collation
        connection.execute(text(f"""
            CREATE TABLE anomalies (
                id VARCHAR(36) PRIMARY KEY,
                detection_id VARCHAR(36) NOT NULL,
                anomaly_type VARCHAR(50) NOT NULL,
                severity VARCHAR(20) NOT NULL,
                location_description VARCHAR(255),
                location_bbox JSON,
                description TEXT NOT NULL,
                confidence FLOAT NOT NULL,
                extra_data JSON,
                frame_number INT,
                frame_timestamp FLOAT,
                detected_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_anomalies_detection_id (detection_id),
                INDEX idx_anomalies_type (anomaly_type),
                INDEX idx_anomalies_severity (severity),
                INDEX idx_anomalies_detected_at (detected_at)
            ) ENGINE=InnoDB DEFAULT CHARSET={charset} COLLATE={collation}
        """))
        
        # Add foreign key separately after table creation
        print("  Adding foreign key constraint...")
        connection.execute(text("""
            ALTER TABLE anomalies 
            ADD CONSTRAINT fk_anomalies_detection 
            FOREIGN KEY (detection_id) REFERENCES detections(id) ON DELETE CASCADE
        """))
        return True
    else:
        print("  Table 'anomalies' already exists")
        return False

def ensure_guest_user(connection):
    """Ensure the guest user exists for unauthenticated operations"""
    result = connection.execute(text("""
        SELECT COUNT(*) FROM users WHERE id = 'guest-user-uuid-0001'
    """))
    count = result.scalar()
    if count == 0:
        print("  Creating guest user...")
        connection.execute(text("""
            INSERT INTO users (id, email, password_hash, name, role, is_active)
            VALUES ('guest-user-uuid-0001', 'guest@ecoscan.local', 'no-password', 'Guest User', 'viewer', TRUE)
        """))
        return True
    else:
        print("  Guest user already exists")
        return False

def run_migration():
    """Run the migration to add missing columns"""
    print("Starting database migration...")
    print(f"Database: {engine.url}")
    
    with engine.connect() as connection:
        trans = connection.begin()
        try:
            # Detections table - original columns
            print("\n[1] Updating 'detections' table - basic columns...")
            add_column_if_not_exists(connection, "detections", "scene_summary", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "ecological_assessment", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "primary_objects", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "environment", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "notable_features", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "analysis_mode", "VARCHAR(50) DEFAULT 'general'")
            add_column_if_not_exists(connection, "detections", "decision_method", "VARCHAR(20) NULL")
            add_column_if_not_exists(connection, "detections", "image_complexity", "FLOAT NULL")
            add_column_if_not_exists(connection, "detections", "batch_job_id", "VARCHAR(36) NULL")
            add_column_if_not_exists(connection, "detections", "created_at", "DATETIME DEFAULT CURRENT_TIMESTAMP")
            
            # NEW: Generalized analysis columns (Migration 013)
            print("\n[2] Updating 'detections' table - generalized analysis columns...")
            add_column_if_not_exists(connection, "detections", "scene_overview", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "time_of_day", "VARCHAR(50) NULL")
            add_column_if_not_exists(connection, "detections", "lighting_conditions", "VARCHAR(50) NULL")
            add_column_if_not_exists(connection, "detections", "scene_explanation", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "detected_objects", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "anomalies", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "high_confidence_counts", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "detected_categories", "JSON NULL")
            add_column_if_not_exists(connection, "detections", "objects_count", "INT DEFAULT 0")
            add_column_if_not_exists(connection, "detections", "scene_brief", "TEXT NULL")
            add_column_if_not_exists(connection, "detections", "scene_classification", "VARCHAR(50) NULL")
            
            # Add indexes
            print("\n[3] Adding indexes...")
            add_index_if_not_exists(connection, "detections", "idx_detections_batch_job_id", "batch_job_id")
            add_index_if_not_exists(connection, "detections", "idx_detections_analysis_mode", "analysis_mode")
            
            # Bounding boxes table
            print("\n[4] Updating 'bounding_boxes' table...")
            add_column_if_not_exists(connection, "bounding_boxes", "category", "VARCHAR(50) NULL")
            
            # Create anomalies table
            print("\n[5] Creating 'anomalies' table...")
            create_anomalies_table(connection)
            
            # Create guest user for unauthenticated access
            print("\n[6] Ensuring guest user exists...")
            ensure_guest_user(connection)
            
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
