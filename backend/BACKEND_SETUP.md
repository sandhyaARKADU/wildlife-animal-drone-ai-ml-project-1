# EcoScan Backend Setup Guide

## Prerequisites

- Python 3.10+
- MySQL 8.0+
- Redis (optional, for background tasks)

## Quick Start

### 1. Create Virtual Environment

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Set Up MySQL Database

```sql
-- Connect to MySQL
mysql -u root -p

-- Create database
CREATE DATABASE ecoscan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (optional)
CREATE USER 'ecoscan'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON ecoscan_db.* TO 'ecoscan'@'localhost';
FLUSH PRIVILEGES;
```

Update `.env` with your database URL:
```
DATABASE_URL=mysql+pymysql://ecoscan:your_password@localhost:3306/ecoscan_db
```

### 5. Initialize Database

```bash
# Initialize tables
flask init-db

# (Optional) Seed with admin user
flask seed-db
```

### 6. Run the Server

```bash
python run.py
```

The API will be available at `http://localhost:5000`

API Documentation: `http://localhost:5000/api/docs`

## API Endpoints Overview

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get JWT token
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user

### Missions
- `GET /api/missions/` - List missions
- `POST /api/missions/` - Create mission
- `GET /api/missions/<uuid>` - Get mission details
- `PUT /api/missions/<uuid>` - Update mission
- `DELETE /api/missions/<uuid>` - Delete mission
- `POST /api/missions/<uuid>/start` - Start processing

### Detections
- `GET /api/detections/` - List detections (with filters)
- `POST /api/detections/` - Create detection
- `GET /api/detections/<uuid>` - Get detection details
- `POST /api/detections/<uuid>/verify` - Verify/reject detection
- `DELETE /api/detections/<uuid>` - Delete detection

### Storage
- `GET /api/storage/providers` - List supported storage providers
- `POST /api/storage/browse` - Browse files in storage
- `POST /api/storage/import` - Import files to mission
- `POST /api/storage/url` - Get signed URL for file
- `POST /api/storage/test-connection` - Test storage connection

### Analytics
- `GET /api/analytics/summary` - Get summary statistics
- `GET /api/analytics/species` - Get species breakdown
- `GET /api/analytics/timeline` - Get detections over time
- `GET /api/analytics/heatmap` - Get heatmap data
- `GET /api/analytics/export` - Export data (CSV/JSON)

### Maps
- `GET /api/maps/locations` - Get animal locations
- `GET /api/maps/geojson` - Get locations as GeoJSON
- `GET /api/maps/clusters` - Get clustered locations
- `GET /api/maps/species-distribution` - Get species distribution
- `GET /api/maps/track/<species>` - Get species movement track

## Storage Provider Configuration

### AWS S3
```env
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_S3_BUCKET=your-bucket-name
AWS_S3_REGION=us-east-1
```

### Google Cloud Storage
```env
GCS_BUCKET=your-bucket-name
GCS_CREDENTIALS_FILE=/path/to/service-account.json
```

### Google Drive
```env
GOOGLE_DRIVE_CREDENTIALS_FILE=/path/to/service-account.json
GOOGLE_DRIVE_FOLDER_ID=your-folder-id
```

### Azure Blob Storage
```env
AZURE_STORAGE_CONNECTION_STRING=your-connection-string
AZURE_CONTAINER_NAME=your-container-name
```

## Running with Docker (Future)

```bash
docker-compose up -d
```

## Production Deployment

1. Set `FLASK_ENV=production`
2. Use strong `SECRET_KEY` and `JWT_SECRET_KEY`
3. Configure proper database credentials
4. Set up reverse proxy (nginx)
5. Use Gunicorn for production WSGI server:
   ```bash
   gunicorn -w 4 -b 0.0.0.0:5000 run:app
   ```

