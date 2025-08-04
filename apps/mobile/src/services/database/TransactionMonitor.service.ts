import { transactionManager } from '../../db/utils/TransactionManager';
import { analytics } from '../analytics';
import { logger } from '../logger';

interface TransactionMetrics {
  totalTransactions: number;
  successfulTransactions: number;
  failedTransactions: number;
  averageDuration: number;
  totalRetries: number;
  activeTransactions: number;
  slowestTransaction: {
    name: string;
    duration: number;
  } | null;
  mostRetriedTransaction: {
    name: string;
    retries: number;
  } | null;
}

interface TransactionAlert {
  id: string;
  type: 'timeout' | 'high_failure_rate' | 'too_many_retries' | 'deadlock';
  message: string;
  timestamp: Date;
  metadata: Record<string, unknown>;
}

/**
 * TransactionMonitorService - Monitors database transaction health and performance
 */
export class TransactionMonitorService {
  private static instance: TransactionMonitorService;
  private metrics: TransactionMetrics = {
    totalTransactions: 0,
    successfulTransactions: 0,
    failedTransactions: 0,
    averageDuration: 0,
    totalRetries: 0,
    activeTransactions: 0,
    slowestTransaction: null,
    mostRetriedTransaction: null,
  };

  private transactionHistory: Array<{
    name: string;
    duration: number;
    success: boolean;
    retries: number;
    timestamp: Date;
  }> = [];

  private alerts: TransactionAlert[] = [];
  private isMonitoring = false;
  private monitoringInterval?: NodeJS.Timeout;

  private constructor() {}

  static getInstance(): TransactionMonitorService {
    if (!TransactionMonitorService.instance) {
      TransactionMonitorService.instance = new TransactionMonitorService();
    }
    return TransactionMonitorService.instance;
  }

  /**
   * Start monitoring transaction performance
   */
  startMonitoring(intervalMs = 30000): void {
    if (this.isMonitoring) {
      return;
    }

    this.isMonitoring = true;
    logger.info('Transaction monitoring started', { intervalMs });

    this.monitoringInterval = setInterval(() => {
      this.collectMetrics();
      this.checkForAlerts();
    }, intervalMs);

    // Initial metrics collection
    this.collectMetrics();
  }

  /**
   * Stop monitoring
   */
  stopMonitoring(): void {
    if (!this.isMonitoring) {
      return;
    }

    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = undefined;
    }

