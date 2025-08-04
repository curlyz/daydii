/**
 * Intelligent Screen Preloading System
 *
 * Uses user navigation patterns to predict and preload screens
 * before the user navigates to them for improved performance.
 */

import { logger } from '@/services/logger';

// User navigation pattern tracking for intelligent preloading
interface NavigationPattern {
  fromScreen: number;
  toScreen: number;
  frequency: number;
  lastUsed: number;
}

const navigationPatterns = new Map<string, NavigationPattern>();
const PATTERN_DECAY_TIME = 7 * 24 * 60 * 60 * 1000; // 7 days
const MIN_FREQUENCY_THRESHOLD = 2; // Minimum frequency to consider pattern

// Learn navigation patterns for intelligent preloading
export const learnNavigationPattern = (
  fromIndex: number,
  toIndex: number
): void => {
  // Skip learning if same screen (no actual navigation)
  if (fromIndex === toIndex) {
    return;
  }

  const patternKey = `${fromIndex}-${toIndex}`;
  const now = Date.now();

  const existing = navigationPatterns.get(patternKey);
  if (existing) {
    // Update frequency and timestamp
    existing.frequency += 1;
    existing.lastUsed = now;
  } else {
    // Create new pattern
    navigationPatterns.set(patternKey, {
      fromScreen: fromIndex,
      toScreen: toIndex,
      frequency: 1,
      lastUsed: now,
    });
  }

  // Clean up old patterns (async to avoid blocking)
  setTimeout(cleanupOldPatterns, 0);
};

// Clean up navigation patterns older than decay time
const cleanupOldPatterns = (): void => {
  const now = Date.now();
  const keysToDelete: string[] = [];

  for (const [key, pattern] of navigationPatterns.entries()) {
    if (now - pattern.lastUsed > PATTERN_DECAY_TIME) {
      keysToDelete.push(key);
    }
  }

  keysToDelete.forEach(key => navigationPatterns.delete(key));

  if (__DEV__ && keysToDelete.length > 0) {
    logger.debug(
      `🧹 Cleaned up ${keysToDelete.length} old navigation patterns`
    );
  }
};

// Get predicted next screens based on user patterns
export const getPredictedScreens = (
  currentIndex: number
): Array<{ index: number; confidence: number }> => {
  const predictions: Array<{
    index: number;
    score: number;
    frequency: number;
  }> = [];

  // Look for patterns from current screen
  for (const pattern of navigationPatterns.values()) {
    if (
      pattern.fromScreen === currentIndex &&
      pattern.frequency >= MIN_FREQUENCY_THRESHOLD
    ) {
      // Score based on frequency and recency
      const recencyFactor = Math.max(
        0,
        1 - (Date.now() - pattern.lastUsed) / PATTERN_DECAY_TIME
      );
      const score = pattern.frequency * recencyFactor;
      predictions.push({
        index: pattern.toScreen,
        score,
        frequency: pattern.frequency,
      });
    }
  }

  // Sort by score and return with confidence levels
  return predictions
    .sort((a, b) => b.score - a.score)
    .slice(0, 3) // Top 3 predictions
    .map(p => ({
      index: p.index,
      confidence: Math.min(
        0.95,
        p.score / Math.max(1, predictions[0]?.score || 1)
      ),
    }));
};

// Get navigation pattern statistics for debugging
export const getNavigationStats = (): {
  totalPatterns: number;
  activePatterns: number;
  topPatterns: Array<{
    from: number;
    to: number;
    frequency: number;
    lastUsed: Date;
  }>;
} => {
  const now = Date.now();
  const activePatterns = Array.from(navigationPatterns.values()).filter(
    p => now - p.lastUsed <= PATTERN_DECAY_TIME
  );

  const topPatterns = activePatterns
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 5)
    .map(p => ({
      from: p.fromScreen,
      to: p.toScreen,
      frequency: p.frequency,
      lastUsed: new Date(p.lastUsed),
    }));

  return {
    totalPatterns: navigationPatterns.size,
    activePatterns: activePatterns.length,
    topPatterns,
  };
};

// Reset all patterns (useful for testing or user preference)
export const resetNavigationPatterns = (): void => {
  navigationPatterns.clear();
  if (__DEV__) {
    logger.debug('🔄 Navigation patterns reset');
  }
};

// Export patterns for persistence (could be saved to AsyncStorage)
export const exportNavigationPatterns = (): string => {
  const patterns = Array.from(navigationPatterns.entries()).map(
    ([key, pattern]) => ({
      key,
      ...pattern,
    })
  );
  return JSON.stringify(patterns);
};

// Import patterns from persistence
export const importNavigationPatterns = (patternsJson: string): boolean => {
  try {
    const patterns = JSON.parse(patternsJson);
    if (!Array.isArray(patterns)) {
      return false;
    }

    navigationPatterns.clear();
    patterns.forEach(({ key, fromScreen, toScreen, frequency, lastUsed }) => {
      if (
        typeof key === 'string' &&
        typeof fromScreen === 'number' &&
        typeof toScreen === 'number' &&
        typeof frequency === 'number' &&
        typeof lastUsed === 'number'
      ) {
        navigationPatterns.set(key, {
          fromScreen,
          toScreen,
          frequency,
          lastUsed,
        });
      }
    });

    if (__DEV__) {
      logger.debug(`📥 Imported ${patterns.length} navigation patterns`);
    }
    return true;
  } catch (error) {
    if (__DEV__) {
      console.warn('Failed to import navigation patterns:', error);
    }
    return false;
  }
};
