# Database: SQL Schema, Initial Setup, Migrations & Debug Tips

This guide covers the VisionAI Platform (EcoScan) MySQL schema, initial database setup, migration workflow, and troubleshooting.

---

## 1. SQL Schema Overview

### 1.1 Core Tables (Required for main app)

| Table | Purpose |
|-------|--------|
| `users` | Authentication, roles (admin/analyst/viewer) |
| `missions` | Analysis sessions (upload, S3, gdrive, etc.) |
| `detections` | Per-image/frame detection results (species, confidence, scene) |
| `bounding_boxes` | Object boxes linked to detections |
| `locations` | GPS data per detection (Google Maps) |
| `storage_configs` | User cloud storage configs (S3, GDrive, Azure, local) |
| `batch_jobs` | Batch upload/import jobs |
| `batch_job_files` | Files in a batch job |
| `batch_job_results` | Per-file results for batch jobs |
| `environment_analyses` | Environment/scene analysis records |
| `environment_comparisons` | Before/after image comparisons |
| `anomalies` | Anomaly records linked to detections |
| `media_assets` | Media files linked to missions |

### 1.2 Optional / Feature Tables

| Table | Purpose |
|-------|--------|
| `organizations` | Multi-tenancy |
| `organization_members` | Org membership |
| `api_keys` | API key auth |
| `usage_records` | Usage/billing |
| `areas` | Geographic areas |
| `mangrove_detections` | Mangrove module |
| `plantation_projects` / `growth_records` | Plantation module |
| `faces`, `face_watchlists`, `face_recognitions` | Face module |
| `license_plates`, `vehicle_events` | License plate module |
| `camera_streams`, `stream_snapshots` | Camera streams |
| `webhooks`, `webhook_deliveries` | Webhooks |

### 1.3 Key Relationships

```
users
  ├── missions (user_id, nullable in DB for guest)
  ├── storage_configs (user_id)
  ├── batch_jobs.created_by
  └── organization_members / api_keys

missions
  ├── detections (mission_id) CASCADE
  ├── environment_analyses (mission_id)
  ├── media_assets (mission_id)
  └── batch_jobs.mission_id SET NULL

detections
  ├── bounding_boxes (detection_id) CASCADE
  ├── locations (detection_id) 1:1
  ├── anomalies (detection_id) CASCADE
  └── environment_analyses (detection_id)

batch_jobs
  ├── batch_job_files CASCADE
  ├── batch_job_results CASCADE
  └── detections.batch_job_id SET NULL
```

### 1.4 Important Columns

- **missions.user_id**: Nullable; guest analyses use a fixed guest user ID (see `get_guest_user_id()`).
- **detections**: Includes `species`, `confidence`, `scene_summary`, `scene_overview`, `detected_objects` (JSON), `analysis_mode`, `batch_job_id`, plus many optional analysis fields added by migrations.
- **storage_configs**: `config_encrypted` stores encrypted provider config (never returned raw to API).

### 1.5 Views (from init.sql)

- `species_summary` – species counts and confidence
- `mission_summary` – mission stats and detection counts
- `location_heatmap` – lat/long + species for maps

---

## 2. Initial Setup

### 2.1 Environment

Set in `backend/.env` (or environment):

```env
# Required: match your MySQL host/port/user/password
DATABASE_URL=mysql+pymysql://ecoscan:ecoscan_password@localhost:3307/ecoscan_db

# Optional tuning (defaults shown)
DATABASE_POOL_SIZE=10
DATABASE_MAX_OVERFLOW=20
DATABASE_POOL_RECYCLE=300
DATABASE_POOL_PRE_PING=true
```

- **Local with docker-compose.local.yml**: MySQL is usually on port **3307** (host). Use `localhost:3307` in `DATABASE_URL`.
- **Docker Compose (full stack)**: Use service name: `mysql://ecoscan:...@mysql:3306/ecoscan_db`.

### 2.2 Create Database and Base Schema

**Option A – MySQL client (recommended for first run)**

```bash
# From project root. Adjust -h/-P/-u/-p to your setup.
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password < backend/database/init.sql
```

`init.sql` creates:

- Database `ecoscan_db` (if not exists)
- Tables: `users`, `missions`, `detections`, `locations`, `bounding_boxes`, `storage_configs`
- Optional default admin user
- Views: `species_summary`, `mission_summary`, `location_heatmap`

**Option B – Docker MySQL**

```bash
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password < backend/database/init.sql
```

(If your MySQL container has no DB yet, create the DB first or use a full connection string that includes the database.)

### 2.3 Run Schema Migrations (SQL files)

Run in order. Skip any that are already applied (e.g. tables already exist).

```bash
# 004 = full schema (missions, detections, etc. – may overlap init.sql)
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/004_complete_schema.sql

# 007 = batch_jobs + detections columns
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/007_add_batch_jobs.sql
```

For other migration files (008–013), run in numerical order if your schema is missing those changes. Example:

```bash
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/014_add_composite_indexes.sql
```

### 2.4 Run Python Migration (columns + indexes + guest user)

This adds missing columns and indexes and ensures the guest user exists. Uses `DATABASE_URL` from `.env`.

```bash
cd backend
python database/run_migration.py
```

You should see steps like:

- [1] Updating `detections` (basic columns)
- [2] Updating `detections` (generalized analysis columns)
- [3] Adding indexes
- [4] Updating `bounding_boxes`
- [5] Creating `anomalies` table
- [6] Ensuring guest user exists

---

## 3. Migrations Reference

### 3.1 Migration Order (recommended)

