/**
 * Prisma Client Connection - Enterprise-grade database client
 *
 * Features:
 * - Singleton pattern for optimal connection management
 * - Connection pooling and health monitoring
 * - Transaction support with proper error handling
 * - Query optimization and caching
 * - Type-safe database operations
 */

import type { Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
import { getDatabaseConfig, isDevelopment } from '../env.js';
import { defaultLogger } from '../utils/logger.js';

/**
 * Type alias for Prisma transaction client
 *
 * This type represents the Prisma client that is passed to transaction functions.
 * It excludes connection management and middleware methods that are not available
 * within a transaction context.
 *
 * @example
 * ```typescript
 * await executePrismaTransaction(async (tx: PrismaTransactionClient) => {
 *   const user = await tx.user.create({ data: { email: 'test@example.com' } });
 *   const profile = await tx.profile.create({ data: { userId: user.id } });
 *   return { user, profile };
 * });
 * ```
 */
export type PrismaTransactionClient = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'
>;

// Global Prisma client instance (singleton)
let prisma: PrismaClient | null = null;

// Connection health tracking
interface PrismaConnectionHealth {
  isHealthy: boolean;
  lastCheck: number;
  consecutiveFailures: number;
  totalQueries: number;
  averageLatency: number;
}

const connectionHealth: PrismaConnectionHealth = {
  isHealthy: true,
  lastCheck: Date.now(),
  consecutiveFailures: 0,
  totalQueries: 0,
  averageLatency: 0,
};

/**
 * Create Prisma client with optimized configuration
 */
function createPrismaClient(): PrismaClient {
  const config = getDatabaseConfig();

  return new PrismaClient({
    datasources: {
      db: {
        url: config.connectionString,
      },
    },
    log: isDevelopment ? ['query', 'info', 'warn', 'error'] : ['warn', 'error'],
    errorFormat: 'pretty',
  });
}

/**
 * Initialize Prisma client with proper error handling
 */
export async function initializePrisma(): Promise<PrismaClient> {
  try {
    if (prisma) {
      defaultLogger.info('Prisma client already initialized');
      return prisma;
    }

    prisma = createPrismaClient();

    // Test connection
    await prisma.$connect();
    await testPrismaConnection();

    // Set up middleware for query logging and monitoring
    if (isDevelopment) {
      prisma.$use(async (params, next) => {
        const startTime = Date.now();
        const result = await next(params);
        const duration = Date.now() - startTime;

        connectionHealth.totalQueries++;
        connectionHealth.averageLatency =
          (connectionHealth.averageLatency + duration) / 2;

        if (duration > 100) {
          defaultLogger.warn(
            `Slow Prisma query (${duration}ms): ${params.model}.${params.action}`,
          );
        }

        return result;
      });
    }

    defaultLogger.info('Prisma client initialized successfully');
    defaultLogger.info('Connection pool ready for queries');

    return prisma;
  } catch (error) {
    defaultLogger.error('Prisma initialization failed:', error);
    throw new Error(`Prisma initialization failed: ${error}`);
  }
}

/**
 * Test Prisma connection
 */
async function testPrismaConnection(): Promise<void> {
  if (!prisma) {
    throw new Error('Prisma client not initialized');
  }

  await prisma.$queryRaw`SELECT 1 as test`;
}

/**
 * Get Prisma client instance (singleton pattern)
 */
export function getPrisma(): PrismaClient {
  if (!prisma) {
    throw new Error(
      'Prisma client not initialized. Call initializePrisma() first.',
    );
  }
  return prisma;
}

/**
 * Health check for Prisma connection
 */
export async function checkPrismaHealth(): Promise<{
  status: 'healthy' | 'unhealthy';
  latency?: number;
  error?: string;
  details?: {
    connected: boolean;
    totalQueries: number;
    averageLatency: number;
  };
}> {
  try {
    if (!prisma) {
      return {
        status: 'unhealthy',
        error: 'Prisma client not initialized',
        details: { connected: false, totalQueries: 0, averageLatency: 0 },
      };
    }

    const startTime = Date.now();
    await prisma.$queryRaw`SELECT current_database() as database, current_user as user, version() as version, now() as server_time`;
    const latency = Date.now() - startTime;

    connectionHealth.isHealthy = true;
    connectionHealth.lastCheck = Date.now();
    connectionHealth.consecutiveFailures = 0;

    return {
      status: 'healthy',
      latency,
      details: {
        connected: true,
        totalQueries: connectionHealth.totalQueries,
        averageLatency: connectionHealth.averageLatency,
      },
    };
  } catch (error) {
    connectionHealth.isHealthy = false;
    connectionHealth.consecutiveFailures++;

    const errorMessage =
      error instanceof Error ? error.message : 'Unknown Prisma error';

    defaultLogger.error('Prisma health check failed:', error);

    return {
      status: 'unhealthy',
      error: errorMessage,
      details: {
        connected: false,
        totalQueries: connectionHealth.totalQueries,
        averageLatency: connectionHealth.averageLatency,
      },
    };
  }
}

/**
 * Execute Prisma transaction with proper error handling
 */
export async function executePrismaTransaction<T>(
  transactionFn: (prisma: PrismaTransactionClient) => Promise<T>,
  options?: {
    maxWait?: number;
    timeout?: number;
    isolationLevel?: Prisma.TransactionIsolationLevel;
  },
): Promise<T> {
  try {
    const client = getPrisma();
    const startTime = Date.now();

    const result = await client.$transaction(tx => transactionFn(tx), {
      maxWait: options?.maxWait ?? 5000, // 5 seconds max wait
      timeout: options?.timeout ?? 10000, // 10 seconds timeout
      isolationLevel: options?.isolationLevel,
    });

    const duration = Date.now() - startTime;
    if (isDevelopment) {
      defaultLogger.info(`Prisma transaction completed in ${duration}ms`);
    }

    return result;
  } catch (error) {
    defaultLogger.error('Prisma transaction failed:', error);
    throw error;
  }
}

/**
 * Execute raw query with proper error handling
 */
export async function executePrismaRawQuery<T = unknown>(
  query: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ...params: any[]
): Promise<T> {
  try {
    const client = getPrisma();
    const startTime = Date.now();

    const result = await client.$queryRawUnsafe<T>(query, ...params);

    const duration = Date.now() - startTime;
    if (isDevelopment && duration > 100) {
      defaultLogger.warn(
        `Slow Prisma raw query (${duration}ms): ${query.substring(0, 100)}...`,
      );
    }

    return result;
  } catch (error) {
    defaultLogger.error(
      `Prisma raw query failed: ${query.substring(0, 100)}...`,
      error,
    );
    throw error;
  }
}

/**
 * Close Prisma connection gracefully
 */
export async function closePrisma(): Promise<void> {
  try {
    if (prisma) {
      await prisma.$disconnect();
      prisma = null;
      defaultLogger.info('Prisma client disconnected');
    }
  } catch (error) {
    defaultLogger.error('Error disconnecting Prisma client:', error);
  }
}

/**
 * Get database statistics using Prisma
 */
export async function getPrismaStats(): Promise<{
  tables: Record<string, number>;
  totalRows: number;
  databaseSize: string;
}> {
  try {
    const client = getPrisma();

    // Get table statistics
    const tableStats = await client.$queryRaw<
      Array<{
        schemaname: string;
        tablename: string;
        n_live_tup: string;
      }>
    >`
      SELECT 
        schemaname,
        tablename,
        n_live_tup
      FROM pg_stat_user_tables
      ORDER BY n_live_tup DESC;
    `;

    // Get database size
    const sizeResult = await client.$queryRaw<Array<{ size: string }>>`
      SELECT pg_size_pretty(pg_database_size(current_database())) as size;
    `;

    const tables: Record<string, number> = {};
    let totalRows = 0;

    for (const table of tableStats) {
      const liveRows = parseInt(table.n_live_tup ?? '0', 10);
      tables[table.tablename] = liveRows;
      totalRows += liveRows;
    }

    return {
      tables,
      totalRows,
      databaseSize: sizeResult[0]?.size ?? 'Unknown',
    };
  } catch (error) {
    defaultLogger.error('Failed to get Prisma stats:', error);
    throw error;
  }
}

// Export Prisma client instance and utilities
export { prisma };
export default {
  initialize: initializePrisma,
  getPrisma,
  checkHealth: checkPrismaHealth,
  executeTransaction: executePrismaTransaction,
  executeRawQuery: executePrismaRawQuery,
  close: closePrisma,
  getStats: getPrismaStats,
};
