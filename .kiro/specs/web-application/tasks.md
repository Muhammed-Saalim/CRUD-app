# Implementation Plan: My CRUD App

## Overview

Implement a full-stack CRUD web application with React 18 frontend, Node.js/Express backend, PostgreSQL database, Docker containerization, Terraform infrastructure, and GitHub Actions CI/CD. Tasks are ordered to build foundational layers first (project structure, database, backend auth, backend records, frontend, infrastructure, CI/CD) so each step integrates cleanly into the previous.

## Tasks

- [x] 1. Set up monorepo project structure and tooling
  - Create `frontend/`, `backend/`, and `infrastructure/` top-level directories
  - Initialize `backend/` as a Node.js project: `package.json`, install `express`, `dotenv`, `helmet`, `cors`, `morgan`, `express-rate-limit`, `jsonwebtoken`, `bcrypt`, `pg`, `uuid`
  - Initialize `frontend/` as a React 18 + Vite project with `react-router-dom` and `axios`
  - Add `.env.example` files for both `backend/` and `frontend/`
  - Create `.dockerignore` at repo root excluding `node_modules`, `*/node_modules`, `.env`, `.git`
  - _Requirements: 1.1, 1.2, 1.3_

- [x] 2. Implement database schema and migration
  - [x] 2.1 Write the SQL migration script
    - Create `backend/db/migrate.js` (or `migration.sql`) that creates the `users` table (id UUID PK, first_name, last_name, email UNIQUE NOT NULL, password_hash, provider DEFAULT 'email', created_at)
    - Create the `records` table (id UUID PK, user_id FK → users.id ON DELETE CASCADE, title NOT NULL, description, category, priority, created_at, updated_at)
    - Add indexes on `users.email` and `records.user_id`
    - Add the `update_updated_at_column` trigger function and `records_updated_at` trigger
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 2.2 Implement the database connection pool
    - Create `backend/db/pool.js` using `pg.Pool` configured from `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`
    - _Requirements: 2.6_

  - [ ]* 2.3 Write integration test for the updated_at trigger
    - Create a record, update it, verify `updated_at > created_at`
    - _Requirements: 2.5_

- [x] 3. Implement Express server configuration
  - [x] 3.1 Create the Express entry point
    - Create `backend/server.js`: load `.env` via `dotenv`, apply `helmet`, `cors` (restricted to `FRONTEND_URL`), `morgan`, `express.json()` middleware
    - Mount rate limiters: 20 req/15 min on `/api/auth`, 200 req/15 min on `/api/records`
    - Mount routers for `/api/auth` and `/api/records` (stubs are fine at this stage)
    - Add `GET /health` endpoint returning `{ status: "ok", time: new Date().toISOString() }`
    - Serve React static build in production (`NODE_ENV === 'production'`)
    - Listen on `process.env.PORT`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [ ]* 3.2 Write integration tests for server configuration
    - Test `GET /health` returns `{ status: "ok", time: <ISO string> }`
    - Test rate limit headers are present on `/api/auth` and `/api/records` routes
    - _Requirements: 3.5, 3.6, 3.7_

- [x] 4. Implement JWT authentication middleware
  - [x] 4.1 Create `backend/middleware/auth.js`
    - Extract `Bearer <token>` from the `Authorization` header
    - Verify the token with `jsonwebtoken`; attach decoded payload to `req.user`
    - Return HTTP 401 with a descriptive error on missing, invalid, or expired token
    - _Requirements: 8.1, 8.2_

  - [ ]* 4.2 Write property test for valid JWT grants access (Property 5)
    - **Property 5: Valid JWT grants access to protected routes**
    - For any registered user, a JWT signed with the app secret SHALL cause the middleware to attach the decoded user to `req.user`
    - Use `fc.record({ id: fc.uuid(), email: fc.emailAddress() })` as arbitrary
    - **Validates: Requirements 7.1, 8.1**

  - [ ]* 4.3 Write property test for invalid/missing tokens are rejected (Property 6)
    - **Property 6: Invalid or missing tokens are rejected on all protected routes**
    - For any request with a missing header, wrong-secret token, or expired token, the middleware SHALL return HTTP 401
    - Use `fc.string()` as arbitrary for random invalid tokens
    - **Validates: Requirements 7.2, 8.2**

