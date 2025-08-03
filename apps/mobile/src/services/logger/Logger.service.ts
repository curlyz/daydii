import { analytics } from '../analytics';

/**
 * Unified Logger Service
 * Combines console logging with PostHog analytics tracking
 * No enterprise bullshit, just what we need for debugging
 */
class LoggerService {
  /**
   * Log info messages - console + analytics
   */
  info(message: string, data?: Record<string, unknown>): void {
    console.log(`ℹ️ ${message}`, data || '');

    if (data) {
      analytics.track('log_info', {
        message,
        data: JSON.stringify(data),
      });
    }
  }

  /**
   * Log debug messages - console only in dev
   */
  debug(message: string, data?: Record<string, unknown>): void {
    if (__DEV__) {
      console.log(`🐛 DEBUG: ${message}`, data || '');
    }
  }

  /**
   * Log warnings - console + analytics
   */
  warn(message: string, data?: Record<string, unknown>): void {
    console.warn(`⚠️ ${message}`, data || '');

    analytics.track('log_warning', {
      message,
      data: data ? JSON.stringify(data) : undefined,
    });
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
   * Log success messages - console + analytics
   */
  success(message: string, data?: Record<string, unknown>): void {
    console.log(`✅ ${message}`, data || '');

    analytics.track('log_success', {
      message,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log API calls - console + analytics
   */
  api(
    method: string,
    url: string,
    status?: number,
    data?: Record<string, unknown>
  ): void {
    const logMessage = `🌐 API ${method} ${url}${status ? ` (${status})` : ''}`;
    console.log(logMessage, data || '');

    analytics.track('api_call', {
      method,
      url,
      status,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log user actions - console + analytics
   */
  action(action: string, data?: Record<string, unknown>): void {
    console.log(`👤 User: ${action}`, data || '');

    analytics.track('user_action', {
      action,
      data: data ? JSON.stringify(data) : undefined,
    });
  }

  /**
   * Log navigation - console + analytics
   */
  navigation(screen: string, data?: Record<string, unknown>): void {
    console.log(`🧭 Navigate: ${screen}`, data || '');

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

    analytics.screen(screen, validData);
  }

  /**
   * Log performance metrics - console + analytics
   */
  performance(
    metric: string,
    duration: number,
    data?: Record<string, unknown>
  ): void {
    console.log(`⚡ Performance: ${metric} took ${duration}ms`, data || '');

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

    analytics.track('performance_metric', validData);
  }

  /**
   * Log database operations - console + analytics
   */
  database(
    operation: string,
    table?: string,
    data?: Record<string, unknown>
  ): void {
    const logMessage = `💾 DB: ${operation}${table ? ` on ${table}` : ''}`;
    console.log(logMessage, data || '');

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

    analytics.track('database_operation', validData);
  }
}

// Export singleton instance
export const logger = new LoggerService();
export default logger;
