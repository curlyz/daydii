import { useContext, useMemo, useCallback, useRef } from 'react';
import { useBackground } from '@/contexts/Background.context';
import { useUIColors } from '@/hooks/useUIColors.hook';

/**
 * Optimized context hook to prevent unnecessary re-renders from context changes
 * This hook memoizes context values and provides stable references
 */
export const useOptimizedBackground = () => {
  const context = useBackground();
  const previousContextRef = useRef(context);

  // Memoize context values to prevent unnecessary re-renders
  const optimizedContext = useMemo(() => {
    // Only update if values actually changed
    const hasChanged =
      context.currentBackground !==
        previousContextRef.current.currentBackground ||
      context.isTransitioning !== previousContextRef.current.isTransitioning ||
      JSON.stringify(context.currentGradient.colors) !==
        JSON.stringify(previousContextRef.current.currentGradient.colors);

    if (hasChanged) {
      previousContextRef.current = context;
      return context;
    }

    return previousContextRef.current;
  }, [context]);

  // Stable callback references
  const setBackground = useCallback(
    (...args: Parameters<typeof optimizedContext.setBackground>) =>
      optimizedContext.setBackground(...args),

    [optimizedContext]
  );
  const setCustomGradient = useCallback(
    (...args: Parameters<typeof optimizedContext.setCustomGradient>) =>
      optimizedContext.setCustomGradient(...args),

    [optimizedContext]
  );
  const generateRandomGradient = useCallback(
    (...args: Parameters<typeof optimizedContext.generateRandomGradient>) =>
      optimizedContext.generateRandomGradient(...args),

    [optimizedContext]
  );

  const stableCallbacks = useMemo(
    () => ({
      setBackground,
      setCustomGradient,
      generateRandomGradient,
    }),
    [setBackground, setCustomGradient, generateRandomGradient]
  );

  return {
    ...optimizedContext,
    ...stableCallbacks,
  };
};

/**
 * Optimized UI colors hook with memoization
 */
export const useOptimizedUIColors = () => {
  const colors = useUIColors();
  const previousColorsRef = useRef(colors);

  // Memoize colors object to prevent unnecessary re-renders
  const optimizedColors = useMemo(() => {
    // Deep comparison of color objects
    const hasChanged =
      JSON.stringify(colors) !== JSON.stringify(previousColorsRef.current);

    if (hasChanged) {
      previousColorsRef.current = colors;
      return colors;
    }

    return previousColorsRef.current;
  }, [colors]);

  return optimizedColors;
};

/**
 * Generic context optimization utility
 * Use this to wrap any context to prevent unnecessary re-renders
 */
export function createOptimizedContextHook<T>(
  useContextHook: () => T,
  compareFn?: (prev: T, next: T) => boolean
) {
  return function useOptimizedContext() {
    const context = useContextHook();
    const previousContextRef = useRef(context);

    const optimizedContext = useMemo(() => {
      const hasChanged = compareFn
        ? !compareFn(previousContextRef.current, context)
        : JSON.stringify(previousContextRef.current) !==
          JSON.stringify(context);

      if (hasChanged) {
        previousContextRef.current = context;
        return context;
      }

      return previousContextRef.current;
    }, [context]);

    return optimizedContext;
  };
}

/**
 * Selector hook to subscribe to specific parts of a context
 * This prevents re-renders when other parts of the context change
 */
export function useContextSelector<T, R>(
  useContextHook: () => T,
  selector: (context: T) => R,
  equalityFn?: (prev: R, next: R) => boolean
) {
  const context = useContextHook();
  const selectedValue = selector(context);
  const previousSelectedRef = useRef(selectedValue);

  const optimizedSelectedValue = useMemo(() => {
    const isEqual = equalityFn
      ? equalityFn(previousSelectedRef.current, selectedValue)
      : Object.is(previousSelectedRef.current, selectedValue);

    if (!isEqual) {
      previousSelectedRef.current = selectedValue;
      return selectedValue;
    }

    return previousSelectedRef.current;
  }, [selectedValue, equalityFn]);

  return optimizedSelectedValue;
}

/**
 * Batched state updates to prevent multiple re-renders
 */
export const useBatchedUpdates = () => {
  const batchedCallbacksRef = useRef<Array<() => void>>([]);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const batchUpdate = useCallback((callback: () => void) => {
    batchedCallbacksRef.current.push(callback);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      const callbacks = batchedCallbacksRef.current;
      batchedCallbacksRef.current = [];

      // Execute all batched callbacks
      callbacks.forEach(cb => cb());
    }, 0);
  }, []);

  return { batchUpdate };
};

/**
 * Stable reference hook to prevent unnecessary re-renders from function props
 */
export const useStableCallback = <T extends (...args: unknown[]) => unknown>(
  callback: T,
  deps: React.DependencyList
): T => {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback(callback, deps);
};

/**
 * Memoized props to prevent child re-renders
 */
export const useMemoizedProps = <T extends Record<string, unknown>>(
  props: T,
  keys?: (keyof T)[]
): T => {
  return useMemo(
    () => {
      if (keys) {
        // Only memoize specific keys
        const memoizedProps = {} as T;
        keys.forEach(key => {
          memoizedProps[key] = props[key];
        });
        return memoizedProps;
      }
      return props;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    keys ? keys.map(key => props[key]) : [keys, props]
  );
};
