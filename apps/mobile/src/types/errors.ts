/**
 * Standardized Error Types and Classification System
 * Provides consistent error handling patterns throughout the app
 */

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ErrorCategory {
  // User-facing errors
  VALIDATION = 'validation',
  AUTHENTICATION = 'authentication',
  AUTHORIZATION = 'authorization',
  USER_INPUT = 'user_input',

  // System errors
  NETWORK = 'network',
  DATABASE = 'database',
  STORAGE = 'storage',
  DEVICE = 'device',

  // Application errors
  STATE = 'state',
  NAVIGATION = 'navigation',
  ANIMATION = 'animation',
  AUDIO = 'audio',
  NOTIFICATION = 'notification',

  // External service errors
  CLERK_AUTH = 'clerk_auth',
  REVENUE_CAT = 'revenue_cat',
  POSTHOG = 'posthog',

  // Unknown/Unexpected
  UNKNOWN = 'unknown',
}

export enum ErrorRecoveryAction {
  NONE = 'none',
  RETRY = 'retry',
  REFRESH = 'refresh',
  RESTART = 'restart',
  NAVIGATE_BACK = 'navigate_back',
  NAVIGATE_HOME = 'navigate_home',
  CLEAR_DATA = 'clear_data',
  CONTACT_SUPPORT = 'contact_support',
}

/**
 * Base application error with structured information
 */
export class AppError extends Error {
  public readonly category: ErrorCategory;
  public readonly severity: ErrorSeverity;
  public readonly userMessage: string;
  public readonly recoveryAction: ErrorRecoveryAction;
  public readonly metadata: Record<string, unknown>;
  public readonly timestamp: Date;
  public readonly component?: string;
  public readonly userId?: string;
  public readonly isRetryable: boolean;

  constructor(
    message: string,
    category: ErrorCategory,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    userMessage?: string,
    recoveryAction: ErrorRecoveryAction = ErrorRecoveryAction.NONE,
    metadata: Record<string, unknown> = {},
    options: {
      component?: string;
      userId?: string;
      isRetryable?: boolean;
      cause?: Error;
    } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.category = category;
    this.severity = severity;
    this.userMessage = userMessage || this.getDefaultUserMessage(category);
    this.recoveryAction = recoveryAction;
    this.metadata = metadata;
    this.timestamp = new Date();
    this.component = options.component;
    this.userId = options.userId;
    this.isRetryable =
      options.isRetryable ?? this.getDefaultRetryable(category);

    if (options.cause) {
      this.cause = options.cause;
    }
  }

  private getDefaultUserMessage(category: ErrorCategory): string {
    switch (category) {
      case ErrorCategory.VALIDATION:
        return 'Please check your input and try again';
      case ErrorCategory.AUTHENTICATION:
        return 'Please sign in to continue';
      case ErrorCategory.AUTHORIZATION:
        return "You don't have permission to perform this action";
      case ErrorCategory.NETWORK:
        return 'Please check your internet connection and try again';
      case ErrorCategory.DATABASE:
        return 'Unable to save your data. Please try again';
      case ErrorCategory.STORAGE:
        return 'Unable to access device storage. Please check permissions';
      case ErrorCategory.DEVICE:
        return 'Device compatibility issue detected';
      case ErrorCategory.AUDIO:
        return 'Audio playback encountered an issue';
      case ErrorCategory.NOTIFICATION:
        return 'Unable to send notification';
      default:
        return 'Something went wrong. Please try again';
    }
  }

  private getDefaultRetryable(category: ErrorCategory): boolean {
    switch (category) {
      case ErrorCategory.NETWORK:
      case ErrorCategory.DATABASE:
      case ErrorCategory.STORAGE:
      case ErrorCategory.AUDIO:
      case ErrorCategory.NOTIFICATION:
        return true;
      case ErrorCategory.VALIDATION:
      case ErrorCategory.AUTHENTICATION:
      case ErrorCategory.AUTHORIZATION:
      case ErrorCategory.DEVICE:
        return false;
      default:
        return true;
    }
  }

  /**
   * Sanitize error for production logging (remove sensitive data)
   */
  toSafeJson(): Record<string, unknown> {
    return {
      name: this.name,
      message: this.message,
      category: this.category,
      severity: this.severity,
      userMessage: this.userMessage,
      recoveryAction: this.recoveryAction,
      timestamp: this.timestamp.toISOString(),
      component: this.component,
      isRetryable: this.isRetryable,
      // Sanitized metadata (remove potentially sensitive keys)
      metadata: this.sanitizeMetadata(this.metadata),
    };
  }

  private sanitizeMetadata(
    metadata: Record<string, unknown>
  ): Record<string, unknown> {
    const sensitiveKeys = [
      'password',
      'token',
      'key',
      'secret',
      'auth',
      'jwt',
      'cookie',
    ];
    const sanitized: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(metadata)) {
      const lowerKey = key.toLowerCase();
      if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }
}

