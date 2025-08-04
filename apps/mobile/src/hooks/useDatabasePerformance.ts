import { useState, useEffect, useCallback } from 'react';
import {
  databasePerformanceService,
  type DatabaseHealthMetrics,
} from '../services/database/DatabasePerformance.service';
import {
  queryCacheService,
  type CacheMetrics,
} from '../services/database/QueryCache.service';
import {
  databaseBenchmarkService,
  type BenchmarkSuite,
} from '../services/database/DatabaseBenchmark.service';
import { logger } from '@/services/logger';

export interface DatabasePerformanceState {
  healthMetrics: DatabaseHealthMetrics | null;
  cacheMetrics: CacheMetrics | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export interface BenchmarkState {
  isRunning: boolean;
  progress: number;
  results: {
    unoptimized?: BenchmarkSuite;
    optimized?: BenchmarkSuite;
    comparison?: {
      improvementFactor: number;
      fasterOperations: string[];
      recommendations: string[];
    };
  } | null;
  error: string | null;
}

/**
 * Hook for monitoring database performance in real-time
 *
 * Provides health metrics, cache statistics, and benchmarking capabilities
 * for debugging and performance optimization.
 */
export function useDatabasePerformance(
  autoRefresh = true,
  refreshInterval = 30000
) {
  const [state, setState] = useState<DatabasePerformanceState>({
    healthMetrics: null,
    cacheMetrics: null,
    isLoading: false,
    error: null,
    lastUpdated: null,
  });

  const fetchMetrics = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const [healthMetrics, cacheMetrics] = await Promise.all([
        Promise.resolve(databasePerformanceService.getHealthMetrics()),
        Promise.resolve(queryCacheService.getMetrics()),
      ]);

      setState(prev => ({
        ...prev,
        healthMetrics,
        cacheMetrics,
        isLoading: false,
        lastUpdated: new Date(),
      }));
    } catch (error) {
      setState(prev => ({
        ...prev,
        error:
          error instanceof Error ? error.message : 'Failed to fetch metrics',
        isLoading: false,
      }));
    }
  }, []);

  const clearCache = useCallback(() => {
    queryCacheService.clear();
    fetchMetrics(); // Refresh after clearing
  }, [fetchMetrics]);

  const clearMetrics = useCallback(() => {
    databasePerformanceService.clearMetrics();
    fetchMetrics(); // Refresh after clearing
  }, [fetchMetrics]);

  useEffect(() => {
    fetchMetrics();

    if (autoRefresh) {
      const interval = setInterval(fetchMetrics, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchMetrics, autoRefresh, refreshInterval]);

  return {
    ...state,
    refetch: fetchMetrics,
    clearCache,
    clearMetrics,
  };
}

/**
 * Hook for running database performance benchmarks
 */
export function useDatabaseBenchmark() {
  const [state, setState] = useState<BenchmarkState>({
    isRunning: false,
    progress: 0,
    results: null,
    error: null,
  });

  const runBenchmark = useCallback(async () => {
    setState({
      isRunning: true,
      progress: 0,
      results: null,
      error: null,
    });

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setState(prev => ({
          ...prev,
          progress: Math.min(prev.progress + 10, 90),
        }));
      }, 500);

      const results = await databaseBenchmarkService.runFullBenchmark();

      clearInterval(progressInterval);

      setState({
        isRunning: false,
        progress: 100,
        results,
        error: null,
      });
    } catch (error) {
      setState({
        isRunning: false,
        progress: 0,
        results: null,
        error: error instanceof Error ? error.message : 'Benchmark failed',
      });
    }
  }, []);

  const clearResults = useCallback(() => {
    setState({
      isRunning: false,
      progress: 0,
      results: null,
      error: null,
    });
  }, []);

  return {
    ...state,
    runBenchmark,
    clearResults,
  };
}

/**
 * Hook for analyzing query performance patterns
 */