| Order | What | How |
|-------|------|-----|
| 1 | Create DB + base tables + views | `init.sql` |
| 2 | Full schema (if not in init) | `004_complete_schema.sql` |
| 3 | Batch jobs + detections columns | `007_add_batch_jobs.sql` |
| 4 | Later SQL migrations (008–013) | Run in number order if needed |
| 5 | Programmatic columns/indexes/guest user | `python database/run_migration.py` |
| 6 | Composite indexes | `014_add_composite_indexes.sql` |

### 3.2 Commands Cheat Sheet

**Local (MySQL on 3307):**

```bash
# Init
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password < backend/database/init.sql

# Migrations (run from project root; DB name in last part of command)
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/004_complete_schema.sql
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/007_add_batch_jobs.sql
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/014_add_composite_indexes.sql

# Python migration (uses .env DATABASE_URL)
cd backend && python database/run_migration.py
```

**Docker (MySQL container name `ecoscan-mysql`):**

```bash
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/init.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/004_complete_schema.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/007_add_batch_jobs.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/014_add_composite_indexes.sql
```

**Python migration with explicit env:**

```bash
cd backend
export DATABASE_URL="mysql+pymysql://ecoscan:ecoscan_password@localhost:3307/ecoscan_db"
python database/run_migration.py
```

### 3.3 What 014_add_composite_indexes.sql Does

- `idx_missions_user_status` on `missions(user_id, status)`
- `idx_detections_mission_timestamp` on `detections(mission_id, timestamp)`
- `idx_batch_jobs_created_by_created_at` on `batch_jobs(created_by, created_at)`

Run **once per environment**. If an index already exists, the statement will error; either skip or drop the index first.

---

## 4. Debug Tips

### 4.1 Connection / Access denied

- **Check host and port**: Local Docker often uses `127.0.0.1:3307`; in-container use `mysql:3306`.
- **User/password**: Must match MySQL `CREATE USER` / `GRANT`. Test with:
  ```bash
  mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db -e "SELECT 1"
  ```
- **Database exists**: `init.sql` creates `ecoscan_db`; if you use another name, set it in `DATABASE_URL` and create the DB first.

### 4.2 "Unknown database" or wrong DB

- Ensure `DATABASE_URL` ends with `/ecoscan_db` (or your DB name).
- For raw `mysql` commands, specify the DB:  
  `mysql ... ecoscan_db < file.sql`  
  or run `USE ecoscan_db;` before other statements.

### 4.3 Migration script fails (run_migration.py)

- **Import/config errors**: Run from `backend` so `app` and `config` resolve:
  ```bash
  cd backend
  python database/run_migration.py
  ```
- **Duplicate column/index**: Script is idempotent for columns/indexes it checks; for others (e.g. 014), run the SQL once or handle “already exists” in your process.
- **Foreign key / charset**: If you see FK or charset errors, ensure `users` exists first and tables use `utf8mb4` (init and 004 use `utf8mb4`/`utf8mb4_unicode_ci`).

### 4.4 Pool exhausted / timeouts

- Increase in `.env`:
  ```env
  DATABASE_POOL_SIZE=10
  DATABASE_MAX_OVERFLOW=20
  DATABASE_POOL_RECYCLE=300
  ```
- Enable `DATABASE_POOL_PRE_PING=true` (default) so bad connections are replaced.

### 4.5 Inspect current schema

**List tables:**

```bash
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db -e "SHOW TABLES;"
```

**Columns of `detections`:**

```bash
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db -e "DESCRIBE detections;"
```

**After Python migration** (from backend):

```bash
cd backend && python database/run_migration.py
# Script also runs show_current_schema() and prints detections columns
```

### 4.6 Guest user (unauthenticated analyses)

- Missions without a logged-in user use a fixed guest user ID (see `app.auth_utils.get_guest_user_id()`).
- `run_migration.py` ensures that user exists in `users` (e.g. `guest-user-uuid-0001`). If you see FK errors on `missions.user_id`, run the Python migration so the guest user is created.

### 4.7 SQL file runs but app still missing columns

- Confirm the migration that adds the column actually ran (e.g. `DESCRIBE detections`).
- Some columns are added only by **run_migration.py** (e.g. many detection analysis fields). Run:
  ```bash
  cd backend && python database/run_migration.py
  ```

### 4.8 Charset / collation

- Use `utf8mb4` and `utf8mb4_unicode_ci` for all tables. init and 004 set this; if you create tables manually, add:
  ```sql
  ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  ```

### 4.9 Quick connectivity test (backend)

```bash
cd backend
python -c "
from app.database import engine
with engine.connect() as c:
    r = c.execute('SELECT 1')
    print('OK', r.fetchone())
"
```

---

## 5. File Locations

| Item | Path |
|------|------|
| Init script | `backend/database/init.sql` |
| Python migration | `backend/database/run_migration.py` |
| SQL migrations | `backend/database/migrations/*.sql` |
| DB config | `backend/app/database.py` |
| Connection URL / pool settings | `backend/config.py` (and `backend/.env`) |
| ORM models | `backend/app/models/*.py` |

---

## 6. Summary Checklist

- [ ] MySQL running (local or Docker) and credentials in `backend/.env` as `DATABASE_URL`.
- [ ] Database created: run `backend/database/init.sql`.
- [ ] Schema and batch tables: run `004_complete_schema.sql` and `007_add_batch_jobs.sql` (and 008–013 if needed).
- [ ] Programmatic migration: `cd backend && python database/run_migration.py`.
- [ ] Composite indexes: run `014_add_composite_indexes.sql` once.
- [ ] Verify: `DESCRIBE detections;` and backend connectivity test above.

For more on app setup and env vars, see `SETUP.md`, `QUICKSTART.md`, and `DEPLOYMENT.md`.
