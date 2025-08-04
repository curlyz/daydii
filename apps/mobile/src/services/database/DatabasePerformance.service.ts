import { getDb } from '../../db/database';
import { logger } from '../logger';

export interface QueryPerformanceMetrics {
  query: string;
  executionTime: number;
  timestamp: Date;
  params?: unknown[];
  result?: {
    rowCount: number;
    affectedRows?: number;
  };
}

export interface DatabaseHealthMetrics {
  totalQueries: number;
  averageQueryTime: number;
  slowQueries: QueryPerformanceMetrics[];
  queryFrequency: Record<string, number>;
  indexUsage: Record<string, number>;
  lastHealthCheck: Date;
}

/**
 * Database Performance Monitoring Service
 *
 * Tracks query performance, identifies slow queries, monitors index usage,
 * and provides database health metrics for optimization.
 */
export class DatabasePerformanceService {
  private static instance: DatabasePerformanceService;
  private queryMetrics: QueryPerformanceMetrics[] = [];
  private readonly SLOW_QUERY_THRESHOLD = 100; // milliseconds
  private readonly MAX_METRICS_HISTORY = 1000;
  private readonly PERFORMANCE_CHECK_INTERVAL = 30000; // 30 seconds

  private constructor() {
    this.startPerformanceMonitoring();
  }

  static getInstance(): DatabasePerformanceService {
    if (!DatabasePerformanceService.instance) {
      DatabasePerformanceService.instance = new DatabasePerformanceService();
    }
    return DatabasePerformanceService.instance;
  }

  /**
   * Wrap database query execution with performance monitoring
   */
  async measureQuery<T>(
    queryName: string,
    queryExecutor: () => Promise<T>,
    params?: unknown[]
  ): Promise<T> {
    const startTime = performance.now();

    try {
      const result = await queryExecutor();
      const executionTime = performance.now() - startTime;

      // Record metrics
      this.recordQueryMetrics({
        query: queryName,
        executionTime,
        timestamp: new Date(),
        params,
        result: {
          rowCount: Array.isArray(result) ? result.length : 1,
        },
      });

      // Log slow queries in development
      if (__DEV__ && executionTime > this.SLOW_QUERY_THRESHOLD) {
        logger.warn('Slow query detected', {
          query: queryName,
          executionTime: `${executionTime.toFixed(2)}ms`,
          params,
        });
      }

      return result;
    } catch (error) {
      const executionTime = performance.now() - startTime;

      // Record failed query metrics
      this.recordQueryMetrics({
        query: queryName,
        executionTime,
        timestamp: new Date(),
        params,
      });

      // Log query errors with performance context
      logger.error('Database query failed', {
        query: queryName,
        executionTime: `${executionTime.toFixed(2)}ms`,
        error: error instanceof Error ? error.message : String(error),
        params,
      });

      throw error;
    }
  }