export function useQueryAnalysis() {
  const [analysisData, setAnalysisData] = useState<{
    queryStats: Record<
      string,
      {
        totalExecutions: number;
        averageTime: number;
        minTime: number;
        maxTime: number;
        slowestQuery: any;
      }
    >;
    suggestions: string[];
    criticalIssues: string[];
    indexRecommendations: string[];
    isLoading: boolean;
    error: string | null;
  }>({
    queryStats: {},
    suggestions: [],
    criticalIssues: [],
    indexRecommendations: [],
    isLoading: false,
    error: null,
  });

  const analyzePerformance = useCallback(async () => {
    setAnalysisData(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      // Get overall query statistics
      const overallStats = databasePerformanceService.getQueryStats();

      // Get analysis recommendations
      const analysis = await databasePerformanceService.analyzeQueryPatterns();

      // For demo purposes, create some sample query stats
      const queryStats = {
        getUserAlarms:
          databasePerformanceService.getQueryStats('getUserAlarms'),
        getTodaysAlarms:
          databasePerformanceService.getQueryStats('getTodaysAlarms'),
        getAlarmStats:
          databasePerformanceService.getQueryStats('getAlarmStats'),
      };

      setAnalysisData({
        queryStats,
        suggestions: analysis.suggestions,
        criticalIssues: analysis.criticalIssues,
        indexRecommendations: analysis.indexRecommendations,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      setAnalysisData(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Analysis failed',
        isLoading: false,
      }));
    }
  }, []);

  return {
    ...analysisData,
    analyze: analyzePerformance,
  };
}

/**
 * Hook for real-time database health monitoring
 */
export function useDatabaseHealth() {
  const [healthStatus, setHealthStatus] = useState<{
    status: 'excellent' | 'good' | 'warning' | 'critical';
    score: number;
    issues: string[];
    recommendations: string[];
    lastCheck: Date | null;
    isChecking: boolean;
  }>({
    status: 'good',
    score: 85,
    issues: [],
    recommendations: [],
    lastCheck: null,
    isChecking: false,
  });

  const checkHealth = useCallback(async () => {
    setHealthStatus(prev => ({ ...prev, isChecking: true }));

    try {
      const report =
        await databasePerformanceService.generatePerformanceReport();

      setHealthStatus({
        status: report.summary.status,
        score: report.summary.score,
        issues: report.analysis.criticalIssues,
        recommendations: [
          ...report.analysis.suggestions,
          ...report.analysis.indexRecommendations,
        ],
        lastCheck: new Date(),
        isChecking: false,
      });
    } catch (error) {
      setHealthStatus(prev => ({
        ...prev,
        status: 'critical',
        issues: [
          error instanceof Error ? error.message : 'Health check failed',
        ],
        isChecking: false,
      }));
    }
  }, []);

  useEffect(() => {
    checkHealth();

    // Check health every 2 minutes
    const interval = setInterval(checkHealth, 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, [checkHealth]);

  return {
    ...healthStatus,
    checkHealth,
  };
}

/**
 * Utility hook for performance debugging in development
 */
export function usePerformanceDebug() {
  const performance = useDatabasePerformance(true, 10000); // Faster refresh for debugging
  const benchmark = useDatabaseBenchmark();
  const analysis = useQueryAnalysis();
  const health = useDatabaseHealth();

  const generateReport = useCallback(async () => {
    if (__DEV__) {
      logger.debug('🔍 Database Performance Report');
      logger.debug('📊 Health Status', {
        status: health.status,
        score: health.score,
      });

      if (performance.healthMetrics) {
        logger.debug('⚡ Performance Metrics', {
          totalQueries: performance.healthMetrics.totalQueries,
          averageTime: `${performance.healthMetrics.averageQueryTime.toFixed(2)}ms`,
          slowQueries: performance.healthMetrics.slowQueries.length,
        });
      }

      if (performance.cacheMetrics) {
        logger.debug('💾 Cache Metrics', {
          hitRate: `${performance.cacheMetrics.hitRate.toFixed(1)}%`,
          totalEntries: performance.cacheMetrics.totalEntries,
          hits: performance.cacheMetrics.hits,
          misses: performance.cacheMetrics.misses,
        });
      }

      if (health.issues.length > 0) {
        logger.warn('⚠️ Issues Found', { issues: health.issues });
      }

      if (health.recommendations.length > 0) {
        logger.info('💡 Recommendations', {
          recommendations: health.recommendations,
        });
      }
    }
  }, [performance, health]);

  return {
    performance,
    benchmark,
    analysis,
    health,
    generateReport,
  };
}
