import { getDb } from '../../db/database';
import {
  alarms,
  users,
  habits,
  habitCompletions,
  smartAlarms,
  sleepProfiles,
} from '../../db/schema';
import { generateId } from '../../utils/idGenerator';
import { AlarmService } from './Alarm.service';
import { OptimizedAlarmService } from './OptimizedAlarm.service';
import { databasePerformanceService } from './DatabasePerformance.service';
import { queryCacheService } from './QueryCache.service';
import { logger } from '../logger';

export interface BenchmarkResult {
  testName: string;
  executionTime: number;
  operations: number;
  operationsPerSecond: number;
  memoryUsage?: number;
  cacheHitRate?: number;
  error?: string;
}

export interface BenchmarkSuite {
  name: string;
  description: string;
  results: BenchmarkResult[];
  totalTime: number;
  summary: {
    avgOpsPerSecond: number;
    bestTest: string;
    worstTest: string;
    improvementFactor?: number;
  };
}

/**
 * Database Performance Benchmarking Service
 *
 * Provides comprehensive performance testing and comparison between
 * optimized and unoptimized query patterns.
 */
export class DatabaseBenchmarkService {
  private static instance: DatabaseBenchmarkService;
  private testUserId = 'benchmark-user-' + Date.now();
  private testData: {
    alarmIds: string[];
    habitIds: string[];
  } = {
    alarmIds: [],
    habitIds: [],
  };

  private constructor() {}

  static getInstance(): DatabaseBenchmarkService {
    if (!DatabaseBenchmarkService.instance) {
      DatabaseBenchmarkService.instance = new DatabaseBenchmarkService();
    }
    return DatabaseBenchmarkService.instance;
  }

  /**
   * Run complete database performance benchmark suite
   */
  async runFullBenchmark(): Promise<{
    unoptimized: BenchmarkSuite;
    optimized: BenchmarkSuite;
    comparison: {
      improvementFactor: number;
      fasterOperations: string[];
      recommendations: string[];
    };
  }> {
    logger.info('Starting comprehensive database performance benchmark...');

    // Setup test data
    await this.setupTestData();

    try {
      // Run unoptimized tests
      const unoptimized = await this.runUnoptimizedSuite();

      // Clear cache between suites
      queryCacheService.clear();

      // Run optimized tests
      const optimized = await this.runOptimizedSuite();

      // Generate comparison analysis
      const comparison = this.generateComparison(unoptimized, optimized);

      logger.info('Database benchmark completed', {
        unoptimizedTime: `${unoptimized.totalTime.toFixed(2)}ms`,
        optimizedTime: `${optimized.totalTime.toFixed(2)}ms`,
        improvementFactor: `${comparison.improvementFactor.toFixed(2)}x`,
      });

      return {
        unoptimized,
        optimized,
        comparison,
      };
    } finally {
      // Cleanup test data
      await this.cleanupTestData();
    }
  }

  /**
   * Run specific performance test for a single operation
   */
  async benchmarkOperation(
    operationName: string,
    operation: () => Promise<unknown>,
    iterations = 100
  ): Promise<BenchmarkResult> {
    const startTime = performance.now();
    const startMemory = this.getMemoryUsage();
    let error: string | undefined;

    try {
      for (let i = 0; i < iterations; i++) {
        await operation();
      }
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }

    const endTime = performance.now();
    const endMemory = this.getMemoryUsage();
    const executionTime = endTime - startTime;

    return {
      testName: operationName,
      executionTime,
      operations: error ? 0 : iterations,
      operationsPerSecond: error ? 0 : (iterations / executionTime) * 1000,
      memoryUsage: endMemory - startMemory,
      cacheHitRate: queryCacheService.getMetrics().hitRate,
      error,
    };
  }

