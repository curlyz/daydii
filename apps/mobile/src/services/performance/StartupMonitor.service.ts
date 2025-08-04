/**
 * APP STARTUP & SCREEN TRANSITION PERFORMANCE MONITOR
 *
 * Comprehensive monitoring of app startup performance and screen transitions
 * with detailed metrics collection and performance regression detection.
 *
 * Features:
 * - Cold/warm startup time measurement
 * - Screen transition performance tracking
 * - Time to Interactive (TTI) measurement
 * - Bundle loading time analysis
 * - Navigation performance patterns
 * - Startup regression detection
 * - Performance bottleneck identification
 */

import { Platform, InteractionManager, Dimensions } from 'react-native';
import { analytics } from '@/services/analytics/PostHog.service';
import { logger } from '@/services/logger';

// ===== INTERFACES =====

export interface StartupMetrics {
  type: 'cold' | 'warm' | 'hot';
  startTime: number;
  bundleLoadTime?: number;
  jsInitTime: number;
  firstRenderTime: number;
  timeToInteractive: number;
  splashScreenDuration?: number;
  appReadyTime: number;
  platform: string;
  screenSize: { width: number; height: number };
  memoryAtStart: number;
}

export interface ScreenTransitionMetrics {
  fromScreen: string;
  toScreen: string;
  startTime: number;
  endTime: number;
  totalDuration: number;
  renderTime: number;
  interactionTime: number;
  animationDuration?: number;
  preloadTime?: number;
  memoryBefore: number;
  memoryAfter: number;
  wasPreloaded: boolean;
  transitionType: 'push' | 'pop' | 'replace' | 'reset';
}

export interface InteractionMetrics {
  actionType: 'tap' | 'swipe' | 'scroll' | 'gesture';
  responseTime: number;
  elementType?: string;
  screenName: string;
  timestamp: number;
  successful: boolean;
}

export interface NavigationPattern {
  path: string[];
  frequency: number;
  averageTransitionTime: number;
  lastUsed: number;
  performanceScore: number;
}

export interface StartupAnalysis {
  averageColdStart: number;
  averageWarmStart: number;
  fastestStartup: number;
  slowestStartup: number;
  startupTrend: 'improving' | 'stable' | 'degrading';
  commonBottlenecks: string[];
  recommendedOptimizations: string[];
}

// ===== STARTUP MONITOR SERVICE =====

class StartupMonitorService {
  private isInitialized = false;
  private startupMetrics: StartupMetrics[] = [];
  private transitionMetrics: ScreenTransitionMetrics[] = [];
  private interactionMetrics: InteractionMetrics[] = [];
  private navigationPatterns = new Map<string, NavigationPattern>();

  // Timing tracking
  private appStartTime = Date.now();
  private jsInitTime: number | null = null;
  private firstRenderTime: number | null = null;
  private appReadyTime: number | null = null;
  private currentTransition: Partial<ScreenTransitionMetrics> | null = null;

  // Performance baselines
  private startupBaseline: { cold: number; warm: number } = {
    cold: 0,
    warm: 0,
  };
  private transitionBaseline = new Map<string, number>();

