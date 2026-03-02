# VisionAI Platform - AWS Infrastructure (Terraform)
# Deploys: VPC, ECS Fargate, RDS MySQL, ElastiCache Redis, ALB, S3, CloudFront, ECR

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }

  backend "s3" {
    bucket         = "visionai-terraform-state"
    key            = "infrastructure/terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "visionai-terraform-locks"
    encrypt        = true
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Project     = "VisionAI"
      Environment = var.environment
      ManagedBy   = "Terraform"
    }
  }
}

locals {
  name_prefix = "visionai-${var.environment}"
}

# =============================================================================
# VPC & Networking
# =============================================================================

module "vpc" {
  source = "./modules/vpc"

  name_prefix        = local.name_prefix
  vpc_cidr           = var.vpc_cidr
  availability_zones = var.availability_zones
  environment        = var.environment
}

# =============================================================================
# ECR Repositories
# =============================================================================

resource "aws_ecr_repository" "backend" {
  name                 = "${local.name_prefix}-backend"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment != "production"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "AES256"
  }
}

resource "aws_ecr_repository" "frontend" {
  name                 = "${local.name_prefix}-frontend"
  image_tag_mutability = "MUTABLE"
  force_delete         = var.environment != "production"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "AES256"
  }
}

resource "aws_ecr_lifecycle_policy" "backend" {
  repository = aws_ecr_repository.backend.name

  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep last 10 images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 10
      }
      action = { type = "expire" }
    }]
  })
}

resource "aws_ecr_lifecycle_policy" "frontend" {
  repository = aws_ecr_repository.frontend.name

  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep last 10 images"
      selection = {
        tagStatus   = "any"
        countType   = "imageCountMoreThan"
        countNumber = 10
      }
      action = { type = "expire" }
    }]
  })
}

# =============================================================================
# RDS MySQL
# =============================================================================

module "rds" {
  source = "./modules/rds"

  name_prefix        = local.name_prefix
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  ecs_security_group = module.ecs.ecs_security_group_id

  db_instance_class    = var.db_instance_class
  db_allocated_storage = var.db_allocated_storage
  db_name              = var.db_name
  db_username          = var.db_username
  db_password          = var.db_password
  environment          = var.environment
}

# =============================================================================
# ElastiCache Redis
# =============================================================================

module "redis" {
  source = "./modules/redis"

  name_prefix        = local.name_prefix
  vpc_id             = module.vpc.vpc_id
  private_subnet_ids = module.vpc.private_subnet_ids
  ecs_security_group = module.ecs.ecs_security_group_id

  redis_node_type = var.redis_node_type
  environment     = var.environment
}

# =============================================================================
# S3 Buckets (Uploads, Models, Reports)
# =============================================================================

module "s3" {
  source = "./modules/s3"

  name_prefix = local.name_prefix
  environment = var.environment
}

# =============================================================================
# ECS Fargate Cluster + Services
# =============================================================================

module "ecs" {
  source = "./modules/ecs"

  name_prefix        = local.name_prefix
  vpc_id             = module.vpc.vpc_id
  public_subnet_ids  = module.vpc.public_subnet_ids
  private_subnet_ids = module.vpc.private_subnet_ids

  backend_image  = "${aws_ecr_repository.backend.repository_url}:latest"
  frontend_image = "${aws_ecr_repository.frontend.repository_url}:latest"

  db_host     = module.rds.db_endpoint
  db_name     = var.db_name
  db_username = var.db_username
  db_password = var.db_password
  redis_host  = module.redis.redis_endpoint

  backend_cpu          = var.backend_cpu
  backend_memory       = var.backend_memory
  backend_desired      = var.backend_desired_count
  worker_cpu           = var.worker_cpu
  worker_memory        = var.worker_memory
  frontend_cpu         = var.frontend_cpu
  frontend_memory      = var.frontend_memory
  uploads_bucket       = module.s3.uploads_bucket_name
  gemini_api_key       = var.gemini_api_key
  secret_key           = var.secret_key
  jwt_secret_key       = var.jwt_secret_key
  acm_certificate_arn  = var.acm_certificate_arn
  domain_name          = var.domain_name
  environment          = var.environment
}

# =============================================================================
# CloudFront CDN (Frontend)
# =============================================================================

module "cloudfront" {
  source = "./modules/cloudfront"

  name_prefix         = local.name_prefix
  alb_dns_name        = module.ecs.alb_dns_name
  acm_certificate_arn = var.cloudfront_certificate_arn
  domain_name         = var.domain_name
  environment         = var.environment
}

# =============================================================================
# CloudWatch Alarms & Monitoring
# =============================================================================

module "monitoring" {
  source = "./modules/monitoring"

  name_prefix        = local.name_prefix
  ecs_cluster_name   = module.ecs.cluster_name
  api_service_name   = module.ecs.api_service_name
  alb_arn_suffix     = module.ecs.alb_arn_suffix
  target_group_arn   = module.ecs.api_target_group_arn_suffix
  rds_instance_id    = module.rds.db_instance_id
  redis_cluster_id   = module.redis.cluster_id
  sns_alert_topic    = var.sns_alert_email
  environment        = var.environment
}