  /**
   * Compare query execution plans (SQLite specific)
   */
  async analyzeQueryPlans(): Promise<{
    plans: Array<{
      query: string;
      plan: string;
      usesIndex: boolean;
      estimatedCost: number;
    }>;
    recommendations: string[];
  }> {
    const db = getDb();
    const plans = [];
    const recommendations = [];

    // Common query patterns to analyze
    const queries = [
      {
        name: 'getUserAlarms',
        sql: `SELECT * FROM alarms WHERE user_id = '${this.testUserId}' ORDER BY time DESC`,
      },
      {
        name: 'getActiveAlarms',
        sql: `SELECT * FROM alarms WHERE user_id = '${this.testUserId}' AND enabled = 1 ORDER BY time DESC`,
      },
      {
        name: 'getTodaysAlarms',
        sql: `SELECT * FROM alarms WHERE user_id = '${this.testUserId}' AND enabled = 1 AND JSON_EXTRACT(days, '$') LIKE '%1%'`,
      },
      {
        name: 'getAlarmStats',
        sql: `SELECT COUNT(*) as total, SUM(CASE WHEN enabled = 1 THEN 1 ELSE 0 END) as active FROM alarms WHERE user_id = '${this.testUserId}'`,
      },
    ];

    for (const query of queries) {
      try {
        const planResult = await db.all(`EXPLAIN QUERY PLAN ${query.sql}`);
        const plan = planResult.map((row: any) => row.detail).join(' -> ');

        const usesIndex = plan.toLowerCase().includes('using index');
        const hasScan = plan.toLowerCase().includes('scan');

        // Rough cost estimation based on plan characteristics
        let estimatedCost = 1;
        if (hasScan && !usesIndex) {
          estimatedCost = 10;
        }
        if (plan.includes('temp')) {
          estimatedCost *= 2;
        }
        if (plan.includes('sort')) {
          estimatedCost *= 1.5;
        }

        plans.push({
          query: query.name,
          plan,
          usesIndex,
          estimatedCost,
        });

        // Generate recommendations
        if (!usesIndex && hasScan) {
          recommendations.push(
            `Query '${query.name}' performs table scan - consider adding index`
          );
        }
        if (estimatedCost > 5) {
          recommendations.push(
            `Query '${query.name}' has high estimated cost (${estimatedCost}) - optimization needed`
          );
        }
      } catch (error) {
        logger.warn('Failed to analyze query plan', {
          query: query.name,
          error,
        });
      }
    }

    return { plans, recommendations };
  }

