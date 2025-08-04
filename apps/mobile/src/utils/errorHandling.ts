/**
 * Error Handling Utilities and Recovery Mechanisms
 * Provides standardized error handling patterns and recovery strategies
 */

import { logger } from '@/services/logger';
import {
  AppError,
  ErrorCategory,
  ErrorSeverity,
  ErrorFactory,
} from '@/types/errors';

/**
 * Retry configuration for different operations
 */
interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryCondition?: (error: AppError) => boolean;
}

/**
 * Default retry configurations for different error categories
 */
const DEFAULT_RETRY_CONFIGS: Record<ErrorCategory, RetryConfig> = {
  [ErrorCategory.NETWORK]: {
    maxAttempts: 3,
    baseDelay: 1000,
    maxDelay: 8000,
    backoffMultiplier: 2,
    retryCondition: error => error.severity !== ErrorSeverity.CRITICAL,
  },
  [ErrorCategory.DATABASE]: {
    maxAttempts: 2,
    baseDelay: 500,
    maxDelay: 2000,
    backoffMultiplier: 2,
    retryCondition: error => error.severity !== ErrorSeverity.CRITICAL,
  },
  [ErrorCategory.AUDIO]: {
    maxAttempts: 2,
    baseDelay: 1000,
    maxDelay: 3000,
    backoffMultiplier: 1.5,
  },
  [ErrorCategory.STORAGE]: {
    maxAttempts: 2,
    baseDelay: 500,
    maxDelay: 2000,
    backoffMultiplier: 2,
  },
  [ErrorCategory.NOTIFICATION]: {
    maxAttempts: 1,
    baseDelay: 1000,
    maxDelay: 1000,
    backoffMultiplier: 1,
  },
  // Non-retryable by default
  [ErrorCategory.VALIDATION]: {
    maxAttempts: 0,
    baseDelay: 0,
    maxDelay: 0,
    backoffMultiplier: 1,
  },
  [ErrorCategory.AUTHENTICATION]: {
    maxAttempts: 0,
    baseDelay: 0,
    maxDelay: 0,
    backoffMultiplier: 1,
  },
  [ErrorCategory.AUTHORIZATION]: {
    maxAttempts: 0,
    baseDelay: 0,
    maxDelay: 0,
    backoffMultiplier: 1,
  },
  [ErrorCategory.USER_INPUT]: {
    maxAttempts: 0,
    baseDelay: 0,
    maxDelay: 0,
    backoffMultiplier: 1,
  },
  [ErrorCategory.DEVICE]: {
    maxAttempts: 1,
    baseDelay: 2000,
    maxDelay: 2000,
    backoffMultiplier: 1,
  },
  [ErrorCategory.STATE]: {
    maxAttempts: 1,
    baseDelay: 100,
    maxDelay: 100,
    backoffMultiplier: 1,
  },
  [ErrorCategory.NAVIGATION]: {
    maxAttempts: 1,
    baseDelay: 500,
    maxDelay: 500,
    backoffMultiplier: 1,
  },
  [ErrorCategory.ANIMATION]: {
    maxAttempts: 1,
    baseDelay: 100,
    maxDelay: 100,
    backoffMultiplier: 1,
  },
  [ErrorCategory.CLERK_AUTH]: {
    maxAttempts: 2,
    baseDelay: 1000,
    maxDelay: 3000,
    backoffMultiplier: 2,
  },
  [ErrorCategory.REVENUE_CAT]: {
    maxAttempts: 2,
    baseDelay: 1000,
    maxDelay: 3000,
    backoffMultiplier: 2,
  },
  [ErrorCategory.POSTHOG]: {
    maxAttempts: 1,
    baseDelay: 1000,
    maxDelay: 1000,
    backoffMultiplier: 1,
  },
  [ErrorCategory.UNKNOWN]: {
    maxAttempts: 1,
    baseDelay: 1000,
    maxDelay: 1000,
    backoffMultiplier: 1,
  },
};

/**
 * Async operation wrapper with comprehensive error handling and retry logic
 */
