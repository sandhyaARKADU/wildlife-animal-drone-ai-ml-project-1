variable "name_prefix" { type = string }
variable "ecs_cluster_name" { type = string }
variable "api_service_name" { type = string }
variable "alb_arn_suffix" { type = string }
variable "target_group_arn" { type = string }
variable "rds_instance_id" { type = string }
variable "redis_cluster_id" { type = string }
variable "sns_alert_topic" { type = string; default = "" }
variable "environment" { type = string }
