# ============================================================
# DB Subnet Group
# Groups the two private subnets for the RDS instance.
# RDS requires a subnet group spanning at least two AZs.
# ============================================================

resource "aws_db_subnet_group" "main" {
  name        = "main-db-subnet-group"
  description = "Subnet group for the RDS PostgreSQL instance — spans both private subnets"
  subnet_ids  = [aws_subnet.private_1.id, aws_subnet.private_2.id]

  tags = {
    Name = "main-db-subnet-group"
  }
}

# ============================================================
# RDS — PostgreSQL 15 (t3.micro) in private subnet
# ============================================================

resource "aws_db_instance" "main" {
  identifier        = "mycrudapp-db"
  engine            = "postgres"
  engine_version    = "15"
  instance_class    = "db.t3.micro"
  allocated_storage = 20

  db_name  = "mycrudapp"
  username = "postgres"
  password = var.db_password

  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.rds.id]

  # Not publicly accessible — sits in a private subnet
  publicly_accessible = false

  # Skip final snapshot for dev/test environments
  skip_final_snapshot = true
  deletion_protection = false

  tags = {
    Name = "mycrudapp-db"
  }
}

# ============================================================
# ECR — Docker image repository
# ============================================================

resource "aws_ecr_repository" "app" {
  name                 = "mycrudapp"
  image_tag_mutability = "MUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  tags = {
    Name = "mycrudapp-ecr"
  }
}

# ============================================================
# SSM Parameter Store — SecureString secrets
# ============================================================

resource "aws_ssm_parameter" "jwt_secret" {
  name        = "/mycrudapp/JWT_SECRET"
  description = "JWT signing secret for the My CRUD App backend"
  type        = "SecureString"
  value       = var.jwt_secret

  tags = {
    Name = "mycrudapp-jwt-secret"
  }
}

resource "aws_ssm_parameter" "db_password" {
  name        = "/mycrudapp/DB_PASSWORD"
  description = "RDS PostgreSQL password for the My CRUD App backend"
  type        = "SecureString"
  value       = var.db_password

  tags = {
    Name = "mycrudapp-db-password"
  }
}
