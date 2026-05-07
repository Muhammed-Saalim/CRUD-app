# Design Document

## Overview

My CRUD App is a full-stack web application that enables authenticated users to manage personal records. The system is composed of a React 18 single-page application (SPA), a Node.js/Express REST API, and a PostgreSQL 15 database. The entire stack is containerized via Docker and deployed to AWS ECS Fargate, with infrastructure managed by Terraform and automated deployments driven by GitHub Actions.

The application supports email/password authentication using JWT-based stateless sessions. Once authenticated, users can create, read, update, and delete personal records with fields for title, description, category, and priority.

### Key Design Decisions

- **Monorepo layout**: `frontend/`, `backend/`, and `infrastructure/` directories keep concerns cleanly separated while sharing a single repository and CI/CD pipeline.
- **Stateless JWT auth**: No server-side session store is needed; the JWT carries the user identity and is verified on every protected request.
- **Single Docker image**: A multi-stage build produces one image that serves both the Express API and the compiled React static files in production, simplifying deployment.
- **Terraform-managed infrastructure**: All AWS resources (VPC, RDS, ECS, ALB, ECR, SSM) are declared as code, enabling reproducible environment provisioning.

---

## Architecture

```mermaid
graph TD
    Browser["Browser (React SPA)"]
    ALB["AWS ALB (HTTPS)"]
    ECS["ECS Fargate Tasks (Node/Express)"]
    RDS["RDS PostgreSQL 15"]
    SSM["SSM Parameter Store"]
    ECR["ECR (Docker Images)"]
    GH["GitHub Actions CI/CD"]

    Browser -->|HTTPS| ALB
    ALB -->|HTTP| ECS
    ECS -->|SQL| RDS
    ECS -->|Read secrets| SSM
    GH -->|Push image| ECR
    GH -->|Deploy task| ECS
    ECR -->|Pull image| ECS
```

### Request Flow

```mermaid
sequenceDiagram
    participant C as Browser
    participant A as Express API
    participant DB as PostgreSQL

    C->>A: POST /api/auth/login {email, password}
    A->>DB: SELECT user WHERE email=?
    DB-->>A: user row
    A-->>C: { token, user } 200

    C->>A: GET /api/records (Bearer token)
    A->>A: Verify JWT → attach req.user
    A->>DB: SELECT records WHERE user_id=?
    DB-->>A: records[]
    A-->>C: records[] 200
```

---

## Components and Interfaces

### Backend Components

#### `server.js` — Entry Point
- Loads `.env` via `dotenv`
- Applies middleware: `helmet`, `cors` (restricted to `FRONTEND_URL`), `morgan`, `express.json()`
- Mounts rate limiters on `/api/auth` (20 req/15 min) and `/api/records` (200 req/15 min)
- Mounts routers: `/api/auth`, `/api/records`
- Exposes `GET /health`
- Serves React static build in production
- Listens on `process.env.PORT`

#### `routes/auth.js` — Auth Router
Endpoints:
- `POST /api/auth/signup` → `authController.signup`
- `POST /api/auth/login` → `authController.login`
- `GET /api/auth/me` → `authMiddleware` → `authController.me`

#### `routes/records.js` — Records Router
All routes protected by `authMiddleware`:
- `GET /api/records` → `recordsController.list`
- `POST /api/records` → `recordsController.create`
- `PUT /api/records/:id` → `recordsController.update`
- `DELETE /api/records/:id` → `recordsController.delete`

#### `middleware/auth.js` — JWT Middleware
- Extracts `Bearer <token>` from `Authorization` header
- Verifies token with `jsonwebtoken`
- Attaches decoded payload to `req.user`
- Returns HTTP 401 on missing/invalid/expired token

#### `controllers/authController.js`
- `signup(req, res)`: validates input, hashes password (bcrypt, 12 rounds), inserts user, returns JWT + user
- `login(req, res)`: validates credentials, compares hash, returns JWT + user
- `me(req, res)`: returns `req.user` profile

#### `controllers/recordsController.js`
- `list(req, res)`: fetches all records for `req.user.id` ordered by `created_at DESC`
- `create(req, res)`: validates `title`, inserts record, returns created record
- `update(req, res)`: updates record fields if owned by user, returns updated record or 404
- `delete(req, res)`: deletes record if owned by user, returns `{ success: true }` or 404

