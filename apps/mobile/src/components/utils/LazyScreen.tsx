/**
 * Lazy Screen Wrapper
 *
 * Provides lazy loading capabilities for screen components to reduce initial bundle size
 * and improve app startup performance.
 */

import React, { Suspense, lazy, ComponentType } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useUIColors } from '@/hooks/useUIColors.hook';
import { logger } from '@/services/logger';

interface LazyScreenProps {
  loading?: boolean;
  error?: Error | null;
  fallback?: React.ComponentType;
}

/**
 * Loading fallback component for lazy-loaded screens
 */
const DefaultLoadingFallback: React.FC = () => {
  const uiColors = useUIColors();

  return (
    <View
      style={[
        styles.loadingContainer,
        { backgroundColor: uiColors.background },
      ]}
    >
      <ActivityIndicator size="large" color={uiColors.primary} />
    </View>
  );
};

/**
 * Error fallback component for lazy-loaded screens
 */
const DefaultErrorFallback: React.FC<{ error?: Error }> = ({ error }) => {
  const uiColors = useUIColors();

  return (
    <View
      style={[styles.errorContainer, { backgroundColor: uiColors.background }]}
    >
      <View style={styles.errorContent}>
        <View style={[styles.errorIcon, { backgroundColor: uiColors.error }]} />
        <View style={styles.errorText}>
          <Text style={[styles.errorTitle, { color: uiColors.text.primary }]}>
            Something went wrong
          </Text>
          <Text
            style={[styles.errorMessage, { color: uiColors.text.secondary }]}
          >
            {error?.message || 'Failed to load screen'}
          </Text>
        </View>
      </View>
    </View>
  );
};

/**
 * Higher-order component for creating lazy-loaded screens
 */
export function withLazyLoading<P extends object>(
  importFn: () => Promise<{ default: ComponentType<P> }>,
  fallbackComponent?: ComponentType<LazyScreenProps>
) {
  const LazyComponent = lazy(importFn);
  const FallbackComponent = fallbackComponent || DefaultLoadingFallback;

  const LazyScreenComponent = React.forwardRef<React.ComponentType<P>, P>(
    (props, ref) => (
      <Suspense fallback={<FallbackComponent />}>
        <LazyComponent {...props} ref={ref} />
      </Suspense>
    )
  );

  LazyScreenComponent.displayName = 'LazyScreen';

  return LazyScreenComponent;
}

/**
 * Lazy screen wrapper with enhanced error boundaries
 */
export class LazyScreenWrapper extends React.Component<
  {
    children: React.ReactNode;
    fallback?: ComponentType<LazyScreenProps>;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  },
  {
    hasError: boolean;
    error?: Error;
  }
> {
  constructor(props: {
    children: React.ReactNode;
    fallback?: ComponentType<LazyScreenProps>;
    onError?: (error: Error, errorInfo: React.ErrorInfo) => void;
  }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    logger.error('LazyScreenWrapper caught an error', error, { errorInfo });
    this.props.onError?.(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      const FallbackComponent = this.props.fallback || DefaultErrorFallback;
      return <FallbackComponent error={this.state.error} />;
    }

    return this.props.children;
  }
}

/**
 * Hook for tracking lazy loading performance
 */
export function useLazyScreenMetrics(screenName: string) {
  const startTime = React.useRef<number>(performance.now());
  const [loadTime, setLoadTime] = React.useState<number | null>(null);

  React.useEffect(() => {
    startTime.current = performance.now();
  }, []);

  const recordLoadComplete = React.useCallback(() => {
    if (startTime.current) {
      const duration = performance.now() - startTime.current;
      setLoadTime(duration);

      if (__DEV__) {
        logger.debug(
          `Screen "${screenName}" loaded in ${duration.toFixed(2)}ms`
        );
      }
    }
  }, [screenName]);

  return {
    loadTime,
    recordLoadComplete,
  };
}

/**
 * Utility for creating lazy screen imports with preloading
 */
export const LazyScreenFactory = {
  /**
   * Create a lazy screen with optional preloading
   */
  create<P extends object>(
    importFn: () => Promise<{ default: ComponentType<P> }>,
    options: {
      preload?: boolean;
      fallback?: ComponentType<LazyScreenProps>;
      displayName?: string;
    } = {}
  ) {
    const LazyScreen = withLazyLoading(importFn, options.fallback);

    if (options.displayName) {
      LazyScreen.displayName = `Lazy(${options.displayName})`;
    }

    // Preload the component if requested
    if (options.preload) {
      // Start preloading after a short delay to not block initial render
      setTimeout(() => {
        importFn().catch(error => {
          logger.warn('Failed to preload screen', { error });
        });
      }, 100);
    }

    return LazyScreen;
  },

  /**
   * Preload multiple screens for better navigation performance
   */
  preloadScreens(
    screens: Array<
      () => Promise<{ default: ComponentType<Record<string, unknown>> }>
    >
  ): Promise<void[]> {
    return Promise.allSettled(
      screens.map(importFn =>
        importFn().catch(error => {
          logger.warn('Screen preload failed', { error });
          throw error;
        })
      )
    ).then(results => {
      const failures = results.filter(result => result.status === 'rejected');
      if (failures.length > 0) {
        logger.warn(`${failures.length} screens failed to preload`, {
          failures,
        });
      }
      return results.map(() => undefined);
    });
  },
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorContent: {
    alignItems: 'center',
    maxWidth: 300,
  },
  errorIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginBottom: 16,
  },
  errorText: {
    alignItems: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default LazyScreenWrapper;
