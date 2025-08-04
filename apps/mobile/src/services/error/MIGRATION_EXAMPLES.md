# Error Handling Migration Examples

This document shows how to migrate existing error handling patterns to the new comprehensive error handling system.

## Example 1: Auth Screen Migration

### Before (Current Implementation)

```typescript
// screens/auth/Auth.screen.tsx
const handleGoogleSignIn = async () => {
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoadingState('google');

    const { createdSessionId, signIn, signUp, setActive } = await startSSOFlow({
      strategy: 'oauth_google',
      redirectUrl: Linking.createURL('/'),
    });

    if (createdSessionId && setActive) {
      await setActive({ session: createdSessionId });
      dismissModal();
    } else if (signIn || signUp) {
      logger.debug('Additional steps required', {
        signIn: !!signIn,
        signUp: !!signUp,
      });
    }
  } catch (err: unknown) {
    logger.error(
      'Google OAuth error',
      err instanceof Error ? err : new Error(String(err))
    );
    // TODO: Show toast notification
  } finally {
    setLoadingState(null);
    spinValue.value = 0;
  }
};
```

### After (Enhanced Implementation)

```typescript
// screens/auth/Auth.screen.tsx
import {
  withErrorHandling,
  ErrorCategory,
  ErrorAlert,
  errorReporting,
  ErrorFactory
} from '@/services/error';

const AuthModal: React.FC = () => {
  const [error, setError] = useState<AppError | null>(null);
  const [showErrorAlert, setShowErrorAlert] = useState(false);

  // Track screen navigation for context
  useEffect(() => {
    errorReporting.trackNavigation('AuthModal');
  }, []);

  const handleGoogleSignIn = async () => {
    return withErrorHandling(
      async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setLoadingState('google');

        // Track user action for context
        errorReporting.trackUserAction('google_sign_in_attempt');

        // Start spinning animation
        spinValue.value = withRepeat(
          withTiming(1, { duration: 1000 }),
          -1,
          false
        );

        const { createdSessionId, signIn, signUp, setActive } = await startSSOFlow({
          strategy: 'oauth_google',
          redirectUrl: Linking.createURL('/'),
        });

        if (createdSessionId && setActive) {
          await setActive({ session: createdSessionId });
          errorReporting.trackUserAction('google_sign_in_success');
          dismissModal();
        } else if (signIn || signUp) {
          logger.debug('Additional steps required', {
            signIn: !!signIn,
            signUp: !!signUp,
          });
          errorReporting.trackUserAction('google_sign_in_additional_steps');
        }
      },
      {
        operationName: 'Google Sign In',
        category: ErrorCategory.CLERK_AUTH,
        component: 'AuthModal',
        onError: (error) => {
          setError(error);
          setShowErrorAlert(true);
          errorReporting.trackUserAction('google_sign_in_failed', {
            error_category: error.category,
            error_severity: error.severity,
          });
        },
        onRetry: (attempt, error) => {
          logger.info(`Retrying Google sign in (attempt ${attempt})`, {
            error_category: error.category,
          });
        },
      }
    ).finally(() => {
      setLoadingState(null);
      spinValue.value = 0;
    });
  };

  return (
    <ScreenErrorBoundary screenName="AuthModal">
      {/* Existing modal content */}

      {/* Enhanced error handling UI */}
      <ErrorAlert
        error={error!}
        visible={showErrorAlert}
        onDismiss={() => setShowErrorAlert(false)}
        onRetry={handleGoogleSignIn}
        onAction={(action) => {
          switch (action) {
            case ErrorRecoveryAction.NAVIGATE_HOME:
              dismissModal();
              break;
            case ErrorRecoveryAction.CONTACT_SUPPORT:
              // Open support modal or email
              break;
          }
        }}
      />
    </ScreenErrorBoundary>
  );
};
```

## Example 2: Database Operation Migration

### Before (Current Implementation)

```typescript
// services/data/SleepData.service.ts
async saveDailySleepRecord(record: DailySleepRecord): Promise<void> {
  const startTime = Date.now();

  await withTransaction(async () => {
    try {
      const existingRecords = await this.getDailySleepRecords();
      const recordIndex = existingRecords.findIndex(r =>
        this.isSameDay(new Date(r.date), new Date(record.date))
      );

      if (recordIndex >= 0) {
        existingRecords[recordIndex] = record;
      } else {
        existingRecords.push(record);
      }

      await secureStorage.setItem(
        STORAGE_KEYS.DAILY_RECORDS,
        JSON.stringify(existingRecords)
      );

      analytics.track('sleep_record_saved', {
        duration: record.duration,
        quality: record.quality,
        has_dream: record.dreamRecorded,
      });
    } catch (error) {
      logger.error('Failed to save sleep record', error);
      throw error;
    }
  });

  const duration = Date.now() - startTime;
  logger.performance('saveDailySleepRecord', duration);
}
```

### After (Enhanced Implementation)