export async function withErrorHandling<T>(
  operation: () => Promise<T>,
  context: {
    operationName: string;
    category: ErrorCategory;
    component?: string;
    retryConfig?: Partial<RetryConfig>;
    onError?: (error: AppError) => void;
    onRetry?: (attempt: number, error: AppError) => void;
  }
): Promise<T> {
  const { operationName, category, component, onError, onRetry } = context;
  const config = { ...DEFAULT_RETRY_CONFIGS[category], ...context.retryConfig };

  let lastError: AppError;

  for (
    let attempt = 1;
    attempt <= Math.max(1, config.maxAttempts + 1);
    attempt++
  ) {
    try {
      const result = await operation();

      // Log successful operation after retry
      if (attempt > 1) {
        logger.success(
          `${operationName} succeeded after ${attempt - 1} retries`,
          {
            component,
            category,
            final_attempt: attempt,
          }
        );
      }

      return result;
    } catch (error) {
      const appError =
        error instanceof AppError
          ? error
          : ErrorFactory.fromUnknown(error, category, component);

      lastError = appError;

      // Log the error
      logger.error(`${operationName} failed (attempt ${attempt})`, appError, {
        component,
        category,
        attempt,
        max_attempts: config.maxAttempts + 1,
        will_retry:
          attempt <= config.maxAttempts && shouldRetry(appError, config),
      });

      // Check if we should retry
      if (attempt > config.maxAttempts || !shouldRetry(appError, config)) {
        onError?.(appError);
        throw appError;
      }

      // Calculate delay with exponential backoff
      const delay = Math.min(
        config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1),
        config.maxDelay
      );

      onRetry?.(attempt, appError);

      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }

  // This should never be reached, but TypeScript requires it
  throw lastError!;
}

/**
 * Determine if an error should be retried based on configuration
 */
function shouldRetry(error: AppError, config: RetryConfig): boolean {
  if (!error.isRetryable) {
    return false;
  }

  if (config.retryCondition) {
    return config.retryCondition(error);
  }

  return true;
}

/**
 * Safe async operation wrapper that never throws
 */
export async function safeAsync<T>(
  operation: () => Promise<T>,
  fallbackValue: T,
  context?: {
    operationName?: string;
    category?: ErrorCategory;
    component?: string;
    logError?: boolean;
  }
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const appError =
      error instanceof AppError
        ? error
        : ErrorFactory.fromUnknown(
            error,
            context?.category || ErrorCategory.UNKNOWN,
            context?.component
          );

    if (context?.logError !== false) {
      logger.warn(
        `Safe async operation failed: ${context?.operationName || 'unknown'}`,
        {
          error: appError.message,
          component: context?.component,
          using_fallback: true,
        }
      );
    }

    return fallbackValue;
  }
}

/**
 * Sync operation wrapper that never throws
 */
export function safeSync<T>(
  operation: () => T,
  fallbackValue: T,
  context?: {
    operationName?: string;
    category?: ErrorCategory;
    component?: string;
    logError?: boolean;
  }
): T {
  try {
    return operation();
  } catch (error) {
    const appError =
      error instanceof AppError
        ? error
        : ErrorFactory.fromUnknown(
            error,
            context?.category || ErrorCategory.UNKNOWN,
            context?.component
          );

    if (context?.logError !== false) {
      logger.warn(
        `Safe sync operation failed: ${context?.operationName || 'unknown'}`,
        {
          error: appError.message,
          component: context?.component,
          using_fallback: true,
        }
      );
    }

    return fallbackValue;
  }
}

/**
 * Circuit breaker pattern for preventing cascading failures
 */
export class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime: number | null = null;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';

  constructor(
    private readonly failureThreshold = 5,
    private readonly recoveryTimeout = 30000, // 30 seconds
    private readonly name = 'unknown'
  ) {}

  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (this.shouldAttemptReset()) {
        this.state = 'HALF_OPEN';
        logger.info(`Circuit breaker ${this.name} attempting reset`, {
          failure_count: this.failureCount,
          last_failure: this.lastFailureTime,
        });
      } else {
        throw ErrorFactory.fromUnknown(
          `Circuit breaker ${this.name} is OPEN`,
          ErrorCategory.STATE
        );
      }
    }

    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private shouldAttemptReset(): boolean {
    return (
      this.lastFailureTime !== null &&
      Date.now() - this.lastFailureTime >= this.recoveryTimeout
    );
  }

  private onSuccess(): void {
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED';

    logger.debug(`Circuit breaker ${this.name} reset to CLOSED`, {
      previous_failures: this.failureCount,
    });
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      logger.warn(`Circuit breaker ${this.name} opened`, {
        failure_count: this.failureCount,
        threshold: this.failureThreshold,
      });
    }
  }

  getState(): string {
    return this.state;
  }

  getFailureCount(): number {
    return this.failureCount;
  }
}

