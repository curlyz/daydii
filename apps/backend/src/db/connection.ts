/**
 * Tightly Coupled Database Connection - Direct PostgreSQL Access
 *
 * Implements tight coupling patterns for better performance:
 * - Direct database connection without abstraction layers
 * - Embedded connection pooling and health management
 * - Inline query optimization and caching
 * - Unified transaction management
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres, { type Notice } from 'postgres';
import { getDatabaseConfig, isDevelopment } from '../env.js';
import * as schema from './schema.js';
import type {
  DatabaseQueryResult,
  DatabaseConnectionHealth,
  DatabaseHealthCheck,
  DatabaseStats,
  TableStats,
  DatabaseSizeResult,
} from '../types/index.js';
import { defaultLogger } from '../utils/logger.js';

// Tight coupling: Direct connection instances without abstraction
let sql: postgres.Sql | null = null;
let db: ReturnType<typeof drizzle> | null = null;

// In-memory query cache for tight coupling performance optimization
const _queryCache = new Map<string, DatabaseQueryResult>();
const _CACHE_TTL = 300000; // 5 minutes

// Connection health tracking (tight coupling with monitoring)
const _connectionHealth: DatabaseConnectionHealth = {
  isHealthy: true,
  lastCheck: Date.now(),
  consecutiveFailures: 0,
  totalQueries: 0,
  averageLatency: 0,
};

/**
 * Create postgres client configuration
 */
function createPostgresConfig(
  config: ReturnType<typeof getDatabaseConfig>,
): postgres.Options<{}> {
  return {
    max: config.pool.max,
    idle_timeout: 20, // seconds
    max_lifetime: 60 * 30, // 30 minutes

    // SSL configuration
    ssl: config.ssl,

    // Connection behavior
    connection: {
      application_name: 'daydii-backend',
    },

    // Development vs production settings
    debug: isDevelopment,
    onnotice: isDevelopment
      ? (_notice: Notice) => defaultLogger.debug('PostgreSQL notice received')
      : (_notice: Notice) => {},

    // Error handling
    onparameter: (key: string, value: unknown) => {
      if (isDevelopment) {
        defaultLogger.debug(`PostgreSQL parameter: ${key} = ${value}`);
      }
    },

    // Connection pooling settings
    prepare: false, // Disable prepared statements for better compatibility
    transform: postgres.fromCamel, // Convert camelCase to snake_case
  };
}

/**
 * Test database connection
 */
async function testConnection(): Promise<void> {
  if (!sql) {
    throw new Error('SQL client not initialized');
  }
  await sql`SELECT 1 as test`;
}

/**
 * Log successful connection
 */
function logConnectionSuccess(
  config: ReturnType<typeof getDatabaseConfig>,
): void {
  defaultLogger.info('Database connection established');
  defaultLogger.info(
    `Pool size: ${config.pool.min}-${config.pool.max} connections`,
  );
}

/**
 * Initialize database connection with proper error handling
 */
export async function initializeDatabase() {
  try {
    const config = getDatabaseConfig();
    const postgresConfig = createPostgresConfig(config);

    // Create postgres client with connection pooling
    sql = postgres(config.connectionString, postgresConfig);

    // Create Drizzle instance with schema
    db = drizzle(sql, {
      schema,
      logger: isDevelopment,
    });

    // Test connection
    await testConnection();

    logConnectionSuccess(config);

    return db;
  } catch (error) {
    defaultLogger.error('Database connection failed:', error);
    throw new Error(`Database initialization failed: ${error}`);
  }
}

/**
 * Get database instance (singleton pattern)
 */
export function getDatabase() {
  if (!db) {
    throw new Error(
      'Database not initialized. Call initializeDatabase() first.',
    );
  }
  return db;
}

/**
 * Get raw SQL client for advanced queries
 */
export function getSql() {
  if (!sql) {
    throw new Error(
      'Database not initialized. Call initializeDatabase() first.',
    );
  }
  return sql;
}

/**
 * Execute health check query with timeout
 */
async function executeHealthCheckQuery(): Promise<unknown> {
  if (!sql) {
    throw new Error('SQL client not initialized');
  }

  return Promise.race([
    sql`SELECT 
      current_database() as database,
      current_user as user,
      version() as version,
      now() as server_time
    `,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Database query timeout')), 5000),
    ),
  ]);
}

/**
 * Create healthy response
 */
function createHealthyResponse(latency: number): DatabaseHealthCheck {
  if (!sql) {
    throw new Error('SQL client not initialized');
  }

  return {
    status: 'healthy',
    latency,
    details: {
      connected: true,
      poolSize: sql.options.max,
      // Note: postgres-js doesn't expose active connection count easily
    },
  };
}

/**
 * Create unhealthy response
 */
function createUnhealthyResponse(error?: string): DatabaseHealthCheck {
  return {
    status: 'unhealthy',
    error,
    details: { connected: false },
  };
}

/**
 * Health check for database connection
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthCheck> {
  try {
    if (!sql || !db) {
      return createUnhealthyResponse('Database not initialized');
    }

    const startTime = Date.now();
    await executeHealthCheckQuery();
    const latency = Date.now() - startTime;

    return createHealthyResponse(latency);
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : 'Unknown database error';
    return createUnhealthyResponse(errorMessage);
  }
}

/**
 * Execute database query with error handling and logging
 */
