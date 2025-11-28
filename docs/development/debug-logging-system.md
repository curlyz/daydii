# Debug Logging System Documentation

## Overview

The Daydii debug logging system is a comprehensive, centralized logging solution that captures all events, triggers, actions, and system state changes for debugging purposes. It integrates with PostHog for local-only analytics and provides structured console output.

**Key Benefits:**

- ✅ **Immediate problem detection** (would have caught background crashes instantly)
- ✅ **Full debugging context** with component names, timing, stack traces
- ✅ **PostHog integration** for visual dashboards and analytics
- ✅ **Performance monitoring** with automatic slow operation detection
- ✅ **Session management** with historical analysis capabilities

## Architecture

### Core Components

1. **DebugLogger.service.ts** - Main logging service
2. **useDebugLogger.hook.ts** - React hook for component integration
3. **BackgroundDebugWrapper.service.ts** - Specialized background operation logging
4. **PostHog integration** - Local development analytics

### Event Categories

```typescript
type EventCategory =
  | "navigation" // Screen changes, routing
  | "background" // Background state changes
  | "user_interaction" // Button presses, form submissions
  | "shake_detection" // Device shake events
  | "context_update" // React context state changes
  | "component_lifecycle" // Mount, unmount, render
  | "api_call" // Network requests
  | "database" // Local database operations
  | "audio" // Audio playback, music
  | "animation" // UI animations, transitions
  | "error" // Error conditions
  | "performance" // Timing, performance metrics
  | "system"; // App lifecycle, crashes
```

### Log Levels

```typescript
type LogLevel = "debug" | "info" | "warn" | "error" | "critical";
```

## Quick Start

### 1. Component Integration

```typescript
import { useDebugLogger } from '@/hooks/useDebugLogger.hook';

const MyComponent: React.FC = () => {
  // Initialize logger with component name
  const logger = useDebugLogger({
    componentName: 'MyComponent',
    enableLifecycleLogging: true  // Optional: auto-track mount/unmount
  });

  const handleButtonPress = () => {
    // Log user interaction
    logger.logUserInteraction('button_press', 'submit_form', {
      formData: { name: 'John', email: 'john@example.com' },
      timestamp: Date.now(),
    });
  };

  return (
    <TouchableOpacity onPress={handleButtonPress}>
      <Text>Submit</Text>
    </TouchableOpacity>
  );
};
```

### 2. Navigation Logging

```typescript
// In SwipeNavigator or any navigation component
const onPageSelected = (event) => {
  const index = event.nativeEvent.position;

  logger.logNavigation(
    "page_selected",
    SCREEN_TITLES[currentIndex],
    SCREEN_TITLES[index],
    {
      oldIndex: currentIndex,
      newIndex: index,
      method: "swipe",
      duration: Date.now() - navigationStartTime,
    },
  );
};
```

### 3. Error Logging

```typescript
try {
  await riskyOperation();
} catch (error) {
  logger.critical(
    "api_call",
    "operation_failed",
    `Critical operation failed: ${error.message}`,
    {
      operation: "riskyOperation",
      error: error.message,
      stackTrace: error.stack,
      userId: user?.id,
    },
  );
}
```

## API Reference

### useDebugLogger Hook

```typescript
const logger = useDebugLogger({
  componentName: string;           // Required: Component identifier
  enableLifecycleLogging?: boolean; // Auto-track mount/unmount
  logPropsChanges?: boolean;       // Track prop changes
  logStateChanges?: boolean;       // Track state changes
});
```

### Basic Logging Methods

```typescript
// General logging
logger.log(level, category, event, message, metadata?, componentName?);

// Convenience methods
logger.debug(category, event, message, metadata?);
logger.info(category, event, message, metadata?);
logger.warn(category, event, message, metadata?);
logger.error(category, event, message, metadata?);
logger.critical(category, event, message, metadata?);
```

### Specialized Logging Methods

```typescript
// Navigation events
logger.logNavigation(event, fromScreen, toScreen, metadata?);

// User interactions
logger.logUserInteraction(event, action, metadata?);

// State changes
logger.logStateChange(stateName, oldValue, newValue, metadata?);

// Component lifecycle
logger.logComponentLifecycle(lifecycle, metadata?);

// Performance monitoring
logger.logPerformance(operation, startTime, metadata?);

// useEffect tracking
logger.logEffect(effectName, action, metadata?);
```

