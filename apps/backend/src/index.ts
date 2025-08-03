/**
 * Platform-neutral Hono serverless backend for Daydii
 *
 * This backend runs anywhere:
 * - Railway, Fly.io, Google Cloud Run, AWS Lambda
 * - Docker containers, self-hosted VPS
 * - No vendor lock-in, standard protocols only
 */

import { Hono } from 'hono';
import type { AppVariables } from './types/index.js';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import { compress } from 'hono/compress';
// Timeout middleware available if needed
// import { timeout } from 'hono/timeout';
import { prettyJSON } from 'hono/pretty-json';
import { HTTPException } from 'hono/http-exception';

// Platform-neutral imports
import { getCorsOrigins, getEnvironmentSummary, isDevelopment } from './env.js';
import { prisma } from './lib/prisma.js';
import { defaultLogger } from './utils/logger.js';

// Database health check function
async function checkDatabaseHealth() {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latency = Date.now() - start;

    return {
      status: 'healthy',
      latency: `${latency}ms`,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      error:
        error instanceof Error ? error.message : 'Database connection failed',
    };
  }
}

// Middleware
import { authMiddleware, optionalAuthMiddleware } from './middleware/auth.js';

// Tightly coupled routes - direct business logic integration
import tightlyCoupledRoutes from './routes/TightlyCoupled.routes.js';

// Enterprise-grade feature modules with /rise prefix
import userManagementRoutes from './routes/UserManagement.routes.js';
import habitTrackingRoutes from './routes/HabitTracking.routes.js';
import sleepIntelligenceRoutes from './routes/SleepIntelligence.routes.js';
import sportsCommunityRoutes from './routes/SportsCommunitty.routes.js';
import documentationRoutes from './routes/Documentation.routes.js';

// tRPC integration
import { setupTRPCRoute, setupTRPCWebSocket } from './trpc/hono.js';
import { routerMetadata } from './trpc/router.js';

// Initialize Hono app
const app = new Hono<{ Variables: AppVariables }>();

// Constants
const PLACEHOLDER_MESSAGES = {
  SLEEP_PROFILE: "This will return the user's sleep profile",
  USER_HABITS: "This will return the user's habits",
  NEARBY_CLUBS: 'This will return nearby sports clubs',
} as const;

const API_ROUTES = {
  RISE_API: '/rise/api',
  RISE_API_V1: '/rise/api/v1',
  API: '/api',
  API_V1: '/api/v1',
} as const;

// ============================================================================
// GLOBAL MIDDLEWARE
// ============================================================================

// Request logging
app.use('*', logger());

// JSON pretty printing in development
if (isDevelopment) {
  app.use('*', prettyJSON());
}

// Compression for all responses
app.use('*', compress());

// Global timeout (30 seconds) - commenting out due to env import issue
// app.use('*', timeout(30000)); // 30 seconds fixed timeout

// CORS configuration
app.use(
  '*',
  cors({
    origin: getCorsOrigins(),
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    maxAge: 86400, // 24 hours
  }),
);

// Security headers
app.use('*', async (c, next) => {
  // Basic security headers
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('X-XSS-Protection', '1; mode=block');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Only add HSTS in production with HTTPS
  if (!isDevelopment) {
    c.header(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains',
    );
  }

  await next();
});

// Request ID for tracing
app.use('*', async (c, next) => {
  const requestId = crypto.randomUUID();
  c.header('X-Request-ID', requestId);
  c.set('requestId', requestId);
  await next();
});

// Error handling middleware
app.onError((err, c) => {
  defaultLogger.error('Request error:', {
    error: err.message,
    stack: isDevelopment ? err.stack : undefined,
    path: c.req.path,
    method: c.req.method,
    requestId: c.get('requestId'),
  });

  if (err instanceof HTTPException) {
    return err.getResponse();
  }

  return c.json(
    {
      error: 'Internal Server Error',
      message: isDevelopment ? err.message : 'Something went wrong',
      requestId: c.get('requestId'),
    },
    500,
  );
});

// 404 handler
app.notFound(c => {
  return c.json(
    {
      error: 'Not Found',
      message: `Route ${c.req.method} ${c.req.path} not found`,
      requestId: c.get('requestId'),
    },
    404,
  );
});

// ============================================================================
// ROOT ROUTES
// ============================================================================

// Health check endpoint
app.get('/health', async c => {
  try {
    // Check database health
    const dbHealth = await checkDatabaseHealth();

    // Check environment
    const envSummary = getEnvironmentSummary();

    const health = {
      status: dbHealth.status === 'healthy' ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      environment: process.env.NODE_ENV ?? 'development',
      uptime: process.uptime(),
      database: {
        status: dbHealth.status,
        latency: dbHealth.latency,
        error: dbHealth.error,
      },
      features: envSummary,
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      },
    };

    const statusCode = health.status === 'healthy' ? 200 : 503;
    return c.json(health, statusCode);
  } catch (error) {
    defaultLogger.error('Health check failed:', error);
    return c.json(
      {
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Health check failed',
      },
      503,
    );
  }
});