```typescript
// services/data/SleepData.service.ts
import {
  withErrorHandling,
  ErrorCategory,
  DatabaseError,
  errorReporting
} from '@/services/error';

async saveDailySleepRecord(record: DailySleepRecord): Promise<void> {
  return withErrorHandling(
    async () => {
      const startTime = Date.now();

      // Add breadcrumb for debugging
      errorReporting.addBreadcrumb(
        'api_call',
        'Saving daily sleep record',
        'info',
        { date: record.date, duration: record.duration }
      );

      await withTransaction(async () => {
        const existingRecords = await this.getDailySleepRecords();
        const recordIndex = existingRecords.findIndex(r =>
          this.isSameDay(new Date(r.date), new Date(record.date))
        );

        if (recordIndex >= 0) {
          existingRecords[recordIndex] = record;
        } else {
          existingRecords.push(record);
        }

        await secureStorage.setItem(
          STORAGE_KEYS.DAILY_RECORDS,
          JSON.stringify(existingRecords)
        );

        analytics.track('sleep_record_saved', {
          duration: record.duration,
          quality: record.quality,
          has_dream: record.dreamRecorded,
        });
      });

      const duration = Date.now() - startTime;
      logger.performance('saveDailySleepRecord', duration);
    },
    {
      operationName: 'Save Daily Sleep Record',
      category: ErrorCategory.DATABASE,
      component: 'SleepDataService',
      retryConfig: {
        maxAttempts: 2,
        baseDelay: 500,
        retryCondition: (error) => {
          // Retry on storage errors but not validation errors
          return error.category === ErrorCategory.STORAGE;
        },
      },
    }
  );
}
```

## Example 3: Component Error Boundary Usage

### Before (Basic Component)

```typescript
// components/sleep/SleepMandala.tsx
const SleepMandala: React.FC<SleepMandalaProps> = ({ sleepData }) => {
  const [mandalaData, setMandalaData] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await processSleepData(sleepData);
        setMandalaData(data);
      } catch (error) {
        console.error('Failed to process sleep data', error);
      }
    };

    loadData();
  }, [sleepData]);

  if (!mandalaData) {
    return <LoadingSpinner />;
  }

  return (
    <View>
      {/* Mandala rendering */}
    </View>
  );
};
```

### After (Enhanced with Error Handling)

```typescript
// components/sleep/SleepMandala.tsx
import {
  ComponentErrorBoundary,
  safeAsync,
  ErrorCategory,
  InlineError,
  errorReporting
} from '@/services/error';

const SleepMandalaInternal: React.FC<SleepMandalaProps> = ({ sleepData }) => {
  const [mandalaData, setMandalaData] = useState(null);
  const [error, setError] = useState<AppError | null>(null);

  useEffect(() => {
    const loadData = async () => {
      // Track component activity
      errorReporting.addBreadcrumb(
        'debug',
        'Loading sleep mandala data',
        'info',
        { data_points: sleepData.length }
      );

      const data = await safeAsync(
        async () => await processSleepData(sleepData),
        null, // fallback value
        {
          operationName: 'Process Sleep Data for Mandala',
          category: ErrorCategory.STATE,
          component: 'SleepMandala',
        }
      );

      if (data) {
        setMandalaData(data);
        setError(null);
      } else {
        setError(ErrorFactory.fromUnknown(
          'Failed to process sleep data',
          ErrorCategory.STATE,
          'SleepMandala'
        ));
      }
    };

    loadData();
  }, [sleepData]);

  // Show inline error if data processing failed
  if (error) {
    return <InlineError error={error} />;
  }

  if (!mandalaData) {
    return <LoadingSpinner />;
  }

  return (
    <View>
      {/* Mandala rendering */}
    </View>
  );
};

// Wrapped component with error boundary
const SleepMandala: React.FC<SleepMandalaProps> = (props) => (
  <ComponentErrorBoundary componentName="SleepMandala">
    <SleepMandalaInternal {...props} />
  </ComponentErrorBoundary>
);

export default SleepMandala;
```

## Example 4: API Call Migration

### Before (Basic Network Call)

```typescript
// hooks/useTRPC.hook.ts
const useQuery = (endpoint: string) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetch = async () => {
    setLoading(true);
    try {
      const response = await api.get(endpoint);
      setData(response.data);
      setError(null);
    } catch (err) {
      setError(err);
      logger.error('API call failed', err);
    } finally {
      setLoading(false);
    }
  };

  return { data, loading, error, refetch: fetch };
};
```

### After (Enhanced with Circuit Breaker and Error Handling)

