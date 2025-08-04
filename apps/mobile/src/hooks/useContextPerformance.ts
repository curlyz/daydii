import React, { useRef, useEffect } from 'react';
import { logger } from '@/services/logger';

/**
 * CONTEXT PERFORMANCE MONITORING UTILITY
 *
 * This hook helps detect context re-render cascades and performance issues.
 * Use it to wrap context providers and monitor their re-render frequency.
 *
 * CRITICAL: This should only be used during development for debugging.
 * Remove or disable in production builds.
 */

interface ContextPerformanceMetrics {
  renderCount: number;
  lastRenderTime: number;
  averageRenderInterval: number;
  fastRenderCount: number; // Renders within 16ms (60fps threshold)
  slowRenderCount: number; // Renders taking longer than expected
}

interface ContextPerformanceOptions {
  contextName: string;
  warnThreshold?: number; // Warn if renders exceed this count per second
  logInterval?: number; // How often to log metrics (in ms)
  enabled?: boolean; // Allow disabling in production
}

/**
 * Hook to monitor context provider performance
 *
 * @param options Configuration for performance monitoring
 * @returns Metrics and control functions
 */
export const useContextPerformance = (options: ContextPerformanceOptions) => {
  const {
    contextName,
    warnThreshold = 10, // Default: warn if more than 10 renders per second
    logInterval = 5000, // Default: log metrics every 5 seconds
    enabled = __DEV__, // Default: only enabled in development
  } = options;

  const metricsRef = useRef<ContextPerformanceMetrics>({
    renderCount: 0,
    lastRenderTime: 0,
    averageRenderInterval: 0,
    fastRenderCount: 0,
    slowRenderCount: 0,
  });

  const renderTimesRef = useRef<number[]>([]);
  const lastLogTimeRef = useRef(Date.now());

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const now = Date.now();
    const metrics = metricsRef.current;

    // Update render count
    metrics.renderCount++;

    // Calculate render interval
    if (metrics.lastRenderTime > 0) {
      const interval = now - metrics.lastRenderTime;
      renderTimesRef.current.push(interval);

      // Keep only last 100 render intervals for accurate averaging
      if (renderTimesRef.current.length > 100) {
        renderTimesRef.current = renderTimesRef.current.slice(-100);
      }

      // Update averages
      metrics.averageRenderInterval =
        renderTimesRef.current.reduce((sum, time) => sum + time, 0) /
        renderTimesRef.current.length;

      // Track fast vs slow renders
      if (interval <= 16) {
        metrics.fastRenderCount++;
      } else if (interval > 100) {
        metrics.slowRenderCount++;
      }
    }

    metrics.lastRenderTime = now;

    // Check for performance warnings
    const timeSinceLastLog = now - lastLogTimeRef.current;
    if (timeSinceLastLog >= logInterval) {
      const rendersPerSecond = (metrics.renderCount / timeSinceLastLog) * 1000;

      if (rendersPerSecond > warnThreshold) {
        logger.warn(`Context performance warning: ${contextName}`, {
          contextName,
          rendersPerSecond: Math.round(rendersPerSecond * 100) / 100,
          totalRenders: metrics.renderCount,
          averageInterval:
            Math.round(metrics.averageRenderInterval * 100) / 100,
          fastRenders: metrics.fastRenderCount,
          slowRenders: metrics.slowRenderCount,
          suggestion:
            'Check for unstable context values or missing memoization',
        });
      } else {
        logger.debug(`Context performance: ${contextName}`, {
          contextName,
          rendersPerSecond: Math.round(rendersPerSecond * 100) / 100,
          totalRenders: metrics.renderCount,
          averageInterval:
            Math.round(metrics.averageRenderInterval * 100) / 100,
        });
      }

      // Reset counters for next interval
      metrics.renderCount = 0;
      metrics.fastRenderCount = 0;
      metrics.slowRenderCount = 0;
      lastLogTimeRef.current = now;
    }
  });

  const getMetrics = () => ({ ...metricsRef.current });

  const resetMetrics = () => {
    metricsRef.current = {
      renderCount: 0,
      lastRenderTime: 0,
      averageRenderInterval: 0,
      fastRenderCount: 0,
      slowRenderCount: 0,
    };
    renderTimesRef.current = [];
    lastLogTimeRef.current = Date.now();
  };

  return {
    getMetrics,
    resetMetrics,
    enabled,
  };
};

/**
 * Higher-order component to wrap context providers with performance monitoring
 *
 * Usage:
 * ```tsx
 * const MonitoredBackgroundProvider = withContextPerformanceMonitoring(
 *   BackgroundProvider,
 *   { contextName: 'BackgroundContext' }
 * );
 * ```
 */
export const withContextPerformanceMonitoring = <
  T extends Record<string, unknown>,
>(
  ContextProvider: React.ComponentType<T>,
  options: ContextPerformanceOptions
) => {
  const MonitoredProvider = React.forwardRef<unknown, T>((props, ref) => {
    useContextPerformance(options);

    return React.createElement(ContextProvider, { ...props, ref });
  });

  MonitoredProvider.displayName = `withContextPerformanceMonitoring(${ContextProvider.displayName || ContextProvider.name})`;

  return MonitoredProvider;
};

/**
 * Utility to detect context value stability issues
 *
 * This function helps identify when context values are being recreated
 * unnecessarily, causing cascade re-renders.
 */
export const useContextValueStability = <T>(
  value: T,
  contextName: string,
  enabled: boolean = __DEV__
) => {
  const previousValueRef = useRef<T>(value);
  const renderCountRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    renderCountRef.current++;

    // Deep comparison would be expensive, so we do reference equality
    // and log when values change
    if (previousValueRef.current !== value) {
      logger.debug(`Context value changed: ${contextName}`, {
        contextName,
        renderCount: renderCountRef.current,
        isReferenceEqual: previousValueRef.current === value,
        suggestion:
          'Consider using useMemo or useCallback for stable references',
      });

      previousValueRef.current = value;
    }
  });

  return {
    renderCount: renderCountRef.current,
    hasChanged: previousValueRef.current !== value,
  };
};
