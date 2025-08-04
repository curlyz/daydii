/**
 * Error Reporting Service
 * Centralized error reporting with analytics integration, crash detection, and user feedback
 */

import { Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { logger } from '@/services/logger';
import { AppError, ErrorCategory, ErrorSeverity } from '@/types/errors';
import { offlineErrorQueue } from './OfflineErrorQueue.service';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ErrorReport {
  error: AppError;
  deviceInfo: DeviceInfo;
  userInfo?: UserInfo;
  appState: AppState;
  breadcrumbs: Breadcrumb[];
  sessionId: string;
  reportId: string;
  timestamp: number;
}

interface DeviceInfo {
  platform: string;
  osVersion: string;
  appVersion: string;
  deviceModel: string;
  isEmulator: boolean;
  availableMemory?: number;
  batteryLevel?: number;
  networkType?: string;
}

interface UserInfo {
  userId?: string;
  userEmail?: string;
  subscriptionLevel?: string;
  signupDate?: string;
}

interface AppState {
  currentScreen?: string;
  navigationHistory: string[];
  lastUserAction?: string;
  appStateHistory: string[];
  isBackgrounded: boolean;
  memoryWarnings: number;
}

interface Breadcrumb {
  timestamp: number;
  category: 'navigation' | 'user_action' | 'api_call' | 'error' | 'debug';
  message: string;
  level: 'info' | 'warning' | 'error';
  data?: Record<string, unknown>;
}

interface ErrorReportingConfig {
  enableCrashReporting: boolean;
  enableUserFeedback: boolean;
  maxBreadcrumbs: number;
  enableDeviceInfo: boolean;
  enableScreenshots: boolean;
  samplingRate: number; // 0-1, percentage of errors to report
  excludeCategories: ErrorCategory[];
}

const DEFAULT_CONFIG: ErrorReportingConfig = {
  enableCrashReporting: true,
  enableUserFeedback: true,
  maxBreadcrumbs: 50,
  enableDeviceInfo: true,
  enableScreenshots: false, // Privacy-sensitive
  samplingRate: 1.0, // Report all errors in development
  excludeCategories: [],
};

export class ErrorReportingService {
  private static instance: ErrorReportingService;
  private config: ErrorReportingConfig;
  private breadcrumbs: Breadcrumb[] = [];
  private sessionId: string;
  private appState: AppState;
  private userInfo?: UserInfo;
  private deviceInfo?: DeviceInfo;

  private constructor(config: Partial<ErrorReportingConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.sessionId = this.generateSessionId();
    this.appState = {
      navigationHistory: [],
      appStateHistory: ['active'],
      isBackgrounded: false,
      memoryWarnings: 0,
    };
    this.initialize();
  }

  static getInstance(
    config?: Partial<ErrorReportingConfig>
  ): ErrorReportingService {
    if (!ErrorReportingService.instance) {
      ErrorReportingService.instance = new ErrorReportingService(config);
    }
    return ErrorReportingService.instance;
  }

  private async initialize(): Promise<void> {
    try {
      // Collect device information
      if (this.config.enableDeviceInfo) {
        await this.collectDeviceInfo();
      }

      // Load any persisted data
      await this.loadPersistedData();

      // Add initial breadcrumb
      this.addBreadcrumb(
        'debug',
        'Error reporting service initialized',
        'info',
        {
          session_id: this.sessionId,
          config: this.config,
        }
      );

      logger.info('Error reporting service initialized', {
        session_id: this.sessionId,
        device_model: this.deviceInfo?.deviceModel,
        app_version: this.deviceInfo?.appVersion,
      });
    } catch (error) {
      logger.error('Failed to initialize error reporting service', error);
    }
  }

  /**
   * Report an error with full context
   */
  async reportError(
    error: AppError,
    context: Record<string, unknown> = {},
    options: {
      skipSampling?: boolean;
      includeScreenshot?: boolean;
      userFeedback?: string;
    } = {}
  ): Promise<string | null> {
    try {
      // Check if error should be excluded
      if (this.config.excludeCategories.includes(error.category)) {
        return null;
      }

      // Apply sampling rate (except for critical errors or when skipped)
      if (
        !options.skipSampling &&
        error.severity !== ErrorSeverity.CRITICAL &&
        Math.random() > this.config.samplingRate
      ) {
        return null;
      }

      // Generate report ID
      const reportId = this.generateReportId();

      // Create comprehensive error report
      const report: ErrorReport = {
        error,
        deviceInfo: this.deviceInfo!,
        userInfo: this.userInfo,
        appState: { ...this.appState },
        breadcrumbs: [...this.breadcrumbs],
        sessionId: this.sessionId,
        reportId,
        timestamp: Date.now(),
      };

      // Add error breadcrumb
      this.addBreadcrumb('error', `Error: ${error.message}`, 'error', {
        category: error.category,
        severity: error.severity,
        component: error.component,
        ...context,
      });

      // Try to send report immediately, queue if offline
      try {
        await this.sendReport(report, options);
      } catch (sendError) {
        // Queue for offline sync
        await offlineErrorQueue.addError(error, {
          ...context,
          report_id: reportId,
          failed_immediate_send: true,
        });
      }

      // Store report locally for debugging
      if (__DEV__) {
        await this.storeReportLocally(report);
      }

      logger.info('Error reported', {
        report_id: reportId,
        error_category: error.category,
        error_severity: error.severity,
        has_user_feedback: !!options.userFeedback,
      });

      return reportId;
    } catch (reportingError) {
      logger.error('Failed to report error', reportingError, {
        original_error_category: error.category,
      });
      return null;
    }
  }

  /**
   * Add breadcrumb for context tracking
   */
  addBreadcrumb(
    category: Breadcrumb['category'],
    message: string,
    level: Breadcrumb['level'] = 'info',
    data?: Record<string, unknown>
  ): void {
    const breadcrumb: Breadcrumb = {
      timestamp: Date.now(),
      category,
      message,
      level,
      data,
    };

    this.breadcrumbs.push(breadcrumb);

    // Maintain max breadcrumbs limit
    if (this.breadcrumbs.length > this.config.maxBreadcrumbs) {
      this.breadcrumbs.shift();
    }
  }

  /**
   * Update user information for error reports
   */
  setUserInfo(userInfo: UserInfo): void {
    this.userInfo = userInfo;
    this.addBreadcrumb('debug', 'User info updated', 'info', {
      user_id: userInfo.userId,
      subscription_level: userInfo.subscriptionLevel,
    });
  }

  /**
   * Update app state for error reports
   */
  updateAppState(updates: Partial<AppState>): void {
    this.appState = { ...this.appState, ...updates };
  }

  /**
   * Track navigation changes
   */
  trackNavigation(screenName: string, params?: Record<string, unknown>): void {
    this.appState.currentScreen = screenName;
    this.appState.navigationHistory.push(screenName);

    // Keep last 20 screens in history
    if (this.appState.navigationHistory.length > 20) {
      this.appState.navigationHistory.shift();
    }

    this.addBreadcrumb(
      'navigation',
      `Navigated to ${screenName}`,
      'info',
      params
    );
  }

  /**
   * Track user actions for context
   */
  trackUserAction(action: string, data?: Record<string, unknown>): void {
    this.appState.lastUserAction = action;
    this.addBreadcrumb('user_action', action, 'info', data);
  }

  /**
   * Track API calls for debugging
   */
  trackApiCall(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    error?: boolean
  ): void {
    this.addBreadcrumb(
      'api_call',
      `${method} ${url} (${statusCode})`,
      error ? 'error' : 'info',
      {
        method,
        url,
        status_code: statusCode,
        duration,
        is_error: error,
      }
    );
  }

  /**
   * Handle app state changes
   */
  handleAppStateChange(nextAppState: string): void {
    this.appState.appStateHistory.push(nextAppState);
    this.appState.isBackgrounded = nextAppState === 'background';

    // Keep last 10 app states
    if (this.appState.appStateHistory.length > 10) {
      this.appState.appStateHistory.shift();
    }

    this.addBreadcrumb('debug', `App state changed to ${nextAppState}`, 'info');
  }

  /**
   * Handle memory warnings
   */
  handleMemoryWarning(): void {
    this.appState.memoryWarnings++;
    this.addBreadcrumb('debug', 'Memory warning received', 'warning', {
      total_warnings: this.appState.memoryWarnings,
    });
  }

  /**
   * Send error report to analytics/crash reporting service
   */
  private async sendReport(
    report: ErrorReport,
    options: { userFeedback?: string; includeScreenshot?: boolean }
  ): Promise<void> {
    // Prepare sanitized report for external services
    const sanitizedReport = this.sanitizeReport(report);

    // Send to logger/analytics (which integrates with PostHog)
    logger.error('Comprehensive error report', report.error, {
      report_id: report.reportId,
      session_id: report.sessionId,
      device_info: sanitizedReport.deviceInfo,
      app_state: sanitizedReport.appState,
      breadcrumb_count: report.breadcrumbs.length,
      user_feedback: options.userFeedback,
      has_screenshot: options.includeScreenshot,
    });

    // Here you would integrate with external crash reporting services
    // Examples: Sentry, Bugsnag, Crashlytics, etc.
    //
    // await sentry.captureException(report);
    // await bugsnag.notify(report);
  }

  /**
   * Collect device information
   */
  private async collectDeviceInfo(): Promise<void> {
    try {
      const [
        appVersion,
        deviceModel,
        osVersion,
        isEmulator,
        availableMemory,
        batteryLevel,
      ] = await Promise.all([
        DeviceInfo.getVersion(),
        DeviceInfo.getModel(),
        DeviceInfo.getSystemVersion(),
        DeviceInfo.isEmulator(),
        DeviceInfo.getFreeDiskStorage().catch(() => undefined),
        DeviceInfo.getBatteryLevel().catch(() => undefined),
      ]);

      this.deviceInfo = {
        platform: Platform.OS,
        osVersion,
        appVersion,
        deviceModel,
        isEmulator,
        availableMemory: availableMemory
          ? Math.round(availableMemory / 1024 / 1024)
          : undefined, // MB
        batteryLevel: batteryLevel ? Math.round(batteryLevel * 100) : undefined, // Percentage
      };
    } catch (error) {
      logger.warn('Failed to collect device info', error);

      // Fallback device info
      this.deviceInfo = {
        platform: Platform.OS,
        osVersion: 'unknown',
        appVersion: 'unknown',
        deviceModel: 'unknown',
        isEmulator: false,
      };
    }
  }

  /**
   * Sanitize report for external services (remove sensitive data)
   */
  private sanitizeReport(report: ErrorReport): Partial<ErrorReport> {
    return {
      ...report,
      deviceInfo: report.deviceInfo,
      userInfo: report.userInfo
        ? {
            userId: report.userInfo.userId ? '[REDACTED]' : undefined,
            subscriptionLevel: report.userInfo.subscriptionLevel,
            signupDate: report.userInfo.signupDate,
          }
        : undefined,
      breadcrumbs: report.breadcrumbs.map(breadcrumb => ({
        ...breadcrumb,
        data: breadcrumb.data ? this.sanitizeData(breadcrumb.data) : undefined,
      })),
    };
  }

  /**
   * Sanitize data object (remove sensitive keys)
   */
  private sanitizeData(data: Record<string, unknown>): Record<string, unknown> {
    const sensitiveKeys = [
      'password',
      'token',
      'key',
      'secret',
      'auth',
      'jwt',
      'cookie',
      'email',
    ];
    const sanitized: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }

  /**
   * Store report locally for debugging
   */
  private async storeReportLocally(report: ErrorReport): Promise<void> {
    try {
      const key = `@error_report_${report.reportId}`;
      await AsyncStorage.setItem(key, JSON.stringify(report, null, 2));

      // Keep only last 10 reports locally
      const allKeys = await AsyncStorage.getAllKeys();
      const reportKeys = allKeys.filter(key =>
        key.startsWith('@error_report_')
      );

      if (reportKeys.length > 10) {
        const sortedKeys = reportKeys.sort();
        const keysToRemove = sortedKeys.slice(0, reportKeys.length - 10);
        await AsyncStorage.multiRemove(keysToRemove);
      }
    } catch (error) {
      logger.warn('Failed to store error report locally', error);
    }
  }

  /**
   * Load persisted data
   */
  private async loadPersistedData(): Promise<void> {
    try {
      // Load user info if previously set
      const userInfoData = await AsyncStorage.getItem(
        '@error_reporting_user_info'
      );
      if (userInfoData) {
        this.userInfo = JSON.parse(userInfoData);
      }
    } catch (error) {
      logger.warn('Failed to load persisted error reporting data', error);
    }
  }

  /**
   * Generate unique session ID
   */
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate unique report ID
   */
  private generateReportId(): string {
    return `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get current session information
   */
  getSessionInfo(): {
    sessionId: string;
    breadcrumbCount: number;
    currentScreen?: string;
    deviceInfo?: DeviceInfo;
  } {
    return {
      sessionId: this.sessionId,
      breadcrumbCount: this.breadcrumbs.length,
      currentScreen: this.appState.currentScreen,
      deviceInfo: this.deviceInfo,
    };
  }

  /**
   * Clear all breadcrumbs and reset session
   */
  resetSession(): void {
    this.sessionId = this.generateSessionId();
    this.breadcrumbs = [];
    this.appState.navigationHistory = [];
    this.appState.appStateHistory = ['active'];
    this.appState.memoryWarnings = 0;

    this.addBreadcrumb('debug', 'Session reset', 'info', {
      new_session_id: this.sessionId,
    });
  }

  /**
   * Export error reports for support/debugging
   */
  async exportReports(): Promise<string[]> {
    try {
      const allKeys = await AsyncStorage.getAllKeys();
      const reportKeys = allKeys.filter(key =>
        key.startsWith('@error_report_')
      );

      const reports = await AsyncStorage.multiGet(reportKeys);
      return reports.map(([key, value]) => value || '{}');
    } catch (error) {
      logger.error('Failed to export error reports', error);
      return [];
    }
  }
}

// Export singleton instance
export const errorReporting = ErrorReportingService.getInstance();
export default errorReporting;
