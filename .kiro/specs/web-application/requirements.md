# Requirements Document

## Introduction

My CRUD App is a full-stack web application that allows authenticated users to create, read, update, and delete personal records. The application supports email/password authentication. It is built with a React 18 frontend, a Node.js/Express backend, a PostgreSQL database, and is deployed on AWS ECS Fargate via Docker and Terraform. A GitHub Actions pipeline automates build and deployment on push to main.

## Glossary

- **System**: The My CRUD App full-stack web application
- **Frontend**: The React 18 single-page application served to the browser
- **Backend**: The Node.js/Express API server
- **Database**: The PostgreSQL 15 relational database
- **Auth_Service**: The backend authentication subsystem handling signup and login
- **Records_Service**: The backend CRUD subsystem managing user records
- **JWT**: JSON Web Token used for stateless session authentication
- **User**: A registered account in the users table
- **Record**: A user-owned data entry with title, description, category, and priority

- **Migration**: The database schema setup script that creates tables, indexes, and triggers
- **Terraform**: Infrastructure-as-code tool used to provision AWS resources
- **ECS_Fargate**: AWS Elastic Container Service running containers in serverless Fargate mode
- **ALB**: AWS Application Load Balancer routing HTTP/HTTPS traffic to ECS tasks
- **ECR**: AWS Elastic Container Registry storing Docker images
- **SSM**: AWS Systems Manager Parameter Store holding secrets as SecureString values
- **RDS**: AWS Relational Database Service hosting the PostgreSQL instance
- **CI_CD_Pipeline**: The GitHub Actions workflow that builds, pushes, and deploys the application

---

## Requirements

### Requirement 1: Project Structure

**User Story:** As a developer, I want a well-organized monorepo folder structure, so that frontend, backend, and infrastructure concerns are clearly separated.

#### Acceptance Criteria

1. THE System SHALL organize source code into three top-level directories: `frontend/`, `backend/`, and `infrastructure/`.
2. THE System SHALL include a `Dockerfile` at the repository root for multi-stage container builds.
3. THE System SHALL include a `.dockerignore` file that excludes `node_modules`, `*/node_modules`, `.env`, and `.git` from Docker build context.

---

### Requirement 2: Database Schema and Migration

**User Story:** As a developer, I want a migration script that sets up the database schema, so that the application has a consistent and reproducible data model.

#### Acceptance Criteria

1. THE Migration SHALL create a `users` table with columns: `id` (UUID primary key), `first_name`, `last_name`, `email` (unique, not null), `password_hash`, `provider` (default `'email'`), and `created_at`.
2. THE Migration SHALL create a `records` table with columns: `id` (UUID primary key), `user_id` (foreign key referencing `users.id`), `title` (not null), `description`, `category`, `priority`, `created_at`, and `updated_at`.
3. THE Migration SHALL create an index on `users.email`.
4. THE Migration SHALL create an index on `records.user_id`.
5. THE Migration SHALL create a database trigger that automatically updates `records.updated_at` to the current timestamp whenever a record row is updated.
6. THE Database SHALL be configured via environment variables: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, and `DB_SSL`.

---

### Requirement 3: Backend Server Configuration

**User Story:** As a developer, I want the Express server to be properly configured with security and observability middleware, so that the API is secure, observable, and production-ready.

#### Acceptance Criteria

1. THE Backend SHALL load environment variables from a `.env` file using `dotenv` before any other initialization.
2. THE Backend SHALL apply `helmet` middleware to set secure HTTP response headers on all responses.
3. THE Backend SHALL apply `cors` middleware restricted to the origin specified by the `FRONTEND_URL` environment variable.
4. THE Backend SHALL apply `morgan` middleware to log all incoming HTTP requests.
5. THE Backend SHALL apply a rate limit of 20 requests per 15 minutes to all `/api/auth` routes.
6. THE Backend SHALL apply a rate limit of 200 requests per 15 minutes to all `/api/records` routes.
7. THE Backend SHALL expose a `GET /health` endpoint that returns `{ "status": "ok", "time": "<current ISO timestamp>" }`.
8. WHILE running in production mode, THE Backend SHALL serve the compiled React build as static files.
9. THE Backend SHALL listen on the port specified by the `PORT` environment variable.