  /**
   * Initialize startup monitoring
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Mark JS initialization time
      this.jsInitTime = Date.now();

      // Set up startup measurement
      await this.measureStartupMetrics();

      // Set up interaction monitoring
      this.setupInteractionMonitoring();

      this.isInitialized = true;

      analytics.track('startup_monitor_initialized', {
        platform: Platform.OS,
        init_time: this.jsInitTime - this.appStartTime,
      });

      if (__DEV__) {
        logger.info('Startup monitor initialized');
      }
    } catch (error) {
      logger.error('Failed to initialize startup monitor', error as Error);
      analytics.error(error as Error, { context: 'startup_monitor_init' });
      throw error;
    }
  }

  // ===== STARTUP MEASUREMENT =====

  private async measureStartupMetrics(): Promise<void> {
    const startTime = this.appStartTime;
    const jsInitTime = this.jsInitTime!;

    // Wait for first render
    await new Promise<void>(resolve => {
      // Use both RAF and InteractionManager for accurate timing
      requestAnimationFrame(() => {
        this.firstRenderTime = Date.now();

        InteractionManager.runAfterInteractions(() => {
          this.appReadyTime = Date.now();
          resolve();
        });
      });
    });

    const firstRenderTime = this.firstRenderTime!;
    const appReadyTime = this.appReadyTime!;

    // Determine startup type
    const startupType = this.determineStartupType();

    // Get screen dimensions
    const screenSize = Dimensions.get('screen');

    // Estimate memory at start
    const memoryAtStart = this.estimateStartupMemory();

    const metrics: StartupMetrics = {
      type: startupType,
      startTime,
      jsInitTime: jsInitTime - startTime,
      firstRenderTime: firstRenderTime - startTime,
      timeToInteractive: appReadyTime - startTime,
      appReadyTime: appReadyTime - startTime,
      platform: Platform.OS,
      screenSize: { width: screenSize.width, height: screenSize.height },
      memoryAtStart,
    };

    // Add bundle load time for web platform
    if (Platform.OS === 'web' && (window as any).performance) {
      const perfTiming = (window as any).performance.timing;
      if (perfTiming) {
        metrics.bundleLoadTime =
          perfTiming.loadEventEnd - perfTiming.navigationStart;
      }
    }

    this.startupMetrics.push(metrics);

    // Update baseline
    this.updateStartupBaseline(metrics);

    // Track startup performance
    analytics.track('app_startup_measured', {
      startup_type: startupType,
      js_init_time: metrics.jsInitTime,
      first_render_time: metrics.firstRenderTime,
      time_to_interactive: metrics.timeToInteractive,
      platform: Platform.OS,
      bundle_load_time: metrics.bundleLoadTime,
    });

    // Check for performance regression
    this.checkStartupRegression(metrics);

    if (__DEV__) {
      logger.performance(
        `${startupType} startup measured`,
        metrics.timeToInteractive,
        {
          startupType,
          timeToInteractive: metrics.timeToInteractive,
          jsInitTime: metrics.jsInitTime,
          firstRenderTime: metrics.firstRenderTime,
        }
      );
    }
  }

  private determineStartupType(): 'cold' | 'warm' | 'hot' {
    // This is a simplified determination
    // In practice, you'd track app state and process lifecycle

    if (this.startupMetrics.length === 0) {
      return 'cold'; // First startup is always cold
    }

    const lastStartup = this.startupMetrics[this.startupMetrics.length - 1];
    const timeSinceLastStartup = Date.now() - lastStartup.startTime;

    if (timeSinceLastStartup < 30000) {
      // 30 seconds
      return 'hot';
    } else if (timeSinceLastStartup < 300000) {
      // 5 minutes
      return 'warm';
    } else {
      return 'cold';
    }
  }

  private estimateStartupMemory(): number {
    // Base memory estimation for app startup
    let baseMemory = 35; // MB

    // Platform adjustments
    if (Platform.OS === 'ios') {
      baseMemory *= 1.3;
    } else if (Platform.OS === 'android') {
      baseMemory *= 1.1;
    }

    // Screen size adjustment
    const { width, height } = Dimensions.get('screen');
    const screenArea = width * height;
    const baseArea = 1080 * 1920; // Base 1080p screen

    if (screenArea > baseArea) {
      baseMemory *= 1.2; // Higher resolution screens use more memory
    }

    return Math.round(baseMemory);
  }

  private updateStartupBaseline(metrics: StartupMetrics): void {
    const existing = this.startupBaseline[metrics.type];
    if (existing === 0) {
      this.startupBaseline[metrics.type] = metrics.timeToInteractive;
    } else {
      // Use exponential moving average
      this.startupBaseline[metrics.type] = Math.round(
        existing * 0.8 + metrics.timeToInteractive * 0.2
      );
    }
  }

  private checkStartupRegression(metrics: StartupMetrics): void {
    const baseline = this.startupBaseline[metrics.type];
    if (baseline === 0) {
      return;
    } // No baseline yet

    const regression = metrics.timeToInteractive - baseline;
    const regressionPercent = (regression / baseline) * 100;

    // Alert on significant regression (>25% slower)
    if (regressionPercent > 25) {
      analytics.track('startup_regression_detected', {
        startup_type: metrics.type,
        current_time: metrics.timeToInteractive,
        baseline_time: baseline,
        regression_ms: regression,
        regression_percent: regressionPercent,
      });

      if (__DEV__) {
        logger.warn(
          `Startup regression: ${metrics.type} start ${regression}ms slower than baseline`,
          {
            startupType: metrics.type,
            regression,
            baseline: baseline,
            currentTime: metrics.timeToInteractive,
          }
        );
      }
    }
  }

  // ===== SCREEN TRANSITION MONITORING =====

  /**
   * Start tracking a screen transition
   */
  startScreenTransition(
    fromScreen: string,
    toScreen: string,
    transitionType: ScreenTransitionMetrics['transitionType'] = 'push',
    wasPreloaded = false
  ): void {
    if (!this.isInitialized) {
      return;
    }

    const startTime = Date.now();

    this.currentTransition = {
      fromScreen,
      toScreen,
      startTime,
      transitionType,
      wasPreloaded,
      memoryBefore: this.estimateCurrentMemory(),
    };

    // Track navigation pattern
    this.trackNavigationPattern(fromScreen, toScreen);
  }