  /**
   * Test index effectiveness
   */
  async testIndexEffectiveness(): Promise<{
    indexTests: Array<{
      indexName: string;
      withIndex: number;
      withoutIndex: number;
      improvementFactor: number;
    }>;
    summary: {
      averageImprovement: number;
      mostEffectiveIndex: string;
      leastEffectiveIndex: string;
    };
  }> {
    const db = getDb();
    const indexTests = [];

    // Test critical composite indexes
    const indexesToTest = [
      {
        name: 'idx_alarms_user_enabled',
        testQuery: `SELECT * FROM alarms WHERE user_id = '${this.testUserId}' AND enabled = 1`,
        dropSql: 'DROP INDEX IF EXISTS idx_alarms_user_enabled',
        createSql:
          'CREATE INDEX idx_alarms_user_enabled ON alarms(user_id, enabled)',
      },
      {
        name: 'idx_alarms_user_enabled_time',
        testQuery: `SELECT * FROM alarms WHERE user_id = '${this.testUserId}' AND enabled = 1 ORDER BY time`,
        dropSql: 'DROP INDEX IF EXISTS idx_alarms_user_enabled_time',
        createSql:
          'CREATE INDEX idx_alarms_user_enabled_time ON alarms(user_id, enabled, time)',
      },
    ];

    for (const indexTest of indexesToTest) {
      try {
        // Test with index
        const withIndexTime = await this.timeQuery(indexTest.testQuery, 50);

        // Drop index and test without
        await db.execAsync(indexTest.dropSql);
        const withoutIndexTime = await this.timeQuery(indexTest.testQuery, 50);

        // Recreate index
        await db.execAsync(indexTest.createSql);

        const improvementFactor = withoutIndexTime / withIndexTime;

        indexTests.push({
          indexName: indexTest.name,
          withIndex: withIndexTime,
          withoutIndex: withoutIndexTime,
          improvementFactor,
        });
      } catch (error) {
        logger.error('Index effectiveness test failed', {
          index: indexTest.name,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    // Calculate summary
    const improvements = indexTests.map(t => t.improvementFactor);
    const averageImprovement =
      improvements.length > 0
        ? improvements.reduce((sum, imp) => sum + imp, 0) / improvements.length
        : 1;

    const mostEffective = indexTests.reduce(
      (best, current) =>
        current.improvementFactor > best.improvementFactor ? current : best,
      indexTests[0] || { indexName: 'none', improvementFactor: 1 }
    );

    const leastEffective = indexTests.reduce(
      (worst, current) =>
        current.improvementFactor < worst.improvementFactor ? current : worst,
      indexTests[0] || { indexName: 'none', improvementFactor: 1 }
    );

    return {
      indexTests,
      summary: {
        averageImprovement,
        mostEffectiveIndex: mostEffective.indexName,
        leastEffectiveIndex: leastEffective.indexName,
      },
    };
  }

  /**
   * Private helper methods
   */
  private async runUnoptimizedSuite(): Promise<BenchmarkSuite> {
    const results: BenchmarkResult[] = [];
    const startTime = performance.now();

    // Test original AlarmService methods
    results.push(
      await this.benchmarkOperation(
        'getUserAlarms_unoptimized',
        () => AlarmService.getUserAlarms(this.testUserId),
        100
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getActiveAlarms_unoptimized',
        () => AlarmService.getActiveAlarms(this.testUserId),
        100
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getTodaysAlarms_unoptimized',
        () => AlarmService.getTodaysAlarms(this.testUserId),
        50
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getNextAlarm_unoptimized',
        () => AlarmService.getNextAlarm(this.testUserId),
        50
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getAlarmStats_unoptimized',
        () => AlarmService.getAlarmStats(this.testUserId),
        20
      )
    );

    results.push(
      await this.benchmarkOperation(
        'searchAlarms_unoptimized',
        () => AlarmService.searchAlarms(this.testUserId, 'morning'),
        30
      )
    );

    const totalTime = performance.now() - startTime;
    const avgOpsPerSecond =
      results.reduce((sum, r) => sum + r.operationsPerSecond, 0) /
      results.length;
    const bestTest = results.reduce((best, current) =>
      current.operationsPerSecond > best.operationsPerSecond ? current : best
    );
    const worstTest = results.reduce((worst, current) =>
      current.operationsPerSecond < worst.operationsPerSecond ? current : worst
    );

    return {
      name: 'Unoptimized AlarmService',
      description:
        'Original service implementation with N+1 queries and no caching',
      results,
      totalTime,
      summary: {
        avgOpsPerSecond,
        bestTest: bestTest.testName,
        worstTest: worstTest.testName,
      },
    };
  }

  private async runOptimizedSuite(): Promise<BenchmarkSuite> {
    const results: BenchmarkResult[] = [];
    const startTime = performance.now();

    // Warm up cache first
    await OptimizedAlarmService.warmupCache(this.testUserId);

    // Test optimized AlarmService methods
    results.push(
      await this.benchmarkOperation(
        'getUserAlarms_optimized',
        () => OptimizedAlarmService.getUserAlarms(this.testUserId),
        100
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getActiveAlarms_optimized',
        () => OptimizedAlarmService.getActiveAlarms(this.testUserId),
        100
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getTodaysAlarms_optimized',
        () => OptimizedAlarmService.getTodaysAlarms(this.testUserId),
        50
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getNextAlarm_optimized',
        () => OptimizedAlarmService.getNextAlarm(this.testUserId),
        50
      )
    );

    results.push(
      await this.benchmarkOperation(
        'getAlarmStats_optimized',
        () => OptimizedAlarmService.getAlarmStats(this.testUserId),
        20
      )
    );

    results.push(
      await this.benchmarkOperation(
        'searchAlarms_optimized',
        () => OptimizedAlarmService.searchAlarms(this.testUserId, 'morning'),
        30
      )
    );

    const totalTime = performance.now() - startTime;
    const avgOpsPerSecond =
      results.reduce((sum, r) => sum + r.operationsPerSecond, 0) /
      results.length;
    const bestTest = results.reduce((best, current) =>
      current.operationsPerSecond > best.operationsPerSecond ? current : best
    );
    const worstTest = results.reduce((worst, current) =>
      current.operationsPerSecond < worst.operationsPerSecond ? current : worst
    );

    return {
      name: 'Optimized AlarmService',
      description:
        'Performance-optimized service with composite indexes, caching, and efficient queries',
      results,
      totalTime,
      summary: {
        avgOpsPerSecond,
        bestTest: bestTest.testName,
        worstTest: worstTest.testName,
      },
    };
  }

  private generateComparison(
    unoptimized: BenchmarkSuite,
    optimized: BenchmarkSuite
  ) {
    const improvementFactor =
      unoptimized.summary.avgOpsPerSecond > 0
        ? optimized.summary.avgOpsPerSecond /
          unoptimized.summary.avgOpsPerSecond
        : 1;

    const fasterOperations: string[] = [];
    const recommendations: string[] = [];

    // Compare individual operations
    for (const unoptResult of unoptimized.results) {
      const testBaseName = unoptResult.testName.replace('_unoptimized', '');
      const optResult = optimized.results.find(
        r => r.testName.replace('_optimized', '') === testBaseName
      );

      if (
        optResult &&
        optResult.operationsPerSecond > unoptResult.operationsPerSecond
      ) {
        const improvement =
          optResult.operationsPerSecond / unoptResult.operationsPerSecond;
        fasterOperations.push(
          `${testBaseName}: ${improvement.toFixed(2)}x faster (${optResult.operationsPerSecond.toFixed(0)} vs ${unoptResult.operationsPerSecond.toFixed(0)} ops/sec)`
        );
      }
    }

    // Generate recommendations
    if (improvementFactor > 2) {
      recommendations.push(
        'Significant performance improvements achieved - adopt optimized service'
      );
    }
    if (improvementFactor < 1.2) {
      recommendations.push(
        'Minimal improvement - review optimization strategies'
      );
    }

    const cacheHitRate = queryCacheService.getMetrics().hitRate;
    if (cacheHitRate > 80) {
      recommendations.push(
        `Excellent cache hit rate (${cacheHitRate.toFixed(1)}%) - caching strategy is effective`
      );
    } else if (cacheHitRate < 50) {
      recommendations.push(
        `Low cache hit rate (${cacheHitRate.toFixed(1)}%) - review cache TTL and patterns`
      );
    }

    return {
      improvementFactor,
      fasterOperations,
      recommendations,
    };
  }

  private async setupTestData(): Promise<void> {
    const db = getDb();

    // Create test user
    await db.insert(users).values({
      id: this.testUserId,
      name: 'Benchmark User',
      email: 'benchmark@test.com',
      timezone: 'UTC',
    });

    // Create test alarms
    const testAlarms = Array.from({ length: 50 }, (_, i) => ({
      id: generateId('alarm'),
      userId: this.testUserId,
      title: `Test Alarm ${i + 1}`,
      time: `${String(Math.floor(i / 2) + 6).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
      days: JSON.stringify([0, 1, 2, 3, 4, 5, 6]),
      enabled: i % 3 !== 0, // ~66% enabled
      soundFile:
        i % 3 === 0
          ? 'morning.mp3'
          : i % 3 === 1
            ? 'gentle.mp3'
            : 'classic.mp3',
      volume: 0.8,
      vibrate: true,
      snoozeEnabled: true,
      snoozeDuration: 5,
      gradualWakeup: false,
      isSmartAlarm: false,
    }));

    await db.insert(alarms).values(testAlarms);
    this.testData.alarmIds = testAlarms.map(a => a.id);

    // Create some habits for comprehensive testing
    const testHabits = Array.from({ length: 20 }, (_, i) => ({
      id: generateId('habit'),
      userId: this.testUserId,
      name: `Test Habit ${i + 1}`,
      description: `Description for habit ${i + 1}`,
      category:
        i % 4 === 0
          ? 'health'
          : i % 4 === 1
            ? 'productivity'
            : i % 4 === 2
              ? 'mindfulness'
              : 'custom',
      targetFrequency: 'daily',
      targetCount: 1,
      streak: Math.floor(Math.random() * 30),
      longestStreak: Math.floor(Math.random() * 60),
      totalCompletions: Math.floor(Math.random() * 200),
      isActive: i % 5 !== 0,
    }));

    await db.insert(habits).values(testHabits);
    this.testData.habitIds = testHabits.map(h => h.id);

    logger.info('Test data setup completed', {
      alarms: this.testData.alarmIds.length,
      habits: this.testData.habitIds.length,
    });
  }

  private async cleanupTestData(): Promise<void> {
    const db = getDb();

    // Delete test data
    if (this.testData.alarmIds.length > 0) {
      await db.delete(alarms).where(alarms.userId.in([this.testUserId]));
    }
    if (this.testData.habitIds.length > 0) {
      await db.delete(habits).where(habits.userId.in([this.testUserId]));
    }
    await db.delete(users).where(users.id.eq(this.testUserId));

    logger.info('Test data cleanup completed');
  }

  private async timeQuery(sql: string, iterations = 10): Promise<number> {
    const db = getDb();
    const startTime = performance.now();

    for (let i = 0; i < iterations; i++) {
      await db.execAsync(sql);
    }

    return (performance.now() - startTime) / iterations;
  }

  private getMemoryUsage(): number {
    // In a real environment, you'd use proper memory monitoring
    // This is a simplified estimation
    if (global.gc && typeof global.gc === 'function') {
      global.gc();
    }
    return process.memoryUsage?.()?.heapUsed || 0;
  }
}

// Export singleton instance
export const databaseBenchmarkService = DatabaseBenchmarkService.getInstance();
