# =============================================================================
# General
# =============================================================================

variable "aws_region" {
  description = "AWS region"
  type        = string
  default     = "us-east-1"
}

variable "environment" {
  description = "Environment (development, staging, production)"
  type        = string
  default     = "production"

  validation {
    condition     = contains(["development", "staging", "production"], var.environment)
    error_message = "Environment must be development, staging, or production."
  }
}

variable "availability_zones" {
  description = "List of availability zones"
  type        = list(string)
  default     = ["us-east-1a", "us-east-1b"]
}

# =============================================================================
# Networking
# =============================================================================

variable "vpc_cidr" {
  description = "CIDR block for VPC"
  type        = string
  default     = "10.0.0.0/16"
}

# =============================================================================
# Database (RDS)
# =============================================================================

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
  default     = "db.t3.medium"
}

variable "db_allocated_storage" {
  description = "RDS allocated storage in GB"
  type        = number
  default     = 50
}

variable "db_name" {
  description = "Database name"
  type        = string
  default     = "ecoscan_db"
}

variable "db_username" {
  description = "Database master username"
  type        = string
  default     = "ecoscan"
  sensitive   = true
}

variable "db_password" {
  description = "Database master password"
  type        = string
  sensitive   = true
}

# =============================================================================
# Redis (ElastiCache)
# =============================================================================

variable "redis_node_type" {
  description = "ElastiCache Redis node type"
  type        = string
  default     = "cache.t3.medium"
}

# =============================================================================
# ECS Configuration
# =============================================================================

variable "backend_cpu" {
  description = "Backend task CPU units (1024 = 1 vCPU)"
  type        = number
  default     = 2048
}

variable "backend_memory" {
  description = "Backend task memory in MB"
  type        = number
  default     = 4096
}

variable "backend_desired_count" {
  description = "Desired number of backend tasks"
  type        = number
  default     = 2
}

variable "worker_cpu" {
  description = "Celery worker CPU units"
  type        = number
  default     = 1024
}

variable "worker_memory" {
  description = "Celery worker memory in MB"
  type        = number
  default     = 2048
}

variable "frontend_cpu" {
  description = "Frontend task CPU units"
  type        = number
  default     = 512
}

variable "frontend_memory" {
  description = "Frontend task memory in MB"
  type        = number
  default     = 1024
}

# =============================================================================
# Secrets & API Keys
# =============================================================================

variable "gemini_api_key" {
  description = "Google Gemini API key"
  type        = string
  sensitive   = true
}

variable "secret_key" {
  description = "Application secret key (min 32 chars)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.secret_key) >= 32
    error_message = "Secret key must be at least 32 characters."
  }
}

variable "jwt_secret_key" {
  description = "JWT secret key (min 32 chars)"
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.jwt_secret_key) >= 32
    error_message = "JWT secret key must be at least 32 characters."
  }
}

# =============================================================================
# Domain & SSL
# =============================================================================

variable "domain_name" {
  description = "Domain name for the application (e.g., visionai.example.com)"
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "ACM certificate ARN for ALB HTTPS (same region)"
  type        = string
  default     = ""
}

variable "cloudfront_certificate_arn" {
  description = "ACM certificate ARN for CloudFront (must be us-east-1)"
  type        = string
  default     = ""
}

# =============================================================================
# Monitoring
# =============================================================================

variable "sns_alert_email" {
  description = "Email address for CloudWatch alarm notifications"
  type        = string
  default     = ""
}