#### `db/pool.js` — Database Connection
- Creates a `pg.Pool` from environment variables (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_SSL`)

### Frontend Components

#### `src/context/AuthContext.jsx`
- Provides `AuthContext` with `user`, `loading`, `login`, `signup`, `logout`
- On mount: calls `GET /api/auth/me` using token from `localStorage` to restore session
- Stores/removes JWT in `localStorage`

#### `src/hooks/useAuth.js`
- Consumes `AuthContext`; throws if used outside `AuthProvider`

#### `src/hooks/useRecords.js`
- Exposes `records`, `loading`, `error`, `fetchRecords`, `createRecord`, `updateRecord`, `deleteRecord`
- Auto-calls `fetchRecords` on mount

#### `src/api/axios.js`
- Configured Axios instance with `baseURL`
- Request interceptor: attaches `Authorization: Bearer <token>` from `localStorage`

#### `src/App.jsx`
- Wraps app in `AuthProvider`
- Defines routes: `/login`, `/signup`, `/dashboard`
- `ProtectedRoute` component: redirects unauthenticated users to `/login`
- `PublicRoute` component: redirects authenticated users to `/dashboard`
- Catch-all redirects to `/login`

#### `src/pages/LoginPage.jsx`
- Two-column layout (app branding left, form right)
- Email + password fields with client-side validation
- Calls `login` from `useAuth`; navigates to `/dashboard` on success
- Displays error messages; link to `/signup`

#### `src/pages/SignupPage.jsx`
- Same two-column layout as Login
- Fields: first name, last name (side by side), email, password, confirm password
- Client-side: password match validation, minimum 8 characters
- Calls `signup` from `useAuth`; navigates to `/dashboard` on success

#### `src/pages/DashboardPage.jsx`
- Top nav: app name, user first name, Sign Out button
- Record form: Title (required), Description, Category (dropdown), Priority (dropdown)
- Create mode: "Add New Record" button
- Edit mode: "Update Record" + "Cancel" buttons; form pre-populated
- Success/error flash messages (success auto-dismisses after 3 s)
- Records table: Title, Category, Priority, Created Date, Actions (Edit/Delete)
- Loading spinner while fetching; empty state message when no records

### Infrastructure Components

#### `infrastructure/main.tf`
- VPC with 2 public + 2 private subnets
- Security groups: ALB, ECS tasks, RDS
- RDS PostgreSQL 15 (`t3.micro`) in private subnet
- ECR repository
- ECS Fargate cluster (2 task instances)
- ALB with HTTP→HTTPS redirect
- SSM SecureString parameters: `JWT_SECRET`, `DB_PASSWORD`
- ECS auto-scaling on CPU > 70%

#### `.github/workflows/deploy.yml`
- Trigger: push to `main`
- Steps: checkout → configure AWS credentials → ECR login → Docker build & push → update ECS task definition → deploy

---

## Data Models

### Database Schema

```sql
-- Users table
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name    VARCHAR(100),
    last_name     VARCHAR(100),
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255),
    provider      VARCHAR(50) DEFAULT 'email',
    created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- Records table
CREATE TABLE records (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       VARCHAR(500) NOT NULL,
    description TEXT,
    category    VARCHAR(100),
    priority    VARCHAR(50),
    created_at  TIMESTAMPTZ DEFAULT NOW(),
    updated_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_records_user_id ON records(user_id);

-- Auto-update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER records_updated_at
    BEFORE UPDATE ON records
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### API Payload Shapes

**Auth — Signup/Login Request**
```json
{
  "email": "user@example.com",
  "password": "securepassword",
  "firstName": "Jane",
  "lastName": "Doe"
}
```

**Auth — Response**
```json
{
  "token": "<jwt>",
  "user": {
    "id": "<uuid>",
    "email": "user@example.com",
    "firstName": "Jane",
    "lastName": "Doe",
    "provider": "email"
  }
}
```

**Record — Create/Update Request**
```json
{
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "category": "Personal",
  "priority": "Low"
}
```

**Record — Response**
```json
{
  "id": "<uuid>",
  "userId": "<uuid>",
  "title": "Buy groceries",
  "description": "Milk, eggs, bread",
  "category": "Personal",
  "priority": "Low",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

### Frontend State Shapes

**Auth Context State**
```typescript
interface AuthState {
  user: User | null;
  loading: boolean;
}

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  provider: 'email';
}
```

**Records Hook State**
```typescript
interface RecordsState {
  records: Record[];
  loading: boolean;
  error: string | null;
}

