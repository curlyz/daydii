/**
 * Platform-neutral environment validation with Zod
 *
 * This ensures type-safe environment variables that work across any deployment platform:
 * - Railway, Fly.io, Google Cloud Run, AWS Lambda, self-hosted Docker
 * - No vendor-specific configuration or APIs
 * - Standard protocols only (HTTP, SQL)
 */

import { z } from 'zod';

// Environment schema with platform-neutral validation
const envSchema = z.object({
  // Runtime configuration
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.string().transform(Number).default('8080'),
  HOST: z.string().default('0.0.0.0'),

  // Database - Any PostgreSQL provider (Neon, Railway, Supabase, RDS, self-hosted)
  DATABASE_URL: z.string().url().describe('PostgreSQL connection string'),

  // Authentication - Platform-neutral JWT
  JWT_SECRET: z.string().min(32).describe('JWT signing secret (min 32 chars)'),
  JWT_ISSUER: z
    .string()
    .default('daydii-backend')
    .describe('JWT issuer identifier'),
  JWT_EXPIRES_IN: z.string().default('7d').describe('JWT expiration time'),

  // File storage - Any S3-compatible provider (AWS S3, Backblaze B2, MinIO, etc.)
  S3_ENDPOINT: z
    .string()
    .url()
    .optional()
    .describe('S3-compatible storage endpoint'),
  S3_BUCKET: z.string().optional().describe('Storage bucket name'),
  S3_ACCESS_KEY: z.string().optional().describe('Storage access key'),
  S3_SECRET_KEY: z.string().optional().describe('Storage secret key'),
  S3_REGION: z.string().default('us-east-1').describe('Storage region'),

  // External integrations - OPTIONAL
  CLERK_SECRET_KEY: z
    .string()
    .optional()
    .describe('Clerk authentication secret'),
  CLERK_PUBLISHABLE_KEY: z
    .string()
    .optional()
    .describe('Clerk publishable key'),

  // Analytics - OPTIONAL
  POSTHOG_API_KEY: z.string().optional().describe('PostHog analytics key'),
  POSTHOG_HOST: z.string().url().optional().describe('PostHog instance URL'),

  // Real-time features - OPTIONAL (fallback to WebSocket if not provided)
  PUSHER_APP_ID: z
    .string()
    .optional()
    .describe('Pusher app ID for real-time features'),
  PUSHER_KEY: z.string().optional().describe('Pusher public key'),
  PUSHER_SECRET: z.string().optional().describe('Pusher secret'),
  PUSHER_CLUSTER: z.string().default('us2').describe('Pusher cluster'),

  // Security and rate limiting
  RATE_LIMIT_REQUESTS: z
    .string()
    .transform(Number)
    .default('100')
    .describe('Requests per window'),
  RATE_LIMIT_WINDOW: z
    .string()
    .transform(Number)
    .default('900000')
    .describe('Rate limit window (ms)'),

  // CORS configuration
  CORS_ORIGINS: z
    .string()
    .default('*')
    .describe('Comma-separated CORS origins'),

  // Logging and monitoring
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  SENTRY_DSN: z.string().url().optional().describe('Sentry error tracking DSN'),

  // Performance tuning
  DB_POOL_MIN: z
    .string()
    .transform(Number)
    .default('2')
    .describe('Minimum DB connections'),
  DB_POOL_MAX: z
    .string()
    .transform(Number)
    .default('10')
    .describe('Maximum DB connections'),
  REQUEST_TIMEOUT: z
    .string()
    .transform(Number)
    .default('30000')
    .describe('Request timeout (ms)'),
});

// Parse and validate environment variables
export const env = envSchema.parse(process.env);

// Export type for use in other modules
export type Env = z.infer<typeof envSchema>;

// Runtime environment checks
export const isDevelopment = env.NODE_ENV === 'development';
export const isProduction = env.NODE_ENV === 'production';
export const isTesting = env.NODE_ENV === 'test';

// Feature flags based on available configuration
export const features = {
  s3Storage: Boolean(
    env.S3_ENDPOINT && env.S3_BUCKET && env.S3_ACCESS_KEY && env.S3_SECRET_KEY,
  ),
  clerk: Boolean(env.CLERK_SECRET_KEY),
  posthog: Boolean(env.POSTHOG_API_KEY),
  pusher: Boolean(env.PUSHER_APP_ID && env.PUSHER_KEY && env.PUSHER_SECRET),
  sentry: Boolean(env.SENTRY_DSN),
} as const;

// Validation summary for startup logs
export function getEnvironmentSummary(): Record<string, unknown> {
  return {
    nodeEnv: env.NODE_ENV,
    port: env.PORT,
    host: env.HOST,
    database: env.DATABASE_URL ? '✓ Connected' : '✗ Missing',
    storage: features.s3Storage ? '✓ S3 Compatible' : '○ Local only',
    auth: {
      jwt: '✓ Enabled',
      clerk: features.clerk ? '✓ Enabled' : '○ Disabled',
    },
    analytics: features.posthog ? '✓ PostHog' : '○ Disabled',
    realtime: features.pusher ? '✓ Pusher' : '○ WebSocket fallback',
    monitoring: features.sentry ? '✓ Sentry' : '○ Console only',
    rateLimit: `${env.RATE_LIMIT_REQUESTS} req/${env.RATE_LIMIT_WINDOW}ms`,
    cors: env.CORS_ORIGINS === '*' ? '⚠ Allow all origins' : '✓ Restricted',
  };
}

// Environment-specific configuration helpers
export function getDatabaseConfig() {
  return {
    connectionString: env.DATABASE_URL,
    pool: {
      min: env.DB_POOL_MIN,
      max: env.DB_POOL_MAX,
    },
    ssl: isProduction ? { rejectUnauthorized: false } : false,
  };
}

export function getCorsOrigins(): string[] {
  if (env.CORS_ORIGINS === '*') return ['*'];
  return env.CORS_ORIGINS.split(',').map(origin => origin.trim());
}

// Runtime validation helpers
export function validateRequiredFeatures(
  requiredFeatures: (keyof typeof features)[],
): void {
  const missing = requiredFeatures.filter(
    feature => !(features as Record<string, boolean>)[feature],
  );

  if (missing.length > 0) {
    throw new Error(`Missing required features: ${missing.join(', ')}`);
  }
}

// Development environment helpers
export function getDevDefaults() {
  if (!isDevelopment) return {};

  return {
    DATABASE_URL:
      env.DATABASE_URL ||
      'postgresql://postgres:password@localhost:5432/daydii',
    JWT_SECRET:
      env.JWT_SECRET || 'dev-secret-change-in-production-min-32-chars',
    CORS_ORIGINS:
      env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:8081',
  };
}

// Export default configuration object
export default {
  env,
  features,
  isDevelopment,
  isProduction,
  isTesting,
  getEnvironmentSummary,
  getDatabaseConfig,
  getCorsOrigins,
  validateRequiredFeatures,
  getDevDefaults,
} as const;