- [x] 5. Implement authentication controllers and routes
  - [x] 5.1 Create `backend/controllers/authController.js`
    - `signup(req, res)`: validate email format and password ≥ 8 chars (return 400 on failure), check for duplicate email (return 409), hash password with bcrypt 12 rounds, insert user with `provider = 'email'`, return `{ token, user }` with HTTP 201
    - `login(req, res)`: look up user by email, compare password hash, return `{ token, user }` with HTTP 200 or 401 `"Invalid credentials"`
    - `me(req, res)`: return `req.user` profile with HTTP 200
    - Wrap all handlers in try/catch; forward unhandled errors to Express error handler
    - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 7.1, 7.2_

  - [x] 5.2 Create `backend/routes/auth.js`
    - `POST /api/auth/signup` → `authController.signup`
    - `POST /api/auth/login` → `authController.login`
    - `GET /api/auth/me` → `authMiddleware` → `authController.me`
    - _Requirements: 4.1, 5.1, 7.1_

  - [ ]* 5.3 Write property test for signup with valid credentials (Property 1)
    - **Property 1: Signup with valid credentials produces a well-formed response**
    - For any valid email and password ≥ 8 chars, `POST /api/auth/signup` SHALL return HTTP 201 with `token` string and `user.provider === 'email'`, and stored `password_hash` ≠ plaintext password
    - Use `fc.emailAddress()` and `fc.string({ minLength: 8 })` as arbitraries
    - **Validates: Requirements 4.1**

  - [ ]* 5.4 Write property test for signup rejects invalid inputs (Property 2)
    - **Property 2: Signup rejects invalid inputs**
    - For any malformed email or password < 8 chars, `POST /api/auth/signup` SHALL return HTTP 400 with a descriptive error
    - Use filtered `fc.string()` for invalid emails and `fc.string({ maxLength: 7 })` for short passwords
    - **Validates: Requirements 4.3**

  - [ ]* 5.5 Write property test for login with correct credentials (Property 3)
    - **Property 3: Login with correct credentials returns a token**
    - For any registered user with a known password, `POST /api/auth/login` SHALL return HTTP 200 with `token` and `user.id`/`user.email` matching the registered user
    - Use `fc.emailAddress()` and `fc.string({ minLength: 8 })` as arbitraries
    - **Validates: Requirements 5.1**

  - [ ]* 5.6 Write property test for login with incorrect credentials (Property 4)
    - **Property 4: Login with incorrect credentials is rejected**
    - For any non-existent email or wrong password, `POST /api/auth/login` SHALL return HTTP 401 with `"Invalid credentials"`
    - Use `fc.emailAddress()` (non-existent) and `fc.string()` (wrong password) as arbitraries
    - **Validates: Requirements 5.2**

  - [ ]* 5.7 Write integration test for duplicate email signup
    - Insert a user, attempt signup with the same email, verify HTTP 409
    - _Requirements: 4.2_

- [x] 6. Checkpoint — Ensure all backend auth tests pass
  - Run the test suite for auth middleware and controllers; ensure all tests pass. Ask the user if questions arise.

- [x] 7. Implement records controllers and routes
  - [x] 7.1 Create `backend/controllers/recordsController.js`
    - `list(req, res)`: fetch all records for `req.user.id` ordered by `created_at DESC`, return with HTTP 200
    - `create(req, res)`: validate non-empty `title` (return 400 on failure), insert record with `user_id = req.user.id`, return created record with HTTP 201
    - `update(req, res)`: update record fields if owned by `req.user.id`, return updated record with HTTP 200 or 404
    - `delete(req, res)`: delete record if owned by `req.user.id`, return `{ success: true }` with HTTP 200 or 404
    - Wrap all handlers in try/catch; forward unhandled errors to Express error handler
    - _Requirements: 9.1, 9.2, 10.1, 11.1, 11.2, 12.1, 12.2_

  - [x] 7.2 Create `backend/routes/records.js`
    - All routes protected by `authMiddleware`
    - `GET /api/records` → `recordsController.list`
    - `POST /api/records` → `recordsController.create`
    - `PUT /api/records/:id` → `recordsController.update`
    - `DELETE /api/records/:id` → `recordsController.delete`
    - _Requirements: 9.1, 10.1, 11.1, 12.1_

  - [ ]* 7.3 Write property test for record creation (Property 7)
    - **Property 7: Record creation associates the record with the authenticated user**
    - For any authenticated user and any non-empty title, `POST /api/records` SHALL return HTTP 201 with `record.userId === user.id` and `record.title` matching the submitted title
    - Use `fc.string({ minLength: 1 })` for non-empty titles
    - **Validates: Requirements 9.1**

  - [ ]* 7.4 Write property test for record listing (Property 8)
    - **Property 8: Record listing returns only the authenticated user's records in descending order**
    - For any authenticated user who has created N records, `GET /api/records` SHALL return exactly those N records with `userId` matching the user, ordered by `created_at` descending
    - Use `fc.array(fc.record(...))` for random record sets
    - **Validates: Requirements 10.1**

  - [ ]* 7.5 Write property test for record update (Property 9)
    - **Property 9: Record update reflects the submitted fields**
    - For any authenticated user and any record they own, `PUT /api/records/:id` with updated fields SHALL return HTTP 200 with fields matching the submitted payload
    - Use `fc.record({ title: fc.string({ minLength: 1 }), description: fc.string(), category: fc.string(), priority: fc.string() })` as arbitrary
    - **Validates: Requirements 11.1**

  - [ ]* 7.6 Write property test for record deletion (Property 10)
    - **Property 10: Record deletion removes the record**
    - For any authenticated user and any record they own, `DELETE /api/records/:id` SHALL return HTTP 200 with `{ success: true }`, and a subsequent `GET /api/records` SHALL not include that record
    - Use `fc.uuid()` for random record IDs
    - **Validates: Requirements 12.1**

  - [ ]* 7.7 Write integration tests for records error cases
    - `POST /api/records` with empty or missing `title` → HTTP 400
    - `PUT /api/records/:id` with a non-existent or another user's record ID → HTTP 404
    - `DELETE /api/records/:id` with a non-existent or another user's record ID → HTTP 404
    - _Requirements: 9.2, 11.2, 12.2_