```typescript
// hooks/useTRPC.hook.ts
import {
  withErrorHandling,
  CircuitBreaker,
  ErrorCategory,
  NetworkError,
  errorReporting,
} from '@/services/error';

// Circuit breaker for API calls
const apiCircuitBreaker = new CircuitBreaker(5, 30000, 'TRPC_API');

const useQuery = (endpoint: string) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);

  const fetch = async () => {
    setLoading(true);

    return withErrorHandling(
      async () => {
        // Track API call
        errorReporting.trackApiCall('GET', endpoint, 0, 0);

        const startTime = Date.now();

        const response = await apiCircuitBreaker.execute(async () => {
          return await api.get(endpoint);
        });

        const duration = Date.now() - startTime;

        // Track successful call
        errorReporting.trackApiCall('GET', endpoint, 200, duration);

        setData(response.data);
        setError(null);

        return response.data;
      },
      {
        operationName: `TRPC Query: ${endpoint}`,
        category: ErrorCategory.NETWORK,
        component: 'useTRPC',
        onError: appError => {
          setError(appError);

          // Track failed call
          const statusCode = (appError.metadata?.statusCode as number) || 0;
          errorReporting.trackApiCall('GET', endpoint, statusCode, 0, true);
        },
        retryConfig: {
          maxAttempts: 3,
          baseDelay: 1000,
          retryCondition: error => {
            // Don't retry 4xx errors (client errors)
            const statusCode = error.metadata?.statusCode as number;
            return !statusCode || statusCode >= 500;
          },
        },
      }
    ).finally(() => {
      setLoading(false);
    });
  };

  return {
    data,
    loading,
    error,
    refetch: fetch,
    circuitBreakerState: apiCircuitBreaker.getState(),
  };
};
```

## Example 5: Screen-Level Error Handling

### Before (Basic Screen)

```typescript
// screens/Sleep.screen.tsx
const SleepScreen: React.FC = () => {
  const [sleepData, setSleepData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSleepData = async () => {
      try {
        const data = await sleepDataService.getDailySleepRecords();
        setSleepData(data);
      } catch (error) {
        console.error('Failed to load sleep data', error);
      } finally {
        setLoading(false);
      }
    };

    loadSleepData();
  }, []);

  return (
    <SafeAreaView>
      <SleepMandala sleepData={sleepData} />
      <SleepHistory data={sleepData} />
    </SafeAreaView>
  );
};
```

### After (Enhanced with Comprehensive Error Handling)

```typescript
// screens/Sleep.screen.tsx
import {
  ScreenErrorBoundary,
  safeAsync,
  ErrorCategory,
  ErrorToast,
  errorReporting
} from '@/services/error';

const SleepScreenInternal: React.FC = () => {
  const [sleepData, setSleepData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AppError | null>(null);
  const [showErrorToast, setShowErrorToast] = useState(false);

  useEffect(() => {
    // Track screen view
    errorReporting.trackNavigation('SleepScreen');

    const loadSleepData = async () => {
      const data = await safeAsync(
        async () => {
          errorReporting.addBreadcrumb(
            'api_call',
            'Loading sleep data',
            'info'
          );

          return await sleepDataService.getDailySleepRecords();
        },
        [], // fallback to empty array
        {
          operationName: 'Load Sleep Data',
          category: ErrorCategory.DATABASE,
          component: 'SleepScreen',
          logError: true,
        }
      );

      setSleepData(data);
      setLoading(false);

      // Show toast for non-critical errors
      if (data.length === 0) {
        const emptyError = new AppError(
          'No sleep data available',
          ErrorCategory.STATE,
          ErrorSeverity.LOW,
          'Start tracking your sleep to see insights',
          ErrorRecoveryAction.NONE,
          {},
          { component: 'SleepScreen' }
        );
        setError(emptyError);
        setShowErrorToast(true);
      }
    };

    loadSleepData();
  }, []);

  return (
    <>
      <SafeAreaView>
        <SleepMandala sleepData={sleepData} />
        <SleepHistory data={sleepData} />
      </SafeAreaView>

      {/* Error toast for non-critical issues */}
      <ErrorToast
        error={error!}
        visible={showErrorToast}
        onDismiss={() => setShowErrorToast(false)}
      />
    </>
  );
};

// Main component with error boundary
const SleepScreen: React.FC = () => (
  <ScreenErrorBoundary screenName="SleepScreen">
    <SleepScreenInternal />
  </ScreenErrorBoundary>
);

export default SleepScreen;
```

## Migration Checklist

### For Each Screen

- [ ] Wrap with `ScreenErrorBoundary`
- [ ] Add navigation tracking with `errorReporting.trackNavigation()`
- [ ] Replace try-catch with `withErrorHandling()` or `safeAsync()`
- [ ] Add user action tracking for important interactions
- [ ] Implement error UI components (`ErrorAlert`, `ErrorToast`, etc.)

### For Each Component

- [ ] Wrap with `ComponentErrorBoundary`
- [ ] Replace try-catch with `safeSync()` or `safeAsync()`
- [ ] Add breadcrumbs for debugging context
- [ ] Use `InlineError` for form validation
- [ ] Handle fallback states gracefully

### For Each Service

- [ ] Use `withErrorHandling()` for async operations
- [ ] Implement circuit breakers for external calls
- [ ] Add proper error categorization
- [ ] Include retry logic for transient failures
- [ ] Add performance tracking

### For Each API Call

- [ ] Track API calls with `errorReporting.trackApiCall()`
- [ ] Use circuit breakers for reliability
- [ ] Implement proper retry strategies
- [ ] Handle different HTTP status codes appropriately
- [ ] Add timeout handling

This comprehensive migration ensures consistent, user-friendly, and production-ready error handling throughout the application.
