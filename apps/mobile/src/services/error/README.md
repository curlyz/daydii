# Comprehensive Error Handling System

This directory contains a comprehensive error handling system designed to provide consistent, user-friendly, and production-ready error handling throughout the Daydii mobile application.

## 🎯 Features

- **Structured Error Types** - Standardized error classification and metadata
- **Error Boundaries** - Component isolation with recovery mechanisms
- **User-Friendly UI** - Glass design system error components
- **Offline Support** - Error queuing and synchronization when offline
- **Comprehensive Reporting** - Analytics integration with breadcrumb tracking
- **Recovery Mechanisms** - Retry logic, circuit breakers, and fallback patterns
- **Production Safe** - Automatic data sanitization and rate limiting

## 📦 Components

### Core Error Types (`/types/errors.ts`)

- `AppError` - Base structured error class
- `ErrorCategory` - Standardized error categories
- `ErrorSeverity` - Error severity levels
- `ErrorFactory` - Factory methods for creating errors
- Specialized error classes (NetworkError, DatabaseError, etc.)

### Error Boundaries (`EnhancedErrorBoundary.tsx`)

- Component isolation at different levels (component, screen, app)
- Automatic retry mechanisms for recoverable errors
- User-friendly fallback UI with recovery actions
- Development debugging information

### Error Utilities (`/utils/errorHandling.ts`)

- `withErrorHandling()` - Async operation wrapper with retry logic
- `safeAsync()` / `safeSync()` - Never-throw operation wrappers
- `CircuitBreaker` - Prevent cascading failures
- `ErrorCollector` - Batch error collection and reporting

### User Interface (`ErrorAlert.tsx`)

- `ErrorAlert` - Modal-style error display with actions
- `InlineError` - Inline error display for forms
- `ErrorToast` - Lightweight toast notifications

### Offline Support (`OfflineErrorQueue.service.ts`)

- Automatic error queuing when offline
- Batch synchronization when connectivity returns
- Persistent storage with retry mechanisms

### Error Reporting (`ErrorReporting.service.ts`)

- Comprehensive error context collection
- Breadcrumb tracking for debugging
- Device and app state information
- Integration with analytics (PostHog)

## 🚀 Quick Start

### 1. Setup Global Error Handling

Add this to your app's entry point:

```typescript
import { setupGlobalErrorHandling } from '@/services/error';

// In App.tsx or index.js
setupGlobalErrorHandling();
```

### 2. Wrap Screens with Error Boundaries

```typescript
import { ScreenErrorBoundary } from '@/services/error';

export const MyScreen = () => (
  <ScreenErrorBoundary screenName="MyScreen">
    <YourScreenContent />
  </ScreenErrorBoundary>
);
```

### 3. Wrap Components

```typescript
import { ComponentErrorBoundary } from '@/services/error';

export const MyComponent = () => (
  <ComponentErrorBoundary componentName="MyComponent">
    <YourComponentContent />
  </ComponentErrorBoundary>
);
```

### 4. Handle Async Operations

```typescript
import { withErrorHandling, ErrorCategory } from '@/services/error';

const saveUserData = async (data: UserData) => {
  return withErrorHandling(
    async () => {
      // Your async operation
      return await api.saveUser(data);
    },
    {
      operationName: 'Save User Data',
      category: ErrorCategory.DATABASE,
      component: 'UserProfile',
      onError: error => {
        // Handle error (show toast, etc.)
        showErrorToast(error);
      },
    }
  );
};
```

### 5. Safe Operations with Fallbacks

```typescript
import { safeAsync } from '@/services/error';

const getUserPreferences = async (): Promise<UserPreferences> => {
  return safeAsync(
    async () => await api.getUserPreferences(),
    DEFAULT_PREFERENCES, // fallback value
    {
      operationName: 'Load User Preferences',
      category: ErrorCategory.NETWORK,
      component: 'Settings',
    }
  );
};
```

## 🛠 Usage Patterns

### Creating Custom Errors

```typescript
import { ErrorFactory, ErrorCategory, ErrorSeverity } from '@/services/error';

// Using factory methods
const networkError = ErrorFactory.network('Connection timeout', 408);
const dbError = ErrorFactory.database('INSERT', 'users');
const validationError = ErrorFactory.validation('email', 'invalid format');

// Creating custom errors
const customError = new AppError(
  'Custom operation failed',
  ErrorCategory.CUSTOM,
  ErrorSeverity.HIGH,
  'Please try again later',
  ErrorRecoveryAction.RETRY,
  { operation: 'customOp', userId: 123 },
  { component: 'MyComponent', isRetryable: true }
);
```

### Error Reporting with Context

```typescript
import { reportError, errorReporting } from '@/services/error';

// Quick reporting
const reportId = await reportError(error, {
  component: 'PaymentScreen',
  category: ErrorCategory.REVENUE_CAT,
  severity: ErrorSeverity.HIGH,
  userFeedback: 'Payment failed during checkout',
});

// Add breadcrumbs for context
errorReporting.trackNavigation('PaymentScreen', { amount: 9.99 });
errorReporting.trackUserAction('tap_purchase_button');
errorReporting.trackApiCall('POST', '/api/purchase', 500, 1200, true);
```

### Circuit Breaker Pattern

```typescript
import { CircuitBreaker } from '@/services/error';

const apiCircuitBreaker = new CircuitBreaker(5, 30000, 'UserAPI');

const callAPI = async () => {
  return apiCircuitBreaker.execute(async () => {
    return await fetch('/api/users');
  });
};
```

### Error Collection

