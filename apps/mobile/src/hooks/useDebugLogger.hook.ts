/**
 * useDebugLogger Hook
 * 
 * Convenient React hook for component-level debug logging
 * Automatically includes component name and lifecycle tracking
 */

import { useEffect, useRef, useCallback } from 'react';
import { debugLogger, EventCategory, LogLevel } from '../services/debug/DebugLogger.service';

interface UseDebugLoggerOptions {
  componentName: string;
  enableLifecycleLogging?: boolean;
  logPropsChanges?: boolean;
  logStateChanges?: boolean;
}

export const useDebugLogger = (options: UseDebugLoggerOptions) => {
  const { componentName, enableLifecycleLogging = true, logPropsChanges = false } = options;
  const mountTimeRef = useRef<number>(Date.now());
  const propsRef = useRef<any>(null);

  // Component lifecycle logging
  useEffect(() => {
    if (enableLifecycleLogging) {
      debugLogger.logComponentLifecycle(componentName, 'mount', {
        mountTime: mountTimeRef.current,
      });

      return () => {
        const unmountTime = Date.now();
        const lifespan = unmountTime - mountTimeRef.current;
        debugLogger.logComponentLifecycle(componentName, 'unmount', {
          unmountTime,
          lifespan,
        });
      };
    }
  }, [componentName, enableLifecycleLogging]);

  // Convenient logging methods with component context
  const log = useCallback((
    level: LogLevel,
    category: EventCategory,
    event: string,
    message: string,
    metadata?: Record<string, any>
  ) => {
    debugLogger.log(level, category, event, message, metadata, componentName);
  }, [componentName]);

  const debug = useCallback((category: EventCategory, event: string, message: string, metadata?: Record<string, any>) => {
    debugLogger.debug(category, event, message, metadata, componentName);
  }, [componentName]);

  const info = useCallback((category: EventCategory, event: string, message: string, metadata?: Record<string, any>) => {
    debugLogger.info(category, event, message, metadata, componentName);
  }, [componentName]);

  const warn = useCallback((category: EventCategory, event: string, message: string, metadata?: Record<string, any>) => {
    debugLogger.warn(category, event, message, metadata, componentName);
  }, [componentName]);

  const error = useCallback((category: EventCategory, event: string, message: string, metadata?: Record<string, any>) => {
    debugLogger.error(category, event, message, metadata, componentName);
  }, [componentName]);

  const critical = useCallback((category: EventCategory, event: string, message: string, metadata?: Record<string, any>) => {
    debugLogger.critical(category, event, message, metadata, componentName);
  }, [componentName]);

  // Specialized logging methods
  const logUserInteraction = useCallback((event: string, action: string, metadata?: Record<string, any>) => {
    debugLogger.logUserInteraction(event, componentName, action, metadata);
  }, [componentName]);

  const logStateChange = useCallback((stateName: string, oldValue: any, newValue: any, metadata?: Record<string, any>) => {
    debug('component_lifecycle', 'state_change', `${componentName} state changed: ${stateName}`, {
      stateName,
      oldValue,
      newValue,
      ...metadata,
    });
  }, [componentName, debug]);

  const logPropsChange = useCallback((props: any) => {
    if (logPropsChanges && propsRef.current) {
      const changedProps = Object.keys(props).filter(
        key => props[key] !== propsRef.current[key]
      );
      
      if (changedProps.length > 0) {
        debug('component_lifecycle', 'props_change', `${componentName} props changed`, {
          changedProps,
          oldProps: propsRef.current,
          newProps: props,
        });
      }
    }
    propsRef.current = props;
  }, [componentName, logPropsChanges, debug]);

  const logRender = useCallback((renderReason?: string, metadata?: Record<string, any>) => {
    debug('component_lifecycle', 'render', `${componentName} rendered`, {
      renderReason,
      renderTime: Date.now(),
      ...metadata,
    });
  }, [componentName, debug]);

  const logEffect = useCallback((effectName: string, action: 'run' | 'cleanup', metadata?: Record<string, any>) => {
    debug('component_lifecycle', 'effect', `${componentName} useEffect ${effectName} ${action}`, {
      effectName,
      action,
      ...metadata,
    });
  }, [componentName, debug]);

  const logPerformance = useCallback((operation: string, startTime: number, metadata?: Record<string, any>) => {
    const duration = Date.now() - startTime;
    debugLogger.logPerformance(`${componentName}.${operation}`, duration, {
      component: componentName,
      ...metadata,
    });
  }, [componentName]);

  return {
    // Basic logging
    log,
    debug,
    info,
    warn,
    error,
    critical,
    
    // Specialized logging
    logUserInteraction,
    logStateChange,
    logPropsChange,
    logRender,
    logEffect,
    logPerformance,
    
    // Component info
    componentName,
    mountTime: mountTimeRef.current,
  };
};