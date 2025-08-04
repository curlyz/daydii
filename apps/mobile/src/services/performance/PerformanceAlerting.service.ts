/**
 * PERFORMANCE ALERTING & NOTIFICATION SYSTEM
 *
 * Comprehensive alerting system that monitors all performance metrics
 * and provides real-time notifications with severity classification,
 * alert aggregation, and automated resolution tracking.
 *
 * Features:
 * - Multi-source alert aggregation
 * - Severity-based notification routing
 * - Alert correlation and deduplication
 * - Automatic resolution detection
 * - Performance trend alerts
 * - Custom threshold management
 * - Alert history and analytics
 * - User-friendly notification display
 */

import { Alert, Platform } from 'react-native';
import { analytics } from '@/services/analytics/PostHog.service';
import { logger } from '@/services/logger';

// ===== INTERFACES =====

export interface PerformanceAlert {
  id: string;
  source:
    | 'memory'
    | 'fps'
    | 'startup'
    | 'animation'
    | 'scroll'
    | 'network'
    | 'bundle';
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  details: Record<string, unknown>;
  timestamp: number;
  resolvedAt?: number;
  acknowledged: boolean;
  actionable: boolean;
  suggestedActions: string[];
  tags: string[];
  correlationId?: string; // For grouping related alerts
}

export interface AlertThreshold {
  id: string;
  source: PerformanceAlert['source'];
  metricName: string;
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  value: number;
  windowMs: number; // Time window for evaluation
  severity: PerformanceAlert['severity'];
  enabled: boolean;
  description: string;
}

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  thresholds: AlertThreshold[];
  cooldownMs: number; // Minimum time between similar alerts
  autoResolveMs?: number; // Auto-resolve after this time
  notificationChannels: NotificationChannel[];
  enabled: boolean;
}

export interface NotificationChannel {
  type: 'console' | 'toast' | 'modal' | 'analytics' | 'persistent';
  severityFilter: PerformanceAlert['severity'][];
  enabled: boolean;
  config?: Record<string, unknown>;
}

export interface AlertStats {
  totalAlerts: number;
  activeAlerts: number;
  alertsBySource: Record<string, number>;
  alertsBySeverity: Record<string, number>;
  averageResolutionTime: number;
  alertFrequency: number; // alerts per hour
  topIssues: Array<{ type: string; count: number }>;
}

export interface TrendAlert {
  id: string;
  metricName: string;
  direction: 'increasing' | 'decreasing';
  changePercent: number;
  timeWindow: number;
  threshold: number;
  severity: PerformanceAlert['severity'];
}

// ===== PERFORMANCE ALERTING SERVICE =====

class PerformanceAlertingService {
  private isInitialized = false;
  private alerts: PerformanceAlert[] = [];
  private alertRules: AlertRule[] = [];
  private alertHistory: PerformanceAlert[] = [];
  private notificationChannels: NotificationChannel[] = [];

  // Alert management
  private alertCooldowns = new Map<string, number>();
  private alertCorrelations = new Map<string, string[]>();
  private metricHistory = new Map<
    string,
    Array<{ timestamp: number; value: number }>
  >();

  // Monitoring intervals
  private trendMonitorInterval: NodeJS.Timeout | null = null;
  private resolutionMonitorInterval: NodeJS.Timeout | null = null;

