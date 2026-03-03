
import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '.')))

from app.models import BatchJob
from app.database import get_db
import json

db = next(get_db())

try:
    # Check if there are any existing batch jobs with analysis_options
    batch_job = db.query(BatchJob).filter(BatchJob.analysis_options != None).first()
    if batch_job:
        print(f"Existing batch job: {batch_job.id}")
        print(f"Analysis options: {batch_job.analysis_options}")
        print(f"Type of analysis options: {type(batch_job.analysis_options)}")
        print(f"Config extensions: {batch_job.config_extensions}")
        print(f"Type of config extensions: {type(batch_job.config_extensions)}")
    
    # Create a new batch job to test
    test_job = BatchJob(
        created_by='test_user',
        mission_id='test_mission',
        name='Test Job',
        source_type='local_upload',
        analysis_options={'sensitivity': 'medium', 'frame_interval': 1.0, 'max_frames': 30},
        config_extensions={'key1': 'value1', 'key2': 123, 'key3': [1, 2, 3]}
    )
    db.add(test_job)
    db.commit()
    db.refresh(test_job)
    
    print(f"New batch job: {test_job.id}")
    print(f"Analysis options: {test_job.analysis_options}")
    print(f"Type of analysis options: {type(test_job.analysis_options)}")
    print(f"Config extensions: {test_job.config_extensions}")
    print(f"Type of config extensions: {type(test_job.config_extensions)}")
    
    print("CustomJSON type works correctly!")
except Exception as e:
    print(f"Error: {e}")
    import traceback
    print(traceback.format_exc())
    db.rollback()
finally:
    db.close()