    this.isMonitoring = false;
    logger.info('Transaction monitoring stopped');
  }

  /**
   * Record a transaction completion for monitoring
   */
  recordTransaction(
    name: string,
    duration: number,
    success: boolean,
    retries: number
  ): void {
    const record = {
      name,
      duration,
      success,
      retries,
      timestamp: new Date(),
    };

    this.transactionHistory.push(record);

    // Keep only last 1000 transactions to prevent memory issues
    if (this.transactionHistory.length > 1000) {
      this.transactionHistory = this.transactionHistory.slice(-1000);
    }

    // Update metrics
    this.metrics.totalTransactions++;
    if (success) {
      this.metrics.successfulTransactions++;
    } else {
      this.metrics.failedTransactions++;
    }
    this.metrics.totalRetries += retries;

    // Update slowest transaction
    if (
      !this.metrics.slowestTransaction ||
      duration > this.metrics.slowestTransaction.duration
    ) {
      this.metrics.slowestTransaction = { name, duration };
    }

    // Update most retried transaction
    if (
      !this.metrics.mostRetriedTransaction ||
      retries > this.metrics.mostRetriedTransaction.retries
    ) {
      this.metrics.mostRetriedTransaction = { name, retries };
    }

    // Calculate average duration
    const recentTransactions = this.transactionHistory.slice(-100);
    this.metrics.averageDuration =
      recentTransactions.reduce((sum, t) => sum + t.duration, 0) /
      recentTransactions.length;

    // Send to analytics
    analytics.track('database_transaction_recorded', {
      transaction_name: name,
      duration,
      success,
      retries,
      total_transactions: this.metrics.totalTransactions,
      success_rate: this.getSuccessRate(),
    });
  }

  /**
   * Collect current metrics from transaction manager
   */
  private collectMetrics(): void {
    const stats = transactionManager.getTransactionStats();
    this.metrics.activeTransactions = stats.activeTransactions;

    // Log current metrics if there are active transactions
    if (stats.activeTransactions > 0) {
      logger.debug('Active transactions detected', {
        count: stats.activeTransactions,
        details: stats.activeTransactionDetails,
      });
    }
  }

  /**
   * Check for potential issues and generate alerts
   */
  private checkForAlerts(): void {
    const recentTransactions = this.transactionHistory.slice(-50);

    if (recentTransactions.length < 10) {
      return; // Not enough data
    }

    // Check failure rate
    const failureRate =
      recentTransactions.filter(t => !t.success).length /
      recentTransactions.length;
    if (failureRate > 0.2) {
      // More than 20% failure rate
      this.addAlert(
        'high_failure_rate',
        `High transaction failure rate detected: ${(failureRate * 100).toFixed(1)}%`,
        { failure_rate: failureRate, sample_size: recentTransactions.length }
      );
    }

    // Check for slow transactions
    const avgDuration =
      recentTransactions.reduce((sum, t) => sum + t.duration, 0) /
      recentTransactions.length;
    if (avgDuration > 5000) {
      // More than 5 seconds average
      this.addAlert(
        'timeout',
        `Slow transaction performance detected: ${avgDuration.toFixed(0)}ms average`,
        {
          average_duration: avgDuration,
          sample_size: recentTransactions.length,
        }
      );
    }

    // Check for excessive retries
    const avgRetries =
      recentTransactions.reduce((sum, t) => sum + t.retries, 0) /
      recentTransactions.length;
    if (avgRetries > 1) {
      this.addAlert(
        'too_many_retries',
        `High retry rate detected: ${avgRetries.toFixed(1)} average retries`,
        { average_retries: avgRetries, sample_size: recentTransactions.length }
      );
    }

    // Check for deadlocks (long-running active transactions)
    const stats = transactionManager.getTransactionStats();
    const longRunningTransactions = stats.activeTransactionDetails.filter(
      tx => tx.duration > 30000
    ); // 30 seconds

    if (longRunningTransactions.length > 0) {
      this.addAlert(
        'deadlock',
        `Potential deadlock detected: ${longRunningTransactions.length} long-running transactions`,
        { long_running_transactions: longRunningTransactions }
      );
    }
  }

  /**
   * Add an alert
   */
  private addAlert(
    type: TransactionAlert['type'],
    message: string,
    metadata: Record<string, unknown>
  ): void {
    const alertId = `${type}_${Date.now()}`;

    const alert: TransactionAlert = {
      id: alertId,
      type,
      message,
      timestamp: new Date(),
      metadata,
    };

    this.alerts.push(alert);

    // Keep only last 100 alerts
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(-100);
    }

    // Log alert
    logger.warn('Transaction alert generated', {
      alert_id: alertId,
      type,
      message,
      metadata,
    });

    // Send to analytics
    analytics.track('database_transaction_alert', {
      alert_id: alertId,
      alert_type: type,
      message,
      metadata,
    });
  }

  /**
   * Get current metrics
   */
  getMetrics(): TransactionMetrics {
    return { ...this.metrics };
  }

  /**
   * Get recent alerts
   */
  getAlerts(limit = 10): TransactionAlert[] {
    return this.alerts.slice(-limit);
  }

  /**
   * Get success rate percentage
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
   * Get transaction performance report
   */
  getPerformanceReport(): {
    summary: TransactionMetrics;
    recentTransactions: Array<{
      name: string;
      duration: number;
      success: boolean;
      retries: number;
      timestamp: Date;
    }>;
    alerts: TransactionAlert[];
    recommendations: string[];
  } {
    const recommendations: string[] = [];

    // Generate recommendations based on metrics
    if (this.getSuccessRate() < 95) {
      recommendations.push(
        'Consider investigating frequent transaction failures'
      );
    }

    if (this.metrics.averageDuration > 2000) {
      recommendations.push(
        'Transaction performance is slow - consider optimizing queries'
      );
    }

    if (this.metrics.totalRetries > this.metrics.totalTransactions * 0.5) {
      recommendations.push(
        'High retry rate detected - check for database locks or conflicts'
      );
    }

    if (this.metrics.activeTransactions > 5) {
      recommendations.push(
        'Many active transactions - potential deadlock risk'
      );
    }

    return {
      summary: this.getMetrics(),
      recentTransactions: this.transactionHistory.slice(-20),
      alerts: this.getAlerts(),
      recommendations,
    };
  }

  /**
   * Clear transaction history and reset metrics
   */
  reset(): void {
    this.transactionHistory = [];
    this.alerts = [];
    this.metrics = {
      totalTransactions: 0,
      successfulTransactions: 0,
      failedTransactions: 0,
      averageDuration: 0,
      totalRetries: 0,
      activeTransactions: 0,
      slowestTransaction: null,
      mostRetriedTransaction: null,
    };

    logger.info('Transaction monitoring metrics reset');

    analytics.track('database_transaction_monitor_reset', {
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Force cleanup of long-running transactions
   */
  cleanupLongRunningTransactions(): number {
    const stats = transactionManager.getTransactionStats();
    let cleanedUp = 0;

    for (const tx of stats.activeTransactionDetails) {
      // Cancel transactions running for more than 60 seconds
      if (tx.duration > 60000) {
        const cancelled = transactionManager.cancelTransaction(tx.id);
        if (cancelled) {
          cleanedUp++;
          logger.warn('Force cancelled long-running transaction', {
            id: tx.id,
            name: tx.name,
            duration: tx.duration,
          });
        }
      }
    }

    if (cleanedUp > 0) {
      analytics.track('database_transaction_cleanup', {
        transactions_cancelled: cleanedUp,
        timestamp: new Date().toISOString(),
      });
    }

    return cleanedUp;
  }
}

// Export singleton instance
export const transactionMonitor = TransactionMonitorService.getInstance();