  /**
   * Initialize performance alerting system
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Set up default alert rules
      this.setupDefaultAlertRules();

      // Set up default notification channels
      this.setupDefaultNotificationChannels();

      // Start monitoring systems
      this.startTrendMonitoring();
      this.startResolutionMonitoring();

      this.isInitialized = true;

      analytics.track('performance_alerting_initialized', {
        platform: Platform.OS,
        alert_rules: this.alertRules.length,
        notification_channels: this.notificationChannels.length,
      });

      if (__DEV__) {
        logger.info('Performance alerting system initialized');
      }
    } catch (error) {
      logger.error(
        'Failed to initialize performance alerting',
        error as Error,
        { context: 'performance_alerting_init' }
      );
      analytics.error(error as Error, { context: 'performance_alerting_init' });
      throw error;
    }
  }

  // ===== ALERT RULE MANAGEMENT =====

  private setupDefaultAlertRules(): void {
    // Memory alerts
    this.alertRules.push({
      id: 'memory_high_usage',
      name: 'High Memory Usage',
      description: 'Memory usage exceeds safe thresholds',
      thresholds: [
        {
          id: 'memory_warning',
          source: 'memory',
          metricName: 'memory_usage',
          operator: 'gt',
          value: 150, // MB
          windowMs: 60000, // 1 minute
          severity: 'medium',
          enabled: true,
          description: 'Memory usage above 150MB',
        },
        {
          id: 'memory_critical',
          source: 'memory',
          metricName: 'memory_usage',
          operator: 'gt',
          value: 200, // MB
          windowMs: 30000, // 30 seconds
          severity: 'critical',
          enabled: true,
          description: 'Memory usage above 200MB',
        },
      ],
      cooldownMs: 120000, // 2 minutes
      autoResolveMs: 300000, // 5 minutes
      notificationChannels: [
        {
          type: 'console',
          severityFilter: ['medium', 'high', 'critical'],
          enabled: true,
        },
        {
          type: 'analytics',
          severityFilter: ['high', 'critical'],
          enabled: true,
        },
      ],
      enabled: true,
    });

    // FPS alerts
    this.alertRules.push({
      id: 'fps_performance',
      name: 'FPS Performance Issues',
      description: 'Frame rate drops below acceptable levels',
      thresholds: [
        {
          id: 'fps_low',
          source: 'fps',
          metricName: 'current_fps',
          operator: 'lt',
          value: 45,
          windowMs: 30000, // 30 seconds
          severity: 'medium',
          enabled: true,
          description: 'FPS below 45',
        },
        {
          id: 'fps_severe',
          source: 'fps',
          metricName: 'current_fps',
          operator: 'lt',
          value: 30,
          windowMs: 15000, // 15 seconds
          severity: 'high',
          enabled: true,
          description: 'FPS below 30',
        },
      ],
      cooldownMs: 60000, // 1 minute
      notificationChannels: [
        { type: 'console', severityFilter: ['medium', 'high'], enabled: true },
        { type: 'analytics', severityFilter: ['high'], enabled: true },
      ],
      enabled: true,
    });

    // Startup performance alerts
    this.alertRules.push({
      id: 'startup_regression',
      name: 'Startup Performance Regression',
      description: 'App startup time significantly slower than baseline',
      thresholds: [
        {
          id: 'startup_slow',
          source: 'startup',
          metricName: 'time_to_interactive',
          operator: 'gt',
          value: 3000, // 3 seconds
          windowMs: 0, // Immediate
          severity: 'medium',
          enabled: true,
          description: 'Startup time above 3 seconds',
        },
        {
          id: 'startup_critical',
          source: 'startup',
          metricName: 'time_to_interactive',
          operator: 'gt',
          value: 5000, // 5 seconds
          windowMs: 0, // Immediate
          severity: 'high',
          enabled: true,
          description: 'Startup time above 5 seconds',
        },
      ],
      cooldownMs: 300000, // 5 minutes
      notificationChannels: [
        { type: 'console', severityFilter: ['medium', 'high'], enabled: true },
        {
          type: 'analytics',
          severityFilter: ['medium', 'high'],
          enabled: true,
        },
      ],
      enabled: true,
    });

    // Animation performance alerts
    this.alertRules.push({
      id: 'animation_performance',
      name: 'Animation Performance Issues',
      description: 'Animations performing below acceptable levels',
      thresholds: [
        {
          id: 'animation_poor',
          source: 'animation',
          metricName: 'performance_score',
          operator: 'lt',
          value: 70,
          windowMs: 0, // Immediate
          severity: 'medium',
          enabled: true,
          description: 'Animation performance below 70/100',
        },
      ],
      cooldownMs: 30000, // 30 seconds
      notificationChannels: [
        { type: 'console', severityFilter: ['medium'], enabled: true },
        { type: 'analytics', severityFilter: ['medium'], enabled: true },
      ],
      enabled: true,
    });
  }

  private setupDefaultNotificationChannels(): void {
    this.notificationChannels = [
      {
        type: 'console',
        severityFilter: ['low', 'medium', 'high', 'critical'],
        enabled: __DEV__, // Only in development
      },
      {
        type: 'analytics',
        severityFilter: ['medium', 'high', 'critical'],
        enabled: true,
      },
      {
        type: 'toast',
        severityFilter: ['high', 'critical'],
        enabled: false, // Disabled by default to avoid user annoyance
      },
      {
        type: 'modal',
        severityFilter: ['critical'],
        enabled: Platform.OS !== 'web', // Only on mobile
      },
    ];
  }

  // ===== ALERT PROCESSING =====

  /**
   * Process a performance metric and check for alert conditions
   */
  processMetric(
    source: PerformanceAlert['source'],
    metricName: string,
    value: number
  ): void {
    if (!this.isInitialized) {
      return;
    }

    // Store metric history for trend analysis
    this.storeMetricHistory(source, metricName, value);

    // Check all relevant alert rules
    const relevantRules = this.alertRules.filter(
      rule =>
        rule.enabled &&
        rule.thresholds.some(
          t => t.source === source && t.metricName === metricName
        )
    );

    for (const rule of relevantRules) {
      this.evaluateAlertRule(rule, source, metricName, value);
    }
  }

  private storeMetricHistory(
    source: PerformanceAlert['source'],
    metricName: string,
    value: number
  ): void {
    const key = `${source}.${metricName}`;
    const history = this.metricHistory.get(key) || [];

    history.push({ timestamp: Date.now(), value });

    // Keep only last 100 values
    if (history.length > 100) {
      history.splice(0, history.length - 100);
    }

    this.metricHistory.set(key, history);
  }

  private evaluateAlertRule(
    rule: AlertRule,
    source: PerformanceAlert['source'],
    metricName: string,
    currentValue: number
  ): void {
    const relevantThresholds = rule.thresholds.filter(
      t => t.enabled && t.source === source && t.metricName === metricName
    );

    for (const threshold of relevantThresholds) {
      if (this.checkThreshold(threshold, currentValue)) {
        // Check cooldown
        const cooldownKey = `${rule.id}.${threshold.id}`;
        const lastAlert = this.alertCooldowns.get(cooldownKey) || 0;

        if (Date.now() - lastAlert < rule.cooldownMs) {
          continue; // Still in cooldown
        }

        // Create alert
        this.createAlert(rule, threshold, source, metricName, currentValue);
        this.alertCooldowns.set(cooldownKey, Date.now());
      }
    }
  }

  private checkThreshold(threshold: AlertThreshold, value: number): boolean {
    switch (threshold.operator) {
      case 'gt':
        return value > threshold.value;
      case 'gte':
        return value >= threshold.value;
      case 'lt':
        return value < threshold.value;
      case 'lte':
        return value <= threshold.value;
      case 'eq':
        return value === threshold.value;
      default:
        return false;
    }
  }

  private createAlert(
    rule: AlertRule,
    threshold: AlertThreshold,
    source: PerformanceAlert['source'],
    metricName: string,
    currentValue: number
  ): void {
    const alert: PerformanceAlert = {
      id: `${rule.id}_${threshold.id}_${Date.now()}`,
      source,
      type: threshold.id,
      severity: threshold.severity,
      title: rule.name,
      message: `${threshold.description}: ${metricName} is ${currentValue} (threshold: ${threshold.value})`,
      details: {
        rule_id: rule.id,
        threshold_id: threshold.id,
        metric_name: metricName,
        current_value: currentValue,
        threshold_value: threshold.value,
        operator: threshold.operator,
      },
      timestamp: Date.now(),
      acknowledged: false,
      actionable: true,
      suggestedActions: this.generateSuggestedActions(
        source,
        threshold.id,
        currentValue
      ),
      tags: [source, metricName, threshold.severity],
    };

    this.alerts.push(alert);
    this.alertHistory.push({ ...alert });

    // Keep only last 100 active alerts
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(-100);
    }

    // Keep only last 500 in history
    if (this.alertHistory.length > 500) {
      this.alertHistory = this.alertHistory.slice(-500);
    }

    // Set up auto-resolution if configured
    if (rule.autoResolveMs) {
      setTimeout(() => {
        this.autoResolveAlert(alert.id);
      }, rule.autoResolveMs);
    }

    // Send notifications
    this.sendNotifications(alert, rule.notificationChannels);

    // Track to analytics
    analytics.track('performance_alert_created', {
      alert_id: alert.id,
      source: alert.source,
      type: alert.type,
      severity: alert.severity,
      metric_name: metricName,
      current_value: currentValue,
      threshold_value: threshold.value,
    });
  }

  private generateSuggestedActions(
    source: PerformanceAlert['source'],
    thresholdId: string,
    currentValue: number
  ): string[] {
    const suggestions: string[] = [];

    switch (source) {
      case 'memory':
        suggestions.push('Check for memory leaks in recent code changes');
        suggestions.push('Profile memory usage to identify heavy components');
        if (currentValue > 200) {
          suggestions.push(
            'Consider implementing lazy loading for non-critical features'
          );
          suggestions.push('Review and optimize image loading and caching');
        }
        break;

      case 'fps':
        suggestions.push('Profile animations for performance bottlenecks');
        suggestions.push('Consider reducing animation complexity');
        if (currentValue < 30) {
          suggestions.push('Check for main thread blocking operations');
          suggestions.push('Review recent animation changes');
        }
        break;

      case 'startup':
        suggestions.push('Profile app initialization code');
        suggestions.push('Consider deferring non-critical startup tasks');
        if (currentValue > 5000) {
          suggestions.push('Review bundle size and consider code splitting');
          suggestions.push('Check for synchronous operations during startup');
        }
        break;

      case 'animation':
        suggestions.push('Optimize animation implementation');
        suggestions.push('Check for unnecessary re-renders during animation');
        break;
    }

    return suggestions;
  }

  // ===== NOTIFICATION SYSTEM =====

  private sendNotifications(
    alert: PerformanceAlert,
    channels: NotificationChannel[]
  ): void {
    for (const channel of channels) {
      if (
        !channel.enabled ||
        !channel.severityFilter.includes(alert.severity)
      ) {
        continue;
      }

      switch (channel.type) {
        case 'console':
          this.sendConsoleNotification(alert);
          break;
        case 'toast':
          this.sendToastNotification(alert);
          break;
        case 'modal':
          this.sendModalNotification(alert);
          break;
        case 'analytics':
          this.sendAnalyticsNotification(alert);
          break;
        case 'persistent':
          this.sendPersistentNotification(alert);
          break;
      }
    }
  }

  private sendConsoleNotification(alert: PerformanceAlert): void {
    const severityIcon = {
      low: 'ℹ️',
      medium: '⚠️',
      high: '🔥',
      critical: '🚨',
    };

    const message = `${severityIcon[alert.severity]} [${alert.source.toUpperCase()}] ${alert.title}: ${alert.message}`;

    switch (alert.severity) {
      case 'low':
        logger.info(message);
        break;
      case 'medium':
        logger.warn(message);
        break;
      case 'high':
      case 'critical':
        logger.error(message);
        break;
    }

    if (alert.suggestedActions.length > 0) {
      logger.info('Suggested actions', { actions: alert.suggestedActions });
    }
  }

  private sendToastNotification(alert: PerformanceAlert): void {
    // This would integrate with a toast notification system
    // For now, we'll just log it
    if (__DEV__) {
      logger.debug(`Toast notification: ${alert.title} - ${alert.message}`);
    }
  }

  private sendModalNotification(alert: PerformanceAlert): void {
    if (alert.severity === 'critical') {
      Alert.alert(`Performance Issue: ${alert.title}`, alert.message, [
        { text: 'Dismiss', onPress: () => this.acknowledgeAlert(alert.id) },
        { text: 'Details', onPress: () => this.showAlertDetails(alert) },
      ]);
    }
  }

  private sendAnalyticsNotification(alert: PerformanceAlert): void {
    analytics.track('performance_alert_notification', {
      alert_id: alert.id,
      source: alert.source,
      type: alert.type,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
    });
  }

  private sendPersistentNotification(alert: PerformanceAlert): void {
    // This would integrate with a persistent notification system
    // For now, we'll store it for later retrieval
    if (__DEV__) {
      logger.debug(
        `Persistent notification: ${alert.title} - ${alert.message}`
      );
    }
  }

  // ===== TREND MONITORING =====

  private startTrendMonitoring(): void {
    if (this.trendMonitorInterval) {
      return;
    }

    // Monitor trends every 2 minutes
    this.trendMonitorInterval = setInterval(() => {
      this.analyzeTrends();
    }, 120000);
  }

  private analyzeTrends(): void {
    for (const [key, history] of this.metricHistory.entries()) {
      const [source, metricName] = key.split('.');

      if (history.length < 10) {
        continue;
      } // Need sufficient data

      const trendAlert = this.detectTrend(
        source as PerformanceAlert['source'],
        metricName,
        history
      );
      if (trendAlert) {
        this.createTrendAlert(trendAlert);
      }
    }
  }

  private detectTrend(
    source: PerformanceAlert['source'],
    metricName: string,
    history: Array<{ timestamp: number; value: number }>
  ): TrendAlert | null {
    const recentHistory = history.slice(-10); // Last 10 values
    const firstValue = recentHistory[0].value;
    const lastValue = recentHistory[recentHistory.length - 1].value;

    const changePercent = ((lastValue - firstValue) / firstValue) * 100;
    const timeWindow =
      recentHistory[recentHistory.length - 1].timestamp -
      recentHistory[0].timestamp;

    // Define trend thresholds based on metric type
    let threshold = 0;
    let severity: PerformanceAlert['severity'] = 'low';

    switch (source) {
      case 'memory':
        threshold = 20; // 20% increase
        severity =
          changePercent > 50 ? 'high' : changePercent > 30 ? 'medium' : 'low';
        break;
      case 'fps':
        threshold = -15; // 15% decrease
        severity =
          changePercent < -30 ? 'high' : changePercent < -20 ? 'medium' : 'low';
        break;
      case 'startup':
        threshold = 25; // 25% increase
        severity =
          changePercent > 50 ? 'high' : changePercent > 35 ? 'medium' : 'low';
        break;
    }

    if (Math.abs(changePercent) > Math.abs(threshold)) {
      return {
        id: `trend_${source}_${metricName}_${Date.now()}`,
        metricName,
        direction: changePercent > 0 ? 'increasing' : 'decreasing',
        changePercent: Math.abs(changePercent),
        timeWindow,
        threshold: Math.abs(threshold),
        severity,
      };
    }

    return null;
  }

  private createTrendAlert(trendAlert: TrendAlert): void {
    const alert: PerformanceAlert = {
      id: trendAlert.id,
      source: 'memory', // This would be dynamic based on the trend source
      type: 'trend_alert',
      severity: trendAlert.severity,
      title: 'Performance Trend Alert',
      message: `${trendAlert.metricName} is ${trendAlert.direction} by ${trendAlert.changePercent.toFixed(1)}% over ${Math.round(trendAlert.timeWindow / 60000)} minutes`,
      details: {
        metric_name: trendAlert.metricName,
        direction: trendAlert.direction,
        change_percent: trendAlert.changePercent,
        time_window: trendAlert.timeWindow,
        threshold: trendAlert.threshold,
      },
      timestamp: Date.now(),
      acknowledged: false,
      actionable: true,
      suggestedActions: [
        'Monitor the trend closely',
        'Investigate recent changes',
        'Consider performance optimizations',
      ],
      tags: ['trend', trendAlert.metricName, trendAlert.severity],
    };

    this.alerts.push(alert);
    this.alertHistory.push({ ...alert });

    // Send notifications (use default channels for trends)
    this.sendNotifications(
      alert,
      this.notificationChannels.filter(c => c.enabled)
    );
  }

  // ===== RESOLUTION MONITORING =====

  private startResolutionMonitoring(): void {
    if (this.resolutionMonitorInterval) {
      return;
    }

    // Check for auto-resolution every minute
    this.resolutionMonitorInterval = setInterval(() => {
      this.checkAutoResolution();
    }, 60000);
  }

  private checkAutoResolution(): void {
    const now = Date.now();

    for (const alert of this.alerts) {
      if (!alert.resolvedAt && this.shouldAutoResolve(alert, now)) {
        this.autoResolveAlert(alert.id);
      }
    }
  }

  private shouldAutoResolve(alert: PerformanceAlert, now: number): boolean {
    // Auto-resolve based on time (5 minutes for most alerts)
    const autoResolveTime = 300000; // 5 minutes

    if (now - alert.timestamp > autoResolveTime) {
      // Check if the issue still exists by examining recent metrics
      const key = `${alert.source}.${alert.details.metric_name}`;
      const history = this.metricHistory.get(key);

      if (history && history.length > 0) {
        const recentValues = history.slice(-3); // Last 3 values
        const currentValue = recentValues[recentValues.length - 1].value;

        // Check if the condition is still true
        const threshold = alert.details.threshold_value as number;
        const operator = alert.details.operator as string;

        if (
          !this.checkThreshold({ operator } as AlertThreshold, currentValue)
        ) {
          return true; // Condition no longer met, auto-resolve
        }
      }

      // If we can't determine or it's been too long, auto-resolve anyway
      return now - alert.timestamp > 600000; // 10 minutes maximum
    }

    return false;
  }

  private autoResolveAlert(alertId: string): void {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert && !alert.resolvedAt) {
      alert.resolvedAt = Date.now();

      analytics.track('performance_alert_auto_resolved', {
        alert_id: alertId,
        resolution_time: alert.resolvedAt - alert.timestamp,
        source: alert.source,
        type: alert.type,
        severity: alert.severity,
      });
    }
  }

  // ===== PUBLIC API =====

  /**
   * Manually acknowledge an alert
   */
  acknowledgeAlert(alertId: string): void {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;

      analytics.track('performance_alert_acknowledged', {
        alert_id: alertId,
        source: alert.source,
        type: alert.type,
        severity: alert.severity,
      });
    }
  }

  /**
   * Manually resolve an alert
   */
  resolveAlert(alertId: string): void {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert && !alert.resolvedAt) {
      alert.resolvedAt = Date.now();

      analytics.track('performance_alert_resolved', {
        alert_id: alertId,
        resolution_time: alert.resolvedAt - alert.timestamp,
        source: alert.source,
        type: alert.type,
        severity: alert.severity,
      });
    }
  }

  /**
   * Show detailed alert information
   */
  showAlertDetails(alert: PerformanceAlert): void {
    if (__DEV__) {
      logger.debug(`Alert Details: ${alert.title}`, {
        id: alert.id,
        source: alert.source,
        type: alert.type,
        severity: alert.severity,
        message: alert.message,
        timestamp: new Date(alert.timestamp).toLocaleString(),
        details: alert.details,
        suggestedActions: alert.suggestedActions,
        tags: alert.tags,
      });
    }
  }

  /**
   * Get all active alerts
   */
  getActiveAlerts(): PerformanceAlert[] {
    return this.alerts.filter(alert => !alert.resolvedAt);
  }

  /**
   * Get alerts by severity
   */
  getAlertsBySeverity(
    severity: PerformanceAlert['severity']
  ): PerformanceAlert[] {
    return this.alerts.filter(
      alert => alert.severity === severity && !alert.resolvedAt
    );
  }

  /**
   * Get alerts by source
   */
  getAlertsBySource(source: PerformanceAlert['source']): PerformanceAlert[] {
    return this.alerts.filter(
      alert => alert.source === source && !alert.resolvedAt
    );
  }

  /**
   * Get alert statistics
   */
  getAlertStats(): AlertStats {
    const activeAlerts = this.getActiveAlerts();
    const allAlerts = this.alertHistory;

    const alertsBySource: Record<string, number> = {};
    const alertsBySeverity: Record<string, number> = {};
    const issueCount: Record<string, number> = {};

    for (const alert of allAlerts) {
      alertsBySource[alert.source] = (alertsBySource[alert.source] || 0) + 1;
      alertsBySeverity[alert.severity] =
        (alertsBySeverity[alert.severity] || 0) + 1;
      issueCount[alert.type] = (issueCount[alert.type] || 0) + 1;
    }

    // Calculate average resolution time
    const resolvedAlerts = allAlerts.filter(a => a.resolvedAt);
    const averageResolutionTime =
      resolvedAlerts.length > 0
        ? resolvedAlerts.reduce(
            (sum, a) => sum + (a.resolvedAt! - a.timestamp),
            0
          ) / resolvedAlerts.length
        : 0;

    // Calculate alert frequency (last 24 hours)
    const last24Hours = Date.now() - 86400000;
    const recent24hAlerts = allAlerts.filter(a => a.timestamp > last24Hours);
    const alertFrequency = recent24hAlerts.length / 24;

    // Top issues
    const topIssues = Object.entries(issueCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([type, count]) => ({ type, count }));

    return {
      totalAlerts: allAlerts.length,
      activeAlerts: activeAlerts.length,
      alertsBySource,
      alertsBySeverity,
      averageResolutionTime: Math.round(averageResolutionTime),
      alertFrequency: Math.round(alertFrequency * 10) / 10,
      topIssues,
    };
  }

  /**
   * Update alert rule configuration
   */
  updateAlertRule(ruleId: string, updates: Partial<AlertRule>): void {
    const rule = this.alertRules.find(r => r.id === ruleId);
    if (rule) {
      Object.assign(rule, updates);

      analytics.track('performance_alert_rule_updated', {
        rule_id: ruleId,
        updates: Object.keys(updates),
      });
    }
  }

  /**
   * Add custom alert rule
   */
  addAlertRule(rule: AlertRule): void {
    this.alertRules.push(rule);

    analytics.track('performance_alert_rule_added', {
      rule_id: rule.id,
      rule_name: rule.name,
      thresholds: rule.thresholds.length,
    });
  }

  /**
   * Generate alerting system report
   */
  generateAlertingReport(): string {
    const stats = this.getAlertStats();
    const activeAlerts = this.getActiveAlerts();
    const criticalAlerts = this.getAlertsBySeverity('critical');

    return `
🚨 PERFORMANCE ALERTING SYSTEM REPORT
====================================

📊 Alert Statistics:
- Total Alerts: ${stats.totalAlerts}
- Active Alerts: ${stats.activeAlerts}
- Critical Alerts: ${criticalAlerts.length}
- Average Resolution Time: ${Math.round(stats.averageResolutionTime / 1000)}s
- Alert Frequency: ${stats.alertFrequency} alerts/hour

📈 Alerts by Source:
${Object.entries(stats.alertsBySource)
  .map(([source, count]) => `- ${source}: ${count}`)
  .join('\n')}

⚠️ Alerts by Severity:
${Object.entries(stats.alertsBySeverity)
  .map(([severity, count]) => `- ${severity}: ${count}`)
  .join('\n')}

🔥 Top Issues:
${stats.topIssues.map(issue => `- ${issue.type}: ${issue.count} occurrences`).join('\n')}

🚨 Active Critical Alerts:
${criticalAlerts.map(a => `- ${a.title}: ${a.message}`).join('\n') || 'None'}

⚙️ System Configuration:
- Alert Rules: ${this.alertRules.length}
- Notification Channels: ${this.notificationChannels.filter(c => c.enabled).length}
- Trend Monitoring: ${this.trendMonitorInterval ? 'Active' : 'Inactive'}

Generated: ${new Date().toLocaleString()}
    `.trim();
  }

  /**
   * Stop alerting system
   */
  stop(): void {
    if (this.trendMonitorInterval) {
      clearInterval(this.trendMonitorInterval);
      this.trendMonitorInterval = null;
    }

    if (this.resolutionMonitorInterval) {
      clearInterval(this.resolutionMonitorInterval);
      this.resolutionMonitorInterval = null;
    }

    this.isInitialized = false;

    if (__DEV__) {
      logger.info('Performance alerting system stopped');
    }
  }

  /**
   * Reset all alerts and history
   */
  reset(): void {
    this.alerts = [];
    this.alertHistory = [];
    this.alertCooldowns.clear();
    this.alertCorrelations.clear();
    this.metricHistory.clear();

    if (__DEV__) {
      logger.info('Performance alerting system reset');
    }
  }
}

// Export singleton instance
export const performanceAlerting = new PerformanceAlertingService();
export default performanceAlerting;
