/**
 * Performance utilities for React Native environment
 * Provides safe wrappers for animation and development checks
 */

import { logger } from '@/services/logger';

/**
 * Safe wrapper for requestAnimationFrame that handles React Native environment
 * @param callback - The animation callback function
 * @returns Animation frame handle
 */
export const safeRequestAnimationFrame = (
  callback: (timestamp: number) => void
): number => {
  if (typeof requestAnimationFrame !== 'undefined') {
    return requestAnimationFrame(callback);
  }

  // Fallback for environments without requestAnimationFrame
  return setTimeout(() => callback(Date.now()), 16) as unknown as number;
};

/**
 * Safe wrapper for cancelAnimationFrame that handles React Native environment
 * @param handle - The animation frame handle to cancel
 */
export const safeCancelAnimationFrame = (handle: number): void => {
  if (typeof cancelAnimationFrame !== 'undefined') {
    cancelAnimationFrame(handle);
    return;
  }

  // Fallback for environments without cancelAnimationFrame
  clearTimeout(handle);
};

/**
 * Checks if the app is running in development mode
 * @returns true if in development, false in production
 */
export const isDevelopment = (): boolean => {
  // Use global __DEV__ which is defined by React Native/Metro
  return typeof __DEV__ !== 'undefined' && __DEV__ === true;
};

/**
 * Performance monitoring utilities
 */
export const performanceUtils = {
  /**
   * Measures execution time of a function
   * @param name - Name for the measurement
   * @param fn - Function to measure
   */
  measure: <T>(name: string, fn: () => T): T => {
    if (!isDevelopment()) {
      return fn();
    }

    const start = Date.now();
    const result = fn();
    const end = Date.now();

    logger.debug(`⏱️ ${name}: ${end - start}ms`);
    return result;
  },

  /**
   * Creates a debounced version of a function for performance
   * @param fn - Function to debounce
   * @param delay - Delay in milliseconds
   */
  debounce: <T extends (...args: never[]) => unknown>(
    fn: T,
    delay: number
  ): ((...args: Parameters<T>) => void) => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    return (...args: Parameters<T>) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => fn(...args), delay);
    };
  },

  /**
   * Creates a throttled version of a function for performance
   * @param fn - Function to throttle
   * @param limit - Time limit in milliseconds
   */
  throttle: <T extends (...args: never[]) => unknown>(
    fn: T,
    limit: number
  ): ((...args: Parameters<T>) => void) => {
    let inThrottle = false;

    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        fn(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  },
};
