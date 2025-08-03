# Platform-neutral Dockerfile for Daydii Backend
# Supports multi-stage builds for development and production

# ============================================================================
# BASE STAGE - Common dependencies
# ============================================================================
FROM node:20-alpine AS base

# Install system dependencies
RUN apk add --no-cache \
    dumb-init \
    ca-certificates \
    tzdata

# Set working directory
WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S daydii -u 1001

# Copy package files
COPY package*.json ./

# ============================================================================
# DEPENDENCIES STAGE - Install all dependencies
# ============================================================================
FROM base AS deps

# Install all dependencies (including dev dependencies)
RUN npm ci --include=dev

# ============================================================================
# BUILD STAGE - Compile TypeScript
# ============================================================================
FROM base AS build

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Generate Drizzle types and build
RUN npm run db:generate && \
    npm run build

# ============================================================================
# PRODUCTION DEPENDENCIES STAGE - Only production dependencies
# ============================================================================
FROM base AS prod-deps

# Install only production dependencies
RUN npm ci --omit=dev && \
    npm cache clean --force

# ============================================================================
# DEVELOPMENT STAGE - For local development with hot reload
# ============================================================================
FROM base AS development

# Copy all dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Change ownership to nodejs user
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 8080

# Set development environment
ENV NODE_ENV=development
ENV PORT=8080
ENV HOST=0.0.0.0

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "fetch('http://localhost:8080/health').then(r => r.json()).then(d => d.status === 'healthy' ? process.exit(0) : process.exit(1))" || exit 1

# Start development server with hot reload
CMD ["dumb-init", "npm", "run", "dev"]

# ============================================================================
# PRODUCTION STAGE - Optimized for production deployment
# ============================================================================
FROM base AS production

# Copy production dependencies
COPY --from=prod-deps /app/node_modules ./node_modules

# Copy built application
COPY --from=build /app/dist ./dist

# Copy package.json for metadata
COPY package.json ./

# Change ownership to nodejs user
RUN chown -R nodejs:nodejs /app
USER nodejs

# Expose port
EXPOSE 8080

# Set production environment
ENV NODE_ENV=production
ENV PORT=8080
ENV HOST=0.0.0.0

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "fetch('http://localhost:8080/health').then(r => r.json()).then(d => d.status === 'healthy' ? process.exit(0) : process.exit(1))" || exit 1

# Start production server
CMD ["dumb-init", "node", "dist/index.js"]

# ============================================================================
# DEFAULT TARGET
# ============================================================================
# Default to production stage
FROM production