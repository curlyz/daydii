/**
 * FPS & ANIMATION PERFORMANCE MONITOR
 *
 * Real-time FPS monitoring and animation performance analysis with
 * frame drop detection, jank identification, and smooth playback optimization.
 *
 * Features:
 * - Real-time FPS measurement
 * - Frame drop detection and analysis
 * - Animation performance scoring
 * - Jank detection (frame time spikes)
 * - UI thread vs JS thread performance monitoring
 * - Smooth scrolling analysis
 * - GPU utilization estimation
 * - Animation regression detection
 */

import { Platform } from 'react-native';
import { analytics } from '@/services/analytics/PostHog.service';
import { logger } from '@/services/logger';

// ===== INTERFACES =====

export interface FPSMetrics {
  timestamp: number;
  fps: number;
  frameTime: number; // milliseconds per frame
  droppedFrames: number;
  jankFrames: number; // frames taking >16ms
  uiThreadUtilization?: number; // 0-100%
  jsThreadUtilization?: number; // 0-100%
  gpuUtilization?: number; // 0-100%
}

export interface AnimationPerformance {
  animationId: string;
  animationType: 'transition' | 'gesture' | 'scroll' | 'custom';
  startTime: number;
  endTime: number;
  duration: number;
  averageFps: number;
  minFps: number;
  maxFps: number;
  droppedFrames: number;
  jankFrames: number;
  frameTimeVariance: number; // consistency measure
  performanceScore: number; // 0-100
  smoothnessScore: number; // 0-100
}

export interface ScrollPerformance {
  scrollableComponent: string;
  startTime: number;
  endTime: number;
  averageFps: number;
  scrollDistance: number;
  scrollVelocity: number;
  frameDrops: number;
  jankEvents: number;
  smoothnessScore: number;
}

export interface FrameAnalysis {
  frameNumber: number;
  timestamp: number;
  frameTime: number;
  isDropped: boolean;
  isJank: boolean; // >16ms for 60fps
  threadBreakdown?: {
    uiThread: number;
    jsThread: number;
    nativeThread: number;
  };
}

export interface PerformanceAlert {
  id: string;
  type:
    | 'fps_drop'
    | 'jank_detected'
    | 'animation_regression'
    | 'scroll_performance';
  severity: 'low' | 'medium' | 'high';
  message: string;
  timestamp: number;
  details: Record<string, unknown>;
  resolved: boolean;
}

// ===== FPS MONITOR SERVICE =====

class FPSMonitorService {
  private isMonitoring = false;
  private isInitialized = false;

  // Monitoring state
  private animationFrame: number | null = null;
  private lastFrameTime = 0;
  private frameCount = 0;
  private frameHistory: FrameAnalysis[] = [];

  // Metrics storage
  private fpsMetrics: FPSMetrics[] = [];
  private animationPerformance: AnimationPerformance[] = [];
  private scrollPerformance: ScrollPerformance[] = [];
  private performanceAlerts: PerformanceAlert[] = [];

  // Active tracking
  private activeAnimations = new Map<string, Partial<AnimationPerformance>>();
  private activeScrolls = new Map<string, Partial<ScrollPerformance>>();

  // Performance thresholds
  private thresholds = {
    targetFps: 60,
    minAcceptableFps: 45,
    jankThreshold: 16.67, // milliseconds (60fps frame time)
    severeJankThreshold: 33.33, // 2x frame time
    performanceScoreThreshold: 80,
  };

  // Performance analysis
  private fpsBaseline = 60;
  private lastPerformanceCheck = 0;

  /**
   * Initialize FPS monitoring
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Start FPS monitoring
      this.startFPSMonitoring();

      // Set up performance analysis
      this.setupPerformanceAnalysis();

      this.isInitialized = true;

      analytics.track('fps_monitor_initialized', {
        platform: Platform.OS,
        target_fps: this.thresholds.targetFps,
      });

      if (__DEV__) {
        logger.debug('FPS monitor initialized');
      }
    } catch (error) {
      console.error('Failed to initialize FPS monitor:', error);
      analytics.error(error as Error, { context: 'fps_monitor_init' });
      throw error;
    }
  }

  /**
   * Start monitoring FPS
   */
  startMonitoring(): void {
    if (!this.isInitialized) {
      throw new Error('FPS monitor not initialized. Call initialize() first.');
    }

    this.isMonitoring = true;
    this.startFPSMonitoring();

    if (__DEV__) {
      logger.debug('FPS monitoring started');
    }
  }

  /**
   * Stop monitoring FPS
   */
  stopMonitoring(): void {
    this.isMonitoring = false;

    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
      this.animationFrame = null;
    }

    if (__DEV__) {
      logger.debug('FPS monitoring stopped');
    }
  }

  // ===== FPS MONITORING =====

  private startFPSMonitoring(): void {
    if (!this.isMonitoring) {
      return;
    }

    const measureFrame = (timestamp: number) => {
      if (!this.isMonitoring) {
        return;
      }

      // Calculate frame time
      const frameTime =
        this.lastFrameTime > 0 ? timestamp - this.lastFrameTime : 0;
      this.lastFrameTime = timestamp;

      if (frameTime > 0) {
        this.analyzeFrame(timestamp, frameTime);
      }

      // Schedule next frame
      this.animationFrame = requestAnimationFrame(measureFrame);
    };

    this.animationFrame = requestAnimationFrame(measureFrame);
  }

  private analyzeFrame(timestamp: number, frameTime: number): void {
    this.frameCount++;

    // Analyze frame performance
    const isDropped = frameTime > this.thresholds.jankThreshold * 1.5; // 25ms threshold
    const isJank = frameTime > this.thresholds.jankThreshold;

    const frameAnalysis: FrameAnalysis = {
      frameNumber: this.frameCount,
      timestamp,
      frameTime,
      isDropped,
      isJank,
    };

    this.frameHistory.push(frameAnalysis);

    // Keep only last 600 frames (10 seconds at 60fps)
    if (this.frameHistory.length > 600) {
      this.frameHistory = this.frameHistory.slice(-600);
    }

    // Calculate current FPS every 60 frames (1 second)
    if (this.frameCount % 60 === 0) {
      this.calculateFPSMetrics();
    }

    // Check for severe jank
    if (frameTime > this.thresholds.severeJankThreshold) {
      this.handleSevereJank(frameTime, timestamp);
    }
  }

  private calculateFPSMetrics(): void {
    const recentFrames = this.frameHistory.slice(-60); // Last 60 frames
    if (recentFrames.length === 0) {
      return;
    }

    const totalTime =
      recentFrames[recentFrames.length - 1].timestamp -
      recentFrames[0].timestamp;
    const fps = Math.round((recentFrames.length - 1) / (totalTime / 1000));

    const averageFrameTime =
      recentFrames.reduce((sum, frame) => sum + frame.frameTime, 0) /
      recentFrames.length;
    const droppedFrames = recentFrames.filter(frame => frame.isDropped).length;
    const jankFrames = recentFrames.filter(frame => frame.isJank).length;

    const metrics: FPSMetrics = {
      timestamp: Date.now(),
      fps,
      frameTime: averageFrameTime,
      droppedFrames,
      jankFrames,
    };

    // Add platform-specific metrics
    this.addPlatformSpecificMetrics(metrics);

    this.fpsMetrics.push(metrics);

    // Keep only last 200 FPS metrics
    if (this.fpsMetrics.length > 200) {
      this.fpsMetrics = this.fpsMetrics.slice(-200);
    }

    // Check for FPS drops
    this.checkFPSPerformance(metrics);
  }

  private addPlatformSpecificMetrics(metrics: FPSMetrics): void {
    // Web-specific metrics
    if (Platform.OS === 'web') {
      // Estimate thread utilization based on frame time consistency
      const recentFrameTimes = this.frameHistory
        .slice(-30)
        .map(f => f.frameTime);
      const variance = this.calculateVariance(recentFrameTimes);

      // High variance suggests JS thread blocking
      metrics.jsThreadUtilization = Math.min(100, variance * 3);
      metrics.uiThreadUtilization = Math.min(100, metrics.frameTime * 2);
    }

    // Estimate GPU utilization based on frame drops and jank
    const jankRatio = metrics.jankFrames / 60;
    metrics.gpuUtilization = Math.min(100, jankRatio * 150);
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, diff) => sum + diff, 0) / values.length;
  }

  private handleSevereJank(frameTime: number, timestamp: number): void {
    this.createPerformanceAlert(
      'jank_detected',
      'high',
      `Severe frame jank detected: ${frameTime.toFixed(1)}ms`,
      {
        frame_time: frameTime,
        timestamp,
        threshold: this.thresholds.severeJankThreshold,
      }
    );

    if (__DEV__) {
      console.warn(`🐌 Severe jank: ${frameTime.toFixed(1)}ms frame time`);
    }
  }

  private checkFPSPerformance(metrics: FPSMetrics): void {
    // Check for FPS drops
    if (metrics.fps < this.thresholds.minAcceptableFps) {
      this.createPerformanceAlert(
        'fps_drop',
        metrics.fps < 30 ? 'high' : 'medium',
        `FPS dropped to ${metrics.fps}`,
        {
          current_fps: metrics.fps,
          target_fps: this.thresholds.targetFps,
          min_acceptable_fps: this.thresholds.minAcceptableFps,
          dropped_frames: metrics.droppedFrames,
          jank_frames: metrics.jankFrames,
        }
      );
    }

    // Track FPS metrics to analytics
    analytics.track('fps_metrics_collected', {
      fps: metrics.fps,
      frame_time: metrics.frameTime,
      dropped_frames: metrics.droppedFrames,
      jank_frames: metrics.jankFrames,
      ui_thread_utilization: metrics.uiThreadUtilization,
      js_thread_utilization: metrics.jsThreadUtilization,
    });
  }

  // ===== ANIMATION TRACKING =====

  /**
   * Start tracking an animation's performance
   */
  startAnimationTracking(
    animationId: string,
    animationType: AnimationPerformance['animationType']
  ): void {
    if (!this.isMonitoring) {
      return;
    }

    const startTime = Date.now();

    this.activeAnimations.set(animationId, {
      animationId,
      animationType,
      startTime,
      droppedFrames: 0,
      jankFrames: 0,
    });

    // Take baseline FPS measurement
    const recentFps = this.getCurrentFPS();
    if (recentFps > 0) {
      const animation = this.activeAnimations.get(animationId)!;
      animation.maxFps = recentFps;
      animation.minFps = recentFps;
      animation.averageFps = recentFps;
    }
  }

  /**
   * Update animation performance during execution
   */
  updateAnimationTracking(animationId: string): void {
    const animation = this.activeAnimations.get(animationId);
    if (!animation) {
      return;
    }

    const currentFps = this.getCurrentFPS();
    if (currentFps <= 0) {
      return;
    }

    // Update FPS stats
    animation.maxFps = Math.max(animation.maxFps || 0, currentFps);
    animation.minFps = Math.min(animation.minFps || 60, currentFps);

    // Update averages (simple moving average)
    const framesSinceStart = Math.max(
      1,
      (Date.now() - animation.startTime!) / 16.67
    );
    animation.averageFps =
      ((animation.averageFps || 0) * (framesSinceStart - 1) + currentFps) /
      framesSinceStart;

    // Count frame issues
    const recentFrame = this.frameHistory[this.frameHistory.length - 1];
    if (recentFrame) {
      if (recentFrame.isDropped) {
        animation.droppedFrames!++;
      }
      if (recentFrame.isJank) {
        animation.jankFrames!++;
      }
    }
  }

  /**
   * Complete animation tracking and calculate final performance
   */
  completeAnimationTracking(animationId: string): AnimationPerformance | null {
    const animation = this.activeAnimations.get(animationId);
    if (!animation) {
      return null;
    }

    const endTime = Date.now();
    const duration = endTime - animation.startTime!;

    // Calculate frame time variance for smoothness
    const animationFrames = this.frameHistory.filter(
      frame =>
        frame.timestamp >= animation.startTime! && frame.timestamp <= endTime
    );

    const frameTimes = animationFrames.map(frame => frame.frameTime);
    const frameTimeVariance =
      frameTimes.length > 1 ? this.calculateVariance(frameTimes) : 0;

    // Calculate performance scores
    const performanceScore = this.calculateAnimationPerformanceScore(
      animation.averageFps || 0,
      animation.droppedFrames || 0,
      animation.jankFrames || 0,
      duration
    );

    const smoothnessScore = this.calculateSmoothnessScore(
      animation.averageFps || 0,
      frameTimeVariance,
      animation.jankFrames || 0
    );

    const finalPerformance: AnimationPerformance = {
      animationId,
      animationType: animation.animationType!,
      startTime: animation.startTime!,
      endTime,
      duration,
      averageFps: Math.round((animation.averageFps || 0) * 10) / 10,
      minFps: animation.minFps || 0,
      maxFps: animation.maxFps || 0,
      droppedFrames: animation.droppedFrames || 0,
      jankFrames: animation.jankFrames || 0,
      frameTimeVariance,
      performanceScore,
      smoothnessScore,
    };

    this.animationPerformance.push(finalPerformance);

    // Keep only last 100 animations
    if (this.animationPerformance.length > 100) {
      this.animationPerformance = this.animationPerformance.slice(-100);
    }

    // Remove from active tracking
    this.activeAnimations.delete(animationId);

    // Check for poor performance
    this.checkAnimationPerformance(finalPerformance);

    // Track to analytics
    analytics.track('animation_performance_measured', {
      animation_id: animationId,
      animation_type: animation.animationType,
      duration,
      average_fps: finalPerformance.averageFps,
      dropped_frames: finalPerformance.droppedFrames,
      jank_frames: finalPerformance.jankFrames,
      performance_score: performanceScore,
      smoothness_score: smoothnessScore,
    });

    return finalPerformance;
  }

  private calculateAnimationPerformanceScore(
    averageFps: number,
    droppedFrames: number,
    jankFrames: number,
    duration: number
  ): number {
    let score = 100;

    // FPS penalty
    const fpsRatio = averageFps / this.thresholds.targetFps;
    if (fpsRatio < 1) {
      score -= (1 - fpsRatio) * 50; // Up to 50 points penalty
    }

    // Dropped frames penalty
    const frameCount = Math.max(1, duration / 16.67); // Approximate frame count
    const dropRatio = droppedFrames / frameCount;
    score -= dropRatio * 30; // Up to 30 points penalty

    // Jank penalty
    const jankRatio = jankFrames / frameCount;
    score -= jankRatio * 20; // Up to 20 points penalty

    return Math.max(0, Math.round(score));
  }

  private calculateSmoothnessScore(
    averageFps: number,
    frameTimeVariance: number,
    jankFrames: number
  ): number {
    let score = 100;

    // FPS consistency bonus/penalty
    if (averageFps >= this.thresholds.targetFps * 0.9) {
      score += 10; // Bonus for high FPS
    } else {
      score -= 20; // Penalty for low FPS
    }

    // Frame time variance penalty (inconsistency)
    score -= Math.min(30, frameTimeVariance * 2);

    // Jank penalty
    score -= jankFrames * 5;

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  private checkAnimationPerformance(performance: AnimationPerformance): void {
    if (
      performance.performanceScore < this.thresholds.performanceScoreThreshold
    ) {
      this.createPerformanceAlert(
        'animation_regression',
        performance.performanceScore < 50 ? 'high' : 'medium',
        `Poor animation performance: ${performance.animationId} scored ${performance.performanceScore}/100`,
        {
          animation_id: performance.animationId,
          performance_score: performance.performanceScore,
          average_fps: performance.averageFps,
          dropped_frames: performance.droppedFrames,
          jank_frames: performance.jankFrames,
          duration: performance.duration,
        }
      );
    }
  }

  // ===== SCROLL PERFORMANCE =====

  /**
   * Start tracking scroll performance
   */
  startScrollTracking(scrollableComponent: string): void {
    if (!this.isMonitoring) {
      return;
    }

    const startTime = Date.now();

    this.activeScrolls.set(scrollableComponent, {
      scrollableComponent,
      startTime,
      frameDrops: 0,
      jankEvents: 0,
      scrollDistance: 0,
    });
  }

  /**
   * Update scroll performance metrics
   */
  updateScrollTracking(
    scrollableComponent: string,
    scrollDistance: number,
    scrollVelocity: number
  ): void {
    const scroll = this.activeScrolls.get(scrollableComponent);
    if (!scroll) {
      return;
    }

    scroll.scrollDistance = scrollDistance;
    scroll.scrollVelocity = scrollVelocity;

    // Count recent frame issues
    const recentFrame = this.frameHistory[this.frameHistory.length - 1];
    if (recentFrame) {
      if (recentFrame.isDropped) {
        scroll.frameDrops!++;
      }
      if (recentFrame.isJank) {
        scroll.jankEvents!++;
      }
    }
  }

  /**
   * Complete scroll tracking
   */
  completeScrollTracking(
    scrollableComponent: string
  ): ScrollPerformance | null {
    const scroll = this.activeScrolls.get(scrollableComponent);
    if (!scroll) {
      return null;
    }

    const endTime = Date.now();
    const duration = endTime - scroll.startTime!;

    // Calculate average FPS during scroll
    const scrollFrames = this.frameHistory.filter(
      frame =>
        frame.timestamp >= scroll.startTime! && frame.timestamp <= endTime
    );

    const averageFps =
      scrollFrames.length > 0
        ? Math.round((scrollFrames.length / (duration / 1000)) * 10) / 10
        : 0;

    // Calculate smoothness score
    const frameCount = Math.max(1, scrollFrames.length);
    const dropRatio = (scroll.frameDrops || 0) / frameCount;
    const jankRatio = (scroll.jankEvents || 0) / frameCount;

    let smoothnessScore = 100;
    smoothnessScore -= dropRatio * 50; // Dropped frames penalty
    smoothnessScore -= jankRatio * 30; // Jank penalty
    smoothnessScore = Math.max(0, Math.round(smoothnessScore));

    const finalPerformance: ScrollPerformance = {
      scrollableComponent,
      startTime: scroll.startTime!,
      endTime,
      averageFps,
      scrollDistance: scroll.scrollDistance || 0,
      scrollVelocity: scroll.scrollVelocity || 0,
      frameDrops: scroll.frameDrops || 0,
      jankEvents: scroll.jankEvents || 0,
      smoothnessScore,
    };

    this.scrollPerformance.push(finalPerformance);

    // Keep only last 50 scroll events
    if (this.scrollPerformance.length > 50) {
      this.scrollPerformance = this.scrollPerformance.slice(-50);
    }

    // Remove from active tracking
    this.activeScrolls.delete(scrollableComponent);

    // Check for poor scroll performance
    if (smoothnessScore < 70) {
      this.createPerformanceAlert(
        'scroll_performance',
        smoothnessScore < 50 ? 'high' : 'medium',
        `Poor scroll performance: ${scrollableComponent} scored ${smoothnessScore}/100`,
        {
          component: scrollableComponent,
          smoothness_score: smoothnessScore,
          average_fps: averageFps,
          frame_drops: finalPerformance.frameDrops,
          jank_events: finalPerformance.jankEvents,
        }
      );
    }

    // Track to analytics
    analytics.track('scroll_performance_measured', {
      component: scrollableComponent,
      average_fps: averageFps,
      scroll_distance: finalPerformance.scrollDistance,
      frame_drops: finalPerformance.frameDrops,
      jank_events: finalPerformance.jankEvents,
      smoothness_score: smoothnessScore,
    });

    return finalPerformance;
  }

  // ===== PERFORMANCE ANALYSIS =====

  private setupPerformanceAnalysis(): void {
    // Run performance analysis every 30 seconds
    setInterval(() => {
      if (this.isMonitoring) {
        this.runPerformanceAnalysis();
      }
    }, 30000);
  }

  private runPerformanceAnalysis(): void {
    const now = Date.now();
    if (now - this.lastPerformanceCheck < 30000) {
      return;
    } // Throttle analysis

    this.lastPerformanceCheck = now;

    // Analyze overall FPS trends
    this.analyzeFPSTrends();

    // Check for performance regressions
    this.checkPerformanceRegressions();

    // Update performance baselines
    this.updatePerformanceBaselines();
  }

  private analyzeFPSTrends(): void {
    const recentMetrics = this.fpsMetrics.slice(-10); // Last 10 measurements
    if (recentMetrics.length < 5) {
      return;
    }

    const averageFps =
      recentMetrics.reduce((sum, m) => sum + m.fps, 0) / recentMetrics.length;
    const averageJank =
      recentMetrics.reduce((sum, m) => sum + m.jankFrames, 0) /
      recentMetrics.length;

    if (averageFps < this.fpsBaseline * 0.8) {
      if (__DEV__) {
        console.warn(
          `📉 FPS declining: Average ${averageFps.toFixed(1)} vs baseline ${this.fpsBaseline}`
        );
      }
    }

    if (averageJank > 5) {
      if (__DEV__) {
        console.warn(
          `🐌 High jank: Average ${averageJank.toFixed(1)} jank frames per measurement`
        );
      }
    }
  }

  private checkPerformanceRegressions(): void {
    // Check animation performance regressions
    const recentAnimations = this.animationPerformance.slice(-10);
    if (recentAnimations.length >= 5) {
      const averageScore =
        recentAnimations.reduce((sum, a) => sum + a.performanceScore, 0) /
        recentAnimations.length;

      if (averageScore < this.thresholds.performanceScoreThreshold) {
        analytics.track('animation_performance_regression', {
          average_score: averageScore,
          threshold: this.thresholds.performanceScoreThreshold,
          recent_animations: recentAnimations.length,
        });
      }
    }
  }

  private updatePerformanceBaselines(): void {
    const recentMetrics = this.fpsMetrics.slice(-20);
    if (recentMetrics.length >= 10) {
      const averageFps =
        recentMetrics.reduce((sum, m) => sum + m.fps, 0) / recentMetrics.length;

      // Use exponential moving average for baseline
      this.fpsBaseline = Math.round(this.fpsBaseline * 0.9 + averageFps * 0.1);
    }
  }

  // ===== ALERTING =====

  private createPerformanceAlert(
    type: PerformanceAlert['type'],
    severity: PerformanceAlert['severity'],
    message: string,
    details: Record<string, unknown>
  ): void {
    const alert: PerformanceAlert = {
      id: `${type}_${Date.now()}`,
      type,
      severity,
      message,
      timestamp: Date.now(),
      details,
      resolved: false,
    };

    this.performanceAlerts.push(alert);

    // Keep only last 50 alerts
    if (this.performanceAlerts.length > 50) {
      this.performanceAlerts = this.performanceAlerts.slice(-50);
    }

    // Track alert to analytics
    analytics.track('fps_performance_alert', {
      alert_type: type,
      severity,
      message,
      details: JSON.stringify(details),
    });
  }

  // ===== UTILITY METHODS =====

  private getCurrentFPS(): number {
    const latestMetric = this.fpsMetrics[this.fpsMetrics.length - 1];
    return latestMetric?.fps || 0;
  }

  // ===== PUBLIC API =====

  /**
   * Get current FPS metrics
   */
  getCurrentFPSMetrics(): FPSMetrics | null {
    return this.fpsMetrics[this.fpsMetrics.length - 1] || null;
  }

  /**
   * Get all FPS metrics
   */
  getAllFPSMetrics(): FPSMetrics[] {
    return [...this.fpsMetrics];
  }

  /**
   * Get animation performance data
   */
  getAnimationPerformance(): AnimationPerformance[] {
    return [...this.animationPerformance];
  }

  /**
   * Get scroll performance data
   */
  getScrollPerformance(): ScrollPerformance[] {
    return [...this.scrollPerformance];
  }

  /**
   * Get performance alerts
   */
  getPerformanceAlerts(): PerformanceAlert[] {
    return [...this.performanceAlerts];
  }

  /**
   * Get active (unresolved) alerts
   */
  getActiveAlerts(): PerformanceAlert[] {
    return this.performanceAlerts.filter(alert => !alert.resolved);
  }

  /**
   * Generate FPS performance report
   */
  generateFPSReport(): string {
    const currentMetrics = this.getCurrentFPSMetrics();
    const recentAnimations = this.animationPerformance.slice(-10);
    const recentScrolls = this.scrollPerformance.slice(-5);
    const activeAlerts = this.getActiveAlerts();

    const avgFps =
      this.fpsMetrics.length > 0
        ? this.fpsMetrics.reduce((sum, m) => sum + m.fps, 0) /
          this.fpsMetrics.length
        : 0;

    const avgAnimationScore =
      recentAnimations.length > 0
        ? recentAnimations.reduce((sum, a) => sum + a.performanceScore, 0) /
          recentAnimations.length
        : 0;

    return `
📈 FPS & ANIMATION PERFORMANCE REPORT
====================================

📊 Current Performance:
- Current FPS: ${currentMetrics?.fps || 'N/A'}
- Average FPS: ${avgFps.toFixed(1)}
- FPS Baseline: ${this.fpsBaseline}
- Frame Time: ${currentMetrics?.frameTime.toFixed(1) || 'N/A'}ms

🎬 Animation Performance (Last 10):
- Average Score: ${avgAnimationScore.toFixed(1)}/100
- Animations Tracked: ${recentAnimations.length}
${recentAnimations
  .map(
    a =>
      `- ${a.animationId}: ${a.performanceScore}/100 (${a.averageFps.toFixed(1)} FPS)`
  )
  .slice(0, 5)
  .join('\n')}

📜 Scroll Performance (Last 5):
${recentScrolls
  .map(
    s =>
      `- ${s.scrollableComponent}: ${s.smoothnessScore}/100 (${s.averageFps.toFixed(1)} FPS)`
  )
  .join('\n')}

🚨 Active Alerts: ${activeAlerts.length}
${activeAlerts.map(a => `- [${a.severity.toUpperCase()}] ${a.message}`).join('\n')}

📈 Performance Metrics:
- FPS Measurements: ${this.fpsMetrics.length}
- Animations Tracked: ${this.animationPerformance.length}
- Scroll Events: ${this.scrollPerformance.length}
- Total Alerts: ${this.performanceAlerts.length}

Generated: ${new Date().toLocaleString()}
    `.trim();
  }

  /**
   * Update performance thresholds
   */
  updateThresholds(newThresholds: Partial<typeof this.thresholds>): void {
    this.thresholds = { ...this.thresholds, ...newThresholds };

    analytics.track('fps_thresholds_updated', {
      thresholds: this.thresholds,
    });
  }

  /**
   * Reset all performance data
   */
  reset(): void {
    this.fpsMetrics = [];
    this.animationPerformance = [];
    this.scrollPerformance = [];
    this.performanceAlerts = [];
    this.frameHistory = [];
    this.activeAnimations.clear();
    this.activeScrolls.clear();

    this.frameCount = 0;
    this.lastFrameTime = 0;
    this.fpsBaseline = 60;

    if (__DEV__) {
      logger.debug('FPS monitor reset');
    }
  }
}

// Export singleton instance
export const fpsMonitor = new FPSMonitorService();
export default fpsMonitor;
