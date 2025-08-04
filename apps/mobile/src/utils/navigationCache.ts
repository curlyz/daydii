/**
 * Navigation State Caching System
 *
 * Caches navigation state and scroll positions to improve
 * performance when switching between screens.
 */

import { ScrollView } from 'react-native';
import { logger } from '@/services/logger';

// Types for cached navigation state
interface ScrollPosition {
  x: number;
  y: number;
}

interface NavigationCacheEntry {
  screenIndex: number;
  scrollPosition: ScrollPosition;
  lastAccessed: number;
  isStale: boolean;
}

// Cache configuration
const CACHE_EXPIRY_TIME = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_SIZE = 8; // Maximum number of cached entries

// Navigation cache storage
const navigationCache = new Map<number, NavigationCacheEntry>();
const scrollRefs = new Map<number, React.RefObject<ScrollView>>();

/**
 * Register a scroll view ref for a screen
 */
export const registerScrollRef = (
  screenIndex: number,
  ref: React.RefObject<ScrollView>
): void => {
  scrollRefs.set(screenIndex, ref);
};

/**
 * Unregister a scroll view ref
 */
export const unregisterScrollRef = (screenIndex: number): void => {
  scrollRefs.delete(screenIndex);
};

/**
 * Cache scroll position for a screen
 */
export const cacheScrollPosition = (
  screenIndex: number,
  position: ScrollPosition
): void => {
  const now = Date.now();

  // Clean up old entries before adding new one
  cleanupExpiredEntries();

  // Enforce cache size limit
  if (
    navigationCache.size >= MAX_CACHE_SIZE &&
    !navigationCache.has(screenIndex)
  ) {
    // Remove oldest entry
    const oldestEntry = Array.from(navigationCache.entries()).sort(
      ([, a], [, b]) => a.lastAccessed - b.lastAccessed
    )[0];

    if (oldestEntry) {
      navigationCache.delete(oldestEntry[0]);
    }
  }

  navigationCache.set(screenIndex, {
    screenIndex,
    scrollPosition: position,
    lastAccessed: now,
    isStale: false,
  });

  if (__DEV__) {
    logger.debug(`💾 Cached scroll position for screen ${screenIndex}`, {
      position,
    });
  }
};

/**
 * Get cached scroll position for a screen
 */
export const getCachedScrollPosition = (
  screenIndex: number
): ScrollPosition | null => {
  const entry = navigationCache.get(screenIndex);

  if (!entry) {
    return null;
  }

  // Check if entry is expired
  const now = Date.now();
  if (now - entry.lastAccessed > CACHE_EXPIRY_TIME) {
    navigationCache.delete(screenIndex);
    return null;
  }

  // Update last accessed time
  entry.lastAccessed = now;
  entry.isStale = false;

  return entry.scrollPosition;
};

/**
 * Restore scroll position for a screen if cached
 */
export const restoreScrollPosition = (
  screenIndex: number,
  animated = true
): boolean => {
  const scrollRef = scrollRefs.get(screenIndex);
  const cachedPosition = getCachedScrollPosition(screenIndex);

  if (!scrollRef?.current || !cachedPosition) {
    return false;
  }

  try {
    // Use setTimeout to ensure the scroll view is fully rendered
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        x: cachedPosition.x,
        y: cachedPosition.y,
        animated,
      });
    }, 100);

    if (__DEV__) {
      logger.debug(`📜 Restored scroll position for screen ${screenIndex}`, {
        cachedPosition,
      });
    }

    return true;
  } catch (error) {
    if (__DEV__) {
      console.warn(
        `Failed to restore scroll position for screen ${screenIndex}:`,
        error
      );
    }
    return false;
  }
};

/**
 * Save current scroll position for a screen
 */
export const saveCurrentScrollPosition = (screenIndex: number): void => {
  const scrollRef = scrollRefs.get(screenIndex);

  if (!scrollRef?.current) {
    return;
  }

  // Note: React Native doesn't have a direct way to get scroll position
  // This would need to be tracked manually in the component using onScroll
  // For now, we'll implement a way to manually set positions
};

/**
 * Mark cache entries as stale (useful when data changes)
 */
export const markCacheStale = (screenIndex?: number): void => {
  if (screenIndex !== undefined) {
    const entry = navigationCache.get(screenIndex);
    if (entry) {
      entry.isStale = true;
    }
  } else {
    // Mark all entries as stale
    for (const entry of navigationCache.values()) {
      entry.isStale = true;
    }
  }
};

/**
 * Clear navigation cache
 */
export const clearNavigationCache = (screenIndex?: number): void => {
  if (screenIndex !== undefined) {
    navigationCache.delete(screenIndex);
  } else {
    navigationCache.clear();
  }

  if (__DEV__) {
    logger.debug('🗑️ Navigation cache cleared', {
      scope: screenIndex ? `for screen ${screenIndex}` : 'completely',
    });
  }
};

/**
 * Clean up expired cache entries
 */
const cleanupExpiredEntries = (): void => {
  const now = Date.now();
  const expiredKeys: number[] = [];

  for (const [key, entry] of navigationCache.entries()) {
    if (now - entry.lastAccessed > CACHE_EXPIRY_TIME) {
      expiredKeys.push(key);
    }
  }

  expiredKeys.forEach(key => navigationCache.delete(key));

  if (__DEV__ && expiredKeys.length > 0) {
    logger.debug(`🧹 Cleaned up ${expiredKeys.length} expired cache entries`);
  }
};

/**
 * Get cache statistics for debugging
 */
export const getCacheStats = (): {
  totalEntries: number;
  staleEntries: number;
  oldestEntry: number | null;
  newestEntry: number | null;
  memoryUsage: string;
} => {
  const entries = Array.from(navigationCache.values());
  const staleEntries = entries.filter(e => e.isStale).length;

  const sortedByAge = entries.sort((a, b) => a.lastAccessed - b.lastAccessed);
  const oldestEntry = sortedByAge[0]?.screenIndex || null;
  const newestEntry = sortedByAge[sortedByAge.length - 1]?.screenIndex || null;

  // Rough memory usage estimate
  const avgEntrySize = 64; // bytes per entry (rough estimate)
  const memoryUsage = `~${((navigationCache.size * avgEntrySize) / 1024).toFixed(1)}KB`;

  return {
    totalEntries: navigationCache.size,
    staleEntries,
    oldestEntry,
    newestEntry,
    memoryUsage,
  };
};

/**
 * Preemptively clean up cache (call this periodically)
 */
export const performCacheMaintenance = (): void => {
  cleanupExpiredEntries();

  // Additional maintenance tasks can be added here
  if (__DEV__) {
    const stats = getCacheStats();
    logger.debug('🔧 Cache maintenance completed', { stats });
  }
};
