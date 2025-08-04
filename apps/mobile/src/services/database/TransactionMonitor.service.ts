import { logger } from '../logger';
import { analytics } from '../analytics';

export interface TransactionMetrics {
  activeTransactions: number;
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
  averageDuration: number;
  longestDuration: number;
  shortestDuration: number;
}

export interface TransactionRecord {
  id: string;
  name: string;
  duration: number;
  success: boolean;
  retryCount: number;
  timestamp: number;
}

export interface PerformanceReport {
  summary: TransactionMetrics;
  recentTransactions: TransactionRecord[];
  slowTransactions: TransactionRecord[];
  failedTransactions: TransactionRecord[];
  recommendations: string[];
}

/**
 * TransactionMonitor - Monitors and tracks database transaction performance
 * Provides metrics, alerting, and performance analysis
 */
export class TransactionMonitor {
  private static instance: TransactionMonitor;
  private isMonitoring = false;
  private monitoringInterval: NodeJS.Timeout | null = null;

  private transactions: TransactionRecord[] = [];
  private metrics: TransactionMetrics = {
    activeTransactions: 0,
    totalTransactions: 0,
    successfulTransactions: 0,
    failedTransactions: 0,
    averageDuration: 0,
    longestDuration: 0,
    shortestDuration: 0,
  };

  private readonly maxHistorySize = 1000;
  private readonly slowQueryThreshold = 100; // ms

  private constructor() {
    // Private constructor for singleton pattern
  }

  static getInstance(): TransactionMonitor {
    if (!TransactionMonitor.instance) {
      TransactionMonitor.instance = new TransactionMonitor();
    }
    return TransactionMonitor.instance;
  }

  /**
   * Start monitoring transactions at specified interval
   */
  startMonitoring(intervalMs = 30000): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;

    this.monitoringInterval = setInterval(() => {
      this.performHealthCheck();
    }, intervalMs);

    logger.info('Transaction monitoring started', {
      interval: intervalMs,
      maxHistory: this.maxHistorySize,
    });
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    if (!this.isMonitoring) {
      return;
    }

