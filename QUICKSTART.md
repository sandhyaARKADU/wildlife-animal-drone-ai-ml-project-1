# VisionAI Platform - Complete Command Reference

A comprehensive guide with all commands needed to run locally and deploy to cloud.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Option A: Local Development (Recommended)](#option-a-local-development)
3. [Option B: Docker Full Stack](#option-b-docker-full-stack)
4. [Running Tests](#running-tests)
5. [Cloud Deployment - AWS](#cloud-deployment---aws)
6. [Cloud Deployment - Google Cloud](#cloud-deployment---google-cloud)
7. [Cloud Deployment - Azure](#cloud-deployment---azure)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

```bash
# Check versions
python3 --version    # Requires 3.9+
node --version       # Requires 18+
docker --version     # Requires 20+
git --version        # Any recent version
```

### Install Missing Software (macOS)

```bash
# Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Python 3.11
brew install python@3.11

# Node.js 18+
brew install node@18

# Docker Desktop
brew install --cask docker
```

### Install Missing Software (Ubuntu/Debian)

```bash
# Update package list
sudo apt update

# Python 3.11
sudo apt install python3.11 python3.11-venv python3-pip

# Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Docker
sudo apt install docker.io docker-compose
sudo usermod -aG docker $USER
```

### API Keys Required

1. **Google Gemini API Key** (Required)
   - Go to: https://aistudio.google.com/app/apikey
   - Create a new API key
   
2. **OpenAI API Key** (Optional - for fallback)
   - Go to: https://platform.openai.com/api-keys

3. **Anthropic API Key** (Optional - for fallback)
   - Go to: https://console.anthropic.com/

---

## Option A: Local Development

Best for development with hot-reload. Uses Docker only for MySQL and Redis.

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project
```

### Step 2: Start Infrastructure (MySQL + Redis)

```bash
# Start MySQL (port 3307) and Redis (port 6379)
docker-compose -f docker-compose.local.yml up -d

# Verify services are running
docker ps

# Expected output:
# ecoscan-mysql-dev    (port 3307)
# ecoscan-redis-dev    (port 6379)
# ecoscan-adminer      (port 8080) - DB UI
# ecoscan-redis-ui     (port 5540) - Redis UI
```

### Step 3: Setup Backend

```bash
# Navigate to backend
cd backend

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate        # macOS/Linux
# .\venv\Scripts\activate       # Windows

# Install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Create .env file
cp env.example .env
```

### Step 4: Configure Backend Environment

Edit `backend/.env`:

```bash
# Open in editor
nano .env   # or: code .env
```

Update these values:

```env
# Application
APP_NAME=VisionAI Platform
VERSION=4.0.0
DEBUG=true
ENVIRONMENT=development

# Security
SECRET_KEY=dev-secret-key-change-in-production-min-32-chars
JWT_SECRET_KEY=dev-jwt-secret-change-in-production-min-32-chars

# Database (port 3307 for docker-compose.local.yml)
DATABASE_URL=mysql+pymysql://ecoscan:ecoscan_password@localhost:3307/ecoscan_db

# Redis
REDIS_URL=redis://localhost:6379/0

# LLM - Primary (Required)
GEMINI_API_KEY=your-actual-gemini-api-key-here
GEMINI_MODEL=gemini-2.0-flash-exp

# LLM - Fallback (Optional)
# OPENAI_API_KEY=your-openai-api-key
# ANTHROPIC_API_KEY=your-anthropic-api-key

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Server
HOST=0.0.0.0
PORT=5001
```

### Step 5: Initialize Database

```bash
# Wait for MySQL to be ready (about 30 seconds after docker-compose up)
# Then run migrations

# Connect to MySQL and create tables
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < database/init.sql

# Run additional migrations
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < database/migrations/004_complete_schema.sql
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db < database/migrations/007_add_batch_jobs.sql

# Or use Adminer UI at http://localhost:8080
# Server: mysql, Username: ecoscan, Password: ecoscan_password, Database: ecoscan_db
```

### Step 6: Start Backend

```bash
# Make sure you're in backend/ with venv activated
cd backend
source venv/bin/activate

# Run the backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload

# Expected output:
# INFO:     Uvicorn running on http://0.0.0.0:5001
# INFO:     Application startup complete.
```

### Step 7: Setup Frontend (New Terminal)

```bash
# Open a new terminal window
cd wildlife-animal-drone-ai-ml-project/frontend

# Install dependencies
npm install

# Create .env file
echo "VITE_API_URL=http://localhost:5001/api/v1" > .env

# Start development server
npm run dev

# Expected output:
# VITE v5.x.x  ready in xxx ms
# ➜  Local:   http://localhost:5173/
```

### Step 8: Verify Everything Works

```bash
# In a new terminal, test the endpoints:

# Health check
curl http://localhost:5001/health

# API docs
open http://localhost:5001/api/docs

# Frontend
open http://localhost:5173

# Database UI
open http://localhost:8080

# Redis UI
open http://localhost:5540
```

### Quick Start Summary (Copy-Paste Commands)

```bash
# Terminal 1: Infrastructure
cd wildlife-animal-drone-ai-ml-project
docker-compose -f docker-compose.local.yml up -d

# Terminal 2: Backend
cd wildlife-animal-drone-ai-ml-project/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp env.example .env
# Edit .env with your GEMINI_API_KEY and DATABASE_URL (port 3307)
python -m uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload

# Terminal 3: Frontend
cd wildlife-animal-drone-ai-ml-project/frontend
npm install
echo "VITE_API_URL=http://localhost:5001/api/v1" > .env
npm run dev
```

---

## Option B: Docker Full Stack

Run everything in Docker containers. Best for testing production-like setup.

### Step 1: Clone and Configure

```bash
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project

# Create .env file for Docker
cat > .env << 'EOF'
GEMINI_API_KEY=your-actual-gemini-api-key-here
SECRET_KEY=your-secret-key-minimum-32-characters-long
JWT_SECRET_KEY=your-jwt-secret-minimum-32-characters-long
EOF
```

### Step 2: Build and Start All Services

```bash
# Build all images (first time takes 5-10 minutes)
docker-compose build

# Start all services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f api
```

### Step 3: Initialize Database

```bash
# Wait 30 seconds for MySQL to initialize, then:
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/init.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/004_complete_schema.sql
docker exec -i ecoscan-mysql mysql -u ecoscan -pecoscan_password ecoscan_db < backend/database/migrations/007_add_batch_jobs.sql
```

### Step 4: Access the Application

| Service | URL |
|---------|-----|
| Frontend | http://localhost:80 |
| Backend API | http://localhost:5001 |
| API Docs | http://localhost:5001/api/docs |
| Health Check | http://localhost:5001/health |

### Step 5: Stop Services

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (deletes all data)
docker-compose down -v
```

### With Monitoring (Optional)

```bash
# Start with Prometheus and Grafana
docker-compose --profile monitoring up -d

# Access:
# - Prometheus: http://localhost:9090
# - Grafana: http://localhost:3001 (admin/admin)
```

---

## Running Tests

### Backend Tests

```bash
cd backend
source venv/bin/activate

# Run all tests
pytest tests/ -v

# Run specific test file
pytest tests/test_security.py -v

# Run with coverage
pytest tests/ -v --cov=app --cov-report=html

# Run startup test
python test_startup.py
```

### Frontend Tests

```bash
cd frontend

# Run tests
npm test

# Run with coverage
npm run test:coverage
```

---

## Cloud Deployment - AWS

### Prerequisites

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/AWSCLIV2.pkg" -o "AWSCLIV2.pkg"
sudo installer -pkg AWSCLIV2.pkg -target /

# Configure AWS credentials
aws configure
# Enter: Access Key ID, Secret Access Key, Region (us-east-1), Output (json)
```

### Step 1: Create ECR Repositories

```bash
# Create repositories for Docker images
aws ecr create-repository --repository-name visionai-api
aws ecr create-repository --repository-name visionai-frontend

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com
```

### Step 2: Build and Push Docker Images

```bash
# Build backend
cd backend
docker build -t visionai-api .
docker tag visionai-api:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/visionai-api:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/visionai-api:latest

# Build frontend
cd ../frontend
docker build -t visionai-frontend .
docker tag visionai-frontend:latest YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/visionai-frontend:latest
docker push YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/visionai-frontend:latest
```

### Step 3: Create RDS MySQL

```bash
# Create security group
aws ec2 create-security-group \
  --group-name visionai-db-sg \
  --description "VisionAI Database"

# Create RDS instance
aws rds create-db-instance \
  --db-instance-identifier visionai-db \
  --db-instance-class db.t3.medium \
  --engine mysql \
  --engine-version 8.0 \
  --master-username admin \
  --master-user-password YOUR_SECURE_PASSWORD \
  --allocated-storage 50 \
  --storage-encrypted \
  --backup-retention-period 7

# Get endpoint (wait ~10 minutes for creation)
aws rds describe-db-instances \
  --db-instance-identifier visionai-db \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text
```

### Step 4: Create ElastiCache Redis

```bash
aws elasticache create-cache-cluster \
  --cache-cluster-id visionai-redis \
  --cache-node-type cache.t3.small \
  --engine redis \
  --num-cache-nodes 1
```

### Step 5: Deploy to ECS

```bash
# Create ECS cluster
aws ecs create-cluster --cluster-name visionai-cluster

# Create task definition (save as task-definition.json)
cat > task-definition.json << 'EOF'
{
  "family": "visionai-api",
  "networkMode": "awsvpc",
  "containerDefinitions": [
    {
      "name": "api",
      "image": "YOUR_ACCOUNT_ID.dkr.ecr.us-east-1.amazonaws.com/visionai-api:latest",
      "portMappings": [{"containerPort": 5001}],
      "environment": [
        {"name": "DATABASE_URL", "value": "mysql+pymysql://admin:PASSWORD@RDS_ENDPOINT:3306/visionai_db"},
        {"name": "REDIS_URL", "value": "redis://ELASTICACHE_ENDPOINT:6379"},
        {"name": "ENVIRONMENT", "value": "production"}
      ],
      "secrets": [
        {"name": "GEMINI_API_KEY", "valueFrom": "arn:aws:secretsmanager:..."},
        {"name": "SECRET_KEY", "valueFrom": "arn:aws:secretsmanager:..."}
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/visionai-api",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      }
    }
  ],
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048"
}
EOF

# Register task definition
aws ecs register-task-definition --cli-input-json file://task-definition.json

# Create service
aws ecs create-service \
  --cluster visionai-cluster \
  --service-name visionai-api \
  --task-definition visionai-api \
  --desired-count 2 \
  --launch-type FARGATE
```

### Step 6: Deploy Frontend to S3 + CloudFront

```bash
# Create S3 bucket
aws s3 mb s3://visionai-frontend-YOUR_UNIQUE_ID

# Build frontend with production API URL
cd frontend
echo "VITE_API_URL=https://api.yourdomain.com/api/v1" > .env.production
npm run build

# Upload to S3
aws s3 sync dist/ s3://visionai-frontend-YOUR_UNIQUE_ID --delete

# Enable static website hosting
aws s3 website s3://visionai-frontend-YOUR_UNIQUE_ID \
  --index-document index.html \
  --error-document index.html

# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name visionai-frontend-YOUR_UNIQUE_ID.s3.amazonaws.com \
  --default-root-object index.html
```

### Step 7: Setup SSL and DNS

```bash
# Request SSL certificate
aws acm request-certificate \
  --domain-name yourdomain.com \
  --subject-alternative-names api.yourdomain.com \
  --validation-method DNS

# Validate certificate (add DNS records from output)

# Update CloudFront with SSL
# Update ALB with SSL for API
```

---

## Cloud Deployment - Google Cloud

### Prerequisites

```bash
# Install gcloud CLI
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
gcloud init

# Set project
gcloud config set project YOUR_PROJECT_ID
```

### Deploy to Cloud Run

```bash
# Enable required APIs
gcloud services enable run.googleapis.com
gcloud services enable sql-component.googleapis.com
gcloud services enable redis.googleapis.com

# Build and push to Container Registry
cd backend
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/visionai-api

cd ../frontend
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/visionai-frontend

# Create Cloud SQL MySQL
gcloud sql instances create visionai-db \
  --database-version=MYSQL_8_0 \
  --tier=db-f1-micro \
  --region=us-central1

# Create Redis (Memorystore)
gcloud redis instances create visionai-redis \
  --size=1 \
  --region=us-central1

# Deploy API to Cloud Run
gcloud run deploy visionai-api \
  --image gcr.io/YOUR_PROJECT_ID/visionai-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_API_KEY=YOUR_KEY,DATABASE_URL=mysql://..."

# Deploy Frontend
gcloud run deploy visionai-frontend \
  --image gcr.io/YOUR_PROJECT_ID/visionai-frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

---

## Cloud Deployment - Azure

### Prerequisites

```bash
# Install Azure CLI
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# Login
az login

# Set subscription
az account set --subscription YOUR_SUBSCRIPTION_ID
```

### Deploy to Azure Container Apps

```bash
# Create resource group
az group create --name visionai-rg --location eastus

# Create Container Registry
az acr create --resource-group visionai-rg \
  --name visionaiacr --sku Basic

# Build and push images
az acr build --registry visionaiacr \
  --image visionai-api:latest ./backend

az acr build --registry visionaiacr \
  --image visionai-frontend:latest ./frontend

# Create MySQL
az mysql flexible-server create \
  --resource-group visionai-rg \
  --name visionai-mysql \
  --admin-user admin \
  --admin-password YOUR_PASSWORD \
  --sku-name Standard_B1ms

# Create Redis
az redis create \
  --resource-group visionai-rg \
  --name visionai-redis \
  --sku Basic \
  --vm-size c0

# Create Container App Environment
az containerapp env create \
  --name visionai-env \
  --resource-group visionai-rg \
  --location eastus

# Deploy API
az containerapp create \
  --name visionai-api \
  --resource-group visionai-rg \
  --environment visionai-env \
  --image visionaiacr.azurecr.io/visionai-api:latest \
  --target-port 5001 \
  --ingress external \
  --env-vars "GEMINI_API_KEY=secretref:gemini-key"

# Deploy Frontend
az containerapp create \
  --name visionai-frontend \
  --resource-group visionai-rg \
  --environment visionai-env \
  --image visionaiacr.azurecr.io/visionai-frontend:latest \
  --target-port 80 \
  --ingress external
```

---

## Troubleshooting

### Docker Issues

```bash
# Container not starting
docker logs ecoscan-api

# MySQL connection refused
# Wait 30 seconds after docker-compose up for MySQL to initialize
docker logs ecoscan-mysql

# Port already in use
docker-compose down
lsof -i :5001  # Find process using port
kill -9 PID   # Kill the process
```

### Backend Issues

```bash
# Check if venv is activated
which python  # Should show venv path

# Module not found
pip install -r requirements.txt

# Database connection error
# Check DATABASE_URL in .env
# For docker-compose.local.yml, use port 3307

# Gemini API error
# Verify GEMINI_API_KEY is set correctly in .env
curl "https://generativelanguage.googleapis.com/v1beta/models?key=YOUR_KEY"
```

### Frontend Issues

```bash
# Dependencies error
rm -rf node_modules package-lock.json
npm install

# API connection error
# Check VITE_API_URL in .env
# Ensure backend is running on specified port

# Build error
npm run build -- --debug
```

### Database Issues

```bash
# Reset database (WARNING: Deletes all data)
docker-compose -f docker-compose.local.yml down -v
docker-compose -f docker-compose.local.yml up -d

# Check MySQL logs
docker logs ecoscan-mysql-dev

# Connect to MySQL manually
mysql -h 127.0.0.1 -P 3307 -u ecoscan -pecoscan_password ecoscan_db
```

---

## Quick Reference Card

| Task | Command |
|------|---------|
| Start infrastructure | `docker-compose -f docker-compose.local.yml up -d` |
| Stop infrastructure | `docker-compose -f docker-compose.local.yml down` |
| Start backend | `cd backend && source venv/bin/activate && uvicorn app.main:app --reload --port 5001` |
| Start frontend | `cd frontend && npm run dev` |
| Run tests | `cd backend && pytest tests/ -v` |
| Build frontend | `cd frontend && npm run build` |
| View logs | `docker-compose logs -f` |
| Reset database | `docker-compose -f docker-compose.local.yml down -v && docker-compose -f docker-compose.local.yml up -d` |

---

## Access URLs (Local Development)

| Service | URL | Credentials |
|---------|-----|-------------|
| Frontend | http://localhost:5173 | - |
| Backend API | http://localhost:5001 | - |
| API Docs (Swagger) | http://localhost:5001/api/docs | - |
| Health Check | http://localhost:5001/health | - |
| Database UI (Adminer) | http://localhost:8080 | ecoscan / ecoscan_password |
| Redis UI | http://localhost:5540 | - |

---

**Ready to build something amazing!**