  /**
   * Complete screen transition tracking
   */
  completeScreenTransition(
    renderTime?: number,
    animationDuration?: number
  ): void {
    if (!this.currentTransition) {
      return;
    }

    const endTime = Date.now();
    const totalDuration = endTime - this.currentTransition.startTime!;

    // Wait for interactions to complete before measuring TTI
    InteractionManager.runAfterInteractions(() => {
      const interactionTime = Date.now();

      const metrics: ScreenTransitionMetrics = {
        ...this.currentTransition!,
        endTime,
        totalDuration,
        renderTime: renderTime || totalDuration,
        interactionTime: interactionTime - this.currentTransition!.startTime!,
        animationDuration,
        memoryAfter: this.estimateCurrentMemory(),
      } as ScreenTransitionMetrics;

      this.transitionMetrics.push(metrics);

      // Keep only last 100 transitions
      if (this.transitionMetrics.length > 100) {
        this.transitionMetrics = this.transitionMetrics.slice(-100);
      }

      // Update transition baseline
      this.updateTransitionBaseline(metrics);

      // Check for slow transitions
      this.checkTransitionPerformance(metrics);

      // Track to analytics
      analytics.track('screen_transition_completed', {
        from_screen: metrics.fromScreen,
        to_screen: metrics.toScreen,
        total_duration: metrics.totalDuration,
        render_time: metrics.renderTime,
        interaction_time: metrics.interactionTime,
        was_preloaded: metrics.wasPreloaded,
        transition_type: metrics.transitionType,
        memory_delta: metrics.memoryAfter - metrics.memoryBefore,
      });

      this.currentTransition = null;
    });
  }

  private updateTransitionBaseline(metrics: ScreenTransitionMetrics): void {
    const key = `${metrics.fromScreen}->${metrics.toScreen}`;
    const existing = this.transitionBaseline.get(key);

    if (!existing) {
      this.transitionBaseline.set(key, metrics.totalDuration);
    } else {
      // Exponential moving average
      const newBaseline = Math.round(
        existing * 0.7 + metrics.totalDuration * 0.3
      );
      this.transitionBaseline.set(key, newBaseline);
    }
  }

  private checkTransitionPerformance(metrics: ScreenTransitionMetrics): void {
    const key = `${metrics.fromScreen}->${metrics.toScreen}`;
    const baseline = this.transitionBaseline.get(key);

    // Check against global threshold (1 second)
    if (metrics.totalDuration > 1000 && !metrics.wasPreloaded) {
      if (__DEV__) {
        logger.warn(`Slow transition: ${key} took ${metrics.totalDuration}ms`, {
          transitionKey: key,
          duration: metrics.totalDuration,
          wasPreloaded: metrics.wasPreloaded,
          fromScreen: metrics.fromScreen,
          toScreen: metrics.toScreen,
        });
      }
    }

    // Check against baseline if available
    if (baseline && metrics.totalDuration > baseline * 1.5) {
      analytics.track('transition_regression_detected', {
        transition: key,
        current_time: metrics.totalDuration,
        baseline_time: baseline,
        regression_ms: metrics.totalDuration - baseline,
      });
    }
  }

  private trackNavigationPattern(fromScreen: string, toScreen: string): void {
    // This would track common navigation paths for optimization
    const pattern = `${fromScreen}->${toScreen}`;
    const existing = this.navigationPatterns.get(pattern);

    if (existing) {
      existing.frequency++;
      existing.lastUsed = Date.now();
    } else {
      this.navigationPatterns.set(pattern, {
        path: [fromScreen, toScreen],
        frequency: 1,
        averageTransitionTime: 0,
        lastUsed: Date.now(),
        performanceScore: 100,
      });
    }
  }

  // ===== INTERACTION MONITORING =====

