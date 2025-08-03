/**
 * Error Handling Utilities
 *
 * Extracted from massive route handlers to provide consistent error handling
 * patterns across the application. Each function handles specific error scenarios.
 */

import { HTTPException } from 'hono/http-exception';
import { TRPCError } from '@trpc/server';
import { defaultLogger } from './logger.js';

// ============================================================================
// AUTHENTICATION ERROR HANDLERS
// ============================================================================

/**
 * Handle authentication-related errors
 * @param error Original error
 * @param context Error context for logging
 * @throws HTTPException with appropriate status and message
 */
export function handleAuthError(error: unknown, context: string): never {
  defaultLogger.error(`Authentication failed in ${context}:`, error);

  if (error instanceof Error && error.message.includes('UNAUTHORIZED')) {
    throw error; // Re-throw if already properly formatted
  }

  throw new HTTPException(401, { message: 'Authentication failed' });
}

/**
 * Handle TRPC authentication errors
 * @param error Original error
 * @param context Error context for logging
 * @throws TRPCError with appropriate code and message
 */
export function handleTRPCAuthError(error: unknown, context: string): never {
  defaultLogger.error(`Authentication failed in ${context}:`, error);

  if (error instanceof TRPCError) {
    throw error; // Re-throw if already properly formatted
  }

  throw new TRPCError({
    code: 'UNAUTHORIZED',
    message: 'Authentication failed',
  });
}

// ============================================================================
// VALIDATION ERROR HANDLERS
// ============================================================================

/**
 * Handle validation errors for HTTP routes
 * @param error Original error
 * @param context Error context for logging
 * @throws HTTPException with validation error message
 */
export function handleValidationError(error: unknown, context: string): never {
  defaultLogger.error(`Validation failed in ${context}:`, error);

  throw new HTTPException(400, {
    message: error instanceof Error ? error.message : 'Validation failed',
  });
}

/**
 * Handle TRPC validation errors
 * @param error Original error
 * @param context Error context for logging
 * @throws TRPCError with validation error message
 */
export function handleTRPCValidationError(
  error: unknown,
  context: string,
): never {
  defaultLogger.error(`Validation failed in ${context}:`, error);

  throw new TRPCError({
    code: 'BAD_REQUEST',
    message: error instanceof Error ? error.message : 'Validation failed',
  });
}

// ============================================================================
// DATABASE ERROR HANDLERS
// ============================================================================

/**
 * Handle database operation errors
 * @param error Original error
 * @param operation Database operation description
 * @throws HTTPException with appropriate error message
 */
export function handleDatabaseError(error: unknown, operation: string): never {
  defaultLogger.error(`Database error during ${operation}:`, error);

  if (error instanceof Error) {
    // Handle specific database errors
    if (error.message.includes('unique constraint')) {
      throw new HTTPException(409, { message: 'Resource already exists' });
    }

    if (error.message.includes('foreign key constraint')) {
      throw new HTTPException(400, {
        message: 'Invalid reference to related resource',
      });
    }

    if (error.message.includes('not found')) {
      throw new HTTPException(404, { message: 'Resource not found' });
    }
  }

  throw new HTTPException(500, { message: `Failed to ${operation}` });
}

/**
 * Handle TRPC database errors
 * @param error Original error
 * @param operation Database operation description
 * @throws TRPCError with appropriate error message
 */
export function handleTRPCDatabaseError(
  error: unknown,
  operation: string,
): never {
  defaultLogger.error(`Database error during ${operation}:`, error);

  if (error instanceof Error) {
    // Handle specific database errors
    if (error.message.includes('unique constraint')) {
      throw new TRPCError({
        code: 'CONFLICT',
        message: 'Resource already exists',
      });
    }

    if (error.message.includes('foreign key constraint')) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid reference to related resource',
      });
    }

    if (error.message.includes('not found')) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Resource not found',
      });
    }
  }

  throw new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: `Failed to ${operation}`,
  });
}

// ============================================================================
// BUSINESS LOGIC ERROR HANDLERS
// ============================================================================

/**
 * Handle service layer errors
 * @param error Original error
 * @param service Service name
 * @param operation Operation description
 * @throws HTTPException with service-specific error message
 */
export function handleServiceError(
  error: unknown,
  service: string,
  operation: string,
): never {
  defaultLogger.error(`${service} service error during ${operation}:`, error);

  if (error instanceof HTTPException) {
    throw error; // Re-throw if already properly formatted
  }

  throw new HTTPException(500, { message: `${service} service failed` });
}

/**
 * Handle TRPC service layer errors
 * @param error Original error
 * @param service Service name
 * @param operation Operation description
 * @throws TRPCError with service-specific error message
 */
export function handleTRPCServiceError(
  error: unknown,
  service: string,
  operation: string,
): never {
  defaultLogger.error(`${service} service error during ${operation}:`, error);

  if (error instanceof TRPCError) {
    throw error; // Re-throw if already properly formatted
  }

  throw new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: `${service} service failed`,
  });
}

// ============================================================================
// GENERIC ERROR HANDLERS
// ============================================================================

