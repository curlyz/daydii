/**
 * Prisma Client Setup for DayDii Backend
 *
 * This module provides a singleton Prisma client instance with proper configuration
 * for production environments. Includes connection pooling, logging, and error handling.
 */

import { PrismaClient } from '@prisma/client';
import { defaultLogger as logger } from '../utils/logger.js';

// Global type augmentation for development
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

/**
 * Create Prisma client with optimized configuration
 */
function createPrismaClient(): PrismaClient {
  const client = new PrismaClient({
    // Logging configuration
    log: [
      { level: 'query', emit: 'event' },
      { level: 'error', emit: 'stdout' },
      { level: 'info', emit: 'stdout' },
      { level: 'warn', emit: 'stdout' },
    ],

    // Error formatting
    errorFormat: 'pretty',

    // Connection configuration
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });

  // Query logging in development
  if (process.env.NODE_ENV === 'development') {
    client.$on('query', e => {
      logger.debug('Prisma Query', {
        query: e.query,
        params: e.params,
        duration: `${e.duration}ms`,
      });
    });
  }

  // Error logging
  client.$on('error' as never, e => {
    logger.error('Prisma Error', { error: e });
  });

  return client;
}

/**
 * Singleton Prisma client instance
 * Uses global variable in development to prevent multiple instances during hot reloads
 */
export const prisma = globalThis.__prisma ?? createPrismaClient();

// Store client globally in development
if (process.env.NODE_ENV === 'development') {
  globalThis.__prisma = prisma;
}

/**
 * Gracefully disconnect Prisma client
 * Call this during application shutdown
 */
export async function disconnectPrisma(): Promise<void> {
  try {
    await prisma.$disconnect();
    logger.info('Prisma client disconnected successfully');
  } catch (error) {
    logger.error('Error disconnecting Prisma client', { error });
  }
}

/**
 * Execute a function within a Prisma transaction
 * Provides proper error handling and rollback
 */
export async function withTransaction<T>(
  fn: (prisma: PrismaClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async tx => {
    try {
      return await fn(tx as PrismaClient);
    } catch (error) {
      logger.error('Transaction failed, rolling back', { error });
      throw error;
    }
  });
}

/**
 * Health check for database connection
 */
export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latency?: number;
  error?: string;
}> {
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1 as health_check`;
    const latency = Date.now() - start;

    return {
      connected: true,
      latency,
    };
  } catch (error) {
    logger.error('Database health check failed', { error });
    return {
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Type-safe database transaction context
 * Use this type when passing transaction context to services
 */
export type TransactionContext = Parameters<
  Parameters<typeof prisma.$transaction>[0]
>[0];

/**
 * Database connection utilities
 */
export const db = {
  prisma,
  transaction: withTransaction,
  healthCheck: checkDatabaseHealth,
  disconnect: disconnectPrisma,
} as const;

export default prisma;