// Detailed health endpoint (authenticated)
app.get('/health/detailed', authMiddleware, async c => {
  try {
    const dbHealth = await checkDatabaseHealth();

    return c.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: dbHealth,
      environment: getEnvironmentSummary(),
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        pid: process.pid,
      },
    });
  } catch (error) {
    return c.json(
      {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      500,
    );
  }
});

// API information endpoint
app.get('/', c => {
  return c.json({
    name: 'Daydii Backend API',
    version: '1.0.0',
    description: 'Platform-neutral serverless backend for Daydii wellness app',
    environment: process.env.NODE_ENV ?? 'development',
    features: getEnvironmentSummary(),
    documentation: {
      health: '/health',
      trpc: '/trpc',
      'trpc-playground': isDevelopment ? '/trpc-playground' : undefined,
      'rise-api': API_ROUTES.RISE_API,
      'api-legacy': '/api',
      modules: {
        'user-management': '/rise/api/users',
        'habit-tracking': '/rise/api/habits',
        'sleep-intelligence': '/rise/api/sleep',
        'sports-community': '/rise/api/sports',
      },
    },
    tRPC: {
      version: routerMetadata.version,
      totalProcedures: routerMetadata.totalProcedures,
      routes: routerMetadata.routes,
      features: routerMetadata.features,
      endpoint: '/trpc',
    },
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// tRPC ROUTES - TYPE-SAFE API
// ============================================================================

// tRPC endpoint with full middleware stack
setupTRPCRoute(app, '/trpc');

// WebSocket support for tRPC subscriptions
setupTRPCWebSocket(app, '/trpc/ws');

// Development-only tRPC playground
if (isDevelopment) {
  app.get('/trpc-playground', c => {
    return c.html(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>tRPC Playground - Daydii API</title>
          <style>
            body { font-family: system-ui, sans-serif; margin: 2rem; }
            .container { max-width: 800px; margin: 0 auto; }
            .endpoint { background: #f5f5f5; padding: 1rem; border-radius: 4px; margin: 1rem 0; }
            .method { color: #0066cc; font-weight: bold; }
            .path { font-family: monospace; }
            .description { color: #666; margin-top: 0.5rem; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🚀 tRPC API Playground</h1>
            <p>Welcome to the Daydii tRPC API. Below are the available endpoints:</p>
            
            <div class="endpoint">
              <div class="method">GET/POST</div>
              <div class="path">/trpc</div>
              <div class="description">Main tRPC endpoint for all procedures</div>
            </div>
            
            <h2>Available Procedures</h2>
            <p>User Management: register, login, profile, settings, changePassword, deleteAccount</p>
            <p>For detailed procedure list, check the API documentation.</p>
            
            <h2>Usage</h2>
            <p>Use the tRPC client library to make type-safe API calls:</p>
            <pre>
// Example: Get user profile
const user = await trpc.user.me.query();

// Example: Create a habit
const habit = await trpc.habits.create.mutate({
  name: "Daily Exercise",
  category: "health",
  targetFrequency: "daily",
  targetCount: 1,
  color: "#3b82f6"
});
            </pre>
            
            <h2>Authentication</h2>
            <p>Include your JWT token in the Authorization header:</p>
            <pre>Authorization: Bearer your-jwt-token</pre>
            
            <h2>Documentation</h2>
            <ul>
              <li><a href="https://trpc.io/docs" target="_blank">tRPC Documentation</a></li>
              <li><a href="/health" target="_blank">API Health Check</a></li>
              <li><a href="/" target="_blank">API Overview</a></li>
            </ul>
          </div>
        </body>
      </html>
    `);
  });
}

defaultLogger.info('tRPC routes configured:', {
  endpoint: '/trpc',
  procedures: routerMetadata.totalProcedures,
  playground: isDevelopment ? '/trpc-playground' : 'disabled',
  websocket: '/trpc/ws',
});

// ============================================================================
// API ROUTES (V1)
// ============================================================================

// API base route
const api = new Hono<{ Variables: AppVariables }>();

// API health endpoint
api.get('/health', c => {
  return c.json({
    status: 'healthy',
    version: 'v1',
    timestamp: new Date().toISOString(),
  });
});

// Temporary placeholder routes (to be replaced with actual implementations)
api.get('/users/me', authMiddleware, c => {
  const user = c.get('user');
  if (!user) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }
  return c.json({
    message: 'User endpoint working',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      authProvider: user.authProvider,
    },
  });
});

api.get('/sleep/profile', authMiddleware, c => {
  const user = c.get('user');
  if (!user) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }
  return c.json({
    message: 'Sleep profile endpoint working',
    userId: user.id,
    placeholder: PLACEHOLDER_MESSAGES.SLEEP_PROFILE,
  });
});

api.get('/habits', authMiddleware, c => {
  const user = c.get('user');
  if (!user) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }
  return c.json({
    message: 'Habits endpoint working',
    userId: user.id,
    placeholder: PLACEHOLDER_MESSAGES.USER_HABITS,
  });
});

api.get('/sports/clubs/nearby', optionalAuthMiddleware, c => {
  const user = c.get('user');
  return c.json({
    message: 'Sports clubs endpoint working',
    userId: user?.id ?? 'anonymous',
    placeholder: PLACEHOLDER_MESSAGES.NEARBY_CLUBS,
  });
});

// ============================================================================
// ENTERPRISE-GRADE API ROUTES WITH /RISE PREFIX
// ============================================================================

// User Management Module
app.route(API_ROUTES.RISE_API_V1, userManagementRoutes);
app.route(API_ROUTES.RISE_API, userManagementRoutes);

// Habit Tracking Module
app.route(API_ROUTES.RISE_API_V1, habitTrackingRoutes);
app.route(API_ROUTES.RISE_API, habitTrackingRoutes);

// Sleep Intelligence Module
app.route(API_ROUTES.RISE_API_V1, sleepIntelligenceRoutes);
app.route(API_ROUTES.RISE_API, sleepIntelligenceRoutes);

// Sports Community Module
app.route(API_ROUTES.RISE_API_V1, sportsCommunityRoutes);
app.route(API_ROUTES.RISE_API, sportsCommunityRoutes);

// API Documentation Module
app.route(API_ROUTES.RISE_API_V1, documentationRoutes);
app.route(API_ROUTES.RISE_API, documentationRoutes);

// ============================================================================
// tRPC API ROUTES (Type-safe procedures)
// ============================================================================

// tRPC routes are mounted via setupTRPCRoute() above
// No additional routing needed here

// Tightly coupled legacy routes (original implementation)
app.route('/rise/api/v1/legacy', tightlyCoupledRoutes);
app.route('/rise/api/legacy', tightlyCoupledRoutes);

// ============================================================================
// BACKWARD COMPATIBILITY ROUTES (WITHOUT /RISE PREFIX)
// ============================================================================

// Legacy routes without /rise prefix for backward compatibility
app.route(API_ROUTES.API_V1, userManagementRoutes);
app.route(API_ROUTES.API, userManagementRoutes);
app.route(API_ROUTES.API_V1, habitTrackingRoutes);
app.route(API_ROUTES.API, habitTrackingRoutes);
app.route(API_ROUTES.API_V1, sleepIntelligenceRoutes);
app.route(API_ROUTES.API, sleepIntelligenceRoutes);
app.route(API_ROUTES.API_V1, sportsCommunityRoutes);
app.route(API_ROUTES.API, sportsCommunityRoutes);
app.route(API_ROUTES.API_V1, documentationRoutes);
app.route(API_ROUTES.API, documentationRoutes);

// Original legacy placeholder routes
app.route('/api/v1/legacy', api);
app.route('/api/legacy', api);

// ============================================================================
// WEBSOCKET SUPPORT (for real-time features)
// ============================================================================

// WebSocket upgrade handler (basic implementation)
app.get('/ws', c => {
  // Note: This is a placeholder. Full WebSocket implementation
  // would depend on the deployment platform
  return c.json({
    message: 'WebSocket endpoint',
    info: 'WebSocket support depends on deployment platform',
    alternatives: [
      'Server-Sent Events for real-time updates',
      'Long polling for compatibility',
      'External services like Pusher for managed WebSockets',
    ],
  });
});

// ============================================================================
// STARTUP INITIALIZATION
// ============================================================================

async function initializeServer() {
  try {
    defaultLogger.info('Starting Daydii Backend...');
    defaultLogger.info('Environment Summary:', getEnvironmentSummary());

    // Initialize database connection
    await prisma.$connect();

    defaultLogger.info('Server initialization completed');
  } catch (error) {
    defaultLogger.error('Server initialization failed:', error);
    process.exit(1);
  }
}

// Graceful shutdown
function setupGracefulShutdown() {
  const shutdown = async (signal: string) => {
    defaultLogger.info(`Received ${signal}, shutting down gracefully...`);

    try {
      await prisma.$disconnect();
      defaultLogger.info('Database connections closed');

      defaultLogger.info('Server shutdown completed');
      process.exit(0);
    } catch (error) {
      defaultLogger.error('Error during shutdown:', error);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // Handle uncaught exceptions
  process.on('uncaughtException', error => {
    defaultLogger.error('Uncaught Exception:', error);
    process.exit(1);
  });

  process.on('unhandledRejection', (reason, promise) => {
    defaultLogger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
  });
}

// ============================================================================
// SERVER STARTUP
// ============================================================================

// Initialize server when module is loaded
initializeServer().catch(error => {
  defaultLogger.error('Failed to start server:', error);
  process.exit(1);
});

// Setup graceful shutdown
setupGracefulShutdown();

// Export the Hono app for different deployment platforms
export default app;

// For platforms that need a specific export format
export { app };

// For Node.js server (Railway, Fly.io, self-hosted)
if (import.meta.url === `file://${process.argv[1]}`) {
  const { serve } = await import('@hono/node-server');

  const port = parseInt(process.env.PORT ?? '3000', 10);
  const host = process.env.HOST ?? 'localhost';

  defaultLogger.info(`Server starting on ${host}:${port}`);

  serve(
    {
      fetch: app.fetch,
      port,
      hostname: host,
    },
    info => {
      defaultLogger.info(
        `Server running at http://${info.address}:${info.port}`,
      );
    },
  );
}
