/**
 * PERFORMANCE MONITORING REACT HOOKS
 *
 * Easy-to-use React hooks for integrating performance monitoring
 * into components with minimal code changes.
 */

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AppState } from 'react-native';
import type {
  MemoryMetrics,
  AppStartupMetrics,
  PerformanceAlert,
} from '@/services/performance/PerformanceMonitor.service';
import type { FPSMetrics } from '@/services/performance/FPSMonitor.service';
import type { BundleMetrics } from '@/services/performance/BundleMonitor.service';
import type { AlertStats } from '@/services/performance/PerformanceAlerting.service';
import {
  unifiedPerformanceSystem,
  performanceMonitor,
  memoryLeakDetector,
  startupMonitor,
  fpsMonitor,
  performanceAlerting,
  bundleMonitor,
} from '@/services/performance';
import type { PerformanceAlert } from '@/services/performance/PerformanceAlerting.service';
import { logger } from '@/services/logger';

// ===== MAIN PERFORMANCE MONITORING HOOK =====

/**
 * Main hook for accessing performance monitoring system
 */
export const usePerformanceMonitoring = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [systemStatus, setSystemStatus] = useState(
    unifiedPerformanceSystem.getSystemStatus()
  );

  useEffect(() => {
    const initializeSystem = async () => {
      try {
        await unifiedPerformanceSystem.initialize();
        setIsInitialized(true);
        setSystemStatus(unifiedPerformanceSystem.getSystemStatus());
      } catch (error) {
        logger.error(
          'Failed to initialize performance monitoring',
          error as Error
        );
      }
    };

    initializeSystem();
  }, []);

  const generateReport = useCallback(() => {
    return unifiedPerformanceSystem.generateSystemReport();
  }, []);

  const emergencyStop = useCallback(() => {
    unifiedPerformanceSystem.emergencyStop();
    setSystemStatus(unifiedPerformanceSystem.getSystemStatus());
  }, []);

  const resetData = useCallback(() => {
    unifiedPerformanceSystem.resetAllData();
  }, []);

  return {
    isInitialized,
    systemStatus,
    generateReport,
    emergencyStop,
    resetData,
  };
};

// ===== COMPONENT PERFORMANCE TRACKING HOOK =====

/**
 * Hook for tracking component mount/unmount performance and memory usage
 */
export const useComponentPerformanceTracking = (
  componentName: string,
  estimatedMemoryMB = 2
) => {
  const mountTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    // Track component mount
    const mountTime = Date.now();
    mountTimeRef.current = mountTime;

    memoryLeakDetector.trackComponentMount(componentName, estimatedMemoryMB);

    // Track mount time as navigation if it's a screen component
    if (componentName.includes('Screen') || componentName.includes('screen')) {
      const loadTime =
        mountTime -
        ((startupMonitor as { appStartTime?: number }).appStartTime || 0);
      startupMonitor.trackNavigation?.(componentName, loadTime, false);
    }

    return () => {
      // Track component unmount
      const unmountTime = Date.now();
      const lifespan = unmountTime - mountTimeRef.current;

      memoryLeakDetector.trackComponentUnmount(
        componentName,
        estimatedMemoryMB
      );

      // Log unusually long-lived components
      if (lifespan > 300000 && __DEV__) {
        // 5 minutes
        logger.warn(
          `Long-lived component: ${componentName} was mounted for ${Math.round(lifespan / 1000)}s`
        );
      }
    };
  }, [componentName, estimatedMemoryMB]);

  // Track renders - increment on each render without causing re-renders
  const renderCountRef = useRef(0);
  renderCountRef.current += 1;

  return {
    renderCount: renderCountRef.current,
    mountTime: mountTimeRef.current,
    lifespan: Date.now() - mountTimeRef.current,
  };
};

// ===== ANIMATION PERFORMANCE TRACKING HOOK =====

/**
 * Hook for tracking animation performance
 */
export const useAnimationPerformanceTracking = () => {
  const activeAnimations = useRef(new Map<string, number>());

  const startAnimation = useCallback(
    (
      animationId: string,
      animationType: 'transition' | 'gesture' | 'scroll' | 'custom' = 'custom'
    ) => {
      const startTime = Date.now();
      activeAnimations.current.set(animationId, startTime);

      fpsMonitor.startAnimationTracking(animationId, animationType);

      return startTime;
    },
    []
  );

  const updateAnimation = useCallback((animationId: string) => {
    if (!activeAnimations.current.has(animationId)) {
      return;
    }

    fpsMonitor.updateAnimationTracking(animationId);
  }, []);

  const endAnimation = useCallback((animationId: string) => {
    const startTime = activeAnimations.current.get(animationId);
    if (!startTime) {
      return null;
    }

    activeAnimations.current.delete(animationId);

    const performance = fpsMonitor.completeAnimationTracking(animationId);

    return performance;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // End any active animations - copy ref value to avoid stale reference
      const currentAnimations = activeAnimations.current;
      for (const [animationId] of currentAnimations) {
        fpsMonitor.completeAnimationTracking(animationId);
      }
      currentAnimations.clear();
    };
  }, []);

  return {
    startAnimation,
    updateAnimation,
    endAnimation,
    activeAnimationCount: activeAnimations.current.size,
  };
};

