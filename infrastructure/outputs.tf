# ============================================================
# Outputs
# Useful values to reference after terraform apply.
# ============================================================

output "alb_dns_name" {
  description = "DNS name of the Application Load Balancer — point your domain's CNAME/A record here"
  value       = aws_lb.main.dns_name
}

output "alb_zone_id" {
  description = "Hosted zone ID of the ALB — used when creating an Alias record in Route 53"
  value       = aws_lb.main.zone_id
}

output "ecr_repository_url" {
  description = "URL of the ECR repository — use this as the image base in your CI/CD pipeline"
  value       = aws_ecr_repository.app.repository_url
}

output "ecs_cluster_name" {
  description = "Name of the ECS Fargate cluster"
  value       = aws_ecs_cluster.main.name
}

output "ecs_service_name" {
  description = "Name of the ECS service"
  value       = aws_ecs_service.app.name
}

output "rds_endpoint" {
  description = "Connection endpoint for the RDS PostgreSQL instance (host:port)"
  value       = aws_db_instance.main.endpoint
  sensitive   = true
}

output "task_execution_role_arn" {
  description = "ARN of the ECS task execution IAM role"
  value       = aws_iam_role.ecs_task_execution.arn
}