---

### Requirement 4: Authentication — Email Signup

**User Story:** As a new user, I want to create an account with my email and password, so that I can access the application.

#### Acceptance Criteria

1. WHEN a `POST /api/auth/signup` request is received with a valid email and a password of at least 8 characters, THE Auth_Service SHALL hash the password using bcrypt with 12 rounds, insert a new user with `provider = 'email'`, and return `{ token, user }` with HTTP 201.
2. WHEN a `POST /api/auth/signup` request is received with an email that already exists in the database, THE Auth_Service SHALL return HTTP 409 with a descriptive error message.
3. IF a `POST /api/auth/signup` request is received with an invalid email format or a password shorter than 8 characters, THEN THE Auth_Service SHALL return HTTP 400 with a descriptive validation error message.

---

### Requirement 5: Authentication — Email Login

**User Story:** As a registered user, I want to log in with my email and password, so that I can access my records.

#### Acceptance Criteria

1. WHEN a `POST /api/auth/login` request is received with a valid email and matching password, THE Auth_Service SHALL return `{ token, user }` with HTTP 200.
2. WHEN a `POST /api/auth/login` request is received with an email that does not exist or a password that does not match, THE Auth_Service SHALL return HTTP 401 with the message `"Invalid credentials"`.

---


### Requirement 7: Authentication — Current User

**User Story:** As an authenticated user, I want to retrieve my profile, so that the frontend can restore my session on page load.

#### Acceptance Criteria

1. WHEN a `GET /api/auth/me` request is received with a valid JWT Bearer token, THE Auth_Service SHALL return the current user's profile with HTTP 200.
2. IF a `GET /api/auth/me` request is received without a token or with an invalid token, THEN THE Auth_Service SHALL return HTTP 401.

---

### Requirement 8: JWT Authentication Middleware

**User Story:** As a developer, I want all protected routes to verify JWT tokens, so that only authenticated users can access their data.

#### Acceptance Criteria

1. WHEN a request to a protected route is received with a valid JWT Bearer token in the `Authorization` header, THE Auth_Service SHALL attach the decoded user object to `req.user` and pass the request to the next handler.
2. IF a request to a protected route is received without an `Authorization` header or with an invalid or expired JWT, THEN THE Auth_Service SHALL return HTTP 401 with a descriptive error message.

---

### Requirement 9: Records — Create

**User Story:** As an authenticated user, I want to create a new record, so that I can store information in the application.

#### Acceptance Criteria

1. WHEN a `POST /api/records` request is received with a non-empty `title`, THE Records_Service SHALL insert a new record associated with the authenticated user's `user_id` and return the created record with HTTP 201.
2. IF a `POST /api/records` request is received with an empty or missing `title`, THEN THE Records_Service SHALL return HTTP 400 with a descriptive validation error message.

---

### Requirement 10: Records — Read

**User Story:** As an authenticated user, I want to retrieve all my records, so that I can view the information I have stored.

#### Acceptance Criteria

1. WHEN a `GET /api/records` request is received, THE Records_Service SHALL return all records belonging to the authenticated user ordered by `created_at` descending with HTTP 200.

---

### Requirement 11: Records — Update

**User Story:** As an authenticated user, I want to update an existing record, so that I can correct or change stored information.

#### Acceptance Criteria

1. WHEN a `PUT /api/records/:id` request is received and the record with the given `id` belongs to the authenticated user, THE Records_Service SHALL update the record's `title`, `description`, `category`, and/or `priority` fields and return the updated record with HTTP 200.
2. WHEN a `PUT /api/records/:id` request is received and no record with the given `id` exists for the authenticated user, THE Records_Service SHALL return HTTP 404 with a descriptive error message.

---

### Requirement 12: Records — Delete

**User Story:** As an authenticated user, I want to delete a record, so that I can remove information I no longer need.

#### Acceptance Criteria

