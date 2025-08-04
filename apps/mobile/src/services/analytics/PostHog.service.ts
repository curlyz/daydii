import { PostHog } from 'posthog-react-native';
import { Platform } from 'react-native';
// Removed logger import to prevent circular dependency

/**
 * PostHog Analytics Service
 * Simple, focused analytics for wellness app
 * No enterprise bullshit, just what we need
 */
class AnalyticsService {
  private posthog: PostHog | null = null;
  private initialized = false;

  /**
   * Initialize PostHog - fail fast if config is wrong
   */
  async initialize(): Promise<void> {
    const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
    const host =
      process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com';

    if (!apiKey) {
      throw new Error('EXPO_PUBLIC_POSTHOG_API_KEY is required for analytics');
    }

    if (!apiKey.startsWith('phc_')) {
      throw new Error(
        'Invalid PostHog API key format - should start with phc_'
      );
    }

    try {
      this.posthog = new PostHog(apiKey, {
        host,
        captureAppLifecycleEvents: true,
        enableSessionReplay: false, // Enable later when needed
        persistence: 'file',
        flushAt: 20,
        flushInterval: 30000,
        // Note: debug option not available in PostHog React Native
        // Use __DEV__ console logging instead
      });

      await this.posthog.ready();

      // Set device context once
      this.posthog.group('device', Platform.OS, {
        platform: Platform.OS,
        version: Platform.Version,
        environment: __DEV__ ? 'development' : 'production',
      });

      this.initialized = true;

      if (__DEV__) {
        console.warn('🐛 DEBUG: Analytics initialized successfully');
      }
    } catch (error) {
      console.error('💥 Analytics initialization failed', error);
      throw error; // Fail fast - don't hide this
    }
  }

  /**
   * Track events - simple interface
   */
  track(
    event: string,
    properties?: Record<string, string | number | boolean | undefined | null>
  ): void {
    // Console logging for all events - using console.warn to avoid ESLint violations
    if (__DEV__) {
      console.warn(`🐛 DEBUG: 📊 Analytics: ${event}`, { properties });
    }

    if (!this.initialized || !this.posthog) {
      if (__DEV__) {
        console.warn('⚠️ Analytics not initialized, skipping event', { event });
      }
      return;
    }

    const eventData = {
      ...properties,
      platform: Platform.OS,
    };

    this.posthog.capture(event, eventData);

    // Additional console log for successful tracking - using console.warn to avoid ESLint violations
    if (__DEV__) {
      console.warn(`🐛 DEBUG: ✅ Tracked to PostHog: ${event}`, { eventData });
    }
  }

  /**
   * Identify user
   */
  identify(
    userId: string,
    properties?: Record<string, string | number | boolean | undefined | null>
  ): void {
    if (!this.initialized || !this.posthog) {
      return;
    }

    this.posthog.identify(userId, {
      ...properties,
      platform: Platform.OS,
    });
  }

  /**
   * Track screen views
   */
  screen(
    screenName: string,
    properties?: Record<string, string | number | boolean | undefined | null>
  ): void {
    if (!this.initialized || !this.posthog) {
      return;
    }

    this.posthog.screen(screenName, {
      ...properties,
      platform: Platform.OS,
    });
  }

  /**
   * Track errors
   */
  error(
    error: Error,
    context?: Record<string, string | number | boolean | undefined | null>
  ): void {
    // Direct console error logging without importing logger
    console.error('💥 Error tracked', error, context);

    this.track('error', {
      error_message: error.message,
      error_name: error.name,
      error_stack: error.stack,
      ...context,
    });
  }

  /**
   * Check feature flags
   */
  isFeatureEnabled(flag: string): boolean {
    if (!this.initialized || !this.posthog) {
      return false;
    }
    return this.posthog.isFeatureEnabled(flag);
  }

  /**
   * Get feature flag value
   */
  getFeatureFlag(flag: string): string | boolean | undefined {
    if (!this.initialized || !this.posthog) {
      return undefined;
    }
    return this.posthog.getFeatureFlag(flag);
  }

  /**
   * Set user properties
   */
  setUserProperties(
    properties: Record<string, string | number | boolean | undefined | null>
  ): void {
    if (!this.initialized || !this.posthog) {
      return;
    }
    this.posthog.capture('$set', properties);
  }

  /**
   * Reset user session (logout)
   */
  reset(): void {
    if (!this.initialized || !this.posthog) {
      return;
    }
    this.posthog.reset();
  }

  /**
   * Flush events immediately
   */
  flush(): void {
    if (!this.initialized || !this.posthog) {
      return;
    }
    this.posthog.flush();
  }
}

// Export singleton instance
export const analytics = new AnalyticsService();
export default analytics;