- [x] 8. Checkpoint — Ensure all backend records tests pass
  - Run the full backend test suite; ensure all tests pass. Ask the user if questions arise.

- [x] 9. Implement frontend Axios instance and AuthContext
  - [x] 9.1 Create `frontend/src/api/axios.js`
    - Configure an Axios instance with `baseURL` from environment variable
    - Add a request interceptor that attaches `Authorization: Bearer <token>` from `localStorage`
    - _Requirements: 13.3_

  - [x] 9.2 Create `frontend/src/context/AuthContext.jsx` and `frontend/src/hooks/useAuth.js`
    - `AuthContext` provides `user`, `loading`, `login`, `signup`, `logout`
    - On mount: call `GET /api/auth/me` using the stored token to restore session; store/remove JWT in `localStorage`
    - `useAuth` hook consumes `AuthContext`; throws if used outside `AuthProvider`
    - _Requirements: 13.1, 13.2_

  - [ ]* 9.3 Write unit tests for useAuth hook
    - Verify the hook exposes the correct interface (`user`, `loading`, `login`, `signup`, `logout`)
    - Verify `GET /api/auth/me` is called on mount
    - Verify token is stored in `localStorage` after login
    - _Requirements: 13.1, 13.2_

  - [ ]* 9.4 Write unit test for Axios instance interceptor
    - Verify the `Authorization` header is attached to requests when a token is present in `localStorage`
    - _Requirements: 13.3_

- [x] 10. Implement frontend records hook
  - [x] 10.1 Create `frontend/src/hooks/useRecords.js`
    - Expose `records`, `loading`, `error`, `fetchRecords`, `createRecord`, `updateRecord`, `deleteRecord`
    - Auto-call `fetchRecords` on mount
    - Handle API errors locally; store error messages in state
    - _Requirements: 14.1, 14.2_

  - [ ]* 10.2 Write unit tests for useRecords hook
    - Verify the hook exposes the correct interface
    - Verify `fetchRecords` is called on mount
    - _Requirements: 14.1, 14.2_

- [x] 11. Implement frontend routing and app shell
  - [x] 11.1 Create `frontend/src/App.jsx`
    - Wrap the app in `AuthProvider`
    - Define routes for `/login`, `/signup`, `/dashboard`
    - Implement `ProtectedRoute`: redirect unauthenticated users to `/login`
    - Implement `PublicRoute`: redirect authenticated users to `/dashboard`
    - Catch-all route redirects to `/login`
    - _Requirements: 15.1, 15.2, 15.3, 15.4, 15.5_

  - [ ]* 11.2 Write unit tests for routing
    - Unauthenticated user navigating to `/dashboard` is redirected to `/login`
    - Authenticated user navigating to `/login` or `/signup` is redirected to `/dashboard`
    - Undefined route redirects to `/login`
    - _Requirements: 15.3, 15.4, 15.5_

- [x] 12. Implement Login and Signup pages
  - [x] 12.1 Create `frontend/src/pages/LoginPage.jsx`
    - Two-column layout: left panel with app branding, right card with sign-in form
    - Email and password fields with client-side validation
    - On submit: call `login` from `useAuth`; navigate to `/dashboard` on success
    - Display descriptive error messages on failure
    - Link to `/signup`
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

  - [x] 12.2 Create `frontend/src/pages/SignupPage.jsx`
    - Same two-column layout as Login
    - Fields: first name, last name (side by side), email, password (min 8 chars), confirm password
    - Client-side: show validation error if passwords don't match without submitting
    - On submit: call `signup` from `useAuth`; navigate to `/dashboard` on success
    - Display descriptive error messages on failure
    - Link to `/login`
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

  - [ ]* 12.3 Write unit tests for Login and Signup pages
    - Login: renders form and link to signup; displays error on failed login
    - Signup: renders form; password mismatch shows error without submitting; displays error on failed signup
    - _Requirements: 16.1, 16.4, 17.3, 17.5_

