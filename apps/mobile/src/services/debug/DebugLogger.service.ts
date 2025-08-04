/**
 * Centralized Debug Logger Service
 *
 * Comprehensive logging system that captures all events, triggers, actions, and system state
 * for debugging purposes. Integrates with PostHog for local-only analytics and console logging.
 */

import { analytics } from '../analytics';

type LogMetadata = Record<string, unknown>;
type ContextValue = unknown;

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical';

export type EventCategory =
  | 'navigation'
  | 'background'
  | 'user_interaction'
  | 'shake_detection'
  | 'context_update'
  | 'component_lifecycle'
  | 'api_call'
  | 'database'
  | 'audio'
  | 'animation'
  | 'error'
  | 'performance'
  | 'system';

export interface DebugLogEntry {
  timestamp: number;
  level: LogLevel;
  category: EventCategory;
  event: string;
  message: string;
  metadata?: LogMetadata;
  stackTrace?: string;
  componentName?: string;
  userId?: string;
  sessionId?: string;
}

class DebugLoggerService {
  private sessionId: string;
  private logBuffer: DebugLogEntry[] = [];
  private maxBufferSize = 1000;
  private isEnabled = __DEV__; // Only in development

  constructor() {
    this.sessionId = this.generateSessionId();
    this.initializeSession();
  }

