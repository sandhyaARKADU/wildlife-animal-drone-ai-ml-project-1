# VisionAI Platform: Setup, Contribution & Testing

This document describes how to **set up** the project, **contribute** code, and **test** the application—including recent improvements (security, performance, component structure, global state, accessibility, and types).

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Setup](#2-setup)
3. [Running the Application](#3-running-the-application)
4. [Contribution Guidelines](#4-contribution-guidelines)
5. [Testing the Application](#5-testing-the-application)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Prerequisites

| Requirement | Version / Notes |
|-------------|-----------------|
| **Node.js** | 18+ (LTS recommended) |
| **npm** | 9+ (or yarn/pnpm) |
| **Python** | 3.9+ |
| **MySQL** | 8.0+ (or MariaDB 10.5+) |
| **Redis** | 6+ (for Celery and caching) |
| **Git** | 2.x |

Optional for full features:

- **Docker & Docker Compose** – for running MySQL/Redis or full stack
- **LLM API keys** – Gemini (primary), OpenAI, Anthropic for analysis features

---

## 2. Setup

### 2.1 Clone the Repository

```bash
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project
```

### 2.2 Backend Setup

#### 2.2.1 Python Environment

```bash
cd backend
python -m venv venv
# On Windows: venv\Scripts\activate
source venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
```

#### 2.2.2 Environment Configuration

```bash
cp .env.example .env
```

Edit `backend/.env` and set at least:

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | MySQL connection string | `mysql+pymysql://user:pass@localhost:3307/ecoscan_db` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379/0` |
| `SECRET_KEY` | App secret (use a long random string in production) | Generate: `python -c "import secrets; print(secrets.token_urlsafe(64))"` |
| `JWT_SECRET_KEY` | JWT signing key | Same as above or another secret |
| `GEMINI_API_KEY` | Google Gemini API key (for analysis) | From Google AI Studio |
| `ENABLE_TEST_USER` | Create test user `test@test.com` (dev only) | `true` in dev, **must be false** in production |

Optional: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` for LLM fallback; cloud storage keys for S3/GDrive/Azure.

#### 2.2.3 Database

Create the MySQL database and run migrations:

```bash
# Create DB (if not using Docker)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run migrations (from backend directory with venv active)
alembic upgrade head
# Or apply schema manually: see docs/DATABASE_SQL_SCHEMA_AND_MIGRATIONS.md
```

#### 2.2.4 Redis

Ensure Redis is running locally or update `REDIS_URL` in `.env`. Example with Docker:

```bash
docker run -d --name redis -p 6379:6379 redis:7-alpine
```

### 2.3 Frontend Setup

#### 2.3.1 Install Dependencies

```bash
cd frontend
npm install
```

Key dependencies include:

- **React 19** + TypeScript + Vite
- **Tailwind CSS** for styling
- **@tanstack/react-query** for server state and API caching
- **zustand** for global client state
- **react-router-dom**, **axios**, **recharts**, etc.

#### 2.3.2 Environment (Optional)

Create `frontend/.env` if you need to override the API URL:

```bash
# frontend/.env
VITE_API_URL=http://localhost:5001/api/v1
```

Default in code is `http://localhost:5001/api/v1` when not set.

### 2.4 Optional: Docker Compose (MySQL + Redis)

If you use the project’s Docker Compose for local DB and Redis:

```bash
docker-compose -f docker-compose.local.yml up -d
```

Then point `backend/.env` at the exposed ports (e.g. MySQL on 3307, Redis on 6379) and run migrations as above.

---

## 3. Running the Application

Run backend and frontend in separate terminals. The project is intended to be run **manually** (no auto-start of servers in tooling).

### 3.1 Start the Backend

```bash
cd backend
source venv/bin/activate   # or venv\Scripts\activate on Windows
uvicorn app.main:app --reload --host 0.0.0.0 --port 5001
```

- API: `http://localhost:5001`
- API docs: `http://localhost:5001/docs`
- Health: `http://localhost:5001/health`

### 3.2 Start the Frontend

```bash
cd frontend
npm run dev
```

- App: `http://localhost:5173` (or the port Vite prints)

### 3.3 Optional: Celery Worker (for async/batch jobs)

If using batch jobs or Celery tasks:

```bash
cd backend
celery -A app.worker worker -l info
```

---

## 4. Contribution Guidelines

### 4.1 Branching and Workflow

- Create a feature branch from `main` (or the current default branch):
  - `feature/<short-name>` for new features
  - `fix/<short-name>` for bug fixes
- Keep branches focused; prefer smaller, reviewable PRs.
- Ensure the branch is up to date with the target branch before opening a PR.

### 4.2 Code Conventions

- **Python (backend)**  
  - `snake_case` for variables and functions, `PascalCase` for classes.  
  - Use `Union[X, Y]` instead of `X | Y` if supporting Python &lt; 3.10.  
  - No `print()` for business/flow logging; use the project’s logging (e.g. `observability`).

- **TypeScript (frontend)**  
  - `camelCase` for variables and functions, `PascalCase` for types and components.  
  - Prefer `import type` for type-only imports.  
  - Avoid `any`; use shared types from `frontend/src/types/` or component-specific types.

- **API contract**  
  - Backend responses: `{"success": true, ...}` where applicable.  
  - Router prefixes are set in `backend/app/main.py`, not in the router modules.

### 4.3 Where to Put New Code

| Area | Location | Notes |
|------|----------|--------|
| Backend API routes | `backend/app/api/` | Register in `main.py` |
| Backend business logic | `backend/app/services/`, `backend/app/core/` | Keep routers thin |
| Frontend API calls | `frontend/src/services/` | Use existing services or add new ones |
| Server state (cached API data) | `frontend/src/api/hooks.ts` | React Query hooks; add query keys in `queryKeys.ts` |
| Global UI/client state | `frontend/src/store/useAppStore.ts` | Zustand store |
| Shared types | `frontend/src/types/` (e.g. `analysis.ts`) | Use in services and components |
| New UI components | `frontend/src/components/` | Prefer under feature folders (e.g. `objectDetector/`, `bulkUpload/`) |
| Icons | `frontend/src/components/icons/Icons.tsx` | Add new icons here (or split as per project convention) |

### 4.4 Frontend Architecture (Recent Changes)

- **React Query**  
  - Used for server state (missions, batch jobs, storage configs).  
  - Provider in `frontend/src/main.tsx`; client in `frontend/src/api/queryClient.ts`.  
  - After mutations (e.g. create/delete storage config), call the appropriate `useInvalidate*` so lists refetch.

- **Zustand**  
  - Used for client-only state shared across components (e.g. bulk upload flow: `activeJobId`, `completedJobId`, `bulkUploadError`).  
  - Store: `frontend/src/store/useAppStore.ts`.  
  - Prefer React Query for server data and Zustand for UI/flow state.

- **Component structure**  
  - Large flows are split into smaller components and types:
    - `frontend/src/components/objectDetector/` – types, `VideoFrameStrip`, `DetectionSummaryCards`
    - `frontend/src/components/bulkUpload/` – options panel, local dropzone, S3/GDrive browsers, shared types

### 4.5 Pull Request Checklist

- [ ] Code follows the project’s style (no `print()` in backend, no `any` in frontend where avoidable).
- [ ] New API endpoints or breaking changes are documented (e.g. in `docs/API_GUIDE.md` if applicable).
- [ ] Frontend: new server data usage goes through React Query hooks where appropriate; mutations invalidate the right queries.
- [ ] You have run the app and performed basic manual checks (see [Testing](#5-testing-the-application)).
- [ ] Backend: `SECRET_KEY` / `JWT_SECRET_KEY` / `ENABLE_TEST_USER` are not hardcoded; production safety is preserved.

---

## 5. Testing the Application

The project emphasizes **manual testing**. Below are structured scenarios to verify setup and recent changes (security, performance, component split, global state, accessibility, types).

### 5.1 Smoke Test (Setup Verification)

1. **Backend**  
   - Open `http://localhost:5001/health`. Expect a healthy status and version.  
   - Open `http://localhost:5001/docs`. Try an endpoint that doesn’t require auth (e.g. health).

2. **Frontend**  
   - Open `http://localhost:5173`.  
   - Home page loads; no blank screen or console errors.  
   - Navigate: Analysis, Compare, Reports, Bulk Upload, then “More” → Cloud Storage, Model Training, Documentation.

3. **Auth (if test user enabled)**  
   - Log in with `test@test.com` and the configured test password (see backend docs).  
   - Confirm protected endpoints or UI behave correctly after login.

### 5.2 Security-Related Checks

- **No hardcoded secrets**  
  - Search the repo for placeholder secrets or real keys; confirm backend uses `backend/.env` and that `ENABLE_TEST_USER` is only `true` in development.

- **Test user only in dev**  
  - With `ENABLE_TEST_USER=false`, the test user must not be auto-created.  
  - With `ENABLE_TEST_USER=true`, login with test credentials and verify limited/expected behavior.

- **Frontend**  
  - Auth tokens are sent via httpOnly cookies (no token in `localStorage` for session).  
  - Rendered API content (e.g. scene summaries) is sanitized (e.g. DOMPurify) where applicable.

### 5.3 Global State & React Query

- **Bulk upload flow (Zustand)**  
  1. Go to **Bulk Upload**.  
  2. Add files (or use S3/GDrive if configured) and start a batch job.  
  3. Confirm the progress tracker appears and that on completion the **Analysis Results** view shows.  
  4. Click “New Upload”; the completed state clears and the upload UI is shown again.  
  5. Confirm no duplicate job IDs or stuck “processing” state when starting another job.

- **Storage configs (React Query)**  
  1. Open **Cloud Storage** (from “More” or direct route).  
  2. Create a new storage config (e.g. S3 or Google Drive) and save.  
  3. Confirm the config list updates and the new config appears.  
  4. Go to **Bulk Upload** → S3 or Google Drive tab.  
  5. Confirm the new config appears in the dropdown without a full page reload.

- **Batch job results (React Query)**  
  1. From Bulk Upload, run a job to completion (or use an existing completed job ID).  
  2. Confirm the results view loads (grid/list, detections).  
  3. If the backend sends WebSocket `job_complete`, confirm the results view updates without manually refreshing.  
  4. On error, click **Retry** and confirm results refetch.

### 5.4 Component Structure & UI

- **ObjectDetector (Analysis tab)**  
  1. Upload an image and run analysis.  
  2. Confirm results show: Scene Overview, What We Found, Scene Explanation, Environment, etc.  
  3. Upload a video and run analysis (streaming if enabled).  
  4. Confirm frame strip appears and selecting a frame updates the detail cards.  
  5. Confirm no layout or duplicate blocks; “What We Found” and “Scene Explanation” come from the split components.

- **Bulk upload tabs**  
  1. **Local**: Drag-and-drop and file list; “Start Batch Upload” and progress.  
  2. **S3**: Config dropdown, path input, file list, “Import … from S3”.  
  3. **Google Drive**: Config, folder ID, file list, import.  
  4. **Options**: “Show Options” toggles sensitivity, frame interval, max frames, etc.

### 5.5 Accessibility (Manual)

- **Keyboard**  
  - Tab through the main navigation (Analysis, Compare, Reports, Bulk Upload, More).  
  - Open “More” with Enter/Space; close with Escape.  
  - In Analysis, tab to Upload, Clear, Analyze/Stop, and Annotated/Original toggle.

- **Screen reader / ARIA**  
  - Main area has a sensible landmark (e.g. `role="main"`).  
  - Tabs use `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`.  
  - Buttons that toggle state (e.g. streaming, anomaly) use `aria-pressed` or `role="switch"` and `aria-checked`.  
  - Error messages use `role="alert"` or `aria-live` where appropriate.

### 5.6 TypeScript & Build

- From the repo root or frontend directory:

```bash
cd frontend
npm run build
```

- Resolve any TypeScript or lint errors before submitting a PR.  
- Fix or suppress only with good reason (e.g. existing third-party types); avoid adding `any` for new code.

---

## 6. Troubleshooting

| Issue | What to check |
|-------|----------------|
| Backend won’t start | `DATABASE_URL`, `REDIS_URL`, and required env vars in `backend/.env`; DB created and migrations applied; Redis running. |
| 401 on API calls | Auth: cookies (and CORS) if using browser; API keys if using programmatic access. |
| Frontend can’t reach API | `VITE_API_URL` in `frontend/.env` (or default) must match backend (e.g. `http://localhost:5001/api/v1`). CORS in backend must include the frontend origin. |
| “No detections” or empty batch results | Backend analysis pipeline (LLM/ML keys, model load); job status and WebSocket/SSE if using streaming. |
| Storage config list empty after create | React Query: after create, `invalidateStorageConfigs()` (or equivalent) must be called so the list refetches. |
| Zustand state seems stuck | Confirm a single store and that actions (e.g. `onJobComplete`, `setCompletedJobId`) are called; avoid duplicating store instances. |

---

## References

- **API**: `docs/API_GUIDE.md`  
- **Database**: `docs/DATABASE_SQL_SCHEMA_AND_MIGRATIONS.md`  
- **Backend architecture**: `docs/BackendArchitecture.md`  
- **Deployment**: `docs/ON_PREMISE_DEPLOYMENT.md`  
- **Frontend API/state**: `frontend/src/api/README.md`, `frontend/src/store/README.md`  
- **Project rules**: `.cursorrules` (and any `.cursor/rules` or `AGENTS.md` in the repo)

---

*Last updated for VisionAI Platform v4.1.0 and post–improvement-plan changes (security, performance, component split, React Query, Zustand, accessibility, types).*