    this.isMonitoring = false;

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }

    logger.info('Transaction monitoring stopped');
  }

  /**
   * Record a transaction for monitoring
   */
  recordTransaction(
    name: string,
    duration: number,
    success: boolean,
    retryCount: number
  ): void {
    const transaction: TransactionRecord = {
      id: `tx_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      name,
      duration,
      success,
      retryCount,
      timestamp: Date.now(),
    };

    // Add to history
    this.transactions.unshift(transaction);

    // Trim history if too large
    if (this.transactions.length > this.maxHistorySize) {
      this.transactions = this.transactions.slice(0, this.maxHistorySize);
    }

    // Update metrics
    this.updateMetrics(transaction);

    // Log slow queries
    if (duration > this.slowQueryThreshold) {
      logger.warn('Slow transaction detected', {
        name,
        duration,
        retryCount,
        success,
      });
    }

    // Track in analytics
    analytics.track('database_transaction_recorded', {
      transaction_name: name,
      duration,
      success,
      retry_count: retryCount,
      is_slow: duration > this.slowQueryThreshold,
    });
  }

  /**
   * Get current metrics
   */
  getMetrics(): TransactionMetrics {
    return { ...this.metrics };
  }

  /**
   * Get success rate as percentage
   */
  getSuccessRate(): number {
    if (this.metrics.totalTransactions === 0) {
      return 100;
    }
    return (
      (this.metrics.successfulTransactions / this.metrics.totalTransactions) *
      100
    );
  }

  /**
   * Generate comprehensive performance report
   */
  getPerformanceReport(): PerformanceReport {
    const recentTransactions = this.transactions.slice(0, 20);
    const slowTransactions = this.transactions
      .filter(t => t.duration > this.slowQueryThreshold)
      .slice(0, 10);
    const failedTransactions = this.transactions
      .filter(t => !t.success)
      .slice(0, 10);

    const recommendations: string[] = [];

    // Generate recommendations
    const successRate = this.getSuccessRate();
    if (successRate < 95) {
      recommendations.push(
        `Transaction success rate is ${successRate.toFixed(1)}% - investigate failed transactions`
      );
    }

    if (this.metrics.averageDuration > 50) {
      recommendations.push(
        `Average transaction duration is ${this.metrics.averageDuration.toFixed(1)}ms - consider optimization`
      );
    }

    if (slowTransactions.length > 5) {
      recommendations.push(
        `${slowTransactions.length} slow transactions detected - review query performance`
      );
    }

    if (recommendations.length === 0) {
      recommendations.push('Transaction performance is optimal');
    }

    return {
      summary: this.getMetrics(),
      recentTransactions,
      slowTransactions,
      failedTransactions,
      recommendations,
    };
  }

  /**
   * Clean up long-running transactions (force cancellation)
   */
  cleanupLongRunningTransactions(): number {
    // This is a stub implementation - in a real system, this would
    // interact with the actual database connection pool to cancel transactions
    const longRunningThreshold = 60000; // 1 minute
    const now = Date.now();

    let cancelledCount = 0;

    // Mark long-running transactions in history
    this.transactions = this.transactions.map(transaction => {
      if (
        now - transaction.timestamp > longRunningThreshold &&
        transaction.success === undefined // Still running
      ) {
        cancelledCount++;
        return { ...transaction, success: false };
      }
      return transaction;
    });

    if (cancelledCount > 0) {
      logger.warn('Cleaned up long-running transactions', {
        cancelled: cancelledCount,
        threshold: longRunningThreshold,
      });

      analytics.track('database_long_running_cleanup', {
        transactions_cancelled: cancelledCount,
        threshold_ms: longRunningThreshold,
      });
    }

    return cancelledCount;
  }

  /**
   * Reset all metrics and history
   */
  reset(): void {
    this.transactions = [];
    this.metrics = {
      activeTransactions: 0,
      totalTransactions: 0,
      successfulTransactions: 0,
      failedTransactions: 0,
      averageDuration: 0,
      longestDuration: 0,
      shortestDuration: 0,
    };

    logger.info('Transaction monitor metrics reset');
  }

  /**
   * Update internal metrics with new transaction
   */
  private updateMetrics(transaction: TransactionRecord): void {
    this.metrics.totalTransactions++;

    if (transaction.success) {
      this.metrics.successfulTransactions++;
    } else {
      this.metrics.failedTransactions++;
    }

    // Update duration metrics
    if (
      this.metrics.longestDuration === 0 ||
      transaction.duration > this.metrics.longestDuration
    ) {
      this.metrics.longestDuration = transaction.duration;
    }

    if (
      this.metrics.shortestDuration === 0 ||
      transaction.duration < this.metrics.shortestDuration
    ) {
      this.metrics.shortestDuration = transaction.duration;
    }

    // Calculate average duration
    const totalDuration = this.transactions
      .slice(0, 100) // Use recent 100 transactions for average
      .reduce((sum, t) => sum + t.duration, 0);
    const count = Math.min(this.transactions.length, 100);
    this.metrics.averageDuration = count > 0 ? totalDuration / count : 0;
  }

  /**
   * Perform periodic health check
   */
  private performHealthCheck(): void {
    const successRate = this.getSuccessRate();
    const avgDuration = this.metrics.averageDuration;

    logger.debug('Transaction health check', {
      success_rate: successRate,
      avg_duration: avgDuration,
      total_transactions: this.metrics.totalTransactions,
      active_transactions: this.metrics.activeTransactions,
    });

    // Track health metrics
    analytics.track('database_transaction_health_check', {
      success_rate: successRate,
      average_duration: avgDuration,
      total_transactions: this.metrics.totalTransactions,
      failed_transactions: this.metrics.failedTransactions,
    });
  }
}

/**
 * Service interface for lazy loading
 */
export const TransactionMonitorService = {
  getInstance: () => TransactionMonitor.getInstance(),
};

/**
 * Export singleton instance
 */
export const transactionMonitor = TransactionMonitor.getInstance();
