import { getDb } from '../database';
import { logger } from '../../services/logger';
import { analytics } from '../../services/analytics';
import { generateId } from '../../utils/idGenerator';

// Define proper transaction type for Drizzle ORM
export type DatabaseTransaction = Parameters<
  Parameters<ReturnType<typeof getDb>['transaction']>[0]
>[0];

// Transaction monitor service interface to avoid circular dependency
interface TransactionMonitorServiceInterface {
  getInstance(): {
    recordTransaction(
      name: string,
      duration: number,
      success: boolean,
      retryCount: number
    ): void;
  };
}

// Import transaction monitor (lazy to avoid circular dependency)
let TransactionMonitorService: TransactionMonitorServiceInterface | null = null;

// Async function to load the transaction monitor
async function loadTransactionMonitor() {
  if (TransactionMonitorService === null) {
    try {
      const module = await import(
        '../../services/database/TransactionMonitor.service'
      );
      TransactionMonitorService = module.TransactionMonitorService;
    } catch {
      // Fallback if monitoring service is not available
      TransactionMonitorService = null;
    }
  }
  return TransactionMonitorService;
}

/**
 * Transaction execution context for tracking and monitoring
 */
export interface TransactionContext {
  id: string;
  name: string;
  startTime: number;
  operations: string[];
  retryCount: number;
  maxRetries: number;
}

/**
 * Transaction result with success/error information
 */
export interface TransactionResult<T> {
  success: boolean;
  data?: T;
  error?: Error;
  context: TransactionContext;
  duration: number;
  operationsCompleted: number;
}

/**
 * Options for transaction execution
 */
export interface TransactionOptions {
  name?: string;
  maxRetries?: number;
  retryDelay?: number;
  timeout?: number;
  isolationLevel?:
    | 'READ_UNCOMMITTED'
    | 'READ_COMMITTED'
    | 'REPEATABLE_READ'
    | 'SERIALIZABLE';
}

/**
 * Transaction Manager - Provides atomic database operations with retry logic
 * and comprehensive error handling for Drizzle ORM with SQLite
 */
export class TransactionManager {
  private static instance: TransactionManager;
  private activeTransactions = new Map<string, TransactionContext>();

  private constructor() {
    // Private constructor for singleton pattern
  }

  static getInstance(): TransactionManager {
    if (!TransactionManager.instance) {
      TransactionManager.instance = new TransactionManager();
    }
    return TransactionManager.instance;
  }

  /**
   * Execute a transaction with retry logic and comprehensive error handling
   */
  async executeTransaction<T>(
    transactionFn: (tx: DatabaseTransaction) => Promise<T>,
    options: TransactionOptions = {}
  ): Promise<TransactionResult<T>> {
    const {
      name = 'unknown',
      maxRetries = 3,
      retryDelay = 1000,
      timeout = 30000,
      isolationLevel = 'READ_COMMITTED',
    } = options;

    const context: TransactionContext = {
      id: generateId('syncStatus'), // Reuse existing ID type
      name,
      startTime: Date.now(),
      operations: [],
      retryCount: 0,
      maxRetries,
    };

    this.activeTransactions.set(context.id, context);

    try {
      const result = await this.executeWithRetry(
        transactionFn,
        context,
        retryDelay,
        timeout,
        isolationLevel
      );

      const duration = Date.now() - context.startTime;

      // Track successful transaction
      analytics.track('database_transaction_completed', {
        transaction_id: context.id,
        transaction_name: name,
        duration,
        operations_count: context.operations.length,
        retry_count: context.retryCount,
        success: true,
      });

      logger.debug('Transaction completed successfully', {
        id: context.id,
        name,
        duration,
        operations: context.operations.length,
        retries: context.retryCount,
      });

      // Record in transaction monitor
      try {
        const monitorService = await loadTransactionMonitor();
        if (monitorService) {
          const monitor = monitorService.getInstance();
          monitor.recordTransaction(name, duration, true, context.retryCount);
        }
      } catch (error) {
        // Don't fail the transaction for monitoring errors
        logger.warn('Failed to record transaction in monitor', { error });
      }

      return {
        success: true,
        data: result,
        context,
        duration,
        operationsCompleted: context.operations.length,
      };
    } catch (error) {
      const duration = Date.now() - context.startTime;
      const finalError =
        error instanceof Error ? error : new Error(String(error));

      // Track failed transaction
      analytics.track('database_transaction_failed', {
        transaction_id: context.id,
        transaction_name: name,
        duration,
        operations_count: context.operations.length,
        retry_count: context.retryCount,
        error_message: finalError.message,
        success: false,
      });

      logger.error('Transaction failed after retries', finalError, {
        contextId: context.id,
        name,
        duration,
        operations: context.operations.length,
        retries: context.retryCount,
      });

      // Record in transaction monitor
      try {
        const monitorService = await loadTransactionMonitor();
        if (monitorService) {
          const monitor = monitorService.getInstance();
          monitor.recordTransaction(name, duration, false, context.retryCount);
        }
      } catch (error) {
        // Don't fail for monitoring errors
        logger.warn('Failed to record failed transaction in monitor', {
          error,
        });
      }

      return {
        success: false,
        error: finalError,
        context,
        duration,
        operationsCompleted: context.operations.length,
      };
    } finally {
      this.activeTransactions.delete(context.id);
    }
  }