/**
 * Error aggregator for collecting and reporting multiple errors
 */
export class ErrorCollector {
  private errors: AppError[] = [];

  add(
    error: unknown,
    context?: { component?: string; category?: ErrorCategory }
  ): void {
    const appError =
      error instanceof AppError
        ? error
        : ErrorFactory.fromUnknown(
            error,
            context?.category || ErrorCategory.UNKNOWN,
            context?.component
          );

    this.errors.push(appError);
  }

  hasErrors(): boolean {
    return this.errors.length > 0;
  }

  getErrors(): readonly AppError[] {
    return [...this.errors];
  }

  getErrorsByCategory(category: ErrorCategory): readonly AppError[] {
    return this.errors.filter(error => error.category === category);
  }

  getHighSeverityErrors(): readonly AppError[] {
    return this.errors.filter(
      error =>
        error.severity === ErrorSeverity.HIGH ||
        error.severity === ErrorSeverity.CRITICAL
    );
  }

  clear(): void {
    this.errors = [];
  }

  reportAll(context?: { component?: string }): void {
    if (this.errors.length === 0) {
      return;
    }

    logger.error(`Collected ${this.errors.length} errors`, undefined, {
      component: context?.component,
      error_count: this.errors.length,
      high_severity_count: this.getHighSeverityErrors().length,
      categories: [...new Set(this.errors.map(e => e.category))],
    });

    // Report each error individually for detailed tracking
    this.errors.forEach((error, index) => {
      logger.error(`Collected error ${index + 1}`, error, {
        component: context?.component,
        collection_index: index,
      });
    });
  }
}

/**
 * Error rate limiter to prevent spam logging
 */
class ErrorRateLimiter {
  private errorCounts = new Map<string, { count: number; firstSeen: number }>();
  private readonly windowMs = 60000; // 1 minute
  private readonly maxErrorsPerWindow = 10;

  shouldLog(error: AppError): boolean {
    const key = `${error.category}:${error.message}`;
    const now = Date.now();
    const existing = this.errorCounts.get(key);

    if (!existing) {
      this.errorCounts.set(key, { count: 1, firstSeen: now });
      return true;
    }

    // Reset window if expired
    if (now - existing.firstSeen > this.windowMs) {
      this.errorCounts.set(key, { count: 1, firstSeen: now });
      return true;
    }

    existing.count++;

    // Log every 5th occurrence within window, then stop
    if (existing.count <= this.maxErrorsPerWindow && existing.count % 5 === 0) {
      return true;
    }

    return existing.count <= 3; // Always log first 3 occurrences
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, data] of this.errorCounts.entries()) {
      if (now - data.firstSeen > this.windowMs) {
        this.errorCounts.delete(key);
      }
    }
  }
}

// Global rate limiter instance
const errorRateLimiter = new ErrorRateLimiter();

// Cleanup rate limiter every 5 minutes
setInterval(() => errorRateLimiter.cleanup(), 300000);

/**
 * Rate-limited error logging
 */
export function logErrorRateLimited(
  error: AppError,
  context?: Record<string, unknown>
): void {
  if (errorRateLimiter.shouldLog(error)) {
    logger.error('Rate-limited error', error, context);
  }
}

/**
 * Common error handler for React components
 */
export function createErrorHandler(
  component: string,
  category: ErrorCategory = ErrorCategory.UNKNOWN
) {
  return (error: unknown, context?: Record<string, unknown>) => {
    const appError =
      error instanceof AppError
        ? error
        : ErrorFactory.fromUnknown(error, category, component);

    logger.error(`Component error in ${component}`, appError, {
      ...context,
      component,
    });

    return appError;
  };
}

/**
 * Error boundary helper for common component patterns
 */
export const errorBoundaryProps = {
  screen: (screenName: string) => ({
    component: screenName,
    isolationLevel: 'screen' as const,
    enableRetry: true,
    maxRetries: 2,
  }),

  component: (componentName: string) => ({
    component: componentName,
    isolationLevel: 'component' as const,
    enableRetry: true,
    maxRetries: 1,
  }),

  critical: (componentName: string) => ({
    component: componentName,
    isolationLevel: 'app' as const,
    enableRetry: false,
    maxRetries: 0,
  }),
};
