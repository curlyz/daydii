/**
 * Performance Monitoring Utilities
 *
 * Tracks memory usage, navigation performance, and lazy loading metrics
 */

import { logger } from '@/services/logger';

export interface PerformanceMetrics {
  timestamp: number;
  memoryUsage?: number;
  navigationTime?: number;
  screenLoadTime?: number;
  isLazyLoaded?: boolean;
  wasPreloaded?: boolean;
}

export interface NavigationMetrics {
  screenName: string;
  loadTime: number;
  memoryBefore: number;
  memoryAfter: number;
  wasPreloaded: boolean;
  timestamp: number;
}

class PerformanceMonitor {
  private navigationMetrics: NavigationMetrics[] = [];
  private memorySnapshots: Array<{ timestamp: number; usage: number }> = [];
  private isMemoryTrackingEnabled = false;

  /**
   * Start monitoring memory usage
   * Note: Memory tracking is limited on React Native, this provides estimates
   */
  startMemoryTracking(): void {
    this.isMemoryTrackingEnabled = true;

    // Take initial memory snapshot
    this.takeMemorySnapshot();

    // Track memory every 30 seconds during active use
    const memoryInterval = setInterval(() => {
      if (this.isMemoryTrackingEnabled) {
        this.takeMemorySnapshot();
      } else {
        clearInterval(memoryInterval);
      }
    }, 30000);
  }

  stopMemoryTracking(): void {
    this.isMemoryTrackingEnabled = false;
  }

  private takeMemorySnapshot(): void {
    // React Native doesn't expose direct memory APIs
    // We can track component count and estimate based on bundle size
    const timestamp = Date.now();

    // Estimate memory usage based on loaded components
    // This is a rough approximation for development purposes
    const estimatedUsage = this.estimateMemoryUsage();

    this.memorySnapshots.push({
      timestamp,
      usage: estimatedUsage,
    });

    // Keep only last 100 snapshots
    if (this.memorySnapshots.length > 100) {
      this.memorySnapshots = this.memorySnapshots.slice(-100);
    }
  }

  private estimateMemoryUsage(): number {
    // Very rough estimate based on typical React Native memory patterns
    // In production, this would integrate with native performance APIs
    const baseAppMemory = 50; // MB - base app size
    const screenMemoryEstimate = 15; // MB per screen
    const loadedScreensCount = this.navigationMetrics.length;

    return (
      baseAppMemory + screenMemoryEstimate * Math.min(loadedScreensCount, 4)
    );
  }

  /**
   * Track navigation performance metrics (full tracking)
   */
  trackNavigation(
    screenName: string,
    loadTime: number,
    wasPreloaded = false
  ): void {
    const timestamp = Date.now();
    const memoryBefore = this.getLatestMemoryUsage();

    // Simulate memory after navigation (would be actual measurement in production)
    const memoryAfter = this.estimateMemoryUsage();

    const metrics: NavigationMetrics = {
      screenName,
      loadTime,
      memoryBefore,
      memoryAfter,
      wasPreloaded,
      timestamp,
    };

    this.navigationMetrics.push(metrics);

    // Keep only last 50 navigation events
    if (this.navigationMetrics.length > 50) {
      this.navigationMetrics = this.navigationMetrics.slice(-50);
    }

    // Log performance warning if load time is too high
    if (loadTime > 1000 && !wasPreloaded) {
      logger.warn(`Slow screen load: ${screenName} took ${loadTime}ms`, {
        screenName,
        loadTime,
        wasPreloaded,
        threshold: 1000,
      });
    }
  }

  /**
   * Lightweight navigation tracking (async, non-blocking)
   */
  trackNavigationLightweight(
    screenName: string,
    loadTime: number,
    wasPreloaded = false
  ): void {
    // Use setTimeout to avoid blocking the UI thread
    setTimeout(() => {
      this.trackNavigation(screenName, loadTime, wasPreloaded);
    }, 0);
  }

