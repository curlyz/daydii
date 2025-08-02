# React Native Performance Monitoring

This document outlines the performance monitoring setup for the React Native app, including alternatives to `react-scan` which doesn't support React Native.

## Overview

Since `react-scan` doesn't work with React Native, we've implemented a comprehensive performance monitoring solution using:

1. **Custom Performance Monitor** - Tracks component renders, mounts, and animations
2. **Flipper Integration** - Visual debugging and performance profiling
3. **React DevTools** - Component hierarchy and prop inspection

## Custom Performance Monitor

Located in `src/utils/performanceMonitor.ts`, this singleton provides:

### Features

- **Component Mount Tracking** - Measures time from mount to first render
- **Render Performance** - Tracks render duration and identifies slow renders (>16.67ms for 60fps)
- **Animation FPS Monitoring** - Measures animation frame rates
- **Interaction Responsiveness** - Tracks user interaction delays
- **Overall App FPS** - Continuous frame rate monitoring

### Usage

#### Basic Component Monitoring

```typescript
import { usePerformanceMonitor } from '../utils/performanceMonitor';

const MyComponent = () => {
  const { trackMount, trackRender, trackInteraction } = usePerformanceMonitor('MyComponent');

  useEffect(() => {
    const cleanup = trackMount();
    return cleanup;
  }, []);

  useEffect(() => {
    const cleanup = trackRender();
    return cleanup;
  });

  const handlePress = async () => {
    await trackInteraction('buttonPress');
    // Your button logic here
  };

  return <Button onPress={handlePress} title="Click Me" />;
};
```

#### Higher-Order Component Wrapper

```typescript
import { withPerformanceMonitor } from '../utils/performanceMonitor';

const MyComponent = () => {
  return <View>...</View>;
};

export default withPerformanceMonitor(MyComponent, 'MyComponent');
```

#### Direct Performance Monitor Usage

```typescript
import { performanceMonitor } from '../utils/performanceMonitor';

// Track animation performance
const trackAnimationEnd = performanceMonitor.trackAnimation('MyAnimation');

// Later, when animation ends
trackAnimationEnd();

// Get performance report
performanceMonitor.printReport();

// Clear metrics
performanceMonitor.clear();
```

### Performance Thresholds

- **Component Mount**: >100ms triggers slow component warning
- **Render Time**: >16.67ms triggers slow render warning (60fps threshold)
- **Animation FPS**: <50fps triggers low FPS warning
- **Interaction Time**: >100ms triggers slow interaction warning
- **Overall FPS**: <50fps triggers performance warning

### Console Output

The monitor provides color-coded console output:

- 🐌 **Slow components/renders** - Performance issues detected
- ⚡ **Low FPS animations** - Animation performance problems
- 👆 **Interaction tracking** - User interaction responsiveness
- 📱 **Overall FPS** - General app performance
- 📊 **Performance reports** - Tabulated performance data

## Flipper Integration

Flipper provides visual debugging tools for React Native apps.

### Setup

Flipper dependencies are already added to `package.json`:

```json
{
  "devDependencies": {
    "flipper": "^0.212.0",
    "@react-native-community/flipper": "^0.164.0",
    "react-native-flipper": "^0.164.0"
  }
}
```

### Available Flipper Plugins

1. **Layout Inspector** - Visual component hierarchy
2. **Network Inspector** - API calls and responses
3. **Logs** - Console output and crash reports
4. **Performance** - CPU, memory, and FPS monitoring
5. **Database** - SQLite database inspection (for our Drizzle ORM)

### Usage

1. Install Flipper desktop app: https://fbflipper.com/
2. Run your React Native app in development mode
3. Flipper should auto-detect your app
4. Use various plugins to inspect performance

## React DevTools

React DevTools provides component inspection and profiling.

### Setup

Already included in `package.json`:

```json
{
  "devDependencies": {
    "react-devtools": "^6.0.0"
  }
}
```

### Usage

1. Run `npx react-devtools` in terminal
2. Start your React Native app
3. DevTools will connect automatically
4. Use Profiler tab to identify performance bottlenecks

## Performance Monitoring in Key Components

### LivingGradient Component

The `LivingGradient` component is instrumented with:

- Animation FPS tracking for each animation type (heartbeat, wave, wind, breathing)
- Performance warnings for animations below 50fps
- Automatic cleanup when component unmounts

```typescript
// Animation performance tracking
animationEndRef.current = performanceMonitor.trackAnimation(
  `LivingGradient-${gradient.animationType}`
);
```

### AnimatedLinearGradient Component

Tracks mount and render performance for gradient transitions:

```typescript
const { trackMount, trackRender } = usePerformanceMonitor(
  'AnimatedLinearGradient'
);

useEffect(() => {
  const cleanup = trackMount();
  return cleanup;
}, []);

useEffect(() => {
  const cleanup = trackRender();
  return cleanup;
});
```

## Best Practices

### 1. Monitor Key Performance Areas

- **Screen transitions** - Track navigation performance
- **List rendering** - Monitor ScrollView/FlatList performance
- **Animations** - Track complex gradient and UI animations
- **User interactions** - Measure touch responsiveness

### 2. Regular Performance Audits

```typescript
// Run periodic performance reports
setInterval(() => {
  performanceMonitor.printReport();
}, 60000); // Every minute in development
```

### 3. Performance Budgets

- **Component mount**: <50ms target, <100ms acceptable
- **Render time**: <8ms target, <16.67ms acceptable (60fps)
- **Animation FPS**: >58fps target, >50fps acceptable
- **Interaction response**: <50ms target, <100ms acceptable

### 4. Development vs Production

The performance monitor automatically:

- Only runs in `__DEV__` mode
- Provides console warnings for slow operations
- Can be enabled/disabled programmatically

```typescript
// Disable monitoring for specific scenarios
performanceMonitor.disable();

// Re-enable when needed
performanceMonitor.enable();
```

## Debugging Performance Issues

### 1. Identify Bottlenecks

Use the performance report to find slow components:

```typescript
performanceMonitor.printReport();
// Outputs table with component render times and counts
```

### 2. Animation Performance

For animation issues, check:

- FPS drops during specific animation types
- Complex gradient calculations causing frame drops
- Too many simultaneous animations

### 3. Component Render Cycles

Monitor for:

- Unnecessary re-renders (high render count)
- Slow render times (>16.67ms)
- Components mounting slowly (>100ms)

### 4. Memory and CPU Usage

Use Flipper's Performance plugin to monitor:

- Memory usage patterns
- CPU spikes during animations
- JavaScript thread performance

## Future Enhancements

1. **Production Monitoring** - Add opt-in production performance tracking
2. **Analytics Integration** - Send performance metrics to analytics service
3. **Performance Budgets** - Automated CI/CD performance checks
4. **Custom Metrics** - App-specific performance indicators
5. **Performance Testing** - Automated performance regression tests

## Troubleshooting

### Common Issues

1. **Performance Monitor Not Working**
   - Ensure app is running in development mode (`__DEV__` is true)
   - Check console for initialization errors

2. **Flipper Not Connecting**
   - Restart both Flipper and the React Native app
   - Check that Flipper server is running on correct port

3. **React DevTools Not Connecting**
   - Ensure `react-devtools` is running before starting the app
   - Check that both are on the same network (for device testing)

### Performance Impact

The monitoring system itself has minimal impact:

- Only active in development builds
- Uses efficient listeners and requestAnimationFrame
- Automatic cleanup prevents memory leaks
- Can be disabled programmatically if needed
