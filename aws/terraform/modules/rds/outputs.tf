output "db_endpoint" {
  value = split(":", aws_db_instance.main.endpoint)[0]
}

output "db_instance_id" {
  value = aws_db_instance.main.identifier
}

output "db_port" {
  value = aws_db_instance.main.port
}
