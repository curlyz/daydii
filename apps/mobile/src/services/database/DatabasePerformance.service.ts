import { logger } from '../logger';
import { analytics } from '../analytics';

export interface QueryMetrics {
  queryName: string;
  totalExecutions: number;
  totalDuration: number;
  averageDuration: number;
  minDuration: number;
  maxDuration: number;
  errorCount: number;
  lastExecuted: number;
}

export interface PerformanceHealth {
  score: number; // 0-100
  status: 'excellent' | 'good' | 'warning' | 'critical';
  slowQueriesCount: number;
  averageQueryTime: number;
  totalQueries: number;
  errorRate: number;
  recommendations: string[];
}

export interface QueryExecution {
  queryName: string;
  duration: number;
  success: boolean;
  timestamp: number;
  error?: string;
}

/**
 * DatabasePerformance - Monitors and tracks database query performance
 * Provides real-time metrics, health scoring, and optimization recommendations
 */
export class DatabasePerformance {
  private static instance: DatabasePerformance;
  private queryMetrics = new Map<string, QueryMetrics>();
  private recentExecutions: QueryExecution[] = [];

  private readonly maxHistorySize = 1000;
  private readonly slowQueryThreshold = 100; // ms
  private readonly criticalQueryThreshold = 500; // ms

  private constructor() {
    // Private constructor for singleton pattern
  }

  static getInstance(): DatabasePerformance {
    if (!DatabasePerformance.instance) {
      DatabasePerformance.instance = new DatabasePerformance();
    }
    return DatabasePerformance.instance;
  }

  /**
   * Measure and record query performance
   */
  async measureQuery<T>(
    queryName: string,
    queryFn: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    let success = false;
    let error: string | undefined;

    try {
      const result = await queryFn();
      success = true;
      return result;
    } catch (err) {
      success = false;
      error = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      const duration = Date.now() - startTime;
      this.recordExecution(queryName, duration, success, error);
    }
  }

  /**
   * Record query execution for metrics
   */
  recordExecution(
    queryName: string,
    duration: number,
    success: boolean,
    error?: string
  ): void {
    // Update or create query metrics
    const existing = this.queryMetrics.get(queryName);

    if (existing) {
      existing.totalExecutions++;
      existing.totalDuration += duration;
      existing.averageDuration =
        existing.totalDuration / existing.totalExecutions;
      existing.minDuration = Math.min(existing.minDuration, duration);
      existing.maxDuration = Math.max(existing.maxDuration, duration);
      existing.lastExecuted = Date.now();

      if (!success) {
        existing.errorCount++;
      }
    } else {
      this.queryMetrics.set(queryName, {
        queryName,
        totalExecutions: 1,
        totalDuration: duration,
        averageDuration: duration,
        minDuration: duration,
        maxDuration: duration,
        errorCount: success ? 0 : 1,
        lastExecuted: Date.now(),
      });
    }

    // Record in recent executions
    const execution: QueryExecution = {
      queryName,
      duration,
      success,
      timestamp: Date.now(),
      error,
    };

    this.recentExecutions.unshift(execution);

    // Trim history
    if (this.recentExecutions.length > this.maxHistorySize) {
      this.recentExecutions = this.recentExecutions.slice(
        0,
        this.maxHistorySize
      );
    }

    // Log slow queries
    if (duration > this.slowQueryThreshold) {
      const level = duration > this.criticalQueryThreshold ? 'error' : 'warn';
      const logData = {
        query: queryName,
        duration,
        success,
        error,
      };

      if (level === 'error') {
        logger.error(
          'Critical slow query detected',
          new Error(`Slow query: ${queryName} took ${duration}ms`)
        );
      } else {
        logger.warn('Slow query detected', logData);
      }
    }

    // Track analytics
    analytics.track('database_query_executed', {
      query_name: queryName,
      duration,
      success,
      is_slow: duration > this.slowQueryThreshold,
      is_critical: duration > this.criticalQueryThreshold,
    });
  }

  /**
   * Get metrics for a specific query
   */
  getQueryMetrics(queryName: string): QueryMetrics | undefined {
    return this.queryMetrics.get(queryName);
  }

  /**
   * Get all query metrics
   */
  getAllQueryMetrics(): QueryMetrics[] {
    return Array.from(this.queryMetrics.values());
  }

  /**
   * Get recent query executions
   */
  getRecentExecutions(limit = 50): QueryExecution[] {
    return this.recentExecutions.slice(0, limit);
  }

  /**
   * Get slow queries
   */
  getSlowQueries(threshold?: number): QueryExecution[] {
    const thresholdMs = threshold || this.slowQueryThreshold;
    return this.recentExecutions.filter(
      execution => execution.duration > thresholdMs
    );
  }

  /**
   * Get failed queries
   */
  getFailedQueries(): QueryExecution[] {
    return this.recentExecutions.filter(execution => !execution.success);
  }

