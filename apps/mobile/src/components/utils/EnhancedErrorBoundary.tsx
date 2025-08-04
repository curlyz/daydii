import React, { Component, ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import { logger } from '@/services/logger';
import {
  AppError,
  ErrorCategory,
  ErrorSeverity,
  ErrorRecoveryAction,
  ErrorFactory,
} from '@/types/errors';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: AppError, errorInfo: React.ErrorInfo) => void;
  resetOnPropsChange?: boolean;
  resetKeys?: Array<string | number>;
  isolationLevel?: 'component' | 'screen' | 'app';
  enableRetry?: boolean;
  component?: string;
  maxRetries?: number;
}

interface State {
  hasError: boolean;
  error?: AppError;
  errorInfo?: React.ErrorInfo;
  retryCount: number;
  isRetrying: boolean;
}

/**
 * Enhanced Error Boundary with comprehensive error handling features:
 * - Structured error types and metadata
 * - Retry mechanisms for recoverable errors
 * - User-friendly error messages
 * - Production-safe error logging
 * - Component isolation levels
 * - Automatic recovery strategies
 */
export class EnhancedErrorBoundary extends Component<Props, State> {
  private resetTimeoutId: NodeJS.Timeout | null = null;
  private readonly maxRetries: number;

  constructor(props: Props) {
    super(props);
    this.maxRetries = props.maxRetries || 3;
    this.state = {
      hasError: false,
      retryCount: 0,
      isRetrying: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    const appError =
      error instanceof AppError
        ? error
        : ErrorFactory.fromUnknown(error, ErrorCategory.UNKNOWN);

    return {
      hasError: true,
      error: appError,
      isRetrying: false,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    const appError =
      error instanceof AppError
        ? error
        : ErrorFactory.fromUnknown(
            error,
            ErrorCategory.UNKNOWN,
            this.props.component
          );

    // Enhanced logging with structured data
    logger.error('React Error Boundary caught crash', appError, {
      component_stack: errorInfo.componentStack,
      error_boundary: true,
      isolation_level: this.props.isolationLevel || 'component',
      component: this.props.component,
      retry_count: this.state.retryCount,
      error_category: appError.category,
      error_severity: appError.severity,
      is_retryable: appError.isRetryable,
      user_message: appError.userMessage,
      recovery_action: appError.recoveryAction,
    });

    this.setState({
      error: appError,
      errorInfo,
    });

    // Call optional error handler
    this.props.onError?.(appError, errorInfo);
  }

  componentDidUpdate(prevProps: Props) {
    const { resetOnPropsChange, resetKeys } = this.props;
    const { hasError } = this.state;

    if (hasError && prevProps.resetKeys !== resetKeys && resetOnPropsChange) {
      if (resetKeys?.some((key, idx) => prevProps.resetKeys?.[idx] !== key)) {
        this.resetErrorBoundary();
      }
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }
  }

  resetErrorBoundary = () => {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
    }

    this.setState({
      hasError: false,
      error: undefined,
      errorInfo: undefined,
      retryCount: 0,
      isRetrying: false,
    });
  };

  handleRetry = () => {
    const { error } = this.state;

    if (!error?.isRetryable || this.state.retryCount >= this.maxRetries) {
      return;
    }

    this.setState({ isRetrying: true, retryCount: this.state.retryCount + 1 });

    logger.info('Error boundary retry attempt', {
      component: this.props.component,
      retry_count: this.state.retryCount + 1,
      error_category: error.category,
      max_retries: this.maxRetries,
    });

    // Reset after a brief delay to allow for state updates
    this.resetTimeoutId = setTimeout(() => {
      this.resetErrorBoundary();
    }, 1000);
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <ErrorFallback
          error={this.state.error!}
          errorInfo={this.state.errorInfo}
          onRetry={this.handleRetry}
          retryCount={this.state.retryCount}
          maxRetries={this.maxRetries}
          isRetrying={this.state.isRetrying}
          enableRetry={this.props.enableRetry !== false}
          isolationLevel={this.props.isolationLevel}
        />
      );
    }

    return this.props.children;
  }
}

/**
 * Error Fallback Component - User-friendly error display with recovery actions
 */
interface ErrorFallbackProps {
  error: AppError;
  errorInfo?: React.ErrorInfo;
  onRetry: () => void;
  retryCount: number;
  maxRetries: number;
  isRetrying: boolean;
  enableRetry: boolean;
  isolationLevel?: string;
}

