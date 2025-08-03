# Debug Logger Usage Examples

## How This Would Have Caught the Background Crashes

### Before (What Actually Happened)

```typescript
// HabitScreen.tsx - CRASHED SILENTLY
useShakeDetection({
  threshold: 1.4,
  debounce: 900,
  onShake: () => {
    console.log('📈 SHAKE in HabitScreen! New progress colors...');
    setBackground('habit'); // ❌ SILENT NATIVE CRASH HERE
  },
});
```

**Result**: Silent crash with no debugging information, took hours to identify.

### After (With Debug Logger)

```typescript
// HabitScreen.tsx - WOULD CATCH IMMEDIATELY
const logger = useDebugLogger({ componentName: 'HabitScreen' });

useShakeDetection({
  threshold: 1.4,
  debounce: 900,
  onShake: () => {
    // Log the shake detection
    logger.logShakeDetection('shake_detected', 'habit_screen_shake', {
      threshold: 1.4,
      debounce: 900,
      targetBackground: 'habit',
    });

    // Log the background change attempt
    logger.info(
      'background',
      'background_change_attempt',
      'Attempting to change background to habit from shake',
      {
        source: 'HabitScreen.shake',
        targetBackground: 'habit',
        trigger: 'shake_detection',
      }
    );

    try {
      setBackground('habit');

      // Log success
      logger.info(
        'background',
        'background_change_success',
        'Background changed to habit successfully'
      );
    } catch (error) {
      // ✅ WOULD IMMEDIATELY CATCH THE CRASH!
      logger.critical(
        'background',
        'background_change_error',
        `CRITICAL: setBackground crashed - ${error}`,
        {
          targetBackground: 'habit',
          source: 'HabitScreen.shake',
          error: error.message,
          stackTrace: error.stack,
        }
      );
    }
  },
});
```

**Result**: Immediate crash detection with full context, stack trace, and debugging info.

## Integration Examples

### 1. Component Integration

```typescript
import { useDebugLogger } from '@/hooks/useDebugLogger.hook';

const MyComponent: React.FC = () => {
  const logger = useDebugLogger({ componentName: 'MyComponent' });

  const handleUserAction = () => {
    logger.logUserInteraction('button_press', 'submit_form', {
      formData: {
        /* ... */
      },
      timestamp: Date.now(),
    });
  };

  useEffect(() => {
    logger.logEffect('data_fetch', 'run', { url: '/api/data' });

    return () => {
      logger.logEffect('data_fetch', 'cleanup');
    };
  }, []);
};
```

### 2. Navigation Logging

```typescript
// SwipeNavigator.tsx
const onPageSelected = event => {
  const index = event.nativeEvent.position;

  logger.logNavigation(
    'page_selected',
    SCREEN_TITLES[currentIndex],
    SCREEN_TITLES[index],
    {
      oldIndex: currentIndex,
      newIndex: index,
      method: 'swipe',
    }
  );
};
```

### 3. Context State Changes

```typescript
// BackgroundContext.tsx
const setBackground = (newBg: string) => {
  debugLogger.logContextUpdate(
    'BackgroundContext',
    'background',
    currentBg,
    newBg
  );

  try {
    // ... actual background change logic
    debugLogger.info(
      'background',
      'background_change_success',
      `Background changed: ${currentBg} → ${newBg}`
    );
  } catch (error) {
    debugLogger.critical(
      'background',
      'background_change_error',
      `Background change failed: ${error}`
    );
  }
};
```

### 4. Performance Monitoring

```typescript
const performExpensiveOperation = async () => {
  const startTime = Date.now();

  try {
    await someHeavyTask();
    logger.logPerformance('heavy_task', startTime, { success: true });
  } catch (error) {
    logger.error(
      'performance',
      'operation_failed',
      `Heavy task failed after ${Date.now() - startTime}ms`,
      { error }
    );
  }
};
```

### 5. API Call Logging

```typescript
const fetchData = async () => {
  logger.info('api_call', 'request_start', 'Starting API request', {
    endpoint: '/api/habits',
    method: 'GET',
  });

  try {
    const response = await api.get('/habits');
    logger.info('api_call', 'request_success', 'API request completed', {
      status: response.status,
      duration: response.duration,
    });
  } catch (error) {
    logger.error('api_call', 'request_failed', 'API request failed', {
      error: error.message,
      status: error.response?.status,
    });
  }
};
```

## Debug Output Examples

### Console Output

```
[14:23:45] [INFO] [navigation] page_selected: Navigation: Habit → Sleep
  { oldIndex: 2, newIndex: 0, method: 'swipe', timestamp: 1691234625000 }

[14:23:45] [INFO] [background] background_change_attempt: Attempting to change background to sleep
  { source: 'SwipeNavigator.onPageSelected', targetBackground: 'sleep' }

[14:23:45] [CRITICAL] [background] background_change_error: CRITICAL: setBackground crashed - ReferenceError: Native module crashed
  { targetBackground: 'sleep', source: 'SwipeNavigator', stackTrace: '...' }
```

### PostHog Events (Local Only)

```json
{
  "event": "debug_log_entry",
  "properties": {
    "level": "critical",
    "category": "background",
    "event": "background_change_error",
    "message": "CRITICAL: setBackground crashed",
    "componentName": "SwipeNavigator",
    "sessionId": "debug_1691234625_abc123",
    "metadata": {
      "targetBackground": "sleep",
      "source": "SwipeNavigator.onPageSelected",
      "stackTrace": "..."
    }
  }
}
```

## Benefits

### 1. Immediate Problem Detection

- **Before**: Hours of debugging to find crash cause
- **After**: Immediate identification with full context

### 2. Comprehensive Context

- Component name, timing, stack traces
- User actions leading to issues
- System state at time of error

### 3. Historical Analysis

- Track patterns over time
- Identify recurring issues
- Performance regression detection

### 4. PostHog Integration

- Visual dashboards for error patterns
- User journey analysis
- Performance metrics tracking

### 5. Development Productivity

- Faster debugging cycles
- Better understanding of app behavior
- Proactive issue detection

## Usage Guidelines

### 1. Use in Development Only

```typescript
// Automatically enabled only in __DEV__
const logger = useDebugLogger({ componentName: 'MyComponent' });
```

### 2. Log Key Events

- User interactions
- State changes
- API calls
- Navigation
- Errors and exceptions

### 3. Include Relevant Metadata

```typescript
logger.logUserInteraction('form_submit', 'habit_creation', {
  habitType: 'exercise',
  frequency: 'daily',
  userId: user.id,
  timestamp: Date.now(),
});
```

### 4. Use Appropriate Log Levels

- **debug**: Detailed development info
- **info**: General app events
- **warn**: Potential issues
- **error**: Recoverable errors
- **critical**: App-breaking issues

This system would have caught the background crashes immediately and saved hours of debugging time!
