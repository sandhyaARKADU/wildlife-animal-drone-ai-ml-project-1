output "redis_endpoint" {
  value = aws_elasticache_replication_group.main.primary_endpoint_address
}

output "cluster_id" {
  value = aws_elasticache_replication_group.main.id
}