```typescript
import { ErrorCollector } from '@/services/error';

const collector = new ErrorCollector();

// Collect multiple errors
try {
  await operation1();
} catch (error) {
  collector.add(error, { component: 'Op1' });
}

try {
  await operation2();
} catch (error) {
  collector.add(error, { component: 'Op2' });
}

// Report all collected errors
if (collector.hasErrors()) {
  collector.reportAll({ component: 'BatchOperations' });
}
```

### User-Friendly Error Display

```typescript
import { ErrorAlert, InlineError } from '@/services/error';
import { useState } from 'react';

const MyComponent = () => {
  const [error, setError] = useState<AppError | null>(null);
  const [showAlert, setShowAlert] = useState(false);

  const handleError = (error: AppError) => {
    setError(error);
    setShowAlert(true);
  };

  const handleRetry = async () => {
    setShowAlert(false);
    // Retry logic
  };

  return (
    <>
      {/* Inline error for forms */}
      <InlineError error={error} />

      {/* Alert modal for critical errors */}
      <ErrorAlert
        error={error!}
        visible={showAlert}
        onDismiss={() => setShowAlert(false)}
        onRetry={handleRetry}
        autoHide={error?.severity !== ErrorSeverity.CRITICAL}
      />
    </>
  );
};
```

## 🔧 Configuration

### Error Reporting Configuration

```typescript
import { ErrorReportingService } from '@/services/error';

const errorReporting = ErrorReportingService.getInstance({
  enableCrashReporting: true,
  enableUserFeedback: true,
  maxBreadcrumbs: 100,
  samplingRate: __DEV__ ? 1.0 : 0.8, // Report 80% of errors in production
  excludeCategories: [ErrorCategory.VALIDATION], // Don't report validation errors
});
```

### Offline Queue Configuration

```typescript
import { OfflineErrorQueueService } from '@/services/error';

const offlineQueue = OfflineErrorQueueService.getInstance({
  maxQueueSize: 200,
  maxRetries: 5,
  syncInterval: 60000, // 1 minute
});
```

## 🎨 Integration with Glass Design System

All error UI components are designed to work seamlessly with the existing Glass design system:

- Uses `useUIColors()` for consistent theming
- Implements glassmorphism effects with `BlurView`
- Follows existing component patterns and styling
- Supports dark theme automatically
- Includes haptic feedback for better UX

## 📊 Analytics Integration

The error handling system integrates with the existing PostHog analytics:

- All errors are automatically tracked as events
- Breadcrumbs provide rich context for debugging
- User actions and navigation are correlated with errors
- Performance metrics help identify bottlenecks
- Device and app state provide environmental context

## 🧪 Development & Testing

### Debug Utilities (Development Only)

```typescript
import { errorTestUtils } from '@/services/error';

if (__DEV__) {
  // Trigger test errors
  errorTestUtils.triggerTestError(ErrorSeverity.HIGH);

  // Generate sample breadcrumbs
  errorTestUtils.generateTestBreadcrumbs();

  // Check queue status
  console.log(errorTestUtils.getQueueStatus());

  // Export reports for debugging
  const reports = await errorTestUtils.exportReports();
}
```

### Error Boundary Testing

```typescript
// Test error boundary recovery
const TestComponent = () => {
  const [shouldError, setShouldError] = useState(false);

  if (shouldError) {
    throw ErrorFactory.network('Test network error');
  }

  return (
    <ComponentErrorBoundary componentName="TestComponent">
      <button onPress={() => setShouldError(true)}>
        Trigger Error
      </button>
    </ComponentErrorBoundary>
  );
};
```

## 🔐 Privacy & Security

- **Data Sanitization**: Sensitive data is automatically removed from reports
- **Local Storage**: Reports are encrypted in local storage
- **Rate Limiting**: Prevents spam logging of similar errors
- **Sampling**: Configurable error reporting rate for production
- **User Control**: Users can disable error reporting in settings

## 📱 Platform Considerations

- **iOS**: Integrates with native crash reporting and memory warnings
- **Android**: Handles ANR detection and low memory conditions
- **Network**: Monitors connectivity changes for offline handling
- **Background**: Handles app state changes and background errors

## 🚀 Migration Guide

### From Existing Error Boundary

```typescript
// Old way
import { ErrorBoundary } from '@/components/utils/ErrorBoundary';

<ErrorBoundary>
  <MyComponent />
</ErrorBoundary>

// New way
import { ScreenErrorBoundary } from '@/services/error';

<ScreenErrorBoundary screenName="MyScreen">
  <MyComponent />
</ScreenErrorBoundary>
```

### From Basic Try-Catch

```typescript
// Old way
try {
  const result = await api.call();
  return result;
} catch (error) {
  console.error('API call failed', error);
  throw error;
}

// New way
import { withErrorHandling, ErrorCategory } from '@/services/error';

return withErrorHandling(async () => await api.call(), {
  operationName: 'API Call',
  category: ErrorCategory.NETWORK,
  component: 'MyComponent',
});
```

## 📚 Best Practices

1. **Always use error boundaries** for component isolation
2. **Categorize errors appropriately** for better analytics
3. **Provide user-friendly messages** instead of technical details
4. **Use retry mechanisms** for transient failures
5. **Add breadcrumbs** for better debugging context
6. **Test error scenarios** during development
7. **Monitor error rates** in production
8. **Update error handling** when adding new features

## 🤝 Contributing

When adding new error types or categories:

1. Add to `ErrorCategory` enum in `types/errors.ts`
2. Update factory methods if needed
3. Add appropriate user messages
4. Update this documentation
5. Add tests for new error patterns

## 📄 License

This error handling system is part of the Daydii mobile application and follows the same licensing terms.
