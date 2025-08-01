import { InteractionManager } from 'react-native';
import * as React from 'react';

// Type declarations for React Native globals
declare const __DEV__: boolean;
declare const performance:
  | {
      now(): number;
    }
  | undefined;
declare function requestAnimationFrame(
  callback: (time: number) => void
): number;

// Using performance.now() polyfill for React Native
const now = (): number => {
  if (typeof performance !== 'undefined' && performance?.now) {
    return performance.now();
  }
  return Date.now();
};

interface ComponentPerformance {
  name: string;
  mountTime: number;
  renderCount: number;
  avgRenderTime: number;
  lastRenderTime: number;
}

class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, ComponentPerformance> = new Map();
  private isEnabled = true;

  private constructor() {
    if (__DEV__) {
      this.startFrameMonitoring();
    }
  }

  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }

  enable(): void {
    this.isEnabled = true;
  }

  disable(): void {
    this.isEnabled = false;
  }

  // Track component mount/unmount performance
  trackComponentMount(componentName: string): () => void {
    if (!this.isEnabled || !__DEV__) return () => {};

    const startTime = now();

    return () => {
      const endTime = now();
      const mountTime = endTime - startTime;

      const existing = this.metrics.get(componentName);
      if (existing) {
        existing.renderCount++;
        existing.lastRenderTime = mountTime;
        existing.avgRenderTime = (existing.avgRenderTime + mountTime) / 2;
      } else {
        this.metrics.set(componentName, {
          name: componentName,
          mountTime,
          renderCount: 1,
          avgRenderTime: mountTime,
          lastRenderTime: mountTime,
        });
      }

      // Log slow components
      if (mountTime > 100) {
        console.warn(
          `🐌 Slow component mount: ${componentName} took ${mountTime.toFixed(2)}ms`
        );
      }
    };
  }

  // Track render performance
  trackRender(componentName: string): () => void {
    if (!this.isEnabled || !__DEV__) return () => {};

    const startTime = now();

    return () => {
      const endTime = now();
      const renderTime = endTime - startTime;

      const existing = this.metrics.get(componentName);
      if (existing) {
        existing.renderCount++;
        existing.lastRenderTime = renderTime;
        existing.avgRenderTime = (existing.avgRenderTime + renderTime) / 2;
      }

      // Log slow renders
      if (renderTime > 16.67) {
        // 60fps threshold
        console.warn(
          `🎨 Slow render: ${componentName} took ${renderTime.toFixed(2)}ms (>16.67ms)`
        );
      }
    };
  }

  // Track animation performance
  trackAnimation(animationName: string): () => void {
    if (!this.isEnabled || !__DEV__) return () => {};

    const startTime = now();
    let frameCount = 0;

    const frameCallback = () => {
      frameCount++;
    };

    // Monitor animation frames (simplified)
    const intervalId = setInterval(frameCallback, 16.67); // ~60fps

    return () => {
      clearInterval(intervalId);
      const endTime = now();
      const duration = endTime - startTime;
      const fps = frameCount / (duration / 1000);

      console.log(
        `🎬 Animation "${animationName}": ${fps.toFixed(1)}fps over ${duration.toFixed(0)}ms`
      );

      if (fps < 50) {
        console.warn(
          `⚡ Low FPS animation: ${animationName} averaged ${fps.toFixed(1)}fps`
        );
      }
    };
  }

  // Track interaction responsiveness
  trackInteraction(interactionName: string): Promise<void> {
    if (!this.isEnabled || !__DEV__) return Promise.resolve();

    const startTime = now();

    return new Promise(resolve => {
      InteractionManager.runAfterInteractions(() => {
        const endTime = now();
        const interactionTime = endTime - startTime;

        console.log(
          `👆 Interaction "${interactionName}": ${interactionTime.toFixed(2)}ms`
        );

        if (interactionTime > 100) {
          console.warn(
            `🐌 Slow interaction: ${interactionName} took ${interactionTime.toFixed(2)}ms`
          );
        }

        resolve();
      });
    });
  }

  // Start monitoring frame rate
  private startFrameMonitoring(): void {
    let lastFrameTime = now();
    let frameCount = 0;

    const monitor = () => {
      const currentTime = now();
      frameCount++;

      // Log FPS every 2 seconds
      if (currentTime - lastFrameTime >= 2000) {
        const fps = frameCount / ((currentTime - lastFrameTime) / 1000);

        if (fps < 50) {
          console.warn(`📱 Overall FPS: ${fps.toFixed(1)} (below 50fps)`);
        } else if (fps < 55) {
          console.log(`📱 Overall FPS: ${fps.toFixed(1)} (good)`);
        }

        frameCount = 0;
        lastFrameTime = currentTime;
      }

      if (typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(monitor);
      }
    };

    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(monitor);
    }
  }

  // Get performance report
  getReport(): ComponentPerformance[] {
    return Array.from(this.metrics.values()).sort(
      (a, b) => b.avgRenderTime - a.avgRenderTime
    );
  }

  // Print performance report
  printReport(): void {
    if (!this.isEnabled || typeof __DEV__ === 'undefined' || !__DEV__) return;

    console.group('📊 Performance Report');

    const report = this.getReport();
    if (report.length === 0) {
      console.log('No performance data collected yet');
      console.groupEnd();
      return;
    }

    console.table(
      report.map(metric => ({
        Component: metric.name,
        Renders: metric.renderCount,
        'Avg Time (ms)': metric.avgRenderTime.toFixed(2),
        'Last Time (ms)': metric.lastRenderTime.toFixed(2),
        Status: metric.avgRenderTime > 16.67 ? '🐌 Slow' : '✅ Good',
      }))
    );

    console.groupEnd();
  }

  // Clear metrics
  clear(): void {
    this.metrics.clear();
  }
}

// Export singleton instance
export const performanceMonitor = PerformanceMonitor.getInstance();

// React hooks for easy component monitoring
export const usePerformanceMonitor = (componentName: string) => {
  const trackMount = () =>
    performanceMonitor.trackComponentMount(componentName);
  const trackRender = () => performanceMonitor.trackRender(componentName);
  const trackInteraction = (name: string) =>
    performanceMonitor.trackInteraction(`${componentName}.${name}`);

  return { trackMount, trackRender, trackInteraction };
};

// Higher-order component for automatic monitoring
export const withPerformanceMonitor = <T extends object>(
  Component: React.ComponentType<T>,
  componentName?: string
) => {
  const WrappedComponent = (props: T) => {
    const name =
      componentName || Component.displayName || Component.name || 'Unknown';
    const endMount = performanceMonitor.trackComponentMount(name);

    React.useEffect(() => {
      return endMount;
    }, [endMount]);

    return React.createElement(Component, props);
  };

  WrappedComponent.displayName = `withPerformanceMonitor(${componentName || Component.displayName || Component.name})`;

  return WrappedComponent;
};

export default performanceMonitor;
