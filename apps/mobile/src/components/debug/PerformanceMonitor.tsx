import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useUIColors } from '@/hooks/useUIColors.hook';
import { logger } from '@/services/logger';

interface PerformanceMetrics {
  renderCount: number;
  renderTime: number;
  lastRenderTime: number;
  averageRenderTime: number;
  componentName: string;
}

interface PerformanceMonitorProps {
  componentName: string;
  children: React.ReactNode;
  enabled?: boolean;
  showOverlay?: boolean;
}

const renderTimes: Record<string, number[]> = {};

export const useRenderPerformance = (componentName: string) => {
  const renderCountRef = useRef(0);
  const renderStartRef = useRef<number>(0);
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderCount: 0,
    renderTime: 0,
    lastRenderTime: 0,
    averageRenderTime: 0,
    componentName,
  });

  // Start measuring render time
  renderStartRef.current = performance.now();
  renderCountRef.current += 1;

  useEffect(() => {
    // End measuring render time
    const renderEndTime = performance.now();
    const renderTime = renderEndTime - renderStartRef.current;

    // Store render times for this component
    if (!renderTimes[componentName]) {
      renderTimes[componentName] = [];
    }
    renderTimes[componentName].push(renderTime);

    // Keep only last 100 renders to prevent memory leaks
    if (renderTimes[componentName].length > 100) {
      renderTimes[componentName] = renderTimes[componentName].slice(-100);
    }

    // Calculate average
    const times = renderTimes[componentName];
    const averageRenderTime =
      times.reduce((sum, time) => sum + time, 0) / times.length;

    setMetrics({
      renderCount: renderCountRef.current,
      renderTime,
      lastRenderTime: renderTime,
      averageRenderTime,
      componentName,
    });

    // Log performance warnings in development
    if (__DEV__ && renderTime > 16) {
      logger.warn(
        `⚠️ ${componentName} render took ${renderTime.toFixed(2)}ms (>16ms frame budget)`
      );
    }
  }, [componentName]);

  return metrics;
};

const PerformanceOverlay = React.memo<{ metrics: PerformanceMetrics }>(
  ({ metrics }) => {
    const uiColors = useUIColors();

    const getRenderTimeColor = (time: number) => {
      if (time < 8) {
        return '#4CAF50';
      } // Green - excellent
      if (time < 16) {
        return '#FF9800';
      } // Orange - acceptable
      return '#F44336'; // Red - poor
    };

    return (
      <View
        style={[styles.overlay, { backgroundColor: uiColors.surface.elevated }]}
      >
        <Text style={[styles.componentName, { color: uiColors.text.primary }]}>
          {metrics.componentName}
        </Text>
        <Text style={[styles.metric, { color: uiColors.text.secondary }]}>
          Renders: {metrics.renderCount}
        </Text>
        <Text
          style={[
            styles.metric,
            { color: getRenderTimeColor(metrics.lastRenderTime) },
          ]}
        >
          Last: {metrics.lastRenderTime.toFixed(2)}ms
        </Text>
        <Text
          style={[
            styles.metric,
            { color: getRenderTimeColor(metrics.averageRenderTime) },
          ]}
        >
          Avg: {metrics.averageRenderTime.toFixed(2)}ms
        </Text>
      </View>
    );
  }
);

const PerformanceMonitor = React.memo<PerformanceMonitorProps>(
  ({ componentName, children, enabled = __DEV__, showOverlay = false }) => {
    const metrics = useRenderPerformance(componentName);

    if (!enabled) {
      return <>{children}</>;
    }

    return (
      <View style={styles.container}>
        {children}
        {showOverlay && <PerformanceOverlay metrics={metrics} />}
      </View>
    );
  }
);

// Hook to get performance data for all monitored components
export const usePerformanceData = () => {
  return renderTimes;
};

// Component to display performance summary
export const PerformanceSummary = React.memo(() => {
  const uiColors = useUIColors();
  const [performanceData, setPerformanceData] = useState(renderTimes);

  useEffect(() => {
    const interval = setInterval(() => {
      setPerformanceData({ ...renderTimes });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const getSummaryStats = () => {
    return Object.entries(performanceData)
      .map(([componentName, times]) => {
        if (times.length === 0) {
          return null;
        }

        const average =
          times.reduce((sum, time) => sum + time, 0) / times.length;
        const max = Math.max(...times);
        const min = Math.min(...times);

        return {
          componentName,
          renderCount: times.length,
          average,
          max,
          min,
        };
      })
      .filter(Boolean);
  };

  const stats = getSummaryStats();

  return (
    <View
      style={[styles.summary, { backgroundColor: uiColors.surface.elevated }]}
    >
      <Text style={[styles.summaryTitle, { color: uiColors.text.primary }]}>
        Performance Summary
      </Text>
      {stats.map(
        stat =>
          stat && (
            <View key={stat.componentName} style={styles.summaryItem}>
              <Text
                style={[
                  styles.summaryComponentName,
                  { color: uiColors.text.primary },
                ]}
              >
                {stat.componentName}
              </Text>
              <Text
                style={[
                  styles.summaryStats,
                  { color: uiColors.text.secondary },
                ]}
              >
                Renders: {stat.renderCount} | Avg: {stat.average.toFixed(2)}ms |
                Max: {stat.max.toFixed(2)}ms
              </Text>
            </View>
          )
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  overlay: {
    position: 'absolute',
    top: 4,
    right: 4,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    minWidth: 120,
  },
  componentName: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },
  metric: {
    fontSize: 9,
    marginBottom: 2,
  },
  summary: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  summaryItem: {
    marginBottom: 8,
  },
  summaryComponentName: {
    fontSize: 14,
    fontWeight: '500',
  },
  summaryStats: {
    fontSize: 12,
    marginTop: 2,
  },
});

PerformanceMonitor.displayName = 'PerformanceMonitor';
PerformanceOverlay.displayName = 'PerformanceOverlay';

export default PerformanceMonitor;