// ===== SCROLL PERFORMANCE TRACKING HOOK =====

/**
 * Hook for tracking scroll performance
 */
export const useScrollPerformanceTracking = (scrollableId: string) => {
  const scrollStartTime = useRef<number | null>(null);
  const isScrolling = useRef(false);

  const startScrollTracking = useCallback(() => {
    if (isScrolling.current) {
      return;
    }

    isScrolling.current = true;
    scrollStartTime.current = Date.now();
    fpsMonitor.startScrollTracking(scrollableId);
  }, [scrollableId]);

  const updateScrollTracking = useCallback(
    (scrollDistance: number, scrollVelocity: number) => {
      if (!isScrolling.current) {
        return;
      }

      fpsMonitor.updateScrollTracking(
        scrollableId,
        scrollDistance,
        scrollVelocity
      );
    },
    [scrollableId]
  );

  const endScrollTracking = useCallback(() => {
    if (!isScrolling.current) {
      return;
    }

    isScrolling.current = false;
    const performance = fpsMonitor.completeScrollTracking(scrollableId);
    scrollStartTime.current = null;

    return performance;
  }, [scrollableId]);

  return {
    startScrollTracking,
    updateScrollTracking,
    endScrollTracking,
    isScrolling: isScrolling.current,
    scrollDuration: scrollStartTime.current
      ? Date.now() - scrollStartTime.current
      : 0,
  };
};

// ===== NETWORK PERFORMANCE TRACKING HOOK =====

/**
 * Hook for tracking network request performance
 */
export const useNetworkPerformanceTracking = () => {
  const activeRequests = useRef(new Map<string, number>());

  const startNetworkRequest = useCallback(
    (url: string, method = 'GET', requestSize = 0) => {
      const startTime = Date.now();
      const requestId = `${method}_${url}_${startTime}`;

      activeRequests.current.set(requestId, startTime);

      return {
        requestId,
        startTime,
      };
    },
    []
  );

  const endNetworkRequest = useCallback(
    (
      requestId: string,
      url: string,
      responseSize = 0,
      statusCode = 200,
      fromCache = false
    ) => {
      const startTime = activeRequests.current.get(requestId);
      if (!startTime) {
        return;
      }

      activeRequests.current.delete(requestId);

      bundleMonitor.trackNetworkResource(
        url,
        'fetch',
        startTime,
        0, // Request size (would need to be passed)
        responseSize,
        statusCode,
        fromCache,
        responseSize < 1000 // Assume compression for small responses
      );
    },
    []
  );

  return {
    startNetworkRequest,
    endNetworkRequest,
    activeRequestCount: activeRequests.current.size,
  };
};

// ===== MEMORY LEAK DETECTION HOOK =====

/**
 * Hook for detecting potential memory leaks in components
 */
export const useMemoryLeakDetection = (componentName: string) => {
  const eventListeners = useRef(new Set<string>());
  const timers = useRef(new Set<NodeJS.Timeout>());

  const trackEventListener = useCallback(
    (eventType: string, action: 'add' | 'remove') => {
      if (action === 'add') {
        eventListeners.current.add(eventType);
        memoryLeakDetector.trackListenerAdded(eventType);
      } else {
        eventListeners.current.delete(eventType);
        memoryLeakDetector.trackListenerRemoved(eventType);
      }
    },
    []
  );

  const trackTimer = useCallback(
    (timer: NodeJS.Timeout, type: 'timeout' | 'interval') => {
      timers.current.add(timer);

      // This would need integration with the timer tracking in MemoryLeakDetector
      // For now, we just track it locally

      return timer;
    },
    []
  );

  const clearTimer = useCallback((timer: NodeJS.Timeout) => {
    timers.current.delete(timer);
    clearTimeout(timer);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Check for leaked event listeners - copy ref values to avoid stale reference
      const currentEventListeners = eventListeners.current;
      const currentTimers = timers.current;

      if (currentEventListeners.size > 0 && __DEV__) {
        logger.warn(
          `Component ${componentName} may have leaked event listeners`,
          { listeners: Array.from(currentEventListeners) }
        );
      }

      // Clear any remaining timers
      for (const timer of currentTimers) {
        clearTimeout(timer);
      }

      // Clear tracking
      currentEventListeners.clear();
      currentTimers.clear();
    };
  }, [componentName]);

  return {
    trackEventListener,
    trackTimer,
    clearTimer,
    leakedListeners: eventListeners.current.size,
    activeTimers: timers.current.size,
  };
};

// ===== PERFORMANCE METRICS HOOK =====