interface Record {
  id: string;
  userId: string;
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  createdAt: string;
  updatedAt: string;
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The backend business logic (auth, JWT validation, input validation, record ownership) is well-suited to property-based testing because the behavior must hold across a wide range of inputs (any valid email, any password, any record title, any JWT payload). Infrastructure, UI rendering, and CI/CD configuration are excluded from PBT and covered by smoke/integration/example-based tests instead.

### Property 1: Signup with valid credentials produces a well-formed response

*For any* valid email address and password of at least 8 characters, calling `POST /api/auth/signup` SHALL return HTTP 201 with a response containing a `token` string and a `user` object where `user.provider` equals `'email'` and the stored `password_hash` is not equal to the plaintext password.

**Validates: Requirements 4.1**

### Property 2: Signup rejects invalid inputs

*For any* request to `POST /api/auth/signup` where the email is malformed (missing `@`, missing domain, etc.) or the password is fewer than 8 characters, the system SHALL return HTTP 400 with a descriptive validation error message.

**Validates: Requirements 4.3**

### Property 3: Login with correct credentials returns a token

*For any* registered user with a known password, calling `POST /api/auth/login` with that user's email and correct password SHALL return HTTP 200 with a response containing a `token` string and a `user` object whose `id` and `email` match the registered user.

**Validates: Requirements 5.1**

### Property 4: Login with incorrect credentials is rejected

*For any* email that does not exist in the database, or *for any* registered user with a password that does not match the stored hash, calling `POST /api/auth/login` SHALL return HTTP 401 with the message `"Invalid credentials"`.

**Validates: Requirements 5.2**

### Property 5: Valid JWT grants access to protected routes

*For any* registered user, a JWT signed with the application secret and containing that user's `id` SHALL cause the JWT middleware to attach the decoded user payload to `req.user` and allow the request to proceed, and `GET /api/auth/me` SHALL return that user's profile with HTTP 200.

**Validates: Requirements 7.1, 8.1**

### Property 6: Invalid or missing tokens are rejected on all protected routes

*For any* request to a protected route that either omits the `Authorization` header, provides a token signed with a wrong secret, or provides an expired token, the system SHALL return HTTP 401 with a descriptive error message.

**Validates: Requirements 7.2, 8.2**

### Property 7: Record creation associates the record with the authenticated user

*For any* authenticated user and *for any* non-empty title string, calling `POST /api/records` SHALL return HTTP 201 with a record object whose `userId` equals the authenticated user's `id` and whose `title` matches the submitted title.

**Validates: Requirements 9.1**

### Property 8: Record listing returns only the authenticated user's records in descending order

*For any* authenticated user who has created N records, calling `GET /api/records` SHALL return exactly those N records (no records belonging to other users), each with `userId` equal to the authenticated user's `id`, ordered by `created_at` descending.

**Validates: Requirements 10.1**

### Property 9: Record update reflects the submitted fields

*For any* authenticated user and *for any* record owned by that user, calling `PUT /api/records/:id` with a payload containing updated `title`, `description`, `category`, and/or `priority` SHALL return HTTP 200 with a record object whose fields match the submitted values.

**Validates: Requirements 11.1**

### Property 10: Record deletion removes the record

*For any* authenticated user and *for any* record owned by that user, calling `DELETE /api/records/:id` SHALL return HTTP 200 with `{ "success": true }`, and a subsequent `GET /api/records` SHALL not include that record.

**Validates: Requirements 12.1**

---

## Error Handling

### Backend Error Handling

| Scenario | HTTP Status | Response Body |
|---|---|---|
| Invalid email format or short password on signup | 400 | `{ "error": "<validation message>" }` |
| Duplicate email on signup | 409 | `{ "error": "Email already registered" }` |
| Invalid credentials on login | 401 | `{ "error": "Invalid credentials" }` |
| Missing or invalid JWT on protected route | 401 | `{ "error": "Unauthorized" }` |
| Empty/missing title on record create | 400 | `{ "error": "Title is required" }` |
| Record not found or not owned by user | 404 | `{ "error": "Record not found" }` |
| Unhandled server error | 500 | `{ "error": "Internal server error" }` |

**Error handling principles:**
- All controllers are wrapped in try/catch; unhandled errors are forwarded to a global Express error handler.
- Validation errors are returned immediately before any database interaction.
- Database errors (connection failures, constraint violations) are caught and mapped to appropriate HTTP responses.
- JWT errors (`JsonWebTokenError`, `TokenExpiredError`) are caught in the auth middleware and return 401.

### Frontend Error Handling

- API errors are caught in `useAuth` and `useRecords` hooks and stored in state.
- Login/signup pages display error messages from the auth hook.
- Dashboard displays red error flash messages for failed create/update/delete operations.
- Network errors (no response from server) are caught and displayed as generic error messages.
- The Axios instance does not have a global error interceptor; each hook handles errors locally for granular UX control.

### Infrastructure Error Handling

- ECS tasks that fail health checks are automatically replaced by ECS.
- The `GET /health` endpoint is used by both the ALB target group health check and the Docker `HEALTHCHECK` instruction.
- RDS is in a private subnet; connection failures surface as 500 errors with no sensitive details exposed to clients.
- SSM parameter fetch failures during ECS task startup cause the task to fail and ECS to retry.

---

## Testing Strategy

### Overview

The testing strategy uses a dual approach: **property-based tests** for universal backend logic correctness, and **example-based unit/integration tests** for specific scenarios, UI behavior, and infrastructure configuration.

### Backend — Property-Based Tests

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript PBT library)

