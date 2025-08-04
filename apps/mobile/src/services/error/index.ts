/**
 * Error Handling System - Public API
 * Centralized exports for all error handling utilities
 */

// Core error types and factories
export {
  AppError,
  ErrorSeverity,
  ErrorCategory,
  ErrorRecoveryAction,
  ErrorFactory,
  NetworkError,
  DatabaseError,
  ValidationError,
  AuthenticationError,
  AudioError,
  isAppError,
  isNetworkError,
  isDatabaseError,
  isValidationError,
  isAuthenticationError,
  isAudioError,
} from '@/types/errors';

// Error handling utilities
export {
  withErrorHandling,
  safeAsync,
  safeSync,
  CircuitBreaker,
  ErrorCollector,
  logErrorRateLimited,
  createErrorHandler,
  errorBoundaryProps,
} from '@/utils/errorHandling';

// Error boundaries
export {
  EnhancedErrorBoundary,
  ScreenErrorBoundary,
  ComponentErrorBoundary,
} from '@/components/utils/EnhancedErrorBoundary';

// Legacy error boundary (for backward compatibility)
export { ErrorBoundary } from '@/components/utils/ErrorBoundary';

// User-friendly error components
export {
  ErrorAlert,
  InlineError,
  ErrorToast,
} from '@/components/ui/feedback/ErrorAlert';

// Offline error handling
export {
  OfflineErrorQueueService,
  offlineErrorQueue,
} from './OfflineErrorQueue.service';

// Error reporting and analytics
export {
  ErrorReportingService,
  errorReporting,
} from './ErrorReporting.service';

// Convenience hooks and components
import { AppError, ErrorCategory, ErrorSeverity } from '@/types/errors';
import { errorReporting } from './ErrorReporting.service';
import { offlineErrorQueue } from './OfflineErrorQueue.service';
import { logger } from '@/services/logger';

/**
 * Quick error reporting function for common use cases
 */
export const reportError = async (
  error: unknown,
  context: {
    component?: string;
    category?: ErrorCategory;
    severity?: ErrorSeverity;
    userFeedback?: string;
  } = {}
): Promise<string | null> => {
  const appError =
    error instanceof AppError
      ? error
      : new AppError(
          error instanceof Error ? error.message : String(error),
          context.category || ErrorCategory.UNKNOWN,
          context.severity || ErrorSeverity.MEDIUM,
          undefined,
          undefined,
          {},
          { component: context.component }
        );

  return await errorReporting.reportError(appError, context, {
    userFeedback: context.userFeedback,
  });
};

/**
 * Quick error logging function with automatic queuing when offline
 */
export const logAndQueueError = async (
  error: unknown,
  context: {
    component?: string;
    category?: ErrorCategory;
    operation?: string;
  } = {}
): Promise<void> => {
  const appError =
    error instanceof AppError
      ? error
      : new AppError(
          error instanceof Error ? error.message : String(error),
          context.category || ErrorCategory.UNKNOWN,
          ErrorSeverity.MEDIUM,
          undefined,
          undefined,
          { operation: context.operation },
          { component: context.component }
        );

  await offlineErrorQueue.addError(appError, context);
};

/**
 * Global error handler setup function
 * Call this in your app's entry point to set up global error handling
 */
export const setupGlobalErrorHandling = () => {
  // Set up global unhandled promise rejection handler
  const originalHandler = global.HermesInternal?.hasPromiseRejectionTracker?.()
    ? global.HermesInternal.enablePromiseRejectionTracker
    : null;

  global.HermesInternal?.enablePromiseRejectionTracker?.({
    allRejections: true,
    onUnhandled: (id: number, error: unknown) => {
      reportError(error, {
        category: ErrorCategory.UNKNOWN,
        severity: ErrorSeverity.HIGH,
        component: 'global_unhandled_promise',
      });

      // Call original handler if exists
      originalHandler?.({
        allRejections: true,
        onUnhandled: (id: number, error: unknown) => {},
      });
    },
    onHandled: (id: number) => {
      // Call original handler if exists
      originalHandler?.({ allRejections: true, onHandled: (id: number) => {} });
    },
  });

  // Set up global error handler for uncaught exceptions
  const originalExceptionHandler = ErrorUtils.getGlobalHandler();

  ErrorUtils.setGlobalHandler((error: unknown, isFatal: boolean) => {
    reportError(error, {
      category: ErrorCategory.UNKNOWN,
      severity: isFatal ? ErrorSeverity.CRITICAL : ErrorSeverity.HIGH,
      component: 'global_exception_handler',
    });

    // Call original handler
    originalExceptionHandler(error, isFatal);
  });

  logger.info('Global error handling setup complete');
};

/**
 * Development utilities for testing error handling
 */
export const errorTestUtils = __DEV__
  ? {
      /**
       * Trigger a test error for debugging error boundaries
       */
      triggerTestError: (severity: ErrorSeverity = ErrorSeverity.MEDIUM) => {
        throw new AppError(
          'Test error triggered',
          ErrorCategory.UNKNOWN,
          severity,
          'This is a test error for debugging',
          undefined,
          { test: true, timestamp: Date.now() },
          { component: 'error_test_utils' }
        );
      },

      /**
       * Generate sample breadcrumbs for testing
       */
      generateTestBreadcrumbs: () => {
        errorReporting.addBreadcrumb('navigation', 'Test navigation', 'info');
        errorReporting.addBreadcrumb('user_action', 'Test user action', 'info');
        errorReporting.addBreadcrumb(
          'api_call',
          'Test API call failed',
          'error'
        );
      },

      /**
       * Get current error queue status
       */
      getQueueStatus: () => offlineErrorQueue.getQueueStatus(),

      /**
       * Get current session info
       */
      getSessionInfo: () => errorReporting.getSessionInfo(),

      /**
       * Export all error reports for debugging
       */
      exportReports: () => errorReporting.exportReports(),
    }
  : undefined;
