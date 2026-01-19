# EcoScan Drone AI - Running & Deployment Guide

Instructions for running the application after setup and deploying to production.

---

## Part 1: Running Locally

### Start Backend

```bash
cd backend
source venv/bin/activate    # macOS/Linux
# .\venv\Scripts\activate   # Windows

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
| http://localhost:5001/health | Health Check |

---

## Part 2: Production Build

### Backend (with Gunicorn)

```bash
cd backend
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:5001
```

### Frontend Build

```bash
cd frontend
npm run build
```

This creates a `dist/` folder with optimized static files.

---

## Part 3: System Architecture (v3.0)

### New Smart Analysis Architecture

```
                    ┌─────────────────────────────────────┐
                    │           Frontend (React)          │
                    │   - Upload Media                    │
                    │   - View Results                    │
                    │   - No Mode Selection (Auto)        │
                    └────────────────┬────────────────────┘
                                     │
                    ┌────────────────▼────────────────────┐
                    │         API Layer (FastAPI)         │
                    │   /api/v1/analyze/* (Unified)       │
                    │   /api/v1/batch/* (Batch Jobs)      │
                    │   /api/v1/reports/* (Analytics)     │
                    └────────────────┬────────────────────┘
                                     │
              ┌──────────────────────┴──────────────────────┐
              │                                             │
    ┌─────────▼─────────┐                    ┌─────────────▼─────────────┐
    │  Decision Engine  │                    │     Batch Processor       │
    │                   │                    │                           │
    │  - Analyze Image  │                    │  - Storage Polling        │
    │  - Select Method  │                    │  - Job Queue              │
    │  - ML/LLM/Hybrid  │                    │  - Scheduled Tasks        │
    └─────────┬─────────┘                    └───────────────────────────┘
              │
    ┌─────────▼─────────┐
    │  Analysis         │
    │  Orchestrator     │
    │                   │
    │  Coordinates:     │
    └────┬────────┬─────┘
         │        │
   ┌─────▼──┐  ┌──▼─────┐
   │  ML    │  │  LLM   │
   │Service │  │Service │
   │(YOLO11)│  │(Gemini)│
   └────────┘  └────────┘
         │        │
    ┌────▼────────▼─────┐
    │   MySQL Database  │
    │                   │
    │  - Detections     │
    │  - Batch Jobs     │
    │  - Missions       │
    └───────────────────┘
```

---

## Part 4: AWS Deployment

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
                                ┌──────────▼──────────┐
                                │   RDS MySQL         │
                                │   (Database)        │
                                └─────────────────────┘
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
  --group-name ecoscan-db-sg \
  --description "EcoScan Database Security Group"

# Allow MySQL port from your IP
aws ec2 authorize-security-group-ingress \
  --group-name ecoscan-db-sg \
  --protocol tcp \
  --port 3306 \
  --cidr YOUR_IP/32

# Create RDS instance
aws rds create-db-instance \
  --db-instance-identifier ecoscan-db \
  --db-instance-class db.t3.small \
  --engine mysql \
  --engine-version 8.0 \
  --master-username admin \
  --master-user-password YOUR_SECURE_PASSWORD \
  --allocated-storage 20 \
  --vpc-security-group-ids sg-xxxxxxxx \
  --publicly-accessible
```

After creation, get the endpoint:
```bash
aws rds describe-db-instances --db-instance-identifier ecoscan-db \
  --query 'DBInstances[0].Endpoint.Address'
```

---

### Step 3: Deploy Backend to EC2

#### Launch EC2 Instance

```bash
# Launch Ubuntu instance
aws ec2 run-instances \
  --image-id ami-0c7217cdde317cfec \
  --instance-type t3.medium \
  --key-name your-key-pair \
  --security-group-ids sg-xxxxxxxx \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=ecoscan-backend}]'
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

# Create .env file
cat > .env << EOF
APP_NAME=EcoScan Drone AI
VERSION=3.0.0
DEBUG=false
ENVIRONMENT=production

SECRET_KEY=your-production-secret-key
JWT_SECRET_KEY=your-jwt-production-secret

DATABASE_URL=mysql+pymysql://admin:password@your-rds-endpoint:3306/ecoscan_db

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash-exp

CORS_ORIGINS=https://yourdomain.com

HOST=0.0.0.0
PORT=5001
EOF

# Run database migrations
mysql -h your-rds-endpoint -u admin -p ecoscan_db < database/init.sql
mysql -h your-rds-endpoint -u admin -p ecoscan_db < database/migrations/004_complete_schema.sql
mysql -h your-rds-endpoint -u admin -p ecoscan_db < database/migrations/007_add_batch_jobs.sql
```

#### Create Systemd Service

```bash
sudo cat > /etc/systemd/system/ecoscan.service << EOF
[Unit]
Description=EcoScan Drone AI Backend
After=network.target

[Service]
User=ubuntu
Group=ubuntu
WorkingDirectory=/home/ubuntu/wildlife-animal-drone-ai-ml-project/backend
Environment="PATH=/home/ubuntu/wildlife-animal-drone-ai-ml-project/backend/venv/bin"
ExecStart=/home/ubuntu/wildlife-animal-drone-ai-ml-project/backend/venv/bin/gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:5001
Restart=always

[Install]
WantedBy=multi-user.target
EOF

sudo systemctl daemon-reload
sudo systemctl enable ecoscan
sudo systemctl start ecoscan
```

#### Configure Nginx

```bash
sudo cat > /etc/nginx/sites-available/ecoscan << EOF
server {
    listen 80;
    server_name api.yourdomain.com;

    client_max_body_size 100M;

    location / {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

sudo ln -s /etc/nginx/sites-available/ecoscan /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

### Step 4: Deploy Frontend to S3 + CloudFront

#### Create S3 Bucket

```bash
# Create bucket
aws s3 mb s3://ecoscan-frontend --region us-east-1

# Enable static website hosting
aws s3 website s3://ecoscan-frontend \
  --index-document index.html \
  --error-document index.html
```

#### Build and Upload Frontend

```bash
cd frontend

# Update API URL for production
echo "VITE_API_URL=https://api.yourdomain.com" > .env.production

# Build
npm run build

# Upload to S3
aws s3 sync dist/ s3://ecoscan-frontend --delete
```

#### Create CloudFront Distribution

```bash
aws cloudfront create-distribution \
  --origin-domain-name ecoscan-frontend.s3.amazonaws.com \
  --default-root-object index.html
```

---

### Step 5: SSL/HTTPS Setup

#### Request SSL Certificate

```bash
aws acm request-certificate \
  --domain-name yourdomain.com \
  --subject-alternative-names api.yourdomain.com \
  --validation-method DNS
```

#### Update CloudFront with SSL

1. Go to AWS Console > CloudFront
2. Edit distribution
3. Add custom SSL certificate
4. Update Alternate Domain Names (CNAMEs)

#### Update EC2 Nginx for SSL

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
```

---

### Step 6: DNS Configuration

Add DNS records in your domain registrar:

| Type | Name | Value |
|------|------|-------|
| A | api | EC2 Elastic IP |
| CNAME | www | CloudFront distribution domain |
| CNAME | @ | CloudFront distribution domain |

---

## Production Checklist

- [ ] Changed all default passwords and secrets
- [ ] Enabled HTTPS with valid SSL certificates
- [ ] Set `DEBUG=false` in production
- [ ] Configured CORS for production domains only
- [ ] Set up database backups
- [ ] Configured CloudWatch logging
- [ ] Set up monitoring alerts
- [ ] Run all database migrations (including 007_add_batch_jobs.sql)
- [ ] Tested all endpoints
- [ ] Verified Decision Engine is working

---

## Monitoring

### Health Check

```bash
curl https://api.yourdomain.com/health
```

### Verify Smart Analysis

```bash
curl https://api.yourdomain.com/api/v1/analyze/methods
```

### View Logs

```bash
# EC2 backend logs
sudo journalctl -u ecoscan -f

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

### Database Backup

```bash
# Manual backup
mysqldump -h your-rds-endpoint -u admin -p ecoscan_db > backup_$(date +%Y%m%d).sql

# Enable automated backups in RDS console
```

---

## Cost Estimation (AWS)

| Component | Specification | Monthly Cost |
|-----------|---------------|--------------|
| EC2 t3.medium | 2 vCPU, 4GB RAM | ~$30 |
| RDS db.t3.small | 2 vCPU, 2GB RAM | ~$25 |
| S3 + CloudFront | 100GB storage + CDN | ~$10 |
| Data Transfer | 100GB/month | ~$9 |
| Gemini API | 10K images/month | ~$20-50 |
| **Total** | | **~$94-124/month** |

---

## Troubleshooting

### Backend Not Starting

```bash
# Check service status
sudo systemctl status ecoscan

# View logs
sudo journalctl -u ecoscan -n 50
```

### Decision Engine Issues

```bash
# Check if ML models are loading
curl http://localhost:5001/api/v1/ml/models
```

### Database Connection Issues

```bash
# Test connection from EC2
mysql -h your-rds-endpoint -u admin -p

# Check security groups allow connection
```

### Frontend Not Loading

```bash
# Check S3 bucket policy allows public read
# Check CloudFront distribution status
# Verify index.html exists in bucket
```

---

**Deployment Complete!**