  /**
   * Get current database health metrics
   */
  getHealthMetrics(): DatabaseHealthMetrics {
    const now = new Date();
    const recentMetrics = this.queryMetrics.filter(
      m => now.getTime() - m.timestamp.getTime() < 5 * 60 * 1000 // Last 5 minutes
    );

    const totalQueries = recentMetrics.length;
    const averageQueryTime =
      totalQueries > 0
        ? recentMetrics.reduce((sum, m) => sum + m.executionTime, 0) /
          totalQueries
        : 0;

    const slowQueries = recentMetrics
      .filter(m => m.executionTime > this.SLOW_QUERY_THRESHOLD)
      .sort((a, b) => b.executionTime - a.executionTime)
      .slice(0, 10); // Top 10 slowest

    const queryFrequency = recentMetrics.reduce(
      (acc, m) => {
        acc[m.query] = (acc[m.query] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    return {
      totalQueries,
      averageQueryTime,
      slowQueries,
      queryFrequency,
      indexUsage: {}, // TODO: Implement index usage tracking
      lastHealthCheck: now,
    };
  }

  /**
   * Get query performance statistics
   */
  getQueryStats(queryName?: string): {
    totalExecutions: number;
    averageTime: number;
    minTime: number;
    maxTime: number;
    slowestQuery: QueryPerformanceMetrics | null;
  } {
    const filteredMetrics = queryName
      ? this.queryMetrics.filter(m => m.query === queryName)
      : this.queryMetrics;

    if (filteredMetrics.length === 0) {
      return {
        totalExecutions: 0,
        averageTime: 0,
        minTime: 0,
        maxTime: 0,
        slowestQuery: null,
      };
    }

    const executionTimes = filteredMetrics.map(m => m.executionTime);
    const slowestQuery = filteredMetrics.reduce((slowest, current) =>
      current.executionTime > slowest.executionTime ? current : slowest
    );

    return {
      totalExecutions: filteredMetrics.length,
      averageTime:
        executionTimes.reduce((sum, time) => sum + time, 0) /
        executionTimes.length,
      minTime: Math.min(...executionTimes),
      maxTime: Math.max(...executionTimes),
      slowestQuery,
    };
  }

  /**
   * Analyze query patterns and provide optimization suggestions
   */
  async analyzeQueryPatterns(): Promise<{
    suggestions: string[];
    criticalIssues: string[];
    indexRecommendations: string[];
  }> {
    const healthMetrics = this.getHealthMetrics();
    const suggestions: string[] = [];
    const criticalIssues: string[] = [];
    const indexRecommendations: string[] = [];

    // Analyze slow queries
    if (healthMetrics.slowQueries.length > 0) {
      criticalIssues.push(
        `${healthMetrics.slowQueries.length} slow queries detected (>${this.SLOW_QUERY_THRESHOLD}ms)`
      );

      // Group slow queries by type
      const slowQueryTypes = healthMetrics.slowQueries.reduce(
        (acc, query) => {
          const type = query.query.split('_')[0];
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      );

      Object.entries(slowQueryTypes).forEach(([type, count]) => {
        if (count > 2) {
          indexRecommendations.push(
            `Consider adding composite indexes for ${type} queries (${count} slow queries)`
          );
        }
      });
    }

    // Analyze query frequency
    const highFrequencyQueries = Object.entries(healthMetrics.queryFrequency)
      .filter(([, count]) => count > 10)
      .sort(([, a], [, b]) => b - a);

    if (highFrequencyQueries.length > 0) {
      suggestions.push(
        'High-frequency queries detected - consider implementing result caching'
      );
      highFrequencyQueries.slice(0, 3).forEach(([query, count]) => {
        suggestions.push(
          `Query "${query}" executed ${count} times - prime candidate for caching`
        );
      });
    }

    // Analyze average performance
    if (healthMetrics.averageQueryTime > 50) {
      criticalIssues.push(
        `Average query time is ${healthMetrics.averageQueryTime.toFixed(2)}ms - consider query optimization`
      );
    }

    return {
      suggestions,
      criticalIssues,
      indexRecommendations,
    };
  }

  /**
   * Check if specific indexes exist and are being used effectively
   */
  async checkIndexUsage(): Promise<
    {
      indexName: string;
      tableName: string;
      isUsed: boolean;
      estimatedImprovement?: string;
    }[]
  > {
    try {
      const db = getDb();

      // Get all indexes from SQLite
      const indexes = await db.all(`
        SELECT name, tbl_name, sql 
        FROM sqlite_master 
        WHERE type = 'index' 
        AND name NOT LIKE 'sqlite_%'
        ORDER BY tbl_name, name
      `);

      return (indexes as any[]).map(index => ({
        indexName: index.name,
        tableName: index.tbl_name,
        isUsed: true, // SQLite doesn't provide usage stats easily
        estimatedImprovement: this.estimateIndexImprovement(index.name),
      }));
    } catch (error) {
      logger.error('Failed to check index usage', error);
      return [];
    }
  }

  /**
   * Generate database performance report
   */
  async generatePerformanceReport(): Promise<{
    summary: {
      status: 'excellent' | 'good' | 'needs_attention' | 'critical';
      score: number;
      message: string;
    };
    metrics: DatabaseHealthMetrics;
    analysis: Awaited<ReturnType<typeof this.analyzeQueryPatterns>>;
    indexStatus: Awaited<ReturnType<typeof this.checkIndexUsage>>;
  }> {
    const metrics = this.getHealthMetrics();
    const analysis = await this.analyzeQueryPatterns();
    const indexStatus = await this.checkIndexUsage();

    // Calculate performance score (0-100)
    let score = 100;

    // Deduct points for slow queries
    score -= Math.min(30, metrics.slowQueries.length * 5);

    // Deduct points for high average query time
    if (metrics.averageQueryTime > 100) {
      score -= 25;
    } else if (metrics.averageQueryTime > 50) {
      score -= 15;
    } else if (metrics.averageQueryTime > 25) {
      score -= 5;
    }

    // Deduct points for critical issues
    score -= analysis.criticalIssues.length * 10;

    // Determine status and message
    let status: 'excellent' | 'good' | 'needs_attention' | 'critical';
    let message: string;

    if (score >= 90) {
      status = 'excellent';
      message =
        'Database performance is excellent. All queries are running efficiently.';
    } else if (score >= 75) {
      status = 'good';
      message =
        'Database performance is good with minor optimization opportunities.';
    } else if (score >= 50) {
      status = 'needs_attention';
      message =
        'Database performance needs attention. Several optimization opportunities identified.';
    } else {
      status = 'critical';
      message =
        'Database performance is critical. Immediate optimization required.';
    }

    return {
      summary: { status, score, message },
      metrics,
      analysis,
      indexStatus,
    };
  }

  /**
   * Clear performance metrics history
   */
  clearMetrics(): void {
    this.queryMetrics = [];
    logger.info('Database performance metrics cleared');
  }

  /**
   * Private helper methods
   */
  private recordQueryMetrics(metrics: QueryPerformanceMetrics): void {
    this.queryMetrics.push(metrics);

    // Keep only recent metrics to prevent memory bloat
    if (this.queryMetrics.length > this.MAX_METRICS_HISTORY) {
      this.queryMetrics = this.queryMetrics.slice(
        -this.MAX_METRICS_HISTORY / 2
      );
    }
  }

  private startPerformanceMonitoring(): void {
    // Periodic health checks
    setInterval(() => {
      this.performHealthCheck();
    }, this.PERFORMANCE_CHECK_INTERVAL);
  }

  private async performHealthCheck(): Promise<void> {
    try {
      const healthMetrics = this.getHealthMetrics();

      // Log critical performance issues
      if (healthMetrics.slowQueries.length > 5) {
        logger.warn('Multiple slow queries detected', {
          count: healthMetrics.slowQueries.length,
          averageTime: `${healthMetrics.averageQueryTime.toFixed(2)}ms`,
        });
      }

      // Log high query volume
      if (healthMetrics.totalQueries > 100) {
        logger.info('High database activity detected', {
          totalQueries: healthMetrics.totalQueries,
          averageTime: `${healthMetrics.averageQueryTime.toFixed(2)}ms`,
        });
      }
    } catch (error) {
      logger.error('Database health check failed', error);
    }
  }

  private estimateIndexImprovement(indexName: string): string {
    // Simple heuristic based on index name patterns
    if (indexName.includes('user_id')) {
      return 'High - User-scoped queries are very common';
    } else if (indexName.includes('status')) {
      return 'Medium - Status filtering is frequently used';
    } else if (indexName.includes('date') || indexName.includes('time')) {
      return 'Medium - Time-based queries benefit from indexing';
    } else {
      return 'Low - Specialized index for specific use cases';
    }
  }
}

// Export singleton instance
export const databasePerformanceService =
  DatabasePerformanceService.getInstance();