const ErrorFallback: React.FC<ErrorFallbackProps> = ({
  error,
  errorInfo,
  onRetry,
  retryCount,
  maxRetries,
  isRetrying,
  enableRetry,
  isolationLevel,
}) => {
  const canRetry = enableRetry && error.isRetryable && retryCount < maxRetries;
  const severityColor = getSeverityColor(error.severity);
  const iconForCategory = getIconForCategory(error.category);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.icon, { color: severityColor }]}>
          {iconForCategory}
        </Text>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={[styles.severity, { color: severityColor }]}>
          {error.severity.toUpperCase()}
        </Text>
      </View>

      <View style={styles.messageContainer}>
        <Text style={styles.userMessage}>{error.userMessage}</Text>

        {error.category !== ErrorCategory.UNKNOWN && (
          <Text style={styles.categoryText}>
            Issue type: {error.category.replace('_', ' ')}
          </Text>
        )}
      </View>

      {/* Recovery Actions */}
      <View style={styles.actionsContainer}>
        {canRetry && (
          <Pressable
            style={[
              styles.button,
              styles.retryButton,
              isRetrying && styles.buttonDisabled,
            ]}
            onPress={onRetry}
            disabled={isRetrying}
          >
            <Text style={styles.buttonText}>
              {isRetrying
                ? 'Retrying...'
                : `Try Again (${retryCount}/${maxRetries})`}
            </Text>
          </Pressable>
        )}

        {error.recoveryAction === ErrorRecoveryAction.CONTACT_SUPPORT && (
          <Text style={styles.supportText}>
            If this problem persists, please contact support
          </Text>
        )}
      </View>

      {/* Development Information */}
      {__DEV__ && (
        <ScrollView style={styles.debugContainer}>
          <Text style={styles.debugTitle}>Debug Information</Text>

          <Text style={styles.debugLabel}>Error Details:</Text>
          <Text style={styles.debugText}>
            {error.name}: {error.message}
          </Text>

          <Text style={styles.debugLabel}>Category:</Text>
          <Text style={styles.debugText}>{error.category}</Text>

          <Text style={styles.debugLabel}>Component:</Text>
          <Text style={styles.debugText}>{error.component || 'Unknown'}</Text>

          <Text style={styles.debugLabel}>Isolation Level:</Text>
          <Text style={styles.debugText}>{isolationLevel || 'component'}</Text>

          <Text style={styles.debugLabel}>Retryable:</Text>
          <Text style={styles.debugText}>
            {error.isRetryable ? 'Yes' : 'No'}
          </Text>

          {error.metadata && Object.keys(error.metadata).length > 0 && (
            <>
              <Text style={styles.debugLabel}>Metadata:</Text>
              <Text style={styles.debugText}>
                {JSON.stringify(error.metadata, null, 2)}
              </Text>
            </>
          )}

          {error.stack && (
            <>
              <Text style={styles.debugLabel}>Stack Trace:</Text>
              <Text style={styles.debugText}>{error.stack}</Text>
            </>
          )}

          {errorInfo?.componentStack && (
            <>
              <Text style={styles.debugLabel}>Component Stack:</Text>
              <Text style={styles.debugText}>{errorInfo.componentStack}</Text>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
};

// Helper functions
const getSeverityColor = (severity: ErrorSeverity): string => {
  switch (severity) {
    case ErrorSeverity.LOW:
      return '#10B981'; // Green
    case ErrorSeverity.MEDIUM:
      return '#F59E0B'; // Yellow
    case ErrorSeverity.HIGH:
      return '#EF4444'; // Red
    case ErrorSeverity.CRITICAL:
      return '#DC2626'; // Dark Red
    default:
      return '#6B7280'; // Gray
  }
};

const getIconForCategory = (category: ErrorCategory): string => {
  switch (category) {
    case ErrorCategory.NETWORK:
      return '🌐';
    case ErrorCategory.DATABASE:
      return '💾';
    case ErrorCategory.AUTHENTICATION:
      return '🔐';
    case ErrorCategory.VALIDATION:
      return '📝';
    case ErrorCategory.AUDIO:
      return '🔊';
    case ErrorCategory.NOTIFICATION:
      return '🔔';
    case ErrorCategory.DEVICE:
      return '📱';
    case ErrorCategory.STORAGE:
      return '💿';
    default:
      return '⚠️';
  }
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  icon: {
    fontSize: 48,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 8,
  },
  severity: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  messageContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
  },
  userMessage: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 12,
  },
  categoryText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  actionsContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  button: {
    backgroundColor: 'rgba(59, 130, 246, 0.8)',
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: 'rgba(34, 197, 94, 0.8)',
  },
  buttonDisabled: {
    backgroundColor: 'rgba(107, 114, 128, 0.5)',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  supportText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  debugContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 8,
    padding: 16,
    maxHeight: 300,
  },
  debugTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F59E0B',
    marginBottom: 12,
  },
  debugLabel: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
  },
  debugText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    fontFamily: 'monospace',
    lineHeight: 16,
  },
});

// Convenience wrapper for most common use cases
export const ScreenErrorBoundary: React.FC<{
  children: ReactNode;
  screenName: string;
}> = ({ children, screenName }) => (
  <EnhancedErrorBoundary
    component={screenName}
    isolationLevel="screen"
    enableRetry={true}
    maxRetries={2}
  >
    {children}
  </EnhancedErrorBoundary>
);

export const ComponentErrorBoundary: React.FC<{
  children: ReactNode;
  componentName: string;
}> = ({ children, componentName }) => (
  <EnhancedErrorBoundary
    component={componentName}
    isolationLevel="component"
    enableRetry={true}
    maxRetries={1}
  >
    {children}
  </EnhancedErrorBoundary>
);

export default EnhancedErrorBoundary;
