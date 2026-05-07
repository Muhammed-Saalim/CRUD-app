variable "aws_region" {
  description = "AWS region to deploy resources into"
  type        = string
  default     = "ap-south-1"
}

variable "domain" {
  description = "Domain name for the application (used for ALB listener and DNS)"
  type        = string
}

variable "acm_certificate_arn" {
  description = "ARN of the ACM certificate for HTTPS on the ALB"
  type        = string
}

variable "db_password" {
  description = "Password for the RDS PostgreSQL instance"
  type        = string
  sensitive   = true
}

variable "jwt_secret" {
  description = "Secret key used to sign and verify JWTs"
  type        = string
  sensitive   = true
}
