# VisionAI Platform - Quick Reference

## Current Version: 4.0.0

## Common Tasks

### Add a New API Endpoint

1. Create/update router file in `backend/app/api/`:
```python
@router.post("/new-endpoint")
async def new_endpoint(
    param: str = Form(...),
    db: Session = Depends(get_db)
):
    # Implementation
    return {"success": True, "data": result}
```

2. If new router, register in `backend/app/main.py`:
```python
from app.api import new_module
app.include_router(new_module.router, prefix="/api/v1/new-module", tags=["NewModule"])
```

### Add a New Frontend View/Tab

1. Create component in `frontend/src/components/`:
```tsx
const NewComponent: React.FC = () => {
  return <div>...</div>;
};
export default NewComponent;
```

2. Add to `HomePage.tsx`:
```tsx
// Import
import NewComponent from '../components/NewComponent';

// Add to ViewType
type ViewType = 'detection' | 'compare' | 'reports' | 'storage' | 'newview';

// Add to navItems
{ id: 'newview', label: 'New View', icon: <IconName size={20} /> },

// Add to render
{currentView === 'newview' && <NewComponent />}
```

### Add a New Route/Page

1. Create page in `frontend/src/pages/`:
```tsx
const NewPage: React.FC = () => {
  return <div>...</div>;
};
export default NewPage;
```

2. Add route in `frontend/src/App.tsx`:
```tsx
import NewPage from './pages/NewPage';

<Route path="/new-page" element={<NewPage />} />
```

3. Add link in navigation (HomePage.tsx moreLinks or as direct Link)

### Add a New Database Model

1. Create model in `backend/app/models/`:
```python
from sqlalchemy import Column, String, DateTime
from app.database import Base

class NewModel(Base):
    __tablename__ = 'new_models'
    id = Column(String(36), primary_key=True)
    # ... columns
```

2. Import in `backend/app/models/__init__.py`:
```python
from app.models.new_model import NewModel
```

3. Create table (auto-created on startup or use migration)

### Add a New Icon

Add to `frontend/src/components/icons/Icons.tsx`:
```tsx
export const NewIcon: React.FC<IconProps> = ({ size = 24, className = '' }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    className={className}
  >
    {/* SVG path */}
  </svg>
);
```

## Debugging

### Backend Logs
```bash
# Run with debug logging
DEBUG=true python -m app.main

# Check API docs
open http://localhost:5001/api/docs
```

### Frontend Console
```typescript
console.log('API Response:', result);
console.error('Error:', err);
```

### Database Queries
```python
# In endpoint or service
from app.database import SessionLocal

db = SessionLocal()
results = db.query(Model).filter(Model.field == value).all()
print(f"Found {len(results)} records")
```

### API Testing
```bash
# Health check
curl http://localhost:5001/health

# Test image analysis
curl -X POST http://localhost:5001/api/v1/analyze/image \
  -F "file=@test.jpg" \
  -F "mission_id=test-001"

# Test video analysis (standard - waits for completion)
curl -X POST http://localhost:5001/api/v1/analyze/video \
  -F "file=@test.mp4" \
  -F "mission_id=test-001"

# Test streaming video analysis (SSE - real-time events)
curl -N -X POST http://localhost:5001/api/v1/analyze/video/stream \
  -F "file=@test.mp4" \
  -F "mission_id=test-001" \
  -F "frame_interval=0.5" \
  -F "max_frames=30"

# Check streaming status
curl http://localhost:5001/api/v1/analyze/video/stream/status

# List storage providers
curl http://localhost:5001/api/v1/storage/providers
```

## Common Issues & Solutions

### "404 Not Found" on API
- Check if router is registered in `main.py`
- Check for double prefix (in both router definition and main.py)
- Verify endpoint path matches request

### "CORS Error"
- Check `CORS_ORIGINS` in backend config
- Ensure frontend URL is in allowed origins

### "Import Error" in Backend
- Use lazy loading for circular imports
- Check `__init__.py` files

### "Type Error" in Frontend
- Use `import type` for interfaces
- Check for undefined values before accessing properties

### "Database Error"
- Check connection string in config
- Ensure tables are created (restart backend)
- Check foreign key constraints

## Environment Setup

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt

# Set environment variables
export DATABASE_URL="mysql+pymysql://user:pass@localhost:3306/visionai"
export GEMINI_API_KEY="your-gemini-key"
export OPENAI_API_KEY="your-openai-key"  # Optional, for fallback
export ANTHROPIC_API_KEY="your-anthropic-key"  # Optional, for fallback

# Run
python -m app.main
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Database (MySQL)
```sql
CREATE DATABASE visionai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'visionai'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON visionai.* TO 'visionai'@'localhost';
```

## Useful Commands

```bash
# Backend - run with auto-reload
uvicorn app.main:app --reload --port 5001

# Frontend - build for production
npm run build

# Check Python types
mypy app/

# Format Python code
black app/

# Lint TypeScript
npm run lint
```
