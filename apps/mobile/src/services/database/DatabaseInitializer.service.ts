import { db } from '../../db/database';
import { transactionMonitor } from './TransactionMonitor.service';
import { logger } from '../logger';
import { analytics } from '../analytics';

/**
 * DatabaseInitializer - Handles database initialization and transaction monitoring setup
 */
export class DatabaseInitializer {
  private static isInitialized = false;

  /**
   * Initialize database and transaction monitoring system
   */
  static async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      logger.info('Initializing database and transaction system');

      // Initialize database first
      await db.initialize();
      logger.info('Database initialized successfully');

      // Start transaction monitoring
      transactionMonitor.startMonitoring(30000); // Check every 30 seconds
      logger.info('Transaction monitoring started');

      // Mark as initialized
      this.isInitialized = true;

      // Track initialization success
      analytics.track('database_system_initialized', {
        timestamp: new Date().toISOString(),
        monitoring_enabled: true,
      });

      logger.success('Database transaction system fully initialized');
    } catch (error) {
      logger.error('Failed to initialize database transaction system', error);

      analytics.error(
        error instanceof Error
          ? error
          : new Error('Database initialization failed'),
        {
          operation: 'database_system_initialization',
          timestamp: new Date().toISOString(),
        }
      );

      throw error;
    }
  }

  /**
   * Get database health status
   */
  static async getHealthStatus(): Promise<{
    database: boolean;
    monitoring: boolean;
    transactionStats: {
      active: number;
      successRate: number;
      averageDuration: number;
    };
    recommendations: string[];
  }> {
    try {
      // Check database health
      const dbHealthy = await db.healthCheck();

      // Get transaction metrics
      const metrics = transactionMonitor.getMetrics();
      const successRate = transactionMonitor.getSuccessRate();

      // Get performance report for recommendations
      const report = transactionMonitor.getPerformanceReport();

      return {
        database: dbHealthy,
        monitoring: transactionMonitor['isMonitoring'] || false,
        transactionStats: {
          active: metrics.activeTransactions,
          successRate,
          averageDuration: metrics.averageDuration,
        },
        recommendations: report.recommendations,
      };
    } catch (error) {
      logger.error('Failed to get database health status', error);

      return {
        database: false,
        monitoring: false,
        transactionStats: {
          active: 0,
          successRate: 0,
          averageDuration: 0,
        },
        recommendations: [
          'Database health check failed - investigate immediately',
        ],
      };
    }
  }

  /**
   * Cleanup and shutdown
   */
  static async shutdown(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    try {
      logger.info('Shutting down database transaction system');

      // Stop monitoring
      transactionMonitor.stopMonitoring();

      // Close database connection
      await db.close();

      this.isInitialized = false;

      logger.info('Database transaction system shutdown complete');
    } catch (error) {
      logger.error('Error during database system shutdown', error);
      throw error;
    }
  }

  /**
   * Emergency cleanup - force cleanup of stuck transactions
   */
  static async emergencyCleanup(): Promise<{
    transactionsCancelled: number;
    alertsCleared: number;
    success: boolean;
  }> {
    try {
      logger.warn('Performing emergency database cleanup');

      // Cancel long-running transactions
      const cancelled = transactionMonitor.cleanupLongRunningTransactions();

      // Reset monitoring metrics
      transactionMonitor.reset();

      analytics.track('database_emergency_cleanup', {
        transactions_cancelled: cancelled,
        timestamp: new Date().toISOString(),
      });

      logger.info('Emergency cleanup completed', {
        transactionsCancelled: cancelled,
      });

      return {
        transactionsCancelled: cancelled,
        alertsCleared: 1, // Reset clears alerts
        success: true,
      };
    } catch (error) {
      logger.error('Emergency cleanup failed', error);

      return {
        transactionsCancelled: 0,
        alertsCleared: 0,
        success: false,
      };
    }
  }

  /**
   * Check if system is properly initialized
   */
  static isSystemReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Get initialization status with diagnostics
   */
  static getInitializationStatus(): {
    initialized: boolean;
    databaseReady: boolean;
    monitoringActive: boolean;
    lastError?: string;
  } {
    return {
      initialized: this.isInitialized,
      databaseReady: this.isInitialized, // Simplified for now
      monitoringActive: transactionMonitor['isMonitoring'] || false,
    };
  }
}

/**
 * Export convenience functions
 */

/**
 * Initialize the database transaction system
 */
export const initializeDatabaseSystem = () => DatabaseInitializer.initialize();

/**
 * Get system health status
 */
export const getDatabaseHealth = () => DatabaseInitializer.getHealthStatus();

/**
 * Emergency cleanup
 */
export const emergencyCleanup = () => DatabaseInitializer.emergencyCleanup();

/**
 * Check if system is ready
 */
export const isDatabaseReady = () => DatabaseInitializer.isSystemReady();