/**
 * Network-specific error
 */
export class NetworkError extends AppError {
  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    metadata: Record<string, unknown> = {}
  ) {
    super(
      message,
      ErrorCategory.NETWORK,
      severity,
      'Please check your internet connection and try again',
      ErrorRecoveryAction.RETRY,
      metadata,
      { isRetryable: true }
    );
    this.name = 'NetworkError';
  }
}

/**
 * Database operation error
 */
export class DatabaseError extends AppError {
  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.HIGH,
    metadata: Record<string, unknown> = {}
  ) {
    super(
      message,
      ErrorCategory.DATABASE,
      severity,
      'Unable to save your data. Please try again',
      ErrorRecoveryAction.RETRY,
      metadata,
      { isRetryable: true }
    );
    this.name = 'DatabaseError';
  }
}

/**
 * Validation error for user input
 */
export class ValidationError extends AppError {
  constructor(
    message: string,
    userMessage: string,
    metadata: Record<string, unknown> = {}
  ) {
    super(
      message,
      ErrorCategory.VALIDATION,
      ErrorSeverity.LOW,
      userMessage,
      ErrorRecoveryAction.NONE,
      metadata,
      { isRetryable: false }
    );
    this.name = 'ValidationError';
  }
}

/**
 * Authentication error
 */
export class AuthenticationError extends AppError {
  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.HIGH,
    metadata: Record<string, unknown> = {}
  ) {
    super(
      message,
      ErrorCategory.AUTHENTICATION,
      severity,
      'Please sign in to continue',
      ErrorRecoveryAction.NAVIGATE_HOME,
      metadata,
      { isRetryable: false }
    );
    this.name = 'AuthenticationError';
  }
}

/**
 * Audio system error
 */
export class AudioError extends AppError {
  constructor(
    message: string,
    severity: ErrorSeverity = ErrorSeverity.MEDIUM,
    metadata: Record<string, unknown> = {}
  ) {
    super(
      message,
      ErrorCategory.AUDIO,
      severity,
      'Audio playback encountered an issue',
      ErrorRecoveryAction.RETRY,
      metadata,
      { isRetryable: true }
    );
    this.name = 'AudioError';
  }
}

/**
 * Error factory for creating appropriate error types
 */
export class ErrorFactory {
  static fromUnknown(
    error: unknown,
    category?: ErrorCategory,
    component?: string
  ): AppError {
    if (error instanceof AppError) {
      return error;
    }

    if (error instanceof Error) {
      return new AppError(
        error.message,
        category || ErrorCategory.UNKNOWN,
        ErrorSeverity.MEDIUM,
        undefined,
        ErrorRecoveryAction.RETRY,
        { originalError: error.name },
        { component, cause: error }
      );
    }

    return new AppError(
      typeof error === 'string' ? error : 'Unknown error occurred',
      category || ErrorCategory.UNKNOWN,
      ErrorSeverity.MEDIUM,
      undefined,
      ErrorRecoveryAction.RETRY,
      { originalError: typeof error },
      { component }
    );
  }

  static network(message: string, statusCode?: number): NetworkError {
    return new NetworkError(message, ErrorSeverity.MEDIUM, { statusCode });
  }

  static database(operation: string, table?: string): DatabaseError {
    return new DatabaseError(
      `Database operation failed: ${operation}`,
      ErrorSeverity.HIGH,
      { operation, table }
    );
  }

  static validation(field: string, rule: string): ValidationError {
    return new ValidationError(
      `Validation failed for ${field}: ${rule}`,
      `Please check the ${field} field and try again`,
      { field, rule }
    );
  }

  static authentication(reason: string): AuthenticationError {
    return new AuthenticationError(
      `Authentication failed: ${reason}`,
      ErrorSeverity.HIGH,
      { reason }
    );
  }

  static audio(operation: string, details?: string): AudioError {
    return new AudioError(
      `Audio operation failed: ${operation}`,
      ErrorSeverity.MEDIUM,
      { operation, details }
    );
  }
}

/**
 * Type guards for error checking
 */
export const isAppError = (error: unknown): error is AppError => {
  return error instanceof AppError;
};

export const isNetworkError = (error: unknown): error is NetworkError => {
  return error instanceof NetworkError;
};

export const isDatabaseError = (error: unknown): error is DatabaseError => {
  return error instanceof DatabaseError;
};

export const isValidationError = (error: unknown): error is ValidationError => {
  return error instanceof ValidationError;
};

export const isAuthenticationError = (
  error: unknown
): error is AuthenticationError => {
  return error instanceof AuthenticationError;
};

export const isAudioError = (error: unknown): error is AudioError => {
  return error instanceof AudioError;
};
