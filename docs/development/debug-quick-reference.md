# Debug Logging Quick Reference

## Quick Setup

```typescript
import { useDebugLogger } from "@/hooks/useDebugLogger.hook";

const MyComponent = () => {
  const logger = useDebugLogger({ componentName: "MyComponent" });

  // Your component logic with logging...
};
```

## Common Patterns

### User Interactions

```typescript
const handlePress = () => {
  logger.logUserInteraction("button_press", "submit_form", {
    formData: { name, email },
    timestamp: Date.now(),
  });
};
```

### Navigation Events

```typescript
logger.logNavigation("page_change", "Home", "Settings", {
  method: "swipe",
  duration: 150,
});
```

### Error Handling

```typescript
try {
  await riskyOperation();
} catch (error) {
  logger.critical(
    "api_call",
    "operation_failed",
    `Critical failure: ${error.message}`,
    {
      stackTrace: error.stack,
      operation: "riskyOperation",
    },
  );
}
```

### Performance Monitoring

```typescript
const startTime = Date.now();
await expensiveOperation();
logger.logPerformance("data_processing", startTime, {
  recordCount: 1000,
});
```

### State Changes

```typescript
const updateState = (newValue) => {
  logger.logStateChange("userName", currentUser, newValue);
  setCurrentUser(newValue);
};
```

## Log Levels

| Level      | When to Use         | Example                           |
| ---------- | ------------------- | --------------------------------- |
| `debug`    | Development details | Component renders, prop changes   |
| `info`     | General events      | Navigation, successful operations |
| `warn`     | Potential issues    | Slow operations, deprecated usage |
| `error`    | Recoverable errors  | API failures, validation errors   |
| `critical` | App-breaking issues | Crashes, system failures          |

## Event Categories

| Category           | Use For          | Example Events                     |
| ------------------ | ---------------- | ---------------------------------- |
| `navigation`       | Screen changes   | page_selected, route_change        |
| `user_interaction` | User actions     | button_press, form_submit          |
| `background`       | Background state | background_change, gradient_update |
| `api_call`         | Network requests | fetch_start, request_failed        |
| `performance`      | Timing metrics   | slow_operation, render_time        |
| `error`            | Error conditions | crash_detected, validation_failed  |

## Console Output Examples

```
ℹ️ [14:23:45] [INFO] [navigation] page_selected: Navigation: Home → Settings
⚠️ [14:23:46] [WARN] [performance] slow_operation: API call took 850ms
🚨 [14:23:47] [CRITICAL] [error] system_crash: App crashed unexpectedly
```

## Utility Methods

```typescript
// Session info
const summary = debugLogger.getSessionSummary();

// Export logs
const logs = debugLogger.exportLogs();

// Filter logs
const errors = debugLogger.dumpLogs(undefined, "error");
const navigation = debugLogger.dumpLogs("navigation");

// Clear buffer
debugLogger.clearBuffer();
```

## Best Practices

### ✅ Do

- Use descriptive component names
- Include relevant metadata
- Use appropriate log levels
- Log user interactions and state changes
- Track performance for critical operations

### ❌ Don't

- Log trivial operations excessively
- Use wrong log levels (debug for errors)
- Include sensitive data in logs
- Log in tight loops without debouncing
- Forget to include error context

## Emergency Debugging

```typescript
// Quick debug any component
const logger = useDebugLogger({ componentName: "EMERGENCY_DEBUG" });

// Trace everything
logger.debug("system", "debug_trace", "Emergency debugging", {
  props: this.props,
  state: this.state,
  timestamp: Date.now(),
  stackTrace: new Error().stack,
});
```

## PostHog Integration (Dev Only)

- All logs automatically sent to PostHog in development
- View in PostHog dashboard: Events → debug_log_entry
- Filter by level, category, component name
- Analyze user journeys and error patterns

---

**Remember**: Debug logging is development-only (`__DEV__`), zero production impact!