  /**
   * Execute transaction with retry logic
   */
  private async executeWithRetry<T>(
    transactionFn: (tx: DatabaseTransaction) => Promise<T>,
    context: TransactionContext,
    retryDelay: number,
    timeout: number,
    isolationLevel: string
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= context.maxRetries; attempt++) {
      context.retryCount = attempt;

      try {
        // Set timeout for transaction
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error(`Transaction timeout after ${timeout}ms`));
          }, timeout);
        });

        const transactionPromise = this.executeSingleTransaction(
          transactionFn,
          context,
          isolationLevel
        );

        return await Promise.race([transactionPromise, timeoutPromise]);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Check if error is retryable
        if (
          !this.isRetryableError(lastError) ||
          attempt >= context.maxRetries
        ) {
          throw lastError;
        }

        // Wait before retry with exponential backoff
        const delay = retryDelay * Math.pow(2, attempt);

        logger.warn('Transaction failed, retrying', {
          id: context.id,
          attempt: attempt + 1,
          maxRetries: context.maxRetries,
          delay,
          error: lastError.message,
        });

        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }

  /**
   * Execute a single transaction attempt
   */
  private async executeSingleTransaction<T>(
    transactionFn: (tx: DatabaseTransaction) => Promise<T>,
    context: TransactionContext,
    isolationLevel: string
  ): Promise<T> {
    const db = getDb();

    // SQLite doesn't support all isolation levels, but we can set pragmas
    return await db.transaction(async tx => {
      try {
        // Set transaction properties for SQLite
        if (isolationLevel === 'SERIALIZABLE') {
          await tx.run('PRAGMA read_uncommitted = false');
        } else if (isolationLevel === 'READ_UNCOMMITTED') {
          await tx.run('PRAGMA read_uncommitted = true');
        }

        context.operations.push('transaction_started');

        const result = await transactionFn(tx);

        context.operations.push('transaction_committed');
        return result;
      } catch (error) {
        context.operations.push('transaction_rollback');
        throw error;
      }
    });
  }

  /**
   * Check if an error is retryable
   */
  private isRetryableError(error: Error): boolean {
    const retryableErrors = [
      'SQLITE_BUSY',
      'SQLITE_LOCKED',
      'database is locked',
      'database is busy',
      'timeout',
      'connection',
      'network',
    ];

    const errorMessage = error.message.toLowerCase();
    return retryableErrors.some(retryableError =>
      errorMessage.includes(retryableError.toLowerCase())
    );
  }

  /**
   * Get statistics about active and completed transactions
   */
  getTransactionStats(): {
    activeTransactions: number;
    activeTransactionDetails: Array<{
      id: string;
      name: string;
      duration: number;
      operations: number;
    }>;
  } {
    const now = Date.now();
    const activeTransactionDetails = Array.from(
      this.activeTransactions.values()
    ).map(ctx => ({
      id: ctx.id,
      name: ctx.name,
      duration: now - ctx.startTime,
      operations: ctx.operations.length,
    }));

    return {
      activeTransactions: this.activeTransactions.size,
      activeTransactionDetails,
    };
  }

  /**
   * Cancel a long-running transaction (force cleanup)
   */
  cancelTransaction(transactionId: string): boolean {
    const context = this.activeTransactions.get(transactionId);
    if (context) {
      this.activeTransactions.delete(transactionId);

      logger.warn('Transaction manually cancelled', {
        id: transactionId,
        name: context.name,
        duration: Date.now() - context.startTime,
      });

      return true;
    }
    return false;
  }
}