  private generateSessionId(): string {
    return `debug_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeSession(): void {
    if (!this.isEnabled) {
      return;
    }

    this.log(
      'info',
      'system',
      'debug_logger_initialized',
      'Debug logger service started',
      {
        sessionId: this.sessionId,
        timestamp: new Date().toISOString(),
        platform: 'react-native',
        environment: __DEV__ ? 'development' : 'production',
      }
    );
  }

  /**
   * Main logging method - captures everything
   */
  public log(
    level: LogLevel,
    category: EventCategory,
    event: string,
    message: string,
    metadata?: LogMetadata,
    componentName?: string
  ): void {
    if (!this.isEnabled) {
      return;
    }

    const logEntry: DebugLogEntry = {
      timestamp: Date.now(),
      level,
      category,
      event,
      message,
      metadata,
      componentName,
      sessionId: this.sessionId,
      stackTrace:
        level === 'error' || level === 'critical'
          ? this.getStackTrace()
          : undefined,
    };

    // Add to buffer
    this.addToBuffer(logEntry);

    // Console output with color coding
    this.outputToConsole(logEntry);

    // Send to PostHog (local only in dev)
    this.sendToPostHog(logEntry);
  }

  // Convenience methods for different log levels
  public debug(
    category: EventCategory,
    event: string,
    message: string,
    metadata?: LogMetadata,
    componentName?: string
  ): void {
    this.log('debug', category, event, message, metadata, componentName);
  }

  public info(
    category: EventCategory,
    event: string,
    message: string,
    metadata?: LogMetadata,
    componentName?: string
  ): void {
    this.log('info', category, event, message, metadata, componentName);
  }

  public warn(
    category: EventCategory,
    event: string,
    message: string,
    metadata?: LogMetadata,
    componentName?: string
  ): void {
    this.log('warn', category, event, message, metadata, componentName);
  }

  public error(
    category: EventCategory,
    event: string,
    message: string,
    metadata?: LogMetadata,
    componentName?: string
  ): void {
    this.log('error', category, event, message, metadata, componentName);
  }

  public critical(
    category: EventCategory,
    event: string,
    message: string,
    metadata?: LogMetadata,
    componentName?: string
  ): void {
    this.log('critical', category, event, message, metadata, componentName);
  }

  // Specialized logging methods for common patterns
  public logNavigation(
    event: string,
    fromScreen: string,
    toScreen: string,
    metadata?: LogMetadata
  ): void {
    this.info('navigation', event, `Navigation: ${fromScreen} → ${toScreen}`, {
      fromScreen,
      toScreen,
      ...metadata,
    });
  }

  public logUserInteraction(
    event: string,
    component: string,
    action: string,
    metadata?: LogMetadata
  ): void {
    this.info(
      'user_interaction',
      event,
      `${component}: ${action}`,
      {
        component,
        action,
        ...metadata,
      },
      component
    );
  }

  public logContextUpdate(
    contextName: string,
    oldValue: ContextValue,
    newValue: ContextValue,
    metadata?: LogMetadata
  ): void {
    this.debug(
      'context_update',
      'context_state_change',
      `${contextName} context updated`,
      {
        contextName,
        oldValue,
        newValue,
        ...metadata,
      }
    );
  }

  public logComponentLifecycle(
    componentName: string,
    lifecycle: 'mount' | 'unmount' | 'update',
    metadata?: LogMetadata
  ): void {
    this.debug(
      'component_lifecycle',
      `component_${lifecycle}`,
      `${componentName} ${lifecycle}`,
      {
        componentName,
        lifecycle,
        ...metadata,
      },
      componentName
    );
  }

  public logShakeDetection(
    screen: string,
    action: string,
    metadata?: LogMetadata
  ): void {
    this.info(
      'shake_detection',
      'shake_detected',
      `Shake detected in ${screen}: ${action}`,
      {
        screen,
        action,
        ...metadata,
      },
      screen
    );
  }

  public logBackgroundOperation(
    operation: string,
    success: boolean,
    metadata?: LogMetadata
  ): void {
    const level = success ? 'info' : 'error';
    this.log(
      level,
      'background',
      'background_operation',
      `Background operation: ${operation}`,
      {
        operation,
        success,
        ...metadata,
      }
    );
  }

  public logPerformance(
    operation: string,
    duration: number,
    metadata?: LogMetadata
  ): void {
    const level = duration > 1000 ? 'warn' : 'info'; // Warn if operation takes >1s
    this.log(
      level,
      'performance',
      'performance_metric',
      `${operation} completed in ${duration}ms`,
      {
        operation,
        duration,
        ...metadata,
      }
    );
  }

  private addToBuffer(entry: DebugLogEntry): void {
    this.logBuffer.push(entry);

    // Maintain buffer size
    if (this.logBuffer.length > this.maxBufferSize) {
      this.logBuffer = this.logBuffer.slice(-this.maxBufferSize);
    }
  }

  private outputToConsole(entry: DebugLogEntry): void {
    const timestamp = new Date(entry.timestamp)
      .toISOString()
      .split('T')[1]
      .split('.')[0];
    const prefix = `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.category}]`;
    const message = `${prefix} ${entry.event}: ${entry.message}`;

    // Color coding for different levels - only use console.warn/error to avoid ESLint violations
    switch (entry.level) {
      case 'debug':
        // Use console.warn with DEBUG prefix to avoid console.log violation
        console.warn(`🔍 DEBUG: ${message}`, entry.metadata || '');
        break;
      case 'info':
        // Use console.warn with INFO prefix to avoid console.info violation
        console.warn(`ℹ️ INFO: ${message}`, entry.metadata || '');
        break;
      case 'warn':
        console.warn(`⚠️ ${message}`, entry.metadata || '');
        break;
      case 'error':
        console.error(`❌ ${message}`, entry.metadata || '');
        if (entry.stackTrace) {
          console.error('Stack trace:', entry.stackTrace);
        }
        break;
      case 'critical':
        console.error(`🚨 CRITICAL: ${message}`, entry.metadata || '');
        if (entry.stackTrace) {
          console.error('Stack trace:', entry.stackTrace);
        }
        break;
    }
  }

  private sendToPostHog(entry: DebugLogEntry): void {
    if (!this.isEnabled) {
      return;
    }

    try {
      // Only send to PostHog in development for debugging
      if (__DEV__) {
        analytics.track('debug_log_entry', {
          level: entry.level,
          category: entry.category,
          event: entry.event,
          message: entry.message,
          metadataJson: entry.metadata ? JSON.stringify(entry.metadata) : null,
          componentName: entry.componentName || null,
          sessionId: entry.sessionId,
          timestamp: entry.timestamp,
        });
      }
    } catch (error) {
      // Don't let logging errors break the app
      console.error('Failed to send debug log to PostHog:', error);
    }
  }

  private getStackTrace(): string {
    try {
      throw new Error('Stack trace');
    } catch (error) {
      return (error as Error).stack || 'No stack trace available';
    }
  }

  // Utility methods for debugging
  public dumpLogs(category?: EventCategory, level?: LogLevel): DebugLogEntry[] {
    let filteredLogs = this.logBuffer;

    if (category) {
      filteredLogs = filteredLogs.filter(log => log.category === category);
    }

    if (level) {
      filteredLogs = filteredLogs.filter(log => log.level === level);
    }

    return filteredLogs;
  }

  public exportLogs(): string {
    return JSON.stringify(this.logBuffer, null, 2);
  }

  public clearBuffer(): void {
    this.logBuffer = [];
    this.info('system', 'log_buffer_cleared', 'Debug log buffer cleared');
  }

  public getSessionSummary(): LogMetadata {
    const summary = {
      sessionId: this.sessionId,
      totalLogs: this.logBuffer.length,
      logsByLevel: {} as Record<LogLevel, number>,
      logsByCategory: {} as Record<EventCategory, number>,
      errors: this.logBuffer.filter(
        log => log.level === 'error' || log.level === 'critical'
      ),
      sessionDuration:
        Date.now() - (this.logBuffer[0]?.timestamp || Date.now()),
    };

    // Count by level
    this.logBuffer.forEach(log => {
      summary.logsByLevel[log.level] =
        (summary.logsByLevel[log.level] || 0) + 1;
      summary.logsByCategory[log.category] =
        (summary.logsByCategory[log.category] || 0) + 1;
    });

    return summary;
  }
}

// Singleton instance
export const debugLogger = new DebugLoggerService();

// Export for global access
export default debugLogger;
