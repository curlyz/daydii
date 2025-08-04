import { analytics } from '../analytics';

/**
 * Production Logger Service
 * Uses console.warn/error for critical logs, analytics for tracking
 * Avoids console.log/info/debug violations in production
 */
class LoggerService {
  /**
   * Log info messages - analytics only (no console output)
   */
  info(message: string, data?: Record<string, unknown>): void {
    // Only track in analytics, no console output to avoid ESLint violations
    analytics.track('log_info', {
      message,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log debug messages - analytics only in dev (no console output)
   */
  debug(message: string, data?: Record<string, unknown>): void {
    if (__DEV__) {
      // Only track in analytics, no console output to avoid ESLint violations
      analytics.track('log_debug', {
        message,
        data: data ? JSON.stringify(data) : undefined,
      });
    }
  }

  /**
   * Log warnings - console only
   */
  warn(message: string, data?: Record<string, unknown>): void {
    console.warn(`⚠️ ${message}`, data || '');
  }

  /**
   * Log errors - console + analytics with full error tracking
   */
  error(
    message: string,
    error?: Error,
    context?: Record<string, unknown>
  ): void {
    console.error(`💥 ${message}`, error || '', context || '');

    if (error) {
      analytics.error(error, {
        log_message: message,
        ...context,
      });
    } else {
      analytics.track('log_error', {
        message,
        context: context ? JSON.stringify(context) : undefined,
      });
    }
  }

  /**
   * Log success messages - analytics only (no console output)
   */
  success(message: string, data?: Record<string, unknown>): void {
    // Only track in analytics, no console output to avoid ESLint violations
    analytics.track('log_success', {
      message,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log API calls - analytics only (no console output)
   */
  api(
    method: string,
    url: string,
    status?: number,
    data?: Record<string, unknown>
  ): void {
    // Only track in analytics, no console output to avoid ESLint violations
    analytics.track('api_call', {
      method,
      url,
      status,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log user actions - analytics only (no console output)
   */
  action(action: string, data?: Record<string, unknown>): void {
    // Only track in analytics, no console output to avoid ESLint violations
    analytics.track('user_action', {
      action,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log navigation - analytics only (no console output)
   */
  navigation(screen: string, data?: Record<string, unknown>): void {
    // Convert unknown values to valid analytics types
    const validData: Record<
      string,
      string | number | boolean | undefined | null
    > = {};
    if (data) {
      Object.entries(data).forEach(([key, value]) => {
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean' ||
          value === null ||
          value === undefined
        ) {
          validData[key] = value as
            | string
            | number
            | boolean
            | null
            | undefined;
        } else {
          validData[key] = String(value);
        }
      });
    }

    // Only track in analytics, no console output to avoid ESLint violations
    analytics.screen(screen, validData);
  }

  /**
   * Log performance metrics - analytics only (no console output)
   */
  performance(
    metric: string,
    duration: number,
    data?: Record<string, unknown>
  ): void {
    // Convert unknown values to valid analytics types
    const validData: Record<
      string,
      string | number | boolean | undefined | null
    > = {
      metric,
      duration,
    };

    if (data) {
      Object.entries(data).forEach(([key, value]) => {
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean' ||
          value === null ||
          value === undefined
        ) {
          validData[key] = value as
            | string
            | number
            | boolean
            | null
            | undefined;
        } else {
          validData[key] = String(value);
        }
      });
    }

    // Only track in analytics, no console output to avoid ESLint violations
    analytics.track('performance_metric', validData);
  }

  /**
   * Log database operations - analytics only (no console output)
   */
  database(
    operation: string,
    table?: string,
    data?: Record<string, unknown>
  ): void {
    // Convert unknown values to valid analytics types
    const validData: Record<
      string,
      string | number | boolean | undefined | null
    > = {
      operation,
      table,
    };

    if (data) {
      Object.entries(data).forEach(([key, value]) => {
        if (
          typeof value === 'string' ||
          typeof value === 'number' ||
          typeof value === 'boolean' ||
          value === null ||
          value === undefined
        ) {
          validData[key] = value as
            | string
            | number
            | boolean
            | null
            | undefined;
        } else {
          validData[key] = String(value);
        }
      });
    }

    // Only track in analytics, no console output to avoid ESLint violations
    analytics.track('database_operation', validData);
  }
}

// Export singleton instance
export const logger = new LoggerService();
export default logger;
