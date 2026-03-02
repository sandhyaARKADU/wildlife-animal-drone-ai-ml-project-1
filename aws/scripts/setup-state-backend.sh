#!/bin/bash
# Create S3 bucket and DynamoDB table for Terraform state management
# Run this ONCE before first terraform init

set -euo pipefail

AWS_REGION="${AWS_REGION:-us-east-1}"
STATE_BUCKET="visionai-terraform-state"
LOCK_TABLE="visionai-terraform-locks"

echo "Creating Terraform state backend..."
echo "  Region: ${AWS_REGION}"
echo "  Bucket: ${STATE_BUCKET}"
echo "  Lock Table: ${LOCK_TABLE}"

# S3 bucket
if ! aws s3api head-bucket --bucket "${STATE_BUCKET}" 2>/dev/null; then
    aws s3api create-bucket \
        --bucket "${STATE_BUCKET}" \
        --region "${AWS_REGION}"

    aws s3api put-bucket-versioning \
        --bucket "${STATE_BUCKET}" \
        --versioning-configuration Status=Enabled

    aws s3api put-bucket-encryption \
        --bucket "${STATE_BUCKET}" \
        --server-side-encryption-configuration \
        '{"Rules":[{"ApplyServerSideEncryptionByDefault":{"SSEAlgorithm":"AES256"}}]}'

    aws s3api put-public-access-block \
        --bucket "${STATE_BUCKET}" \
        --public-access-block-configuration \
        "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true"

    echo "  S3 bucket created."
else
    echo "  S3 bucket already exists."
fi

# DynamoDB lock table
if ! aws dynamodb describe-table --table-name "${LOCK_TABLE}" --region "${AWS_REGION}" >/dev/null 2>&1; then
    aws dynamodb create-table \
        --table-name "${LOCK_TABLE}" \
        --attribute-definitions AttributeName=LockID,AttributeType=S \
        --key-schema AttributeName=LockID,KeyType=HASH \
        --billing-mode PAY_PER_REQUEST \
        --region "${AWS_REGION}"

    echo "  DynamoDB table created."
else
    echo "  DynamoDB table already exists."
fi

echo ""
echo "Terraform state backend is ready."
echo "You can now run: cd aws/terraform && terraform init"
