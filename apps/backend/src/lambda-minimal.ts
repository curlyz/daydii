import { Hono } from 'hono';
import { handle } from 'hono/aws-lambda';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

const app = new Hono();

// Middleware
app.use(logger());
app.use(
  cors({
    origin: ['http://localhost:3000', 'http://localhost:8081'],
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Health check
app.get('/health', c => {
  return c.json({
    status: 'healthy',
    environment: process.env.NODE_ENV || 'development',
    region: process.env.AWS_REGION || process.env.REGION,
    stage: process.env.STAGE,
    timestamp: new Date().toISOString(),
  });
});

// API info
app.get('/', c => {
  return c.json({
    name: 'Daydii Backend API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    region: process.env.AWS_REGION || process.env.REGION,
    stage: process.env.STAGE,
    message: 'Backend deployed successfully with SST to AWS Lambda!',
  });
});

// tRPC router placeholder
app.get('/trpc/health', c => {
  return c.json({
    message: 'tRPC endpoint ready',
    timestamp: new Date().toISOString(),
  });
});

export const handler = handle(app);
export default app;
