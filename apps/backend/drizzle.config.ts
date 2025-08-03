/**
 * Drizzle configuration for PostgreSQL schema management
 * Platform-neutral configuration that works with any PostgreSQL provider
 */

import { defineConfig } from 'drizzle-kit';
import { env } from './src/env.js';

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql' as 'postgresql',
  dbCredentials: {
    url: env.DATABASE_URL,
  },
  verbose: true,
  strict: true,
} as any);
