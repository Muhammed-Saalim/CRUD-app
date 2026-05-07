# ============================================================
# Application Load Balancer (ALB)
# Sits in the two public subnets and uses the ALB security group.
# ============================================================

resource "aws_lb" "main" {
  name               = "mycrudapp-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = [aws_subnet.public_1.id, aws_subnet.public_2.id]

  enable_deletion_protection = false

  tags = {
    Name = "mycrudapp-alb"
  }
}

# ============================================================
# ALB Target Group
# Routes traffic to ECS tasks on port 4000.
# Health check uses the /health endpoint.
# ============================================================

resource "aws_lb_target_group" "app" {
  name        = "mycrudapp-tg"
  port        = 4000
  protocol    = "HTTP"
  vpc_id      = aws_vpc.main.id
  target_type = "ip" # Required for Fargate (awsvpc network mode)

  health_check {
    enabled             = true
    path                = "/health"
    port                = "traffic-port"
    protocol            = "HTTP"
    healthy_threshold   = 2
    unhealthy_threshold = 3
    timeout             = 5
    interval            = 30
    matcher             = "200"
  }

  tags = {
    Name = "mycrudapp-tg"
  }
}

# ============================================================
# ALB Listener — HTTP (port 80)
# Redirects all HTTP traffic to HTTPS (Req 21.7).
# ============================================================

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.main.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "redirect"

    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

# ============================================================
# ALB Listener — HTTPS (port 443)
# Terminates TLS using the provided ACM certificate and
# forwards traffic to the ECS target group.
# ============================================================

resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.main.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.acm_certificate_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app.arn
  }
}

# ============================================================
# ECS Cluster (Req 21.6)
# ============================================================

resource "aws_ecs_cluster" "main" {
  name = "mycrudapp-cluster"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }

  tags = {
    Name = "mycrudapp-cluster"
  }
}

# ============================================================
# IAM — ECS Task Execution Role
# Grants ECS the permissions needed to:
#   - Pull images from ECR
#   - Write logs to CloudWatch
#   - Read SSM SecureString parameters
# ============================================================

data "aws_iam_policy_document" "ecs_task_assume_role" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "ecs_task_execution" {
  name               = "mycrudapp-ecs-task-execution-role"
  assume_role_policy = data.aws_iam_policy_document.ecs_task_assume_role.json

  tags = {
    Name = "mycrudapp-ecs-task-execution-role"
  }
}

# Attach the AWS-managed policy for ECR pull + CloudWatch Logs
resource "aws_iam_role_policy_attachment" "ecs_task_execution_managed" {
  role       = aws_iam_role.ecs_task_execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

# Inline policy to allow reading the SSM SecureString parameters
data "aws_iam_policy_document" "ecs_ssm_read" {
  statement {
    sid    = "ReadSSMParameters"
    effect = "Allow"

    actions = [
      "ssm:GetParameter",
      "ssm:GetParameters",
    ]

    resources = [
      aws_ssm_parameter.jwt_secret.arn,
      aws_ssm_parameter.db_password.arn,
    ]
  }

  statement {
    sid    = "DecryptSSMKMS"
    effect = "Allow"

    actions = ["kms:Decrypt"]

    # Allow decryption using the default SSM KMS key in this account/region
    resources = ["*"]
  }
}

resource "aws_iam_role_policy" "ecs_ssm_read" {
  name   = "mycrudapp-ecs-ssm-read"
  role   = aws_iam_role.ecs_task_execution.id
  policy = data.aws_iam_policy_document.ecs_ssm_read.json
}

# ============================================================
# CloudWatch Log Group for ECS container logs
# ============================================================

resource "aws_cloudwatch_log_group" "ecs" {
  name              = "/ecs/mycrudapp"
  retention_in_days = 30

  tags = {
    Name = "mycrudapp-ecs-logs"
  }
}

# ============================================================
# ECS Task Definition
# Fargate launch type; awsvpc network mode (required for Fargate).
# Secrets are injected from SSM at task startup.
# ============================================================

resource "aws_ecs_task_definition" "app" {
  family                   = "mycrudapp"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = "512"
  memory                   = "1024"
  execution_role_arn       = aws_iam_role.ecs_task_execution.arn

  container_definitions = jsonencode([
    {
      name      = "mycrudapp"
      image     = "${aws_ecr_repository.app.repository_url}:latest"
      essential = true

      portMappings = [
        {
          containerPort = 4000
          hostPort      = 4000
          protocol      = "tcp"
        }
      ]

      environment = [
        { name = "NODE_ENV", value = "production" },
        { name = "PORT", value = "4000" },
        { name = "DB_HOST", value = aws_db_instance.main.address },
        { name = "DB_PORT", value = "5432" },
        { name = "DB_NAME", value = "mycrudapp" },
        { name = "DB_USER", value = "postgres" },
        { name = "DB_SSL", value = "true" },
        { name = "FRONTEND_URL", value = "https://${var.domain}" }
      ]

      secrets = [
        {
          name      = "JWT_SECRET"
          valueFrom = aws_ssm_parameter.jwt_secret.arn
        },
        {
          name      = "DB_PASSWORD"
          valueFrom = aws_ssm_parameter.db_password.arn
        }
      ]

      logConfiguration = {
        logDriver = "awslogs"
        options = {
          "awslogs-group"         = aws_cloudwatch_log_group.ecs.name
          "awslogs-region"        = var.aws_region
          "awslogs-stream-prefix" = "ecs"
        }
      }

      healthCheck = {
        command     = ["CMD-SHELL", "curl -f http://localhost:4000/health || exit 1"]
        interval    = 30
        timeout     = 5
        retries     = 3
        startPeriod = 60
      }
    }
  ])

  tags = {
    Name = "mycrudapp-task-definition"
  }
}

# ============================================================
# ECS Service
# Runs 2 task instances (Req 21.6) in private subnets.
# Registers tasks with the ALB target group.
# ============================================================

resource "aws_ecs_service" "app" {
  name            = "mycrudapp-service"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.app.arn
  desired_count   = 2
  launch_type     = "FARGATE"

  # Allow ECS to update the service without forcing a new deployment
  # when the task definition revision changes during terraform apply
  force_new_deployment = true

  network_configuration {
    subnets          = [aws_subnet.private_1.id, aws_subnet.private_2.id]
    security_groups  = [aws_security_group.ecs_tasks.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.app.arn
    container_name   = "mycrudapp"
    container_port   = 4000
  }

  # Ensure the HTTPS listener exists before the service starts
  depends_on = [
    aws_lb_listener.https,
    aws_iam_role_policy_attachment.ecs_task_execution_managed,
  ]

  tags = {
    Name = "mycrudapp-service"
  }
}

# ============================================================
# Auto-Scaling — Application Auto Scaling Target
# Registers the ECS service as a scalable target.
# ============================================================

resource "aws_appautoscaling_target" "ecs" {
  max_capacity       = 6
  min_capacity       = 2
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.app.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

# ============================================================
# Auto-Scaling Policy — CPU-based (Req 21.9)
# Scales out when average CPU utilization exceeds 70%.
# ============================================================

resource "aws_appautoscaling_policy" "ecs_cpu" {
  name               = "mycrudapp-cpu-scaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.ecs.resource_id
  scalable_dimension = aws_appautoscaling_target.ecs.scalable_dimension
  service_namespace  = aws_appautoscaling_target.ecs.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }

    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}
