# VisionAI Platform - Running & Deployment Guide

Instructions for running the application after setup and deploying to production.

---

## Part 1: Running Locally

### Prerequisites

- MySQL 8.0+ running locally or via Docker
- Python 3.9+ with virtual environment
- Node.js 18+ for frontend
- API keys (Gemini required, OpenAI/Anthropic optional)

### Start MySQL (Docker)

```bash
docker run -d \
  --name visionai-mysql \
  -e MYSQL_ROOT_PASSWORD=root_password \
  -e MYSQL_DATABASE=visionai_db \
  -e MYSQL_USER=visionai \
  -e MYSQL_PASSWORD=visionai_password \
  -p 3306:3306 \
  mysql:8.0
```

### Start Backend

```bash
cd backend
source venv/bin/activate    # macOS/Linux
# .\venv\Scripts\activate   # Windows

# Ensure .env is configured (see Environment Configuration below)
python -m uvicorn app.main:app --host 0.0.0.0 --port 5001 --reload
```

### Start Frontend

```bash
cd frontend
npm run dev
```

### Access Points

| URL | Purpose |
|-----|---------|
| http://localhost:5173 | Frontend Application |
| http://localhost:5001/api/docs | Swagger API Docs |
| http://localhost:5001/health | Basic Health Check |
| http://localhost:5001/health/detailed | Detailed Health Check |

---

## Part 2: Environment Configuration

### Development (.env)

```bash
# Application
APP_NAME=VisionAI Platform
VERSION=4.0.0
DEBUG=true
ENVIRONMENT=development

# Security (use strong values in production!)
SECRET_KEY=dev-secret-key-change-in-production
JWT_SECRET_KEY=dev-jwt-secret-key-change-in-production

# Database
DATABASE_URL=mysql+pymysql://visionai:visionai_password@localhost:3306/visionai_db

# LLM Providers (primary)
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash-exp

# LLM Providers (fallback - optional)
# OPENAI_API_KEY=your-openai-api-key
# OPENAI_MODEL=gpt-4-vision-preview
# ANTHROPIC_API_KEY=your-anthropic-api-key
# ANTHROPIC_MODEL=claude-3-opus-20240229

# LLM Configuration
LLM_PRIMARY_PROVIDER=gemini
LLM_ENABLE_FALLBACK=true

# CORS
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

# Server
HOST=0.0.0.0
PORT=5001

# Optional: Redis for caching
# REDIS_URL=redis://localhost:6379

# Optional: Sentry for error tracking
# SENTRY_DSN=https://xxx@sentry.io/xxx

# Optional: Stripe for billing
# STRIPE_SECRET_KEY=sk_test_xxx
# STRIPE_WEBHOOK_SECRET=whsec_xxx
```

### Production (.env.production)

See `backend/env.production.example` for a complete template with all required production settings.

**Critical Production Requirements:**
- `SECRET_KEY`: Minimum 32 characters, randomly generated
- `JWT_SECRET_KEY`: Minimum 32 characters, different from SECRET_KEY
- `DEBUG`: Must be `false`
- `CORS_ORIGINS`: Only your production domain(s)

---

## Part 3: System Architecture (v4.0)

### Enhanced Architecture