### Direct Service Usage

```typescript
import { debugLogger } from "@/services/debug/DebugLogger.service";

// Log without component context
debugLogger.info("system", "app_started", "Application initialized", {
  version: "1.0.0",
  platform: "ios",
});

// Specialized logging
debugLogger.logShakeDetection("HabitScreen", "background_change", {
  threshold: 1.4,
  targetBackground: "habit",
});

debugLogger.logBackgroundOperation("setBackground", false, {
  error: "Native crash detected",
  targetBackground: "sleep",
});
```

## Console Output

### Formatted Output Example

```
[14:23:45] [INFO] [navigation] page_selected: Navigation: Habit → Sleep
  { oldIndex: 2, newIndex: 0, method: 'swipe', duration: 150 }

[14:23:45] [WARN] [performance] slow_operation: Background change took 850ms
  { operation: 'setBackground', duration: 850, threshold: 100 }

[14:23:46] [CRITICAL] [background] background_change_error: CRITICAL: setBackground crashed
  {
    targetBackground: 'sleep',
    source: 'SwipeNavigator.onPageSelected',
    error: 'ReferenceError: Native module crashed',
    stackTrace: '...',
    sessionInfo: { totalLogs: 47, errors: 1 }
  }
```

### Color Coding

- 🔍 **DEBUG**: Detailed development information
- ℹ️ **INFO**: General app events and state changes
- ⚠️ **WARN**: Potential issues, slow operations
- ❌ **ERROR**: Recoverable errors, failed operations
- 🚨 **CRITICAL**: App-breaking issues, crashes

## PostHog Integration

### Local Development Analytics

```typescript
// Automatic PostHog event creation (dev only)
{
  "event": "debug_log_entry",
  "properties": {
    "level": "error",
    "category": "background",
    "event": "background_change_error",
    "message": "setBackground crashed",
    "componentName": "SwipeNavigator",
    "sessionId": "debug_1691234625_abc123",
    "metadata": {
      "targetBackground": "sleep",
      "stackTrace": "...",
      "timestamp": 1691234625000
    }
  }
}
```

### Dashboard Insights

- **Error patterns** over time
- **Performance metrics** and slow operations
- **User journey analysis** through navigation events
- **Component usage patterns** and lifecycle events
- **Session analysis** with crash correlation

## Real-World Examples

### 1. Background Crash Detection (Actual Bug)

**Before Debug Logger (What Happened):**

```typescript
// HabitScreen.tsx - Silent crash
useShakeDetection({
  onShake: () => {
    console.log("📈 SHAKE in HabitScreen! New progress colors...");
    setBackground("habit"); // ❌ CRASHED SILENTLY
  },
});
```

**Result**: 3+ hours of debugging to identify root cause.

**With Debug Logger (Would Have Caught):**

```typescript
const logger = useDebugLogger({ componentName: "HabitScreen" });

useShakeDetection({
  onShake: () => {
    logger.logShakeDetection("shake_detected", "habit_background_change", {
      threshold: 1.4,
      targetBackground: "habit",
    });

    try {
      setBackground("habit");
      logger.info(
        "background",
        "background_change_success",
        "Background changed to habit",
      );
    } catch (error) {
      // ✅ IMMEDIATE CRASH DETECTION
      logger.critical(
        "background",
        "background_change_error",
        `CRITICAL: setBackground crashed - ${error}`,
        {
          targetBackground: "habit",
          source: "HabitScreen.shake",
          stackTrace: error.stack,
        },
      );
    }
  },
});
```

**Result**: Immediate crash identification with full debugging context.

### 2. Navigation Flow Tracking

```typescript
// SwipeNavigator.tsx
const logger = useDebugLogger({ componentName: "SwipeNavigator" });

const onPageSelected = (event) => {
  const index = event.nativeEvent.position;
  const startTime = Date.now();

  logger.logNavigation(
    "page_selected",
    SCREEN_TITLES[currentIndex],
    SCREEN_TITLES[index],
    {
      oldIndex: currentIndex,
      newIndex: index,
      trigger: "user_swipe",
    },
  );

  setCurrentIndex(index);

  // Performance tracking
  const duration = Date.now() - startTime;
  if (duration > 100) {
    logger.warn(
      "performance",
      "slow_navigation",
      `Navigation took ${duration}ms`,
      { duration },
    );
  }
};
```