/**
 * Hook for accessing real-time performance metrics
 */
export const usePerformanceMetrics = (refreshInterval = 5000) => {
  const [metrics, setMetrics] = useState<{
    memory: MemoryMetrics | null;
    fps: FPSMetrics | null;
    startup: AppStartupMetrics | null;
    alerts: PerformanceAlert[] | null;
    bundle: BundleMetrics | null;
  }>({
    memory: null,
    fps: null,
    startup: null,
    alerts: null,
    bundle: null,
  });

  const [lastUpdated, setLastUpdated] = useState(Date.now());

  const refreshMetrics = useCallback(async () => {
    try {
      const [
        performanceSummary,
        fpsMetrics,
        startupSummary,
        alertStats,
        bundleAnalysis,
      ] = await Promise.all([
        performanceMonitor.getPerformanceSummary(),
        fpsMonitor.getCurrentFPSMetrics(),
        startupMonitor.getStartupSummary(),
        performanceAlerting.getAlertStats(),
        bundleMonitor.getBundleAnalysis(),
      ]);

      setMetrics({
        memory: {
          usage: performanceSummary.memoryUsage,
          trend: performanceSummary.memoryTrend,
        },
        fps: fpsMetrics,
        startup: startupSummary,
        alerts: alertStats,
        bundle: bundleAnalysis,
      });

      setLastUpdated(Date.now());
    } catch (error) {
      logger.error('Failed to refresh performance metrics', error as Error);
    }
  }, []);

  useEffect(() => {
    refreshMetrics();

    const interval = setInterval(refreshMetrics, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshMetrics, refreshInterval]);

  // Auto-refresh when app becomes active
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'active') {
        refreshMetrics();
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );

    return () => subscription.remove();
  }, [refreshMetrics]);

  return {
    metrics,
    lastUpdated,
    refreshMetrics,
    isStale: Date.now() - lastUpdated > refreshInterval * 2,
  };
};

// ===== PERFORMANCE ALERTING HOOK =====

/**
 * Hook for managing performance alerts
 */
export const usePerformanceAlerting = () => {
  const [activeAlerts, setActiveAlerts] = useState<PerformanceAlert[]>([]);
  const [alertStats, setAlertStats] = useState<AlertStats | null>(null);

  const refreshAlerts = useCallback(() => {
    const alerts = performanceAlerting.getActiveAlerts();
    const stats = performanceAlerting.getAlertStats();

    setActiveAlerts(alerts);
    setAlertStats(stats);
  }, []);

  const acknowledgeAlert = useCallback(
    (alertId: string) => {
      performanceAlerting.acknowledgeAlert(alertId);
      refreshAlerts();
    },
    [refreshAlerts]
  );

  const resolveAlert = useCallback(
    (alertId: string) => {
      performanceAlerting.resolveAlert(alertId);
      refreshAlerts();
    },
    [refreshAlerts]
  );

  useEffect(() => {
    refreshAlerts();

    // Refresh alerts every 30 seconds
    const interval = setInterval(refreshAlerts, 30000);

    return () => clearInterval(interval);
  }, [refreshAlerts]);

  const criticalAlerts = useMemo(
    () =>
      activeAlerts.filter(
        (alert: PerformanceAlert) => alert.severity === 'critical'
      ),
    [activeAlerts]
  );

  const highAlerts = useMemo(
    () =>
      activeAlerts.filter(
        (alert: PerformanceAlert) => alert.severity === 'high'
      ),
    [activeAlerts]
  );

  return {
    activeAlerts,
    alertStats,
    criticalAlerts,
    highAlerts,
    acknowledgeAlert,
    resolveAlert,
    refreshAlerts,
    hasActiveCriticalAlerts: criticalAlerts.length > 0,
    hasActiveHighAlerts: highAlerts.length > 0,
  };
};

// ===== ASSET LOADING PERFORMANCE HOOK =====

/**
 * Hook for tracking asset loading performance
 */
export const useAssetLoadingTracking = () => {
  const trackAssetLoading = useCallback(
    (
      assetUrl: string,
      assetType: 'image' | 'audio' | 'video' | 'font' | 'json' | 'other',
      startTime: number,
      assetSize?: number,
      fromCache = false
    ) => {
      bundleMonitor.trackAssetLoading(
        assetUrl,
        assetType,
        startTime,
        assetSize,
        fromCache
      );
    },
    []
  );

  const trackImageLoading = useCallback(
    (imageUrl: string, startTime: number, fromCache = false) => {
      // This would typically be called from an Image component's onLoad event
      bundleMonitor.trackAssetLoading(
        imageUrl,
        'image',
        startTime,
        undefined,
        fromCache
      );
    },
    []
  );

  const getAssetOptimizations = useCallback(() => {
    return bundleMonitor.generateAssetOptimizationSuggestions();
  }, []);

  return {
    trackAssetLoading,
    trackImageLoading,
    getAssetOptimizations,
  };
};