Each property test runs a minimum of **100 iterations** to exercise the input space.

Each test is tagged with a comment in the format:
```
// Feature: web-application, Property <N>: <property_text>
```

| Property | Test Description | Arbitraries Used |
|---|---|---|
| Property 1 | Signup valid inputs → 201 + well-formed response | `fc.emailAddress()`, `fc.string({ minLength: 8 })` |
| Property 2 | Signup invalid inputs → 400 | `fc.string()` (filtered to invalid emails), `fc.string({ maxLength: 7 })` |
| Property 3 | Login correct credentials → 200 + token | `fc.emailAddress()`, `fc.string({ minLength: 8 })` |
| Property 4 | Login incorrect credentials → 401 | `fc.emailAddress()` (non-existent), `fc.string()` (wrong password) |
| Property 5 | Valid JWT → req.user attached + /me returns profile | `fc.record({ id: fc.uuid(), email: fc.emailAddress() })` |
| Property 6 | Invalid/missing token → 401 on protected routes | `fc.string()` (random invalid tokens) |
| Property 7 | Record create → 201 + correct userId + title | `fc.string({ minLength: 1 })` (non-empty titles) |
| Property 8 | Record list → only user's records, ordered DESC | `fc.array(fc.record(...))` (random record sets) |
| Property 9 | Record update → 200 + fields match payload | `fc.record({ title, description, category, priority })` |
| Property 10 | Record delete → 200 + record removed | `fc.uuid()` (random record IDs) |

**Test setup**: Use an in-memory PostgreSQL instance (e.g., `pg-mem`) or a test database to avoid external dependencies. Mock bcrypt for performance in high-iteration tests where password hashing is not the subject under test.

### Backend — Example-Based / Integration Tests

- **Duplicate email signup** (Req 4.2): Insert user, attempt signup with same email → 409
- **Empty title on record create** (Req 9.2): POST with `title: ""` → 400; POST with missing title → 400
- **Update non-existent record** (Req 11.2): PUT with random UUID → 404; PUT with another user's record ID → 404
- **Delete non-existent record** (Req 12.2): DELETE with random UUID → 404; DELETE with another user's record ID → 404
- **Updated_at trigger** (Req 2.5): Create record, update it, verify `updated_at > created_at`
- **Health endpoint** (Req 3.7): GET /health → `{ status: "ok", time: <ISO string> }`
- **Rate limiting** (Req 3.5, 3.6): Verify rate limit headers are present on auth and records routes

### Frontend — Example-Based Tests

**Library**: [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) + [Vitest](https://vitest.dev/) or Jest

- `useAuth` hook: exposes correct interface, calls /me on mount, stores token in localStorage
- `useRecords` hook: exposes correct interface, calls fetchRecords on mount
- Axios instance: Authorization header interceptor is configured
- Routing: unauthenticated user redirected from /dashboard to /login; authenticated user redirected from /login to /dashboard; undefined route redirects to /login
- Login page: renders form, link to signup; displays error on failed login
- Signup page: renders form; password mismatch shows error without submitting; displays error on failed signup
- Dashboard: renders nav with user name and sign out; success message disappears after 3 s; empty state shown when no records; delete calls deleteRecord immediately

### Infrastructure — Smoke Tests

- `terraform validate` passes with no errors
- `terraform plan` produces expected resource count
- Dockerfile lints cleanly (e.g., `hadolint`)
- `.dockerignore` contains required entries
- GitHub Actions workflow YAML is valid

### Test Coverage Targets

| Layer | Target |
|---|---|
| Backend business logic (auth, records) | ≥ 80% line coverage |
| Frontend hooks and routing | ≥ 70% line coverage |
| Frontend pages | Key interaction paths covered |
| Infrastructure | terraform validate + plan |