/**
 * Handle generic HTTP errors with proper logging and response
 * @param error Original error
 * @param context Error context
 * @param defaultMessage Default error message
 * @throws HTTPException with appropriate status and message
 */
export function handleGenericError(
  error: unknown,
  context: string,
  defaultMessage: string = 'Internal server error',
): never {
  defaultLogger.error(`Error in ${context}:`, error);

  if (error instanceof HTTPException) {
    throw error; // Re-throw if already properly formatted
  }

  throw new HTTPException(500, { message: defaultMessage });
}

/**
 * Handle generic TRPC errors with proper logging and response
 * @param error Original error
 * @param context Error context
 * @param defaultMessage Default error message
 * @throws TRPCError with appropriate code and message
 */
export function handleGenericTRPCError(
  error: unknown,
  context: string,
  defaultMessage: string = 'Internal server error',
): never {
  defaultLogger.error(`Error in ${context}:`, error);

  if (error instanceof TRPCError) {
    throw error; // Re-throw if already properly formatted
  }

  throw new TRPCError({
    code: 'INTERNAL_SERVER_ERROR',
    message: defaultMessage,
  });
}

// ============================================================================
// RATE LIMITING ERROR HANDLERS
// ============================================================================

/**
 * Handle rate limiting errors
 * @param key Rate limit key
 * @param windowMs Time window in milliseconds
 * @throws HTTPException with rate limit message
 */
export function handleRateLimitError(key: string, windowMs: number): never {
  const windowMinutes = Math.round(windowMs / 60000);
  defaultLogger.warn(`Rate limit exceeded for key: ${key}`);

  throw new HTTPException(429, {
    message: `Too many requests. Please try again in ${windowMinutes} minutes.`,
  });
}

/**
 * Handle TRPC rate limiting errors
 * @param key Rate limit key
 * @param windowMs Time window in milliseconds
 * @throws TRPCError with rate limit message
 */
export function handleTRPCRateLimitError(key: string, windowMs: number): never {
  const windowMinutes = Math.round(windowMs / 60000);
  defaultLogger.warn(`Rate limit exceeded for key: ${key}`);

  throw new TRPCError({
    code: 'TOO_MANY_REQUESTS',
    message: `Too many requests. Please try again in ${windowMinutes} minutes.`,
  });
}

// ============================================================================
// ERROR ANALYSIS UTILITIES
// ============================================================================

/**
 * Analyze error to determine appropriate response
 * @param error Error to analyze
 * @returns Error analysis result
 */
export function analyzeError(error: unknown): {
  isKnown: boolean;
  type:
    | 'auth'
    | 'validation'
    | 'database'
    | 'service'
    | 'rate_limit'
    | 'unknown';
  shouldLog: boolean;
  userFriendlyMessage: string;
} {
  if (error instanceof HTTPException || error instanceof TRPCError) {
    return {
      isKnown: true,
      type: 'service',
      shouldLog: false, // Already logged
      userFriendlyMessage: error.message,
    };
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase();

    if (
      message.includes('unauthorized') ||
      message.includes('authentication')
    ) {
      return {
        isKnown: true,
        type: 'auth',
        shouldLog: true,
        userFriendlyMessage: 'Authentication required',
      };
    }

    if (message.includes('validation') || message.includes('invalid')) {
      return {
        isKnown: true,
        type: 'validation',
        shouldLog: true,
        userFriendlyMessage: 'Invalid input provided',
      };
    }

    if (message.includes('database') || message.includes('constraint')) {
      return {
        isKnown: true,
        type: 'database',
        shouldLog: true,
        userFriendlyMessage: 'Database operation failed',
      };
    }

    if (message.includes('rate limit') || message.includes('too many')) {
      return {
        isKnown: true,
        type: 'rate_limit',
        shouldLog: true,
        userFriendlyMessage: 'Too many requests. Please try again later.',
      };
    }
  }

  return {
    isKnown: false,
    type: 'unknown',
    shouldLog: true,
    userFriendlyMessage: 'An unexpected error occurred',
  };
}

// ============================================================================
// ERROR RECOVERY UTILITIES
// ============================================================================

/**
 * Attempt to recover from specific errors
 * @param error Error to recover from
 * @param retryFn Function to retry
 * @param maxRetries Maximum number of retries
 * @returns Recovery result
 */
export async function attemptRecovery<T>(
  error: unknown,
  retryFn: () => Promise<T>,
  maxRetries: number = 3,
): Promise<{ success: boolean; result?: T; finalError?: unknown }> {
  const analysis = analyzeError(error);

  // Only retry for specific error types
  if (analysis.type === 'database' || analysis.type === 'service') {
    for (let i = 0; i < maxRetries; i++) {
      try {
        const result = await retryFn();
        return { success: true, result };
      } catch (retryError) {
        if (i === maxRetries - 1) {
          return { success: false, finalError: retryError };
        }

        // Wait before retry (exponential backoff)
        await new Promise(resolve =>
          setTimeout(resolve, Math.pow(2, i) * 1000),
        );
      }
    }
  }

  return { success: false, finalError: error };
}
