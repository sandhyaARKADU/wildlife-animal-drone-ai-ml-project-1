variable "name_prefix" { type = string }
variable "vpc_id" { type = string }
variable "public_subnet_ids" { type = list(string) }
variable "private_subnet_ids" { type = list(string) }
variable "backend_image" { type = string }
variable "frontend_image" { type = string }
variable "db_host" { type = string }
variable "db_name" { type = string }
variable "db_username" { type = string; sensitive = true }
variable "db_password" { type = string; sensitive = true }
variable "redis_host" { type = string }
variable "backend_cpu" { type = number }
variable "backend_memory" { type = number }
variable "backend_desired" { type = number }
variable "worker_cpu" { type = number }
variable "worker_memory" { type = number }
variable "frontend_cpu" { type = number }
variable "frontend_memory" { type = number }
variable "uploads_bucket" { type = string }
variable "gemini_api_key" { type = string; sensitive = true }
variable "secret_key" { type = string; sensitive = true }
variable "jwt_secret_key" { type = string; sensitive = true }
variable "acm_certificate_arn" { type = string; default = "" }
variable "domain_name" { type = string; default = "" }
variable "environment" { type = string }