```
                    ┌─────────────────────────────────────┐
                    │           Frontend (React)          │
                    │   - Upload Media                    │
                    │   - View Results                    │
                    │   - Organization Management         │
                    └────────────────┬────────────────────┘
                                     │
                    ┌────────────────▼────────────────────┐
                    │         API Layer (FastAPI)         │
                    │   /api/v1/analyze/* (Analysis)      │
                    │   /api/v1/organizations/* (Tenancy) │
                    │   /api/v1/privacy/* (Compliance)    │
                    └────────────────┬────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         │                           │                           │
┌────────▼────────┐       ┌──────────▼──────────┐     ┌─────────▼─────────┐
│ Decision Engine │       │  Activity Detector  │     │  People Counter   │
│                 │       │                     │     │                   │
│ - Analyze Image │       │ - Zone Monitoring   │     │ - Person Tracking │
│ - Select Method │       │ - Intrusion Detect  │     │ - Entry/Exit      │
│ - ML/LLM/Hybrid │       │ - Crowd Analysis    │     │ - Heatmaps        │
└────────┬────────┘       └─────────────────────┘     └───────────────────┘
         │
┌────────▼────────┐
│ Analysis        │
│ Orchestrator    │
│                 │
│ Coordinates:    │
└───┬─────────┬───┘
    │         │
┌───▼───┐ ┌───▼──────────────────────────────┐
│  ML   │ │      Multi-Provider LLM          │
│Service│ │                                  │
│(YOLO) │ │  ┌─────────┬─────────┬────────┐  │
└───────┘ │  │ Gemini  │ OpenAI  │Anthropic│  │
          │  │(Primary)│(Fallback│(Fallback│  │
          │  └─────────┴─────────┴────────┘  │
          └──────────────────────────────────┘
                       │
          ┌────────────▼────────────┐
          │     MySQL Database      │
          │                         │
          │ - Detections            │
          │ - Organizations         │
          │ - API Keys              │
          │ - Usage Records         │
          │ - Audit Logs            │
          └─────────────────────────┘
```

---

## Part 4: Production Build

### Backend (with Gunicorn)

```bash
cd backend
pip install gunicorn

# Single instance
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:5001

# With timeout and logging
gunicorn app.main:app \
  -w 4 \
  -k uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:5001 \
  --timeout 120 \
  --access-logfile /var/log/visionai/access.log \
  --error-logfile /var/log/visionai/error.log
```

### Frontend Build

```bash
cd frontend
npm run build
```

This creates a `dist/` folder with optimized static files.

---

## Part 5: AWS Deployment

### Architecture Overview

```
                    ┌─────────────────┐
                    │   CloudFront    │
                    │   (CDN/HTTPS)   │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
    ┌─────────▼─────────┐       ┌──────────▼──────────┐
    │   S3 Bucket       │       │   ALB               │
    │   (Frontend)      │       │   (Load Balancer)   │
    └───────────────────┘       └──────────┬──────────┘
                                           │
                                ┌──────────▼──────────┐
                                │   EC2 / ECS         │
                                │   (Backend)         │
                                └──────────┬──────────┘
                                           │
                     ┌─────────────────────┼─────────────────────┐
                     │                     │                     │
           ┌─────────▼─────────┐ ┌────────▼────────┐ ┌──────────▼──────────┐
           │   RDS MySQL       │ │   ElastiCache   │ │   CloudWatch        │
           │   (Database)      │ │   (Redis)       │ │   (Monitoring)      │
           └───────────────────┘ └─────────────────┘ └─────────────────────┘
```

---

### Step 1: AWS Account Setup

1. Create AWS account at https://aws.amazon.com
2. Install AWS CLI: https://aws.amazon.com/cli/
3. Configure credentials:

```bash
aws configure
# Enter: Access Key ID, Secret Access Key, Region (us-east-1)
```

---

### Step 2: Create RDS MySQL Database

```bash
# Create security group
aws ec2 create-security-group \
  --group-name visionai-db-sg \
  --description "VisionAI Database Security Group"

# Allow MySQL port from your VPC
aws ec2 authorize-security-group-ingress \
  --group-name visionai-db-sg \
  --protocol tcp \
  --port 3306 \
  --source-group visionai-backend-sg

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
  --vpc-security-group-ids sg-xxxxxxxx \
  --backup-retention-period 7 \
  --multi-az
```

---

### Step 3: Deploy Backend to EC2

#### Launch EC2 Instance

```bash
aws ec2 run-instances \
  --image-id ami-0c7217cdde317cfec \
  --instance-type t3.large \
  --key-name your-key-pair \
  --security-group-ids sg-xxxxxxxx \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=visionai-backend}]'
```

#### Configure EC2

SSH into instance and run:

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install dependencies
sudo apt install -y python3.11 python3.11-venv python3-pip mysql-client nginx

# Clone repository
git clone <repository-url>
cd wildlife-animal-drone-ai-ml-project/backend