  /**
   * Get performance summary
   */
  getPerformanceSummary(): {
    averageLoadTime: number;
    preloadedScreens: number;
    totalNavigations: number;
    memoryTrend: 'increasing' | 'stable' | 'decreasing';
    currentMemoryEstimate: number;
    memoryReduction: number; // Estimated reduction from lazy loading
  } {
    if (this.navigationMetrics.length === 0) {
      return {
        averageLoadTime: 0,
        preloadedScreens: 0,
        totalNavigations: 0,
        memoryTrend: 'stable',
        currentMemoryEstimate: 0,
        memoryReduction: 0,
      };
    }

    const totalLoadTime = this.navigationMetrics.reduce(
      (sum, metric) => sum + metric.loadTime,
      0
    );
    const averageLoadTime = totalLoadTime / this.navigationMetrics.length;
    const preloadedScreens = this.navigationMetrics.filter(
      m => m.wasPreloaded
    ).length;

    // Calculate memory trend
    const recentMemory = this.memorySnapshots.slice(-10);
    const memoryTrend = this.calculateMemoryTrend(recentMemory);

    // Estimate memory reduction from lazy loading (compared to loading all screens)
    const withoutLazyLoading = 50 + 15 * 4; // Base + all 4 screens
    const withLazyLoading = this.getLatestMemoryUsage();
    const memoryReduction = Math.max(0, withoutLazyLoading - withLazyLoading);

    return {
      averageLoadTime: Math.round(averageLoadTime),
      preloadedScreens,
      totalNavigations: this.navigationMetrics.length,
      memoryTrend,
      currentMemoryEstimate: Math.round(withLazyLoading),
      memoryReduction: Math.round(memoryReduction),
    };
  }

  private calculateMemoryTrend(
    snapshots: Array<{ timestamp: number; usage: number }>
  ): 'increasing' | 'stable' | 'decreasing' {
    if (snapshots.length < 2) {
      return 'stable';
    }

    const first = snapshots[0].usage;
    const last = snapshots[snapshots.length - 1].usage;
    const difference = last - first;

    if (Math.abs(difference) < 5) {
      return 'stable';
    } // Less than 5MB change
    return difference > 0 ? 'increasing' : 'decreasing';
  }

  private getLatestMemoryUsage(): number {
    if (this.memorySnapshots.length === 0) {
      return this.estimateMemoryUsage();
    }
    return this.memorySnapshots[this.memorySnapshots.length - 1].usage;
  }

  /**
   * Log performance metrics to debug console
   */
  logPerformanceReport(): void {
    const summary = this.getPerformanceSummary();
    const memoryReductionPercentage = Math.round(
      (summary.memoryReduction /
        (summary.currentMemoryEstimate + summary.memoryReduction)) *
        100
    );

    // Log main performance summary
    logger.performance('Lazy Loading Performance Report', 0, {
      averageLoadTime: summary.averageLoadTime,
      preloadedScreens: summary.preloadedScreens,
      totalNavigations: summary.totalNavigations,
      memoryTrend: summary.memoryTrend,
      currentMemoryEstimate: summary.currentMemoryEstimate,
      memorySaved: summary.memoryReduction,
      memoryReductionPercentage,
    });

    // Recent navigation performance
    const recentNavigations = this.navigationMetrics.slice(-5);
    if (recentNavigations.length > 0) {
      const navigationData = recentNavigations.map(nav => ({
        screenName: nav.screenName,
        loadTime: nav.loadTime,
        wasPreloaded: nav.wasPreloaded,
      }));

      logger.performance('Recent Navigation Performance', 0, {
        recentNavigations: navigationData,
      });
    }
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset(): void {
    this.navigationMetrics = [];
    this.memorySnapshots = [];
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor();

/**
 * Hook for easy integration with React components
 */
export const usePerformanceMonitor = () => {
  return {
    trackNavigation:
      performanceMonitor.trackNavigation.bind(performanceMonitor),
    trackNavigationLightweight:
      performanceMonitor.trackNavigationLightweight.bind(performanceMonitor),
    getPerformanceSummary:
      performanceMonitor.getPerformanceSummary.bind(performanceMonitor),
    logPerformanceReport:
      performanceMonitor.logPerformanceReport.bind(performanceMonitor),
    startMemoryTracking:
      performanceMonitor.startMemoryTracking.bind(performanceMonitor),
    stopMemoryTracking:
      performanceMonitor.stopMemoryTracking.bind(performanceMonitor),
  };
};
