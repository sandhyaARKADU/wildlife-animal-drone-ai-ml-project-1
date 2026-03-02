#!/bin/bash
# VisionAI Platform - Manual Deployment Script
# Usage: ./aws/scripts/deploy.sh [environment]
# Prerequisites: AWS CLI configured, Docker installed, Terraform installed

set -euo pipefail

ENVIRONMENT="${1:-production}"
AWS_REGION="${AWS_REGION:-us-east-1}"
PROJECT="visionai"
NAME_PREFIX="${PROJECT}-${ENVIRONMENT}"

echo "============================================"
echo "  VisionAI Platform - AWS Deployment"
echo "  Environment: ${ENVIRONMENT}"
echo "  Region: ${AWS_REGION}"
echo "============================================"

# ---- Step 1: Verify prerequisites ----
echo ""
echo "[Step 1/7] Verifying prerequisites..."
command -v aws >/dev/null 2>&1 || { echo "ERROR: AWS CLI not found. Install it first."; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker not found. Install it first."; exit 1; }
command -v terraform >/dev/null 2>&1 || { echo "ERROR: Terraform not found. Install it first."; exit 1; }

AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text 2>/dev/null)
if [ -z "$AWS_ACCOUNT_ID" ]; then
    echo "ERROR: AWS credentials not configured. Run 'aws configure' first."
    exit 1
fi
echo "  AWS Account: ${AWS_ACCOUNT_ID}"
echo "  AWS Region: ${AWS_REGION}"

# ---- Step 2: Create Terraform state backend (first time only) ----
echo ""
echo "[Step 2/7] Setting up Terraform state backend..."
STATE_BUCKET="${PROJECT}-terraform-state"
LOCK_TABLE="${PROJECT}-terraform-locks"

if ! aws s3api head-bucket --bucket "${STATE_BUCKET}" 2>/dev/null; then
    echo "  Creating S3 bucket for Terraform state..."
    aws s3api create-bucket --bucket "${STATE_BUCKET}" --region "${AWS_REGION}"
    aws s3api put-bucket-versioning --bucket "${STATE_BUCKET}" \
        --versioning-configuration Status=Enabled
    aws s3api put-bucket-encryption --bucket "${STATE_BUCKET}" \
        --server-side-encryption-configuration \
        '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'
    aws s3api put-public-access-block --bucket "${STATE_BUCKET}" \
        --public-access-block-configuration \
        "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"
    echo "  State bucket created: ${STATE_BUCKET}"
else
    echo "  State bucket exists: ${STATE_BUCKET}"
fi

if ! aws dynamodb describe-table --table-name "${LOCK_TABLE}" --region "${AWS_REGION}" >/dev/null 2>&1; then
    echo "  Creating DynamoDB table for Terraform locks..."
    aws dynamodb create-table \
        --table-name "${LOCK_TABLE}" \
        --attribute-definitions AttributeName=LockID,AttributeType=S \
        --key-schema AttributeName=LockID,KeyType=HASH \
        --billing-mode PAY_PER_REQUEST \
        --region "${AWS_REGION}"
    echo "  Lock table created: ${LOCK_TABLE}"
else
    echo "  Lock table exists: ${LOCK_TABLE}"
fi

# ---- Step 3: Initialize Terraform ----
echo ""
echo "[Step 3/7] Initializing Terraform..."
cd "$(dirname "$0")/../terraform"

if [ ! -f "terraform.tfvars" ]; then
    echo ""
    echo "  WARNING: terraform.tfvars not found!"
    echo "  Copy terraform.tfvars.example to terraform.tfvars and fill in your values:"
    echo "    cp terraform.tfvars.example terraform.tfvars"
    echo "    vim terraform.tfvars"
    echo ""
    exit 1
fi

terraform init -upgrade

# ---- Step 4: Plan infrastructure changes ----
echo ""
echo "[Step 4/7] Planning infrastructure changes..."
terraform plan -out=tfplan

echo ""
echo "  Review the plan above."
read -p "  Apply these changes? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "  Deployment cancelled."
    exit 0
fi

# ---- Step 5: Apply Terraform ----
echo ""
echo "[Step 5/7] Applying infrastructure..."
terraform apply tfplan
rm -f tfplan

# Get outputs
ECR_BACKEND=$(terraform output -raw ecr_backend_url)
ECR_FRONTEND=$(terraform output -raw ecr_frontend_url)
ALB_DNS=$(terraform output -raw alb_dns_name)

# ---- Step 6: Build and push Docker images ----
echo ""
echo "[Step 6/7] Building and pushing Docker images..."
cd "$(dirname "$0")/../.."

aws ecr get-login-password --region "${AWS_REGION}" | \
    docker login --username AWS --password-stdin "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

echo "  Building backend image..."
docker build -t "${ECR_BACKEND}:latest" ./backend/
docker push "${ECR_BACKEND}:latest"
echo "  Backend image pushed."

echo "  Building frontend image..."
API_URL="http://${ALB_DNS}"
docker build \
    --build-arg "VITE_API_URL=${API_URL}/api/v1" \
    -t "${ECR_FRONTEND}:latest" \
    ./frontend/
docker push "${ECR_FRONTEND}:latest"
echo "  Frontend image pushed."

# ---- Step 7: Force ECS service update ----
echo ""
echo "[Step 7/7] Deploying to ECS..."
CLUSTER="${NAME_PREFIX}-cluster"

aws ecs update-service --cluster "${CLUSTER}" --service "${NAME_PREFIX}-api" \
    --force-new-deployment --region "${AWS_REGION}" >/dev/null
echo "  API service: deploying..."

aws ecs update-service --cluster "${CLUSTER}" --service "${NAME_PREFIX}-worker" \
    --force-new-deployment --region "${AWS_REGION}" >/dev/null
echo "  Worker service: deploying..."

aws ecs update-service --cluster "${CLUSTER}" --service "${NAME_PREFIX}-frontend" \
    --force-new-deployment --region "${AWS_REGION}" >/dev/null
echo "  Frontend service: deploying..."

echo ""
echo "  Waiting for services to stabilize (this may take 3-5 minutes)..."
aws ecs wait services-stable --cluster "${CLUSTER}" \
    --services "${NAME_PREFIX}-api" "${NAME_PREFIX}-frontend" \
    --region "${AWS_REGION}"

echo ""
echo "============================================"
echo "  Deployment Complete!"
echo "============================================"
echo ""
echo "  Application URL:  http://${ALB_DNS}"
echo "  API Docs:         http://${ALB_DNS}/api/docs"
echo "  Health Check:     http://${ALB_DNS}/health"
echo ""
echo "  Run database migrations if needed:"
echo "    aws ecs run-task --cluster ${CLUSTER} \\"
echo "      --task-definition ${NAME_PREFIX}-api \\"
echo "      --overrides '{\"containerOverrides\":[{\"name\":\"api\",\"command\":[\"python\",\"-m\",\"database.run_migration\"]}]}'"
echo ""
