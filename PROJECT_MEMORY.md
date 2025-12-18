# Project Memory — Important Decisions & Learnings

**Last Updated**: 2025-12-17  
**Purpose**: This file captures important decisions, user preferences, fixes, and learnings that should be remembered across conversations.

---

## User Preferences

### Development Workflow
- **User prefers to run commands manually**: Always provide step-by-step instructions instead of auto-running npm/node commands
- **Manual execution**: User will execute commands themselves, so provide clear instructions

---

## Architecture Decisions

### 1. Full-Stack Architecture
**Decision**: Extended POC to full-stack with Python/Flask backend

**Components**:
- Frontend: React + TypeScript + Vite (existing)
- Backend: Python + Flask + SQLAlchemy (new)
- Database: MySQL (new)
- Storage: Multi-provider (S3, GDrive, Azure) (new)
- Maps: Google Maps for location visualization (new)

**Why**: Customer required end-to-end flow with persistent storage, cloud integration, and real location tracking.

---

### 2. Storage Service Pattern
**Decision**: Abstract storage provider pattern with factory

**Providers implemented**:
- `S3StorageService` - AWS S3
- `GoogleDriveStorageService` - Google Drive API
- `AzureBlobStorageService` - Azure Blob Storage
- `LocalStorageService` - Local filesystem

**Pattern**:
```python
service = StorageFactory.create('s3', config)
files = service.list_files(path)
data = service.download_file(file_id)
```

**Why**: Allows customers to use their existing storage infrastructure without code changes.

---

### 3. Google Maps Integration
**Decision**: Full Google Maps integration for location tracking

**Features**:
- GeoJSON location export
- Heatmap visualization
- Species tracking paths
- Marker clustering
- Reverse geocoding

**Data flow**:
1. Extract GPS from image EXIF
2. Store in `locations` table (lat, lng, altitude)
3. Reverse geocode for address
4. Export as GeoJSON for frontend
5. Render on Google Maps

---

### 4. JWT Authentication
**Decision**: JWT-based auth with refresh tokens

**Implementation**:
- `access_token`: Short-lived (1 hour)
- `refresh_token`: Long-lived for token refresh
- Role-based: admin, analyst, viewer

**Why**: Stateless authentication suitable for REST API and potential mobile apps.

---

### 5. Database Design
**Decision**: MySQL with SQLAlchemy ORM

**Key tables**:
- `users` - Authentication
- `missions` - Analysis sessions
- `detections` - Wildlife detections
- `bounding_boxes` - Detection regions
- `locations` - GPS coordinates
- `storage_configs` - Cloud storage configs

**Why**: MySQL is widely supported, good for relational data, and customer-friendly.

---

## Critical Fixes Applied (Frontend)

### 1. Import Path Issues
**Problem**: Incorrect relative paths in `App.tsx`
**Fix**: Changed `../components/` to `./components/`

### 2. TypeScript Type-Only Imports
**Problem**: `verbatimModuleSyntax` requires `import type`
**Fix**: Changed all type imports:
```typescript
import type { WildlifeDetection } from '../types';
```

### 3. Tailwind CSS v4 Configuration
**Problem**: PostCSS error with v3 config
**Fix**: 
- Deleted `tailwind.config.js`
- Use `@tailwindcss/postcss` plugin
- Use `@import "tailwindcss";` in CSS

### 4. Layout & Scrolling
**Problem**: Content not scrollable
**Fix**: Flex layout pattern with `flex-shrink-0` for fixed, `flex-1 min-h-0 overflow-auto` for scrollable

---

## Backend Implementation Notes

### API Route Organization
```
/api/v1/
  ├── auth/         # Authentication
  ├── missions/     # Mission CRUD
  ├── detections/   # Detection management
  ├── storage/      # Cloud storage
  ├── locations/    # Google Maps
  └── analyze/      # AI processing
```

### Service Layer Pattern
```
API Routes → Services → Models → Database
     ↓
External APIs (Gemini, Maps, Storage)
```

### Error Handling
- All API routes return `{error: "message"}` on failure
- HTTP status codes: 200, 201, 400, 401, 403, 404, 500
- Validation errors return 400 with details

---

## Key Files Reference