1. WHEN a `DELETE /api/records/:id` request is received and the record with the given `id` belongs to the authenticated user, THE Records_Service SHALL delete the record and return `{ "success": true }` with HTTP 200.
2. WHEN a `DELETE /api/records/:id` request is received and no record with the given `id` exists for the authenticated user, THE Records_Service SHALL return HTTP 404 with a descriptive error message.

---

### Requirement 13: Frontend — Authentication Hook

**User Story:** As a developer, I want a React context and hook for authentication state, so that all components can access and manage the current user session.

#### Acceptance Criteria

1. THE Frontend SHALL provide a `useAuth` hook backed by React Context that exposes `user`, `loading`, `login`, `signup`, and `logout`.
2. WHEN the application mounts, THE Frontend SHALL attempt to restore the session by calling `GET /api/auth/me` using a token stored in `localStorage`.
3. THE Frontend SHALL configure an Axios instance that automatically attaches the stored JWT as a `Bearer` token in the `Authorization` header of every request.

---

### Requirement 14: Frontend — Records Hook

**User Story:** As a developer, I want a React hook for records state management, so that components can perform CRUD operations without duplicating API logic.

#### Acceptance Criteria

1. THE Frontend SHALL provide a `useRecords` hook that exposes `records`, `loading`, `error`, `fetchRecords`, `createRecord`, `updateRecord`, and `deleteRecord`.
2. WHEN the `useRecords` hook mounts, THE Frontend SHALL automatically call `fetchRecords` to load the user's records.

---

### Requirement 15: Frontend — Routing and App Shell

**User Story:** As a user, I want the application to route me to the correct page based on my authentication state, so that I cannot access protected pages without logging in.

#### Acceptance Criteria

1. THE Frontend SHALL wrap the application in `AuthProvider`.
2. THE Frontend SHALL define routes for `/login`, `/signup`, and `/dashboard`.
3. WHEN an unauthenticated user navigates to `/dashboard`, THE Frontend SHALL redirect the user to `/login`.
4. WHEN an authenticated user navigates to `/login` or `/signup`, THE Frontend SHALL redirect the user to `/dashboard`.
5. WHEN a user navigates to an undefined route, THE Frontend SHALL redirect the user to `/login`.

---

### Requirement 16: Frontend — Login Page

**User Story:** As a user, I want a login page with email/password sign-in, so that I can access my account.

#### Acceptance Criteria

1. THE Frontend SHALL render the Login page with a two-column layout: a left panel displaying the application name and description, and a right card containing the sign-in form.
2. THE Frontend SHALL display email and password input fields with client-side validation on the Login page.
3. WHEN the Sign In button is clicked with valid inputs, THE Frontend SHALL call the `login` function from `useAuth` and navigate to `/dashboard` on success.
4. IF the login attempt fails, THEN THE Frontend SHALL display a descriptive error message on the Login page.
5. THE Frontend SHALL display a link to the Signup page on the Login page.

---

### Requirement 17: Frontend — Signup Page

**User Story:** As a new user, I want a signup page with email/password registration, so that I can create an account.

#### Acceptance Criteria

1. THE Frontend SHALL render the Signup page with the same two-column layout as the Login page.
2. THE Frontend SHALL display first name, last name (side by side), email, password (minimum 8 characters), and confirm password fields on the Signup page.
3. WHEN the Create Account button is clicked and the password and confirm password fields do not match, THE Frontend SHALL display a validation error without submitting the form.
4. WHEN the Create Account button is clicked with valid inputs, THE Frontend SHALL call the `signup` function from `useAuth` and navigate to `/dashboard` on success.
5. IF the signup attempt fails, THEN THE Frontend SHALL display a descriptive error message on the Signup page.
6. THE Frontend SHALL display a link to the Login page on the Signup page.

---

### Requirement 18: Frontend — Dashboard Page

**User Story:** As an authenticated user, I want a dashboard where I can manage my records, so that I can create, view, edit, and delete entries in one place.

#### Acceptance Criteria