- [x] 13. Implement Dashboard page
  - [x] 13.1 Create `frontend/src/pages/DashboardPage.jsx`
    - Top nav: app name, authenticated user's first name, Sign Out button (calls `logout` and redirects to `/login`)
    - Record form with Title (required), Description, Category dropdown (Work, Personal, Finance, Health, Education, Other), Priority dropdown (Low, Medium, High, Critical)
    - Create mode: "Add New Record" button; edit mode: "Update Record" + "Cancel" buttons with form pre-populated
    - On successful save/update: display green success flash message that auto-dismisses after 3 seconds
    - On failure: display red error flash message
    - Records table with columns: Title, Category, Priority, Created Date, Actions (Edit/Delete)
    - Loading spinner while fetching; empty state message when no records
    - Delete button immediately calls `deleteRecord`
    - _Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.7, 18.8, 18.9, 18.10, 18.11, 18.12_

  - [ ]* 13.2 Write unit tests for Dashboard page
    - Renders nav with user name and Sign Out button
    - Success message disappears after 3 seconds
    - Empty state shown when no records
    - Delete button calls `deleteRecord` immediately
    - _Requirements: 18.1, 18.7, 18.11, 18.12_

- [x] 14. Add global CSS dark theme
  - Create `frontend/src/global.css` implementing a clean dark theme
  - Import `global.css` in `frontend/src/App.jsx`
  - _Requirements: 19.1, 19.2_

- [x] 15. Checkpoint — Ensure all frontend tests pass
  - Run the frontend test suite; ensure all tests pass. Ask the user if questions arise.

- [x] 16. Create multi-stage Dockerfile
  - Define a builder stage using `node:20-alpine`: install frontend dependencies and compile the React app (`npm run build`)
  - Define a production stage using `node:20-alpine`: install backend dependencies, copy compiled React build from builder stage, expose port 4000, set `CMD ["node", "server.js"]`
  - Add a `HEALTHCHECK` instruction that calls `curl /health`
  - _Requirements: 20.1, 20.2, 20.3_

- [x] 17. Write Terraform infrastructure configuration
  - [x] 17.1 Create `infrastructure/main.tf` with provider and variable declarations
    - Provider: `aws`, region from `var.aws_region` (default `ap-south-1`)
    - Input variables: `domain`, `acm_certificate_arn`, `db_password`, `jwt_secret`, `aws_region`
    - _Requirements: 21.1, 21.10_

  - [x] 17.2 Implement VPC, subnets, and security groups
    - VPC with 2 public subnets and 2 private subnets
    - Security groups for ALB, ECS tasks, and RDS
    - _Requirements: 21.2, 21.3_

  - [x] 17.3 Implement RDS, ECR, and SSM resources
    - RDS PostgreSQL 15 `t3.micro` in private subnet
    - ECR repository for Docker images
    - SSM SecureString parameters for `JWT_SECRET` and `DB_PASSWORD`
    - _Requirements: 21.4, 21.5, 21.8_

  - [x] 17.4 Implement ECS Fargate cluster, ALB, and auto-scaling
    - ECS Fargate cluster with 2 task instances
    - ALB with HTTP → HTTPS redirect
    - ECS auto-scaling policy triggered at CPU > 70%
    - _Requirements: 21.6, 21.7, 21.9_

- [x] 18. Create GitHub Actions CI/CD pipeline
  - Create `.github/workflows/deploy.yml`
  - Trigger on push to `main`
  - Steps: checkout → configure AWS credentials → ECR login → Docker build & push → update ECS task definition → deploy to ECS service
  - _Requirements: 22.1, 22.2, 22.3, 22.4_

- [x] 19. Final checkpoint — Ensure all tests pass and project builds
  - Run the full backend and frontend test suites; verify `terraform validate` passes; lint the Dockerfile with `hadolint`; ensure all tests pass. Ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Property-based tests use [fast-check](https://github.com/dubzzz/fast-check) with a minimum of 100 iterations each
- Backend property tests should use `pg-mem` or a dedicated test database; mock bcrypt in high-iteration tests where hashing is not the subject under test
- Frontend tests use React Testing Library + Vitest
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
