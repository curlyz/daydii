/**
 * Navigation Performance Dashboard
 *
 * Comprehensive monitoring and reporting of navigation performance
 * improvements including intelligent preloading, caching, and gesture optimization.
 */

import { performanceMonitor } from './performanceMonitor';
import { getNavigationStats } from './intelligentPreloading';
import { getCacheStats } from './navigationCache';
import { logger } from '@/services/logger';

// Performance benchmarks (target values)
const PERFORMANCE_TARGETS = {
  maxScreenLoadTime: 300, // ms
  maxNavigationTime: 16, // ms (60fps = 16.67ms per frame)
  minPreloadHitRate: 0.7, // 70% of navigations should hit preloaded screens
  maxMemoryUsage: 150, // MB
  minCacheHitRate: 0.5, // 50% of scroll positions should be restored from cache
};

// Performance metrics aggregation
interface NavigationPerformanceSummary {
  timestamp: number;

  // Navigation timing metrics
  averageLoadTime: number;
  navigationCount: number;
  preloadHitRate: number;

  // Memory metrics
  estimatedMemoryUsage: number;
  memoryReduction: number;

  // Intelligent preloading metrics
  totalPatterns: number;
  activePatterns: number;
  predictionAccuracy: number;

  // Cache metrics
  cacheHitRate: number;
  cachedScreens: number;

  // Overall performance score (0-100)
  performanceScore: number;

  // Recommendations
  recommendations: string[];
}

/**
 * Calculate overall performance score
 */
const calculatePerformanceScore = (
  metrics: Partial<NavigationPerformanceSummary>
): number => {
  const scores: number[] = [];

  // Load time score (0-25 points)
  if (metrics.averageLoadTime !== undefined) {
    const loadTimeScore = Math.max(
      0,
      25 -
        (metrics.averageLoadTime / PERFORMANCE_TARGETS.maxScreenLoadTime) * 25
    );
    scores.push(loadTimeScore);
  }

  // Preload hit rate score (0-25 points)
  if (metrics.preloadHitRate !== undefined) {
    const preloadScore =
      (metrics.preloadHitRate / PERFORMANCE_TARGETS.minPreloadHitRate) * 25;
    scores.push(Math.min(25, preloadScore));
  }

  // Memory usage score (0-25 points)
  if (metrics.estimatedMemoryUsage !== undefined) {
    const memoryScore = Math.max(
      0,
      25 -
        (metrics.estimatedMemoryUsage / PERFORMANCE_TARGETS.maxMemoryUsage) * 25
    );
    scores.push(memoryScore);
  }

  // Cache effectiveness score (0-25 points)
  if (metrics.cacheHitRate !== undefined) {
    const cacheScore =
      (metrics.cacheHitRate / PERFORMANCE_TARGETS.minCacheHitRate) * 25;
    scores.push(Math.min(25, cacheScore));
  }

  return scores.length > 0 ? scores.reduce((sum, score) => sum + score, 0) : 0;
};

/**
 * Generate performance recommendations
 */
const generateRecommendations = (
  metrics: NavigationPerformanceSummary
): string[] => {
  const recommendations: string[] = [];

  if (metrics.averageLoadTime > PERFORMANCE_TARGETS.maxScreenLoadTime) {
    recommendations.push(
      `Screen load time is ${metrics.averageLoadTime}ms (target: ${PERFORMANCE_TARGETS.maxScreenLoadTime}ms). Consider increasing preloading aggressiveness.`
    );
  }

  if (metrics.preloadHitRate < PERFORMANCE_TARGETS.minPreloadHitRate) {
    recommendations.push(
      `Preload hit rate is ${Math.round(metrics.preloadHitRate * 100)}% (target: ${Math.round(PERFORMANCE_TARGETS.minPreloadHitRate * 100)}%). Users may have unpredictable navigation patterns.`
    );
  }

  if (metrics.estimatedMemoryUsage > PERFORMANCE_TARGETS.maxMemoryUsage) {
    recommendations.push(
      `Memory usage is ${metrics.estimatedMemoryUsage}MB (target: ${PERFORMANCE_TARGETS.maxMemoryUsage}MB). Consider reducing offscreenPageLimit or preload aggressiveness.`
    );
  }

  if (metrics.cacheHitRate < PERFORMANCE_TARGETS.minCacheHitRate) {
    recommendations.push(
      `Cache hit rate is ${Math.round(metrics.cacheHitRate * 100)}% (target: ${Math.round(PERFORMANCE_TARGETS.minCacheHitRate * 100)}%). Consider increasing cache retention time.`
    );
  }

  if (metrics.activePatterns < 3) {
    recommendations.push(
      'User navigation patterns are still being learned. Performance will improve over time.'
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      'All performance metrics are within target ranges. Great job!'
    );
  }

  return recommendations;
};