1. THE Frontend SHALL render a top navigation bar on the Dashboard displaying the application name, the authenticated user's first name, and a Sign Out button.
2. WHEN the Sign Out button is clicked, THE Frontend SHALL call `logout` from `useAuth` and redirect the user to `/login`.
3. THE Frontend SHALL display a record form on the Dashboard with fields for Title (required), Description (optional), Category (dropdown: Work, Personal, Finance, Health, Education, Other), and Priority (dropdown: Low, Medium, High, Critical).
4. WHEN the form is in create mode, THE Frontend SHALL display a Save button labeled "Add New Record".
5. WHEN the Edit button for a record is clicked, THE Frontend SHALL populate the form with that record's data and switch the form to edit mode with an "Update Record" button and a Cancel button.
6. WHEN the Cancel button is clicked in edit mode, THE Frontend SHALL clear the form and return to create mode.
7. WHEN a record is successfully saved or updated, THE Frontend SHALL display a green success message that disappears after 3 seconds.
8. IF a save or update operation fails, THEN THE Frontend SHALL display a red error message.
9. THE Frontend SHALL display a records table with columns: Title, Category, Priority, Created Date, and Actions.
10. WHILE records are loading, THE Frontend SHALL display a loading spinner.
11. WHEN no records exist for the user, THE Frontend SHALL display an empty state message.
12. WHEN the Delete button for a record is clicked, THE Frontend SHALL immediately call `deleteRecord` and remove the record from the table.

---

### Requirement 19: Frontend — Styling

**User Story:** As a user, I want a clean, consistent dark-themed UI, so that the application is visually comfortable to use.

#### Acceptance Criteria

1. THE Frontend SHALL include a `global.css` file implementing a clean dark theme.
2. THE Frontend SHALL import `global.css` in `App.jsx` so the theme applies to the entire application.

---

### Requirement 20: Docker Build

**User Story:** As a developer, I want a multi-stage Dockerfile, so that the production image is small and contains only the runtime artifacts.

#### Acceptance Criteria

1. THE Dockerfile SHALL define a builder stage using `node:20-alpine` that installs frontend dependencies and compiles the React application.
2. THE Dockerfile SHALL define a production stage using `node:20-alpine` that installs backend dependencies, copies the compiled React build from the builder stage, exposes port 4000, and sets `CMD` to `node server.js`.
3. THE Dockerfile SHALL include a `HEALTHCHECK` instruction that calls `curl /health` to verify the container is healthy.

---

### Requirement 21: Terraform Infrastructure

**User Story:** As a DevOps engineer, I want Terraform configuration for AWS, so that the infrastructure can be provisioned and managed as code.

#### Acceptance Criteria

1. THE Terraform configuration SHALL provision resources in the `ap-south-1` AWS region.
2. THE Terraform configuration SHALL create a VPC with 2 public subnets and 2 private subnets.
3. THE Terraform configuration SHALL create security groups for the ALB, ECS tasks, and RDS instance.
4. THE Terraform configuration SHALL provision an RDS PostgreSQL 15 instance of type `t3.micro` in a private subnet.
5. THE Terraform configuration SHALL create an ECR repository to store Docker images.
6. THE Terraform configuration SHALL create an ECS Fargate cluster running 2 task instances.
7. THE Terraform configuration SHALL configure the ALB to redirect HTTP traffic to HTTPS.
8. THE Terraform configuration SHALL store `JWT_SECRET` and `DB_PASSWORD` as SSM SecureString parameters.
9. THE Terraform configuration SHALL configure ECS auto-scaling to trigger when CPU utilization exceeds 70%.
10. THE Terraform configuration SHALL accept input variables for `domain`, `acm_certificate_arn`, `db_password`, `jwt_secret`, and `aws_region`.

---

### Requirement 22: CI/CD Pipeline

**User Story:** As a developer, I want a GitHub Actions workflow that automatically builds and deploys the application on every push to main, so that releases are consistent and repeatable.

#### Acceptance Criteria

1. THE CI_CD_Pipeline SHALL trigger on every push to the `main` branch.
2. THE CI_CD_Pipeline SHALL check out the repository, configure AWS credentials, and log in to ECR.
3. THE CI_CD_Pipeline SHALL build the Docker image and push it to ECR.
4. THE CI_CD_Pipeline SHALL update the ECS task definition with the new image and deploy it to the ECS service.
