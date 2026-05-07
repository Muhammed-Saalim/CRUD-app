# ── Stage 1: Builder ──────────────────────────────────────────────────────────
# Installs frontend dependencies and compiles the React application (Req 20.1)
FROM node:20-alpine AS builder

WORKDIR /app/frontend

# Copy frontend package files and install dependencies
COPY frontend/package*.json ./
RUN npm ci

# Copy frontend source and build
COPY frontend/ ./
RUN npm run build

# ── Stage 2: Production ───────────────────────────────────────────────────────
# Installs backend dependencies, copies compiled React build, and runs the
# Express server that serves both the API and the static frontend (Req 20.2)
FROM node:20-alpine AS production

# Install curl for the HEALTHCHECK (Req 20.3)
RUN apk add --no-cache curl

WORKDIR /app/backend

# Copy backend package files and install production dependencies only
COPY backend/package*.json ./
RUN npm ci --omit=dev

# Copy backend source files
COPY backend/ ./

# Copy compiled React build from builder stage into the expected location
# server.js resolves static files at path.join(__dirname, '..', 'frontend', 'dist')
COPY --from=builder /app/frontend/dist /app/frontend/dist

# Expose the application port
EXPOSE 4000

# Health check: verify the /health endpoint responds (Req 20.3)
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD curl -f http://localhost:4000/health || exit 1

# Start the Express server
CMD ["node", "server.js"]