### 3. API Call Monitoring

```typescript
const fetchHabits = async () => {
  logger.info("api_call", "habits_fetch_start", "Fetching user habits", {
    endpoint: "/api/habits",
    userId: user?.id,
  });

  const startTime = Date.now();

  try {
    const habits = await api.getHabits();
    const duration = Date.now() - startTime;

    logger.info(
      "api_call",
      "habits_fetch_success",
      `Fetched ${habits.length} habits`,
      {
        count: habits.length,
        duration,
      },
    );

    if (duration > 2000) {
      logger.warn(
        "performance",
        "slow_api_call",
        `API call took ${duration}ms`,
        { endpoint: "/api/habits" },
      );
    }

    return habits;
  } catch (error) {
    logger.error(
      "api_call",
      "habits_fetch_error",
      `Failed to fetch habits: ${error.message}`,
      {
        error: error.message,
        duration: Date.now() - startTime,
      },
    );
    throw error;
  }
};
```

### 4. Component Lifecycle Tracking

```typescript
const ComplexComponent: React.FC = ({ userId, settings }) => {
  const logger = useDebugLogger({
    componentName: "ComplexComponent",
    enableLifecycleLogging: true, // Auto-track mount/unmount
    logPropsChanges: true, // Track prop changes
  });

  // Automatic lifecycle logging:
  // [INFO] [component_lifecycle] component_mount: ComplexComponent mount
  // [INFO] [component_lifecycle] props_change: ComplexComponent props changed
  // [INFO] [component_lifecycle] component_unmount: ComplexComponent unmount

  useEffect(() => {
    logger.logEffect("user_data_fetch", "run", { userId });

    fetchUserData(userId);

    return () => {
      logger.logEffect("user_data_fetch", "cleanup");
    };
  }, [userId]);

  const handleAction = () => {
    logger.logUserInteraction("button_press", "save_settings", {
      settings,
      userId,
      timestamp: Date.now(),
    });
  };
};
```

## Debugging Utilities

### Session Management

```typescript
// Get session summary
const summary = debugLogger.getSessionSummary();
/*
{
  sessionId: "debug_1691234625_abc123",
  totalLogs: 247,
  logsByLevel: { info: 150, warn: 12, error: 3, critical: 1 },
  logsByCategory: { navigation: 45, user_interaction: 89, ... },
  errors: [...], // All error/critical logs
  sessionDuration: 145000 // ms
}
*/

// Export logs for analysis
const logs = debugLogger.exportLogs(); // JSON string
console.log(logs);

// Filter logs
const errors = debugLogger.dumpLogs(undefined, "error");
const navigationLogs = debugLogger.dumpLogs("navigation");

// Clear buffer
debugLogger.clearBuffer();
```

### Background Operation Debugging

```typescript
import { backgroundDebugWrapper } from "@/services/debug/BackgroundDebugWrapper.service";

// Get background operation history
const summary = backgroundDebugWrapper.getDebugSummary();
/*
{
  currentBackground: 'habit',
  totalOperations: 15,
  recentOperations: [...],
  operationsBySource: {
    'SwipeNavigator': 8,
    'HabitScreen': 4,
    'HealingScreen': 3
  }
}
*/

// Export operation history
const history = backgroundDebugWrapper.exportHistory();
```

## Performance Considerations

### Development Only

```typescript
// Automatically disabled in production
const isEnabled = __DEV__; // Only runs in development builds
```

### Minimal Overhead

- **Log buffer management**: Maintains max 1000 entries
- **Lazy evaluation**: Metadata only computed when logging occurs
- **PostHog batching**: Events batched for efficient transmission
- **Memory efficient**: Old logs automatically pruned

### Configuration

```typescript
// DebugLogger.service.ts configuration
private maxBufferSize = 1000;        // Max logs in memory
private isEnabled = __DEV__;         // Only in development
private performanceThreshold = 100;  // Warn if operation >100ms
```

## Integration Guidelines

### 1. Component Integration

**Do:**

```typescript
// ✅ Use descriptive component names
const logger = useDebugLogger({ componentName: "HabitCreationModal" });

// ✅ Include relevant metadata
logger.logUserInteraction("form_submit", "create_habit", {
  habitName: "Exercise",
  category: "health",
  userId: user.id,
});
```

