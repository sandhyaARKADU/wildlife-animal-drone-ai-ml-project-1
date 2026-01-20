# EcoScan Drone AI - Code Patterns & Conventions

## Frontend (React/TypeScript)

### Component Structure
```tsx
/**
 * Component description
 */
import React, { useState, useEffect } from 'react';
import { IconName } from './icons/Icons';

// Type definitions at top
interface Props {
  prop1: string;
  onAction?: (value: string) => void;
}

interface InternalState {
  loading: boolean;
  data: SomeType | null;
}

const ComponentName: React.FC<Props> = ({ prop1, onAction }) => {
  // State
  const [state, setState] = useState<InternalState>({ loading: false, data: null });
  
  // Effects
  useEffect(() => {
    loadData();
  }, []);
  
  // Handlers
  const handleAction = async () => {
    // ...
  };
  
  // Render
  return (
    <div className="...">
      {/* JSX */}
    </div>
  );
};

export default ComponentName;
```

### Type Imports
Always use `import type` for type-only imports:
```tsx
import type { Detection, AnalysisResponse } from '../types';
import { someFunction } from '../utils';
```

### Styling Classes
```tsx
// Glass panel effect
<div className="glass-panel rounded-xl p-6">

// Tab navigation
<nav className="tab-nav">
  <button className={`tab-item ${isActive ? 'active' : ''}`}>

// Gradient buttons
<button className="bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500">

// Status indicators
<span className="text-emerald-400">Success</span>
<span className="text-red-400">Error</span>
```

### API Calls
```tsx
const handleSubmit = async () => {
  setLoading(true);
  setError(null);
  
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mission_id', missionId);
    
    const response = await fetch(`${API_URL}/analyze/image`, {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || 'Request failed');
    }
    
    const result = await response.json();
    setData(result);
  } catch (err: any) {
    setError(err.message);
    console.error('API error:', err);
  } finally {
    setLoading(false);
  }
};
```

### Icon Usage
```tsx
import { SearchIcon, SpinnerIcon, AlertCircleIcon } from './icons/Icons';

// Usage
<SearchIcon size={20} className="text-emerald-400" />
{loading && <SpinnerIcon size={20} />}
```

## Backend (FastAPI/Python)

### Router Structure
```python
"""
Module description
"""
from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Form
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth_utils import get_current_user, get_optional_user
from app.models.user import User

# Router WITHOUT prefix (prefix added in main.py)
router = APIRouter(tags=["ModuleName"])


@router.post("/endpoint")
async def endpoint_name(
    file: UploadFile = File(...),
    param: str = Form(...),
    current_user: User = Depends(get_optional_user),
    db: Session = Depends(get_db)
):
    """
    Endpoint description.
    
    Args:
        file: Description
        param: Description
    
    Returns:
        Description
    """
    try:
        # Implementation
        return {
            "success": True,
            "data": result,
            "message": "Success message"
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
```

### Lazy Loading Pattern
```python
class ServiceClass:
    def __init__(self):
        self._dependency = None
    
    @property
    def dependency(self):
        """Lazy load to avoid import cycles"""
        if self._dependency is None:
            from app.services.other import OtherService
            self._dependency = OtherService()
        return self._dependency
```

### Database Model Pattern
```python
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime
import uuid

class ModelName(Base):
    __tablename__ = 'table_name'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey('users.id'), nullable=False)
    name = Column(String(255), nullable=False)
    data = Column(JSON, default={})
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="items")
    
    def to_dict(self, include_sensitive=False):
        return {
            'id': self.id,
            'name': self.name,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }
```

### Response Patterns
```python
# Success response
return {
    "success": True,
    "data": {...},
    "message": "Operation completed"
}

# List response
return {
    "success": True,
    "items": [...],
    "total": count,
    "page": page,
    "per_page": per_page
}

# Error response (via HTTPException)
raise HTTPException(
    status_code=400,
    detail="Error message"
)
```

### Type Hints
Use Union for Python < 3.10 compatibility:
```python
from typing import List, Optional, Dict, Any, Union, Tuple

def function(
    param: Optional[str] = None,
    items: List[Dict[str, Any]] = None
) -> Union[str, bytes]:
    ...
```

## Naming Conventions

### Files
- Backend: `snake_case.py`
- Frontend: `PascalCase.tsx` for components, `camelCase.ts` for utilities

### Variables/Functions
- Backend: `snake_case`
- Frontend: `camelCase`

### Classes/Types
- Both: `PascalCase`

### Constants
- Both: `UPPER_SNAKE_CASE`

### API Endpoints
- Use kebab-case or snake_case: `/api/v1/batch-jobs` or `/api/v1/batch_jobs`
- RESTful: GET for read, POST for create, PUT for update, DELETE for delete