  private setupInteractionMonitoring(): void {
    // This would set up gesture and touch monitoring
    // For now, we provide a manual tracking API
  }

  /**
   * Track user interaction performance
   */
  trackInteraction(
    actionType: InteractionMetrics['actionType'],
    elementType: string,
    screenName: string,
    startTime: number,
    successful = true
  ): void {
    if (!this.isInitialized) {
      return;
    }

    const responseTime = Date.now() - startTime;

    const metrics: InteractionMetrics = {
      actionType,
      responseTime,
      elementType,
      screenName,
      timestamp: Date.now(),
      successful,
    };

    this.interactionMetrics.push(metrics);

    // Keep only last 200 interactions
    if (this.interactionMetrics.length > 200) {
      this.interactionMetrics = this.interactionMetrics.slice(-200);
    }

    // Alert on slow interactions
    if (responseTime > 500) {
      if (__DEV__) {
        logger.warn(
          `Slow interaction: ${actionType} on ${elementType} took ${responseTime}ms`,
          {
            actionType,
            elementType,
            responseTime,
            screenName,
            threshold: 500,
          }
        );
      }
    }

    // Track to analytics
    analytics.track('user_interaction_measured', {
      action_type: actionType,
      response_time: responseTime,
      element_type: elementType,
      screen_name: screenName,
      successful,
    });
  }

  // ===== UTILITY METHODS =====

  private estimateCurrentMemory(): number {
    // Simplified memory estimation
    // In practice, this would use native APIs or more sophisticated tracking
    return 50 + Math.random() * 20; // 50-70MB range
  }

  // ===== PUBLIC API =====

  /**
   * Get startup metrics summary
   */
  getStartupSummary(): StartupAnalysis {
    if (this.startupMetrics.length === 0) {
      return {
        averageColdStart: 0,
        averageWarmStart: 0,
        fastestStartup: 0,
        slowestStartup: 0,
        startupTrend: 'stable',
        commonBottlenecks: [],
        recommendedOptimizations: [],
      };
    }

    const coldStarts = this.startupMetrics.filter(m => m.type === 'cold');
    const warmStarts = this.startupMetrics.filter(m => m.type === 'warm');

    const averageColdStart =
      coldStarts.length > 0
        ? coldStarts.reduce((sum, m) => sum + m.timeToInteractive, 0) /
          coldStarts.length
        : 0;

    const averageWarmStart =
      warmStarts.length > 0
        ? warmStarts.reduce((sum, m) => sum + m.timeToInteractive, 0) /
          warmStarts.length
        : 0;

    const allTimes = this.startupMetrics.map(m => m.timeToInteractive);
    const fastestStartup = Math.min(...allTimes);
    const slowestStartup = Math.max(...allTimes);

    // Calculate trend
    const recentStarts = this.startupMetrics.slice(-5);
    const trend = this.calculateStartupTrend(recentStarts);

    // Identify bottlenecks
    const bottlenecks = this.identifyStartupBottlenecks();
    const optimizations = this.suggestOptimizations(bottlenecks);

    return {
      averageColdStart: Math.round(averageColdStart),
      averageWarmStart: Math.round(averageWarmStart),
      fastestStartup: Math.round(fastestStartup),
      slowestStartup: Math.round(slowestStartup),
      startupTrend: trend,
      commonBottlenecks: bottlenecks,
      recommendedOptimizations: optimizations,
    };
  }

  private calculateStartupTrend(
    recentStartups: StartupMetrics[]
  ): 'improving' | 'stable' | 'degrading' {
    if (recentStartups.length < 3) {
      return 'stable';
    }

    const first =
      recentStartups
        .slice(0, 2)
        .reduce((sum, m) => sum + m.timeToInteractive, 0) / 2;
    const last =
      recentStartups
        .slice(-2)
        .reduce((sum, m) => sum + m.timeToInteractive, 0) / 2;

    const change = (last - first) / first;

    if (change > 0.1) {
      return 'degrading';
    }
    if (change < -0.1) {
      return 'improving';
    }
    return 'stable';
  }

