/**
 * Background Debug Wrapper Service
 *
 * Wraps all background operations with comprehensive logging
 * This would have caught the setBackground() crashes immediately
 */

import { debugLogger } from './DebugLogger.service';

type LogMetadata = Record<string, unknown>;
type ContextValue = unknown;
type UseBackgroundHook = {
  setBackground: (background: string) => void;
  [key: string]: unknown;
};

export interface BackgroundOperation {
  operation: string;
  source: string;
  newBackground: string;
  oldBackground?: string;
  metadata?: LogMetadata;
}

class BackgroundDebugWrapperService {
  private currentBackground: string = 'unknown';
  private operationHistory: BackgroundOperation[] = [];
  private maxHistorySize = 100;

  /**
   * Wrap setBackground calls with comprehensive logging
   * This would have immediately identified the crash trigger
   */
  public wrapSetBackground(
    originalSetBackground: (background: string) => void,
    source: string
  ) {
    return (newBackground: string, metadata?: LogMetadata) => {
      const operation: BackgroundOperation = {
        operation: 'setBackground',
        source,
        newBackground,
        oldBackground: this.currentBackground,
        metadata,
      };

      // Log the attempt BEFORE execution
      debugLogger.info(
        'background',
        'background_change_attempt',
        `Attempting to change background: ${this.currentBackground} → ${newBackground}`,
        {
          source,
          operation: 'setBackground',
          oldBackground: this.currentBackground,
          newBackground,
          metadata,
          stackTrace: this.getCallStack(),
        }
      );

      try {
        // Track timing
        const startTime = Date.now();

        // Execute the actual operation
        originalSetBackground(newBackground);

        const duration = Date.now() - startTime;

        // Log successful completion
        debugLogger.info(
          'background',
          'background_change_success',
          `Background changed successfully: ${this.currentBackground} → ${newBackground}`,
          {
            source,
            duration,
            oldBackground: this.currentBackground,
            newBackground,
            metadata,
          }
        );

        // Update tracking
        this.currentBackground = newBackground;
        this.addToHistory(operation);

        // Log performance if slow
        if (duration > 100) {
          debugLogger.warn(
            'performance',
            'slow_background_change',
            `Background change took ${duration}ms (>100ms threshold)`,
            {
              source,
              duration,
              operation: 'setBackground',
            }
          );
        }
      } catch (error) {
        // This would have caught the native crash!
        debugLogger.critical(
          'background',
          'background_change_error',
          `CRITICAL: Background change failed - ${error}`,
          {
            source,
            error: error instanceof Error ? error.message : String(error),
            stackTrace: error instanceof Error ? error.stack : undefined,
            operation: 'setBackground',
            attemptedBackground: newBackground,
            currentBackground: this.currentBackground,
            metadata,
            operationHistory: this.getRecentHistory(5),
          }
        );

        // Re-throw to maintain original error behavior
        throw error;
      }
    };
  }

  /**
   * Wrap useBackground hook with logging
   */
  public wrapUseBackground(
    originalHook: UseBackgroundHook,
    componentName: string
  ): UseBackgroundHook {
    return {
      ...originalHook,
      setBackground: this.wrapSetBackground(
        originalHook.setBackground,
        componentName
      ),
    };
  }

  /**
   * Log background-related events
   */
  public logBackgroundEvent(
    event: string,
    source: string,
    message: string,
    metadata?: LogMetadata
  ): void {
    debugLogger.info('background', event, message, {
      source,
      currentBackground: this.currentBackground,
      ...metadata,
    });
  }

  /**
   * Log shake detection events
   */
  public logShakeDetection(
    source: string,
    threshold: number,
    debounce: number,
    backgroundChange?: string,
    metadata?: LogMetadata
  ): void {
    debugLogger.info(
      'shake_detection',
      'shake_detected',
      `Shake detected in ${source}${backgroundChange ? ` - changing to ${backgroundChange}` : ''}`,
      {
        source,
        threshold,
        debounce,
        currentBackground: this.currentBackground,
        targetBackground: backgroundChange,
        timestamp: Date.now(),
        ...metadata,
      }
    );
  }

  /**
   * Log context updates
   */
  public logContextUpdate(
    contextName: string,
    property: string,
    oldValue: ContextValue,
    newValue: ContextValue,
    source?: string
  ): void {
    debugLogger.debug(
      'context_update',
      'context_state_change',
      `${contextName} context updated: ${property}`,
      {
        contextName,
        property,
        oldValue,
        newValue,
        source,
        currentBackground: this.currentBackground,
      }
    );
  }

  private addToHistory(operation: BackgroundOperation): void {
    this.operationHistory.push({
      ...operation,
      metadata: {
        ...operation.metadata,
        timestamp: Date.now(),
      },
    });

    // Maintain history size
    if (this.operationHistory.length > this.maxHistorySize) {
      this.operationHistory = this.operationHistory.slice(-this.maxHistorySize);
    }
  }

  private getRecentHistory(count: number = 10): BackgroundOperation[] {
    return this.operationHistory.slice(-count);
  }

  private getCallStack(): string {
    try {
      throw new Error('Call stack');
    } catch (error) {
      return (
        (error as Error).stack?.split('\n').slice(2, 8).join('\n') ||
        'No stack available'
      );
    }
  }

  public getDebugSummary(): LogMetadata {
    return {
      currentBackground: this.currentBackground,
      totalOperations: this.operationHistory.length,
      recentOperations: this.getRecentHistory(5),
      operationsBySource: this.operationHistory.reduce(
        (acc, op) => {
          acc[op.source] = (acc[op.source] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>
      ),
    };
  }

  public exportHistory(): string {
    return JSON.stringify(
      {
        currentBackground: this.currentBackground,
        operationHistory: this.operationHistory,
        timestamp: Date.now(),
      },
      null,
      2
    );
  }
}

export const backgroundDebugWrapper = new BackgroundDebugWrapperService();
export default backgroundDebugWrapper;