**Don't:**

```typescript
// ❌ Generic component names
const logger = useDebugLogger({ componentName: "Component" });

// ❌ Missing context
logger.info("user_interaction", "button_press", "Button pressed");
```

### 2. Error Handling

**Do:**

```typescript
// ✅ Use appropriate log levels
try {
  await criticalOperation();
} catch (error) {
  logger.critical(
    "system",
    "critical_failure",
    `System failure: ${error.message}`,
    {
      operation: "criticalOperation",
      stackTrace: error.stack,
      userId: user?.id,
    },
  );
}
```

**Don't:**

```typescript
// ❌ Wrong log level for severity
try {
  await criticalOperation();
} catch (error) {
  logger.debug("system", "failure", "Something failed");
}
```

### 3. Performance Logging

**Do:**

```typescript
// ✅ Track meaningful operations
const startTime = Date.now();
await expensiveOperation();
logger.logPerformance("data_processing", startTime, {
  recordCount: 1000,
  operation: "batch_update",
});
```

**Don't:**

```typescript
// ❌ Track trivial operations
const startTime = Date.now();
const x = 1 + 1;
logger.logPerformance("addition", startTime);
```

## Troubleshooting

### Common Issues

**1. PostHog Events Not Appearing**

- Check `__DEV__` flag is true
- Verify PostHog initialization in analytics service
- Check browser console for PostHog errors

**2. Too Many Logs**

- Adjust `maxBufferSize` in DebugLogger.service.ts
- Use appropriate log levels (avoid excessive debug logs)
- Clear buffer periodically: `debugLogger.clearBuffer()`

**3. Performance Impact**

- Logging is development-only (`__DEV__` check)
- Reduce metadata complexity for high-frequency events
- Use `logPerformance` sparingly for critical operations only

**4. Missing Stack Traces**

- Stack traces only captured for `error` and `critical` levels
- Ensure error objects are properly passed to logging methods

### Debug Logger Not Working

```typescript
// Check if logger is enabled
console.log("Debug logger enabled:", debugLogger.isEnabled);

// Check session info
console.log("Session info:", debugLogger.getSessionSummary());

// Test basic logging
debugLogger.info("system", "test", "Test message", { test: true });
```

## Migration Guide

### Adding to Existing Components

1. **Import the hook:**

```typescript
import { useDebugLogger } from "@/hooks/useDebugLogger.hook";
```

2. **Initialize in component:**

```typescript
const logger = useDebugLogger({ componentName: "YourComponent" });
```

3. **Add logging to key events:**

```typescript
// User interactions
const handlePress = () => {
  logger.logUserInteraction("button_press", "action_name");
  // existing logic...
};

// State changes
const [state, setState] = useState(initial);
const updateState = (newValue) => {
  logger.logStateChange("stateName", state, newValue);
  setState(newValue);
};

// API calls
const fetchData = async () => {
  logger.info("api_call", "fetch_start", "Fetching data");
  try {
    const result = await api.getData();
    logger.info("api_call", "fetch_success", "Data fetched");
    return result;
  } catch (error) {
    logger.error("api_call", "fetch_error", `Fetch failed: ${error}`);
    throw error;
  }
};
```

### Gradual Rollout Strategy

1. **Phase 1**: Add to critical components (navigation, auth, payment)
2. **Phase 2**: Add to user-facing components (forms, lists, modals)
3. **Phase 3**: Add to utility components and services
4. **Phase 4**: Full coverage with automated testing integration

---

## Summary

The Daydii debug logging system provides comprehensive visibility into application behavior, enabling:

- **Immediate problem detection** (would have caught background crashes instantly)
- **Full debugging context** with timing, stack traces, and user actions
- **Performance monitoring** with automatic slow operation detection
- **Historical analysis** for pattern recognition and regression detection
- **PostHog integration** for visual analytics and user journey tracking

This system transforms debugging from reactive troubleshooting to proactive monitoring, significantly reducing development time and improving application stability.

**Key Files:**

- `/src/services/debug/DebugLogger.service.ts` - Core service
- `/src/hooks/useDebugLogger.hook.ts` - React integration
- `/src/services/debug/BackgroundDebugWrapper.service.ts` - Background operations
- `/src/services/debug/USAGE_EXAMPLE.md` - Practical examples