/**
 * Convenience wrapper functions for common transaction patterns
 */

/**
 * Execute a simple transaction with default options
 */
export async function withTransaction<T>(
  transactionFn: (tx: DatabaseTransaction) => Promise<T>,
  name?: string
): Promise<T> {
  const manager = TransactionManager.getInstance();
  const result = await manager.executeTransaction(transactionFn, { name });

  if (!result.success) {
    throw result.error || new Error('Transaction failed');
  }

  return result.data!;
}

/**
 * Execute a transaction with custom retry logic
 */
export async function withRetryableTransaction<T>(
  transactionFn: (tx: DatabaseTransaction) => Promise<T>,
  options: TransactionOptions
): Promise<T> {
  const manager = TransactionManager.getInstance();
  const result = await manager.executeTransaction(transactionFn, options);

  if (!result.success) {
    throw result.error || new Error('Transaction failed');
  }

  return result.data!;
}

/**
 * Batch operation interface for structured operations with metadata
 */
export interface BatchOperation<T> {
  operation: (tx: DatabaseTransaction) => Promise<T>;
  syncMetadata?: {
    tableName: string;
    recordId: string;
    action: 'create' | 'update' | 'delete';
    data?: Record<string, unknown>;
  };
}

/**
 * Execute a batch operation in a transaction
 * Supports both function arrays (legacy) and BatchOperation objects
 */
export async function withBatchTransaction<T>(
  operations: Array<
    ((tx: DatabaseTransaction) => Promise<T>) | BatchOperation<T>
  >,
  name = 'batch_operation'
): Promise<T[]> {
  return withTransaction(async tx => {
    const results: T[] = [];

    for (const operation of operations) {
      let result: T;

      // Handle both legacy function format and new BatchOperation format
      if (typeof operation === 'function') {
        // Legacy format: direct function
        result = await operation(tx);
      } else {
        // New format: BatchOperation object
        result = await operation.operation(tx);

        // TODO: Handle syncMetadata if needed
        // This could be used for sync queue integration in the future
        if (operation.syncMetadata) {
          // Log or handle sync metadata
          // For now, we'll just execute the operation
        }
      }

      results.push(result);
    }

    return results;
  }, name);
}

/**
 * Execute an operation with automatic sync queue integration
 */
export async function withSyncTransaction<T>(
  transactionFn: (tx: DatabaseTransaction) => Promise<T>,
  syncData: {
    tableName: string;
    recordId: string;
    action: 'create' | 'update' | 'delete';
    data?: Record<string, unknown>;
  },
  name?: string
): Promise<T> {
  return withTransaction(
    async tx => {
      // Execute the main operation
      const result = await transactionFn(tx);

      // Add to sync queue in the same transaction
      const { syncStatus } = await import('../schema');

      await tx.insert(syncStatus).values({
        id: generateId('syncStatus'),
        tableName: syncData.tableName,
        recordId: syncData.recordId,
        action: syncData.action,
        status: 'pending',
        attempts: 0,
        data: syncData.data ? Buffer.from(JSON.stringify(syncData.data)) : null,
      });

      return result;
    },
    name || `sync_${syncData.action}_${syncData.tableName}`
  );
}

/**
 * Get the singleton instance
 */
export const transactionManager = TransactionManager.getInstance();