/**
 * Get comprehensive navigation performance summary
 */
export const getNavigationPerformanceSummary =
  (): NavigationPerformanceSummary => {
    // Get metrics from various monitoring systems
    const performanceStats = performanceMonitor.getPerformanceSummary();
    const intelligentStats = getNavigationStats();
    const cacheStats = getCacheStats();

    // Calculate derived metrics
    const preloadHitRate =
      performanceStats.totalNavigations > 0
        ? performanceStats.preloadedScreens / performanceStats.totalNavigations
        : 0;

    const cacheHitRate =
      cacheStats.totalEntries > 0
        ? (cacheStats.totalEntries - cacheStats.staleEntries) /
          cacheStats.totalEntries
        : 0;

    // Estimate prediction accuracy (simplified)
    const predictionAccuracy = intelligentStats.activePatterns > 0 ? 0.75 : 0; // Placeholder

    const metrics: NavigationPerformanceSummary = {
      timestamp: Date.now(),

      // Navigation timing
      averageLoadTime: performanceStats.averageLoadTime,
      navigationCount: performanceStats.totalNavigations,
      preloadHitRate,

      // Memory
      estimatedMemoryUsage: performanceStats.currentMemoryEstimate,
      memoryReduction: performanceStats.memoryReduction,

      // Intelligent preloading
      totalPatterns: intelligentStats.totalPatterns,
      activePatterns: intelligentStats.activePatterns,
      predictionAccuracy,

      // Cache
      cacheHitRate,
      cachedScreens: cacheStats.totalEntries,

      // Overall score (calculated after all metrics are set)
      performanceScore: 0,
      recommendations: [],
    };

    // Calculate performance score and recommendations
    metrics.performanceScore = calculatePerformanceScore(metrics);
    metrics.recommendations = generateRecommendations(metrics);

    return metrics;
  };

/**
 * Log detailed performance report to console
 */
export const logNavigationPerformanceReport = (): void => {
  const summary = getNavigationPerformanceSummary();

  logger.performance('Navigation Performance Dashboard', 0, {
    performanceScore: Math.round(summary.performanceScore),
    timestamp: summary.timestamp,
  });

  // Performance indicator
  const performanceEmoji =
    summary.performanceScore >= 80
      ? '🟢'
      : summary.performanceScore >= 60
        ? '🟡'
        : '🔴';
  logger.info(
    `${performanceEmoji} Performance Level: ${getPerformanceLevel(summary.performanceScore)}`
  );

  logger.info('Navigation Metrics', {
    averageLoadTime: summary.averageLoadTime,
    targetLoadTime: PERFORMANCE_TARGETS.maxScreenLoadTime,
    totalNavigations: summary.navigationCount,
    preloadHitRate: Math.round(summary.preloadHitRate * 100),
    targetPreloadHitRate: Math.round(
      PERFORMANCE_TARGETS.minPreloadHitRate * 100
    ),
  });

  logger.info('Intelligent Preloading Metrics', {
    activePatterns: summary.activePatterns,
    totalPatterns: summary.totalPatterns,
    predictionAccuracy: Math.round(summary.predictionAccuracy * 100),
  });

  logger.info('Memory & Caching Metrics', {
    estimatedMemoryUsage: summary.estimatedMemoryUsage,
    targetMemoryUsage: PERFORMANCE_TARGETS.maxMemoryUsage,
    memorySaved: summary.memoryReduction,
    cacheHitRate: Math.round(summary.cacheHitRate * 100),
    targetCacheHitRate: Math.round(PERFORMANCE_TARGETS.minCacheHitRate * 100),
    cachedScreens: summary.cachedScreens,
  });

  logger.info('Performance Recommendations', {
    recommendations: summary.recommendations,
    recommendationCount: summary.recommendations.length,
  });
};

/**
 * Get performance level description
 */
const getPerformanceLevel = (score: number): string => {
  if (score >= 90) {
    return 'Excellent';
  }
  if (score >= 80) {
    return 'Good';
  }
  if (score >= 60) {
    return 'Fair';
  }
  if (score >= 40) {
    return 'Poor';
  }
  return 'Needs Improvement';
};

/**
 * Export performance data for external analysis
 */
export const exportPerformanceData = (): string => {
  const summary = getNavigationPerformanceSummary();
  return JSON.stringify(summary, null, 2);
};

/**
 * Get performance trends (requires historical data - placeholder for now)
 */
export const getPerformanceTrends = (): {
  trend: 'improving' | 'stable' | 'declining';
  changes: string[];
} => {
  // This would require storing historical performance data
  return {
    trend: 'stable',
    changes: ['Performance monitoring initialized'],
  };
};

/**
 * Reset all performance metrics (useful for testing)
 */
export const resetPerformanceMetrics = (): void => {
  performanceMonitor.reset();
  logger.info('Performance metrics reset');
};
