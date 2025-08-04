/**
 * PERFORMANCE MONITORING SYSTEM - MAIN INTEGRATION
 *
 * Unified performance monitoring system that orchestrates all performance
 * monitoring services and provides a single API for the application.
 *
 * This is the main entry point for all performance monitoring functionality.
 */

import { performanceMonitor } from './PerformanceMonitor.service';
import { memoryLeakDetector } from './MemoryLeakDetector.service';
import { startupMonitor } from './StartupMonitor.service';
import { fpsMonitor } from './FPSMonitor.service';
import { performanceAlerting } from './PerformanceAlerting.service';
import { bundleMonitor } from './BundleMonitor.service';
import { analytics } from '@/services/analytics/PostHog.service';
import { logger } from '@/services/logger';

// ===== UNIFIED PERFORMANCE MONITORING SYSTEM =====

class UnifiedPerformanceMonitoringSystem {
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;

  /**
   * Initialize the entire performance monitoring system
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this.performInitialization();
    return this.initializationPromise;
  }

  private async performInitialization(): Promise<void> {
    try {
      logger.info('Initializing Performance Monitoring System');

      // Initialize all monitoring services in parallel
      await Promise.all([
        performanceMonitor.initialize(),
        memoryLeakDetector.initialize(),
        startupMonitor.initialize(),
        fpsMonitor.initialize(),
        performanceAlerting.initialize(),
        bundleMonitor.initialize(),
      ]);

      // Set up cross-service integrations
      this.setupServiceIntegrations();

      this.isInitialized = true;

      analytics.track('performance_system_initialized', {
        services_count: 6,
        initialization_time: Date.now(),
      });

      logger.success('Performance Monitoring System initialized successfully');
    } catch (error) {
      console.error(
        '❌ Failed to initialize Performance Monitoring System:',
        error
      );
      analytics.error(error as Error, { context: 'performance_system_init' });
      throw error;
    }
  }

  /**
   * Set up integrations between different monitoring services
   */
  private setupServiceIntegrations(): void {
    // Integrate memory metrics with alerting
    const originalTakeSnapshot = (memoryLeakDetector as Record<string, unknown>)
      .takeMemorySnapshot as (...args: unknown[]) => unknown;
    if (originalTakeSnapshot) {
      (memoryLeakDetector as Record<string, unknown>).takeMemorySnapshot =
        function (...args: any[]) {
          const result = originalTakeSnapshot.apply(this, args);

          // Get latest memory usage and send to alerting
          const snapshots = memoryLeakDetector.getMemorySnapshots();
          if (snapshots.length > 0) {
            const latest = snapshots[snapshots.length - 1];
            performanceAlerting.processMetric(
              'memory',
              'memory_usage',
              latest.totalMemory
            );
          }

          return result;
        };
    }

    // Integrate FPS metrics with alerting
    const originalCalculateFPS = (fpsMonitor as Record<string, unknown>)
      .calculateFPSMetrics as (...args: unknown[]) => unknown;
    if (originalCalculateFPS) {
      (fpsMonitor as Record<string, unknown>).calculateFPSMetrics = function (
        ...args: unknown[]
      ) {
        const result = originalCalculateFPS.apply(this, args);

        // Get current FPS and send to alerting
        const currentMetrics = fpsMonitor.getCurrentFPSMetrics();
        if (currentMetrics) {
          performanceAlerting.processMetric(
            'fps',
            'current_fps',
            currentMetrics.fps
          );
        }

        return result;
      };
    }

    // Integrate startup metrics with alerting
    const originalRecordStartup = (startupMonitor as Record<string, unknown>)
      .recordAppStartupMetrics as (...args: unknown[]) => Promise<unknown>;
    if (originalRecordStartup) {
      (startupMonitor as Record<string, unknown>).recordAppStartupMetrics =
        async function (...args: unknown[]) {
          const result = await originalRecordStartup.apply(this, args);

          // Get startup metrics and send to alerting
          const startupMetrics = startupMonitor.getStartupMetrics();
          if (startupMetrics.length > 0) {
            const latest = startupMetrics[startupMetrics.length - 1];
            performanceAlerting.processMetric(
              'startup',
              'time_to_interactive',
              latest.timeToInteractive
            );
          }

          return result;
        };
    }
  }

