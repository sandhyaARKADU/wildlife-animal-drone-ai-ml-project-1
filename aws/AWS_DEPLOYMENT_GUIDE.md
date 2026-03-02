# VisionAI Platform - AWS Deployment Guide

## Architecture Overview

```
                    ┌──────────────────┐
                    │   CloudFront     │
                    │   (CDN + SSL)    │
                    └────────┬─────────┘
                             │
                    ┌────────▼─────────┐
                    │   Application    │
                    │   Load Balancer  │
                    │   (ALB)          │
                    └──┬─────────┬─────┘
                       │         │
              /api/*   │         │  /*
        ┌──────────────▼┐   ┌───▼──────────────┐
        │  ECS Fargate  │   │  ECS Fargate     │
        │  Backend API  │   │  Frontend (Nginx) │
        │  (2+ tasks)   │   │  (2 tasks)       │
        └──┬────────┬───┘   └──────────────────┘
           │        │
    ┌──────▼──┐  ┌──▼───────────┐
    │ RDS     │  │ ElastiCache  │
    │ MySQL   │  │ Redis        │
    │ 8.0     │  │ 7.0          │
    └─────────┘  └──────────────┘
        │
    ┌───▼──────────────────────┐
    │  ECS Fargate             │
    │  Celery Worker           │
    │  (batch processing)      │
    └──────────────────────────┘

    S3 Buckets: uploads, models, reports
    CloudWatch: logs, metrics, alarms, dashboards
    ECR: container image registry
```

## AWS Services Used

| Service | Purpose | Est. Monthly Cost |
|---------|---------|-------------------|
| ECS Fargate | API (2 tasks), Worker (1), Frontend (2) | ~$150-300 |
| RDS MySQL | Database (db.t3.medium, Multi-AZ prod) | ~$70-140 |
| ElastiCache | Redis cache + Celery broker | ~$50-100 |
| ALB | Load balancing + SSL termination | ~$25 |
| CloudFront | CDN, SSL, DDoS protection | ~$10-50 |
| S3 | Uploads, models, reports | ~$5-20 |
| ECR | Docker image registry | ~$5 |
| CloudWatch | Logs, metrics, alarms | ~$10-30 |
| NAT Gateway | Private subnet outbound | ~$35-70 |
| **Total** | | **~$360-735/mo** |

## Deployment Options

### Option A: ECS Fargate (Recommended for Production)

Fully managed containers with auto-scaling, zero server management.

### Option B: EC2 + Docker Compose (Budget / Dev)

Single EC2 instance with docker-compose. Lower cost (~$50-100/mo) but no HA.

---

## Option A: ECS Fargate Deployment

### Prerequisites

1. AWS CLI installed and configured
2. Terraform >= 1.5.0 installed
3. Docker installed
4. A domain name (optional but recommended)
5. ACM certificate (for HTTPS)

### Step 1: Setup Terraform State Backend

```bash
# Run once to create S3 bucket + DynamoDB for state management
chmod +x aws/scripts/setup-state-backend.sh
./aws/scripts/setup-state-backend.sh
```

### Step 2: Configure Variables

```bash
cd aws/terraform
cp terraform.tfvars.example terraform.tfvars
```

Edit `terraform.tfvars` with your values:

```hcl
aws_region  = "us-east-1"
environment = "production"

# Database
db_password = "your-strong-password-here"

# API Keys - generate with: python -c "import secrets; print(secrets.token_urlsafe(64))"
gemini_api_key = "your-gemini-key"
secret_key     = "generated-secret-key-64-chars-minimum"
jwt_secret_key = "generated-jwt-secret-64-chars-minimum"

# Domain (optional)
domain_name         = "visionai.yourdomain.com"
acm_certificate_arn = "arn:aws:acm:us-east-1:123456:certificate/abc-123"

# Monitoring
sns_alert_email = "ops@yourcompany.com"
```

### Step 3: Deploy Infrastructure

```bash
cd aws/terraform

# Initialize
terraform init

# Preview changes
terraform plan

# Apply (type 'yes' to confirm)
terraform apply

# Note the outputs (ECR URLs, ALB DNS, etc.)
terraform output
```

### Step 4: Build and Push Docker Images

```bash
# Login to ECR
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin ${AWS_ACCOUNT_ID}.dkr.ecr.us-east-1.amazonaws.com

# Build and push backend
ECR_BACKEND=$(terraform -chdir=aws/terraform output -raw ecr_backend_url)
docker build -t ${ECR_BACKEND}:latest ./backend/
docker push ${ECR_BACKEND}:latest

# Build and push frontend
ECR_FRONTEND=$(terraform -chdir=aws/terraform output -raw ecr_frontend_url)
ALB_DNS=$(terraform -chdir=aws/terraform output -raw alb_dns_name)
docker build \
  --build-arg VITE_API_URL=http://${ALB_DNS}/api/v1 \
  -t ${ECR_FRONTEND}:latest \
  ./frontend/
docker push ${ECR_FRONTEND}:latest
```

### Step 5: Force Deploy ECS Services

```bash
CLUSTER="visionai-production-cluster"

aws ecs update-service --cluster $CLUSTER \
  --service visionai-production-api --force-new-deployment

aws ecs update-service --cluster $CLUSTER \
  --service visionai-production-worker --force-new-deployment

aws ecs update-service --cluster $CLUSTER \
  --service visionai-production-frontend --force-new-deployment

# Wait for stability
aws ecs wait services-stable --cluster $CLUSTER \
  --services visionai-production-api visionai-production-frontend
```