# Setup Python environment
python3.11 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pip install gunicorn

# Create production .env file
cat > .env << EOF
APP_NAME=VisionAI Platform
VERSION=4.0.0
DEBUG=false
ENVIRONMENT=production

# Generate with: python -c "import secrets; print(secrets.token_urlsafe(32))"
SECRET_KEY=your-production-secret-key-min-32-chars
JWT_SECRET_KEY=your-jwt-production-secret-min-32-chars

DATABASE_URL=mysql+pymysql://admin:password@your-rds-endpoint:3306/visionai_db

# LLM Providers
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash-exp
LLM_PRIMARY_PROVIDER=gemini
LLM_ENABLE_FALLBACK=true

# Optional fallback providers
# OPENAI_API_KEY=your-openai-api-key
# ANTHROPIC_API_KEY=your-anthropic-api-key

CORS_ORIGINS=https://yourdomain.com

# Monitoring
SENTRY_DSN=https://xxx@sentry.io/xxx

# Billing (if enabled)
# STRIPE_SECRET_KEY=sk_live_xxx
# STRIPE_WEBHOOK_SECRET=whsec_xxx

HOST=0.0.0.0
PORT=5001
EOF

# Run database migrations
mysql -h your-rds-endpoint -u admin -p visionai_db < database/init.sql
mysql -h your-rds-endpoint -u admin -p visionai_db < database/migrations/004_complete_schema.sql
mysql -h your-rds-endpoint -u admin -p visionai_db < database/migrations/007_add_batch_jobs.sql
```

#### Create Systemd Service

```bash
sudo cat > /etc/systemd/system/visionai.service << EOF
[Unit]
Description=VisionAI Platform Backend
After=network.target

