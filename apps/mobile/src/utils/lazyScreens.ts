import React, { ComponentType } from 'react';
import { logger } from '@/services/logger';

// Screen component props interface - flexible to accommodate different screen prop types
interface ScreenProps {
  navigation?: unknown;
  route?: unknown;
  [key: string]: unknown;
}

// Performance-optimized lazy loading with preloading capabilities
export interface LazyScreenConfig<T = ScreenProps> {
  screenName: string;
  importPromise: () => Promise<{ default: ComponentType<T> }>;
  preloadOnMount?: boolean;
}

// Cache for preloaded components
const preloadedScreens = new Map<
  string,
  Promise<{ default: ComponentType<ScreenProps> }>
>();

// User navigation pattern tracking for intelligent preloading
interface NavigationPattern {
  fromScreen: number;
  toScreen: number;
  frequency: number;
  lastUsed: number;
}

const navigationPatterns = new Map<string, NavigationPattern>();
const PATTERN_DECAY_TIME = 7 * 24 * 60 * 60 * 1000; // 7 days

// Preload a screen component without rendering it
export const preloadScreen = <T = ScreenProps>(
  config: LazyScreenConfig<T>
): void => {
  if (!preloadedScreens.has(config.screenName)) {
    const importPromise = config.importPromise();
    preloadedScreens.set(config.screenName, importPromise);

    // Catch errors silently for preloading
    importPromise.catch(error => {
      console.warn(`Failed to preload screen ${config.screenName}:`, error);
      preloadedScreens.delete(config.screenName);
    });
  }
};

// Create a lazy component with preloading support
export const createLazyScreen = <T = ScreenProps>(
  config: LazyScreenConfig<T>
) => {
  return React.lazy(() => {
    // Check if screen is already preloaded
    const preloadedPromise = preloadedScreens.get(config.screenName);

    if (preloadedPromise) {
      return preloadedPromise;
    }

    // Load normally if not preloaded
    return config.importPromise();
  });
};

// Screen configuration for all main screens
export const LAZY_SCREEN_CONFIGS: Record<string, LazyScreenConfig> = {
  Sleep: {
    screenName: 'Sleep',
    importPromise: () => import('../screens/Sleep.screen'),
    preloadOnMount: true,
  },
  Focus: {
    screenName: 'Focus',
    importPromise: () => import('../screens/Focus.screen'),
    preloadOnMount: false,
  },
  Habit: {
    screenName: 'Habit',
    importPromise: () => import('../screens/Habit.screen'),
    preloadOnMount: true, // Default screen, keep preloaded
  },
  Sport: {
    screenName: 'Sport',
    importPromise: () => import('../screens/Sport.screen'),
    preloadOnMount: false,
  },
};

// Create all lazy screens
export const LazySleepScreen = createLazyScreen(LAZY_SCREEN_CONFIGS.Sleep);
export const LazyFocusScreen = createLazyScreen(LAZY_SCREEN_CONFIGS.Focus);
export const LazyHabitScreen = createLazyScreen(LAZY_SCREEN_CONFIGS.Habit);
export const LazySportScreen = createLazyScreen(LAZY_SCREEN_CONFIGS.Sport);

// Preload screens based on adjacency and intelligent predictions
export const preloadAdjacentScreens = async (
  currentIndex: number
): Promise<void> => {
  const screenNames = ['Sleep', 'Focus', 'Habit', 'Sport'];

  // Get adjacent screens (always preload these)
  const adjacentIndices = [currentIndex - 1, currentIndex + 1].filter(
    index => index >= 0 && index < screenNames.length
  );

  // Import predictions dynamically to avoid circular dependencies
  let predictedScreens: number[] = [];
  try {
    const { getPredictedScreens } = await import('./intelligentPreloading');
    const predictions = getPredictedScreens(currentIndex);
    predictedScreens = predictions
      .filter(p => p.confidence > 0.3) // Only preload high-confidence predictions
      .map(p => p.index);
  } catch (error) {
    // Fallback to adjacent only if intelligent preloading fails
    if (__DEV__) {
      console.warn(
        'Intelligent preloading failed, using adjacent only:',
        error
      );
    }
  }

  // Combine and deduplicate screens to preload
  const screensToPreload = new Set([...adjacentIndices, ...predictedScreens]);

  screensToPreload.forEach(index => {
    if (index >= 0 && index < screenNames.length) {
      const screenName = screenNames[index];
      const config = LAZY_SCREEN_CONFIGS[screenName];
      if (config) {
        preloadScreen(config);
      }
    }
  });

  // Debug logging in development
  if (__DEV__ && predictedScreens.length > 0) {
    logger.debug(`⚡ Preloading screens for index ${currentIndex}`, {
      adjacent: adjacentIndices,
      predicted: predictedScreens,
    });
  }
};

// Preload screens on app startup for better UX
export const preloadInitialScreens = (): void => {
  // Always preload the default screen (Habit) and Sleep screen
  const screenNames = ['Sleep', 'Habit'];

  screenNames.forEach(screenName => {
    const config = LAZY_SCREEN_CONFIGS[screenName];
    if (config && config.preloadOnMount) {
      preloadScreen(config);
    }
  });
};
