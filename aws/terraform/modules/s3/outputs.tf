output "uploads_bucket_name" {
  value = aws_s3_bucket.uploads.id
}

output "uploads_bucket_arn" {
  value = aws_s3_bucket.uploads.arn
}

output "models_bucket_name" {
  value = aws_s3_bucket.models.id
}

output "reports_bucket_name" {
  value = aws_s3_bucket.reports.id
}