[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=/home/ubuntu/wildlife-animal-drone-ai-ml-project/backend
Environment="PATH=/home/ubuntu/wildlife-animal-drone-ai-ml-project/backend/venv/bin"
ExecStart=/home/ubuntu/wildlife-animal-drone-ai-ml-project/backend/venv/bin/gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:5001 --timeout 120
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable visionai
sudo systemctl start visionai
```

#### Configure Nginx

```bash
sudo cat > /etc/nginx/sites-available/visionai << EOF
server {
    listen 80;
    server_name api.yourdomain.com;

    client_max_body_size 500M;

    # Security headers
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header X-XSS-Protection "1; mode=block";

    location / {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 120s;
    }

    # Health check endpoint
    location /health {
        proxy_pass http://localhost:5001/health;
        access_log off;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/visionai /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

### Step 4: Deploy Frontend to S3 + CloudFront

```bash
# Create bucket
aws s3 mb s3://visionai-frontend --region us-east-1

# Build and upload
cd frontend
echo "VITE_API_URL=https://api.yourdomain.com" > .env.production
npm run build
aws s3 sync dist/ s3://visionai-frontend --delete

# Create CloudFront distribution
aws cloudfront create-distribution \
  --origin-domain-name visionai-frontend.s3.amazonaws.com \
  --default-root-object index.html
```

---

### Step 5: SSL/HTTPS Setup

```bash
# Request SSL certificate
aws acm request-certificate \
  --domain-name yourdomain.com \
  --subject-alternative-names api.yourdomain.com \
  --validation-method DNS

# On EC2, use Certbot for backend SSL
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

---

## Part 6: Docker Deployment

### Docker Compose (Recommended for Small Deployments)

```yaml
# docker-compose.yml
version: '3.8'

services:
  backend:
    build: ./backend
    ports:
      - "5001:5001"
    environment:
      - DATABASE_URL=mysql+pymysql://visionai:password@db:3306/visionai_db
      - GEMINI_API_KEY=${GEMINI_API_KEY}
      - SECRET_KEY=${SECRET_KEY}
      - JWT_SECRET_KEY=${JWT_SECRET_KEY}
    depends_on:
      - db
      - redis

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

  db:
    image: mysql:8.0
    environment:
      - MYSQL_ROOT_PASSWORD=root_password
      - MYSQL_DATABASE=visionai_db
      - MYSQL_USER=visionai
      - MYSQL_PASSWORD=password
    volumes:
      - mysql_data:/var/lib/mysql

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data

volumes:
  mysql_data:
  redis_data:
```

Run with:
```bash
docker-compose up -d
```

---

## Part 7: Monitoring & Observability

### Health Checks

```bash
# Basic health
curl https://api.yourdomain.com/health

# Detailed health (requires auth)
curl -H "Authorization: Bearer $TOKEN" https://api.yourdomain.com/health/detailed
```

### Sentry Error Tracking

1. Create account at https://sentry.io
2. Create a new FastAPI project
3. Add `SENTRY_DSN` to your environment
4. Errors will be automatically captured

### Logging

```bash
# EC2 backend logs
sudo journalctl -u visionai -f

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### CloudWatch Metrics (AWS)

```bash
# Create CloudWatch agent config for custom metrics
# Monitor: CPU, Memory, Disk, API response times
```

---

## Part 8: Production Checklist

### Security

- [ ] Changed all default passwords and secrets (minimum 32 characters)
- [ ] Enabled HTTPS with valid SSL certificates
- [ ] Set `DEBUG=false` in production
- [ ] Configured CORS for production domains only
- [ ] File upload validation enabled (magic number checks)
- [ ] Rate limiting configured
- [ ] Audit logging enabled

### Database

- [ ] Set up automated backups
- [ ] Run all database migrations
- [ ] Created organization tables (for multi-tenancy)
- [ ] Configured connection pooling

### Monitoring

- [ ] Sentry DSN configured
- [ ] Health check endpoints accessible
- [ ] CloudWatch/monitoring alerts configured
- [ ] Log aggregation set up

### API

- [ ] API documentation accessible
- [ ] Rate limits appropriate for expected load
- [ ] API keys working for programmatic access

### Billing (if enabled)

- [ ] Stripe keys configured (live, not test)
- [ ] Webhook endpoint configured
- [ ] Pricing tiers verified

---

## Part 9: Scaling Considerations

### Horizontal Scaling

| Component | Scaling Strategy |
|-----------|-----------------|
| Backend | Add EC2 instances behind ALB |
| Database | RDS Multi-AZ, Read Replicas |
| Redis | ElastiCache cluster mode |
| Storage | S3 (auto-scales) |

### Performance Optimization

- Enable Redis caching for repeated analyses
- Use CDN for static assets
- Configure database connection pooling
- Use async processing for batch jobs

---

## Troubleshooting

### Backend Not Starting

```bash
# Check service status
sudo systemctl status visionai

# View logs
sudo journalctl -u visionai -n 100 --no-pager

# Test manually
cd /home/ubuntu/wildlife-animal-drone-ai-ml-project/backend
source venv/bin/activate
python -c "from app.main import app; print('OK')"
```

### Database Connection Issues

```bash
# Test connection from backend server
mysql -h your-rds-endpoint -u admin -p

# Check security groups allow connection
# Verify DATABASE_URL format
```

### LLM Provider Errors

```bash
# Test Gemini API
curl "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY"

# Check fallback configuration
curl http://localhost:5001/health/detailed
```

### File Upload Failures

- Check `client_max_body_size` in Nginx (should be 500M)
- Verify file type is in allowed list
- Check file magic number matches extension

---

## Cost Estimation (AWS)

| Component | Specification | Monthly Cost |
|-----------|---------------|--------------|
| EC2 t3.large | 2 vCPU, 8GB RAM | ~$60 |
| RDS db.t3.medium (Multi-AZ) | 2 vCPU, 4GB RAM | ~$70 |
| ElastiCache t3.small | Redis | ~$25 |
| S3 + CloudFront | 100GB + CDN | ~$15 |
| Data Transfer | 200GB/month | ~$18 |
| Gemini API | 20K images/month | ~$40-100 |
| **Total** | | **~$228-288/month** |

---

**Deployment Complete!**

For on-premise deployment options (Docker Compose, Kubernetes), see [docs/ON_PREMISE_DEPLOYMENT.md](docs/ON_PREMISE_DEPLOYMENT.md).
