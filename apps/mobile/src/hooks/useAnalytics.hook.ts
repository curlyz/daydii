import { useCallback, useEffect } from 'react';
import { analytics } from '@/services/analytics';

/**
 * Simple analytics hook - no bullshit wrapper functions
 * One hook to rule them all
 */
export function useAnalytics() {
  const track = useCallback(
    (
      event: string,
      properties?: Record<string, string | number | boolean | undefined | null>
    ) => {
      analytics.track(event, properties);
    },
    []
  );

  const screen = useCallback(
    (
      screenName: string,
      properties?: Record<string, string | number | boolean | undefined | null>
    ) => {
      analytics.screen(screenName, properties);
    },
    []
  );

  const identify = useCallback(
    (
      userId: string,
      properties?: Record<string, string | number | boolean | undefined | null>
    ) => {
      analytics.identify(userId, properties);
    },
    []
  );

  const error = useCallback(
    (
      error: Error,
      context?: Record<string, string | number | boolean | undefined | null>
    ) => {
      analytics.error(error, context);
    },
    []
  );

  const isFeatureEnabled = useCallback((flag: string) => {
    return analytics.isFeatureEnabled(flag);
  }, []);

  const getFeatureFlag = useCallback((flag: string) => {
    return analytics.getFeatureFlag(flag);
  }, []);

  const setUserProperties = useCallback(
    (
      properties: Record<string, string | number | boolean | undefined | null>
    ) => {
      analytics.setUserProperties(properties);
    },
    []
  );

  const reset = useCallback(() => {
    analytics.reset();
  }, []);

  return {
    track,
    screen,
    identify,
    error,
    isFeatureEnabled,
    getFeatureFlag,
    setUserProperties,
    reset,
  };
}

/**
 * Auto-track screen views when component mounts
 */
export function useScreenTracking(
  screenName: string,
  properties?: Record<string, string | number | boolean | undefined | null>
) {
  const { screen } = useAnalytics();

  useEffect(() => {
    screen(screenName, properties);
  }, [screen, screenName, properties]);
}

// That's it. No more hook proliferation.