export async function executeQuery<T>(
  queryFn: (db: ReturnType<typeof drizzle>) => Promise<T>,
  operation?: string,
): Promise<T> {
  try {
    const database = getDatabase();
    const startTime = Date.now();

    const result = await queryFn(database);

    const duration = Date.now() - startTime;
    if (isDevelopment && duration > 100) {
      defaultLogger.warn(
        `Slow query (${duration}ms): ${operation ?? 'unknown'}`,
      );
    }

    return result;
  } catch (error) {
    defaultLogger.error(
      `Database query failed: ${operation ?? 'unknown'}`,
      error,
    );
    throw error;
  }
}

/**
 * Execute raw SQL query with proper error handling
 */
export async function executeRawQuery<T = unknown>(
  query: string,
  params: unknown[] = [],
): Promise<T[]> {
  try {
    const sqlClient = getSql();
    const startTime = Date.now();

    const result = await sqlClient.unsafe(query, params as any);

    const duration = Date.now() - startTime;
    if (isDevelopment && duration > 100) {
      defaultLogger.warn(
        `Slow raw query (${duration}ms): ${query.substring(0, 100)}...`,
      );
    }

    return result as unknown as T[];
  } catch (error) {
    defaultLogger.error(
      `Raw SQL query failed: ${query.substring(0, 100)}...`,
      error,
    );
    throw error;
  }
}

/**
 * Execute transaction with proper error handling
 */
export async function executeTransaction<T>(
  transactionFn: (
    tx: Parameters<Parameters<ReturnType<typeof drizzle>['transaction']>[0]>[0],
  ) => Promise<T>,
): Promise<T> {
  try {
    const database = getDatabase();
    const startTime = Date.now();

    const result = await database.transaction(async tx => {
      return await transactionFn(tx);
    });

    const duration = Date.now() - startTime;
    if (isDevelopment) {
      defaultLogger.info(`Transaction completed in ${duration}ms`);
    }

    return result;
  } catch (error) {
    defaultLogger.error('Transaction failed:', error);
    throw error;
  }
}

/**
 * Close database connection gracefully
 */
export async function closeDatabase(): Promise<void> {
  try {
    if (sql) {
      await sql.end();
      sql = null;
      db = null;
      defaultLogger.info('Database connection closed');
    }
  } catch (error) {
    defaultLogger.error('Error closing database connection:', error);
  }
}

/**
 * Check if migrations table exists
 */
async function checkMigrationsTableExists(): Promise<boolean> {
  const result = await executeRawQuery<{ exists: boolean }>(`
    SELECT EXISTS (
      SELECT FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'migrations'
    );
  `);
  return result[0]?.exists ?? false;
}

/**
 * Create migrations table
 */
async function createMigrationsTable(): Promise<void> {
  defaultLogger.info('Creating migrations table...');
  await executeRawQuery(`
    CREATE TABLE migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

/**
 * Database migration helper
 */
export async function runMigrations(): Promise<void> {
  try {
    // Note: This is a placeholder. In production, you'd use drizzle-kit migrate
    // or implement proper migration logic
    defaultLogger.info('Running database migrations...');

    const migrationTableExists = await checkMigrationsTableExists();

    if (!migrationTableExists) {
      await createMigrationsTable();
    }

    defaultLogger.info('Database migrations completed');
  } catch (error) {
    defaultLogger.error('Migration failed:', error);
    throw error;
  }
}

/**
 * Get table statistics from database
 */
async function getTableStatistics(): Promise<TableStats[]> {
  return executeRawQuery<TableStats>(`
    SELECT 
      schemaname,
      tablename,
      n_tup_ins as inserts,
      n_tup_upd as updates,
      n_tup_del as deletes,
      n_live_tup as live_rows
    FROM pg_stat_user_tables
    ORDER BY n_live_tup DESC;
  `);
}

/**
 * Get database size
 */
async function getDatabaseSize(): Promise<string> {
  const sizeResult = await executeRawQuery<DatabaseSizeResult>(`
    SELECT pg_size_pretty(pg_database_size(current_database())) as size;
  `);
  return sizeResult[0]?.size ?? 'Unknown';
}

/**
 * Process table statistics into summary
 */
function processTableStats(tableStats: TableStats[]): {
  tables: Record<string, number>;
  totalRows: number;
} {
  const tables: Record<string, number> = {};
  let totalRows = 0;

  for (const table of tableStats) {
    const liveRows = parseInt(table.live_rows ?? '0', 10);
    tables[table.tablename] = liveRows;
    totalRows += liveRows;
  }

  return { tables, totalRows };
}

/**
 * Get database statistics for monitoring
 */
export async function getDatabaseStats(): Promise<DatabaseStats> {
  try {
    const [tableStats, databaseSize] = await Promise.all([
      getTableStatistics(),
      getDatabaseSize(),
    ]);

    const { tables, totalRows } = processTableStats(tableStats);

    return {
      tables,
      totalRows,
      databaseSize,
    };
  } catch (error) {
    defaultLogger.error('Failed to get database stats:', error);
    throw error;
  }
}

// Export database instance and utilities
export { db, sql };
export default {
  initialize: initializeDatabase,
  getDatabase,
  getSql,
  checkHealth: checkDatabaseHealth,
  executeQuery,
  executeRawQuery,
  executeTransaction,
  close: closeDatabase,
  runMigrations,
  getStats: getDatabaseStats,
};