  private identifyStartupBottlenecks(): string[] {
    const bottlenecks: string[] = [];

    // Analyze startup phases
    const avgJsInit =
      this.startupMetrics.reduce((sum, m) => sum + m.jsInitTime, 0) /
      this.startupMetrics.length;
    const avgFirstRender =
      this.startupMetrics.reduce((sum, m) => sum + m.firstRenderTime, 0) /
      this.startupMetrics.length;
    const avgTTI =
      this.startupMetrics.reduce((sum, m) => sum + m.timeToInteractive, 0) /
      this.startupMetrics.length;

    if (avgJsInit > 1000) {
      bottlenecks.push('Slow JavaScript initialization');
    }
    if (avgFirstRender - avgJsInit > 500) {
      bottlenecks.push('Slow first render');
    }
    if (avgTTI - avgFirstRender > 1000) {
      bottlenecks.push('Slow time to interactive');
    }

    // Bundle size analysis
    const bundleLoads = this.startupMetrics
      .filter(m => m.bundleLoadTime)
      .map(m => m.bundleLoadTime!);
    if (bundleLoads.length > 0) {
      const avgBundleLoad =
        bundleLoads.reduce((sum, t) => sum + t, 0) / bundleLoads.length;
      if (avgBundleLoad > 2000) {
        bottlenecks.push('Large bundle size');
      }
    }

    return bottlenecks;
  }

  private suggestOptimizations(bottlenecks: string[]): string[] {
    const suggestions: string[] = [];

    if (bottlenecks.includes('Slow JavaScript initialization')) {
      suggestions.push('Consider code splitting and lazy loading');
      suggestions.push('Optimize heavy computations in app initialization');
    }

    if (bottlenecks.includes('Slow first render')) {
      suggestions.push('Implement screen preloading');
      suggestions.push('Optimize initial screen component complexity');
    }

    if (bottlenecks.includes('Slow time to interactive')) {
      suggestions.push('Defer non-critical feature initialization');
      suggestions.push('Use React.lazy for heavy components');
    }

    if (bottlenecks.includes('Large bundle size')) {
      suggestions.push('Enable Hermes engine for Android');
      suggestions.push('Implement dynamic imports for features');
    }

    return suggestions;
  }

  /**
   * Get all startup metrics
   */
  getStartupMetrics(): StartupMetrics[] {
    return [...this.startupMetrics];
  }

  /**
   * Get screen transition metrics
   */
  getTransitionMetrics(): ScreenTransitionMetrics[] {
    return [...this.transitionMetrics];
  }

  /**
   * Get interaction metrics
   */
  getInteractionMetrics(): InteractionMetrics[] {
    return [...this.interactionMetrics];
  }

  /**
   * Generate startup performance report
   */
  generateStartupReport(): string {
    const summary = this.getStartupSummary();
    const recentTransitions = this.transitionMetrics.slice(-10);
    const recentInteractions = this.interactionMetrics.slice(-20);

    return `
⏱️ STARTUP & TRANSITION PERFORMANCE REPORT
==========================================

🚀 Startup Performance:
- Average Cold Start: ${summary.averageColdStart}ms
- Average Warm Start: ${summary.averageWarmStart}ms
- Fastest Startup: ${summary.fastestStartup}ms
- Slowest Startup: ${summary.slowestStartup}ms
- Trend: ${summary.startupTrend}

🔄 Recent Transitions (Last 10):
${recentTransitions
  .map(
    t =>
      `- ${t.fromScreen} → ${t.toScreen}: ${t.totalDuration}ms${t.wasPreloaded ? ' (preloaded)' : ''}`
  )
  .join('\n')}

👆 Recent Interactions (Last 20):
${recentInteractions
  .slice(0, 5)
  .map(i => `- ${i.actionType} on ${i.elementType}: ${i.responseTime}ms`)
  .join(
    '\n'
  )}${recentInteractions.length > 5 ? `\n... and ${recentInteractions.length - 5} more` : ''}

⚠️ Identified Bottlenecks:
${summary.commonBottlenecks.map(b => `- ${b}`).join('\n')}

💡 Recommended Optimizations:
${summary.recommendedOptimizations.map(o => `- ${o}`).join('\n')}

📊 Metrics Collected:
- Startup Events: ${this.startupMetrics.length}
- Screen Transitions: ${this.transitionMetrics.length}
- User Interactions: ${this.interactionMetrics.length}

Generated: ${new Date().toLocaleString()}
    `.trim();
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.startupMetrics = [];
    this.transitionMetrics = [];
    this.interactionMetrics = [];
    this.navigationPatterns.clear();
    this.transitionBaseline.clear();
    this.startupBaseline = { cold: 0, warm: 0 };

    if (__DEV__) {
      logger.info('Startup monitor reset');
    }
  }
}

// Export singleton instance
export const startupMonitor = new StartupMonitorService();
export default startupMonitor;