### Backend
| File | Purpose |
|------|---------|
| `backend/run.py` | Entry point |
| `backend/config.py` | Configuration |
| `backend/app/__init__.py` | App factory |
| `backend/app/services/*.py` | Business logic |
| `backend/app/models/*.py` | Database models |
| `backend/app/api/*.py` | Route handlers |

### Frontend
| File | Purpose |
|------|---------|
| `src/App.tsx` | Main component |
| `src/services/apiService.ts` | Backend API client |
| `src/services/geminiService.ts` | Direct Gemini (POC) |
| `src/types.ts` | TypeScript types |

### Documentation
| File | Purpose |
|------|---------|
| `docs/SYSTEM_DESIGN.md` | HLD + LLD |
| `docs/INTERACTIVE_FLOW.md` | User journeys |
| `PROJECT_CONTEXT.md` | Full project context |
| `PROJECT_MEMORY.md` | This file |

---

## Environment Variables

### Frontend (`.env`)
```
VITE_API_KEY=gemini-key
VITE_API_URL=http://localhost:5000/api/v1
VITE_GOOGLE_MAPS_KEY=maps-key
```

### Backend (`.env`)
```
DATABASE_URL=mysql+pymysql://...
GEMINI_API_KEY=xxx
GOOGLE_MAPS_API_KEY=xxx
SECRET_KEY=xxx
JWT_SECRET_KEY=xxx
AWS_ACCESS_KEY_ID=xxx (optional)
AWS_SECRET_ACCESS_KEY=xxx (optional)
```

---

## Storage Provider Configurations

### AWS S3
```json
{
  "access_key_id": "AKIA...",
  "secret_access_key": "...",
  "bucket": "bucket-name",
  "region": "us-east-1",
  "prefix": "optional/path"
}
```

### Google Drive
```json
{
  "client_id": "xxx.apps.googleusercontent.com",
  "client_secret": "...",
  "refresh_token": "...",
  "folder_id": "folder_id"
}
```

### Azure Blob
```json
{
  "account_name": "storageaccount",
  "account_key": "...",
  "container": "container-name"
}
```

---

## Testing Checklist

### Backend
- [ ] User registration/login
- [ ] Mission CRUD operations
- [ ] Image analysis with Gemini
- [ ] Video frame extraction
- [ ] Storage provider connection
- [ ] File listing and import
- [ ] Location geocoding
- [ ] Export (JSON, CSV, GeoJSON)

### Frontend
- [ ] API service connectivity
- [ ] Auth token management
- [ ] Mission creation workflow
- [ ] File upload and analysis
- [ ] Detection list display
- [ ] Analytics charts
- [ ] Map visualization
- [ ] Report export

---

## Quick Commands

### Start Development
```bash
# Terminal 1 - Backend
cd backend
source venv/bin/activate
python run.py

# Terminal 2 - Frontend
npm run dev
```

### Database Reset
```bash
mysql -u root -p -e "DROP DATABASE IF EXISTS ecoscan_db;"
mysql -u root -p < backend/database/init.sql
```

### Install Dependencies
```bash
# Frontend
npm install

# Backend
cd backend
pip install -r requirements.txt
```

---

## Future Considerations

### Phase 2 (Production)
- Implement proper key management (KMS/Secret Manager)
- Add comprehensive logging and monitoring
- Set up CI/CD pipeline
- Add rate limiting and request validation
- Implement proper RBAC

### Phase 3 (Scale)
- Job queue for async processing (Celery/Redis)
- Real-time streaming support (WebSocket)
- Edge processing capability
- Enterprise SSO integration
- Multi-tenant architecture

---

## Lessons Learned

1. **Tailwind v4 is different** - No JS config file, use CSS import
2. **TypeScript strict mode** - Always use `import type` for types
3. **Flask blueprints** - Good for organizing large APIs
4. **Storage abstraction** - Factory pattern works well for multi-provider
5. **GeoJSON standard** - Use for map data interchange
6. **CORS in dev** - Flask-CORS needed for local development
7. **JWT refresh** - Implement token refresh for better UX
8. **User prefers manual** - Don't auto-run commands

---

## Important Reminders

- ✅ Use `import type` for TypeScript type-only imports
- ✅ Tailwind v4 uses CSS-based config
- ✅ All backend routes need JWT (except auth)
- ✅ Use factory pattern for storage providers
- ✅ Export locations as GeoJSON for maps
- ✅ User runs commands manually - provide instructions
- ✅ Test with actual storage providers before demo