  /**
   * Calculate overall performance health
   */
  getHealthMetrics(): PerformanceHealth {
    const totalQueries = this.recentExecutions.length;
    const failedQueries = this.getFailedQueries().length;
    const slowQueries = this.getSlowQueries().length;

    const errorRate =
      totalQueries > 0 ? (failedQueries / totalQueries) * 100 : 0;
    const slowQueryRate =
      totalQueries > 0 ? (slowQueries / totalQueries) * 100 : 0;

    const averageQueryTime =
      totalQueries > 0
        ? this.recentExecutions.reduce((sum, exec) => sum + exec.duration, 0) /
          totalQueries
        : 0;

    // Calculate health score (0-100)
    let score = 100;

    // Penalize for slow queries
    score -= slowQueryRate * 0.5; // -0.5 points per % of slow queries

    // Penalize for errors
    score -= errorRate * 2; // -2 points per % error rate

    // Penalize for high average query time
    if (averageQueryTime > 50) {
      score -= Math.min(30, (averageQueryTime - 50) * 0.5);
    }

    score = Math.max(0, Math.min(100, score));

    // Determine status
    let status: PerformanceHealth['status'];
    if (score >= 90) {
      status = 'excellent';
    } else if (score >= 75) {
      status = 'good';
    } else if (score >= 50) {
      status = 'warning';
    } else {
      status = 'critical';
    }

    // Generate recommendations
    const recommendations: string[] = [];

    if (slowQueryRate > 10) {
      recommendations.push(
        `${slowQueryRate.toFixed(1)}% of queries are slow - consider adding indexes or optimizing queries`
      );
    }

    if (errorRate > 5) {
      recommendations.push(
        `${errorRate.toFixed(1)}% error rate - investigate failed queries`
      );
    }

    if (averageQueryTime > 100) {
      recommendations.push(
        `Average query time is ${averageQueryTime.toFixed(1)}ms - consider query optimization`
      );
    }

    if (recommendations.length === 0) {
      recommendations.push('Database performance is optimal');
    }

    return {
      score: Math.round(score),
      status,
      slowQueriesCount: slowQueries,
      averageQueryTime: Math.round(averageQueryTime),
      totalQueries,
      errorRate: Math.round(errorRate * 100) / 100,
      recommendations,
    };
  }

  /**
   * Get top slowest queries
   */
  getTopSlowQueries(limit = 10): QueryMetrics[] {
    return Array.from(this.queryMetrics.values())
      .sort((a, b) => b.averageDuration - a.averageDuration)
      .slice(0, limit);
  }

  /**
   * Get most frequently executed queries
   */
  getMostFrequentQueries(limit = 10): QueryMetrics[] {
    return Array.from(this.queryMetrics.values())
      .sort((a, b) => b.totalExecutions - a.totalExecutions)
      .slice(0, limit);
  }

  /**
   * Generate comprehensive performance report
   */
  generatePerformanceReport(): {
    health: PerformanceHealth;
    topSlowQueries: QueryMetrics[];
    mostFrequentQueries: QueryMetrics[];
    recentFailures: QueryExecution[];
    summary: {
      totalQueries: number;
      uniqueQueries: number;
      avgQueryTime: number;
      slowQueryCount: number;
      errorCount: number;
    };
  } {
    const health = this.getHealthMetrics();
    const topSlowQueries = this.getTopSlowQueries(5);
    const mostFrequentQueries = this.getMostFrequentQueries(5);
    const recentFailures = this.getFailedQueries().slice(0, 10);

    const summary = {
      totalQueries: this.recentExecutions.length,
      uniqueQueries: this.queryMetrics.size,
      avgQueryTime: health.averageQueryTime,
      slowQueryCount: health.slowQueriesCount,
      errorCount: this.getFailedQueries().length,
    };

    // Track report generation
    analytics.track('database_performance_report_generated', {
      health_score: health.score,
      health_status: health.status,
      total_queries: summary.totalQueries,
      unique_queries: summary.uniqueQueries,
      slow_queries: summary.slowQueryCount,
      error_count: summary.errorCount,
    });

    return {
      health,
      topSlowQueries,
      mostFrequentQueries,
      recentFailures,
      summary,
    };
  }

  /**
   * Reset all metrics and history
   */
  reset(): void {
    this.queryMetrics.clear();
    this.recentExecutions = [];

    logger.info('Database performance metrics reset');

    analytics.track('database_performance_metrics_reset', {
      timestamp: Date.now(),
    });
  }

  /**
   * Clear old data beyond retention period
   */
  cleanup(retentionHours = 24): void {
    const cutoffTime = Date.now() - retentionHours * 60 * 60 * 1000;

    // Clean recent executions
    const beforeCount = this.recentExecutions.length;
    this.recentExecutions = this.recentExecutions.filter(
      execution => execution.timestamp > cutoffTime
    );
    const afterCount = this.recentExecutions.length;

    logger.info('Database performance metrics cleaned up', {
      retention_hours: retentionHours,
      records_removed: beforeCount - afterCount,
      records_remaining: afterCount,
    });
  }
}

/**
 * Export singleton instance
 */
export const databasePerformanceService = DatabasePerformance.getInstance();