  /**
   * Get comprehensive system status
   */
  getSystemStatus(): {
    initialized: boolean;
    services: Record<string, boolean>;
    activeAlerts: number;
    overallScore: number;
  } {
    const services = {
      performanceMonitor: true, // These would check actual service status
      memoryLeakDetector: true,
      startupMonitor: true,
      fpsMonitor: true,
      performanceAlerting: true,
      bundleMonitor: true,
    };

    const activeAlerts = this.isInitialized
      ? performanceAlerting.getActiveAlerts().length
      : 0;
    const overallScore = this.isInitialized
      ? performanceMonitor.getPerformanceSummary().performanceScore
      : 0;

    return {
      initialized: this.isInitialized,
      services,
      activeAlerts,
      overallScore,
    };
  }

  /**
   * Generate comprehensive system report
   */
  generateSystemReport(): string {
    if (!this.isInitialized) {
      return 'Performance Monitoring System not initialized';
    }

    const reports = [
      '🎯 COMPREHENSIVE PERFORMANCE SYSTEM REPORT',
      '=' + '='.repeat(47),
      '',
      performanceMonitor.generateReport(),
      '',
      '=' + '='.repeat(47),
      '',
      memoryLeakDetector.generateLeakReport(),
      '',
      '=' + '='.repeat(47),
      '',
      startupMonitor.generateStartupReport(),
      '',
      '=' + '='.repeat(47),
      '',
      fpsMonitor.generateFPSReport(),
      '',
      '=' + '='.repeat(47),
      '',
      performanceAlerting.generateAlertingReport(),
      '',
      '=' + '='.repeat(47),
      '',
      bundleMonitor.generateBundleReport(),
    ];

    return reports.join('\n');
  }

  /**
   * Emergency stop all monitoring
   */
  emergencyStop(): void {
    console.warn('🛑 Emergency stopping Performance Monitoring System');

    try {
      performanceMonitor.stopMonitoring();
      memoryLeakDetector.stop();
      fpsMonitor.stopMonitoring();
      performanceAlerting.stop();
      bundleMonitor.stop();

      analytics.track('performance_system_emergency_stopped', {
        timestamp: Date.now(),
      });
    } catch (error) {
      console.error('Error during emergency stop:', error);
    }
  }

  /**
   * Reset all monitoring data
   */
  resetAllData(): void {
    if (!this.isInitialized) {
      return;
    }

    logger.info('Resetting all performance monitoring data');

    performanceMonitor.reset();
    memoryLeakDetector.reset();
    startupMonitor.reset();
    fpsMonitor.reset();
    performanceAlerting.reset();
    bundleMonitor.reset();

    analytics.track('performance_system_data_reset', {
      timestamp: Date.now(),
    });
  }
}

// Create singleton instance
export const unifiedPerformanceSystem =
  new UnifiedPerformanceMonitoringSystem();

// Export individual services for direct access if needed
export {
  performanceMonitor,
  memoryLeakDetector,
  startupMonitor,
  fpsMonitor,
  performanceAlerting,
  bundleMonitor,
};

// Export types
export type {
  PerformanceMetrics,
  MemoryMetrics,
  NavigationMetrics,
  AnimationMetrics,
  AppStartupMetrics,
  PerformanceAlert,
} from './PerformanceMonitor.service';

export type {
  MemoryLeakSuspect,
  LeakEvidence,
  ComponentMemoryTracker,
  ListenerTracker,
  TimerTracker,
  MemorySnapshot,
} from './MemoryLeakDetector.service';

export type {
  StartupMetrics,
  ScreenTransitionMetrics,
  InteractionMetrics,
  NavigationPattern,
  StartupAnalysis,
} from './StartupMonitor.service';

export type {
  FPSMetrics,
  AnimationPerformance,
  ScrollPerformance,
  FrameAnalysis,
} from './FPSMonitor.service';

export type {
  AlertThreshold,
  AlertRule,
  NotificationChannel,
  AlertStats,
  TrendAlert,
} from './PerformanceAlerting.service';

export type {
  BundleMetrics,
  AssetLoadingMetrics,
  CodeSplittingMetrics,
  NetworkResourceMetrics,
  BundleAnalysis,
  AssetOptimizationSuggestion,
} from './BundleMonitor.service';

// Default export is the unified system
export default unifiedPerformanceSystem;
