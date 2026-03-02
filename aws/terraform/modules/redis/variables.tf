variable "name_prefix" { type = string }
variable "vpc_id" { type = string }
variable "private_subnet_ids" { type = list(string) }
variable "ecs_security_group" { type = string }
variable "redis_node_type" { type = string }
variable "environment" { type = string }