### Step 6: Run Database Migrations

```bash
aws ecs run-task \
  --cluster visionai-production-cluster \
  --task-definition visionai-production-api \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx]}" \
  --overrides '{
    "containerOverrides": [{
      "name": "api",
      "command": ["python", "-m", "database.run_migration"]
    }]
  }'
```

### Step 7: Verify Deployment

```bash
ALB_DNS=$(terraform -chdir=aws/terraform output -raw alb_dns_name)

# Health check
curl http://${ALB_DNS}/health

# Detailed health check
curl http://${ALB_DNS}/health/detailed

# API docs
echo "API Docs: http://${ALB_DNS}/api/docs"
```

### Or Use the Automated Script

```bash
chmod +x aws/scripts/deploy.sh
./aws/scripts/deploy.sh production
```

---

## Option B: EC2 + Docker Compose

For development, staging, or budget-conscious deployments.

### Step 1: Launch EC2 Instance

- **AMI**: Amazon Linux 2023
- **Instance Type**: t3.xlarge (4 vCPU, 16 GB) or larger for ML workloads
- **Storage**: 100 GB gp3
- **Security Group**: Allow ports 80, 443, 22

### Step 2: Setup EC2

```bash
# SSH into the instance
ssh -i your-key.pem ec2-user@your-ec2-ip

# Install Docker
sudo yum update -y
sudo yum install -y docker git
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker ec2-user

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" \
  -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Re-login for docker group
exit
ssh -i your-key.pem ec2-user@your-ec2-ip
```

### Step 3: Clone and Configure

```bash
git clone https://github.com/your-org/visionai-platform.git
cd visionai-platform

# Create .env file
cat > .env << 'EOF'
DB_USER=ecoscan
DB_PASSWORD=your-strong-password
DB_NAME=ecoscan_db
MYSQL_ROOT_PASSWORD=your-root-password
REDIS_HOST=redis
GEMINI_API_KEY=your-gemini-key
SECRET_KEY=your-64-char-secret
JWT_SECRET_KEY=your-64-char-jwt-secret
API_URL=http://your-ec2-ip
CORS_ORIGINS=http://your-ec2-ip
EOF
```

### Step 4: Deploy

```bash
docker compose -f aws/docker-compose.aws.yml up -d

# Check status
docker compose -f aws/docker-compose.aws.yml ps

# View logs
docker compose -f aws/docker-compose.aws.yml logs -f api
```

---

## CI/CD with GitHub Actions

The included `.github/workflows/deploy.yml` pipeline:

1. **On PR**: Runs tests + linting (no deploy)
2. **On push to main**: Tests -> Build images -> Push to ECR -> Deploy to ECS

### Setup GitHub Actions

1. Create an IAM OIDC identity provider for GitHub Actions
2. Create an IAM role with ECS/ECR permissions
3. Add secrets to your GitHub repository:

| Secret | Value |
|--------|-------|
| `AWS_DEPLOY_ROLE_ARN` | IAM role ARN for GitHub Actions |
| `API_URL` | Your API URL (e.g., https://visionai.example.com) |

---

## Scaling Considerations

### Auto-Scaling (Already Configured)

- API service scales 2-10 tasks based on CPU (70%) and memory (80%)
- Scale-out cooldown: 60s, Scale-in cooldown: 300s

### When to Upgrade

| Metric | Current | Upgrade To |
|--------|---------|------------|
| API Tasks | 2 (2 vCPU, 4GB each) | 4+ tasks or 4 vCPU, 8GB |
| RDS | db.t3.medium | db.r6g.large or Aurora |
| Redis | cache.t3.medium | cache.r6g.large |
| Worker Tasks | 1 | 2-3 for batch processing |

### GPU Support (for Training)

For ML model training, consider:
- ECS on EC2 with GPU instances (p3.2xlarge)
- SageMaker for managed training
- Lambda + EFS for inference at scale

---

## Monitoring & Troubleshooting

### CloudWatch Dashboard

Access at: AWS Console -> CloudWatch -> Dashboards -> `visionai-production-overview`

### Key Alarms

- API CPU > 85% (3 consecutive periods)
- API Memory > 85%
- ALB 5XX errors > 50 in 5 minutes
- ALB p95 latency > 5 seconds
- RDS CPU > 80%
- RDS storage < 5 GB
- RDS connections > 150
- Redis CPU > 75%
- Redis memory > 80%

### View Logs

```bash
# API logs
aws logs tail /ecs/visionai-production/api --follow

# Worker logs
aws logs tail /ecs/visionai-production/worker --follow

# All ECS service events
aws ecs describe-services --cluster visionai-production-cluster \
  --services visionai-production-api --query 'services[0].events[:10]'
```

### Common Issues

| Issue | Solution |
|-------|----------|
| API health check fails | Check DB/Redis connectivity, increase `start_period` |
| OOM kills | Increase task memory, check for memory leaks |
| Slow analysis | Scale API tasks, check ML model loading time |
| DB connection errors | Check RDS security group, increase pool size |
| Image push fails | Re-login to ECR: `aws ecr get-login-password` |

---

## Teardown

```bash
cd aws/terraform

# Remove deletion protection first (production)
# terraform apply -var="environment=development"

# Destroy all resources
terraform destroy
```

**Warning**: This deletes all data including RDS, Redis, and S3 contents.
