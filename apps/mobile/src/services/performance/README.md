# Performance Monitoring & Alerting System

## Overview

This comprehensive performance monitoring system provides real-time monitoring, alerting, and analysis for React Native applications. It includes memory leak detection, FPS monitoring, startup performance tracking, bundle analysis, and automated alerting with regression detection.

## Features

- 🔍 **Real-time Performance Monitoring** - Continuous tracking of app performance metrics
- 🧠 **Memory Leak Detection** - Advanced leak detection with component lifecycle tracking
- 📈 **FPS & Animation Monitoring** - Frame rate tracking and animation performance analysis
- 🚀 **Startup Performance Analysis** - Cold/warm startup tracking with bottleneck identification
- 🚨 **Intelligent Alerting** - Configurable thresholds with trend-based alerts
- 📦 **Bundle Size Monitoring** - Asset loading performance and optimization suggestions
- 📊 **Performance Dashboard** - Real-time analytics dashboard with historical trending
- 🎯 **Regression Detection** - Automatic detection of performance degradations

## Quick Start

### 1. Initialize the System

```typescript
import { unifiedPerformanceSystem } from '@/services/performance';

// In your App.tsx or main component
useEffect(() => {
  const initPerformanceMonitoring = async () => {
    try {
      await unifiedPerformanceSystem.initialize();
      console.log('Performance monitoring initialized');
    } catch (error) {
      console.error('Failed to initialize performance monitoring:', error);
    }
  };

  initPerformanceMonitoring();
}, []);
```

### 2. Use Performance Hooks in Components

```typescript
import {
  useComponentPerformanceTracking,
  useAnimationPerformanceTracking,
  useScrollPerformanceTracking,
  usePerformanceMetrics
} from '@/hooks/usePerformanceMonitoring.hook';

const MyScreen = () => {
  // Track component performance
  const { renderCount, lifespan } = useComponentPerformanceTracking('MyScreen', 5);

  // Track animations
  const { startAnimation, endAnimation } = useAnimationPerformanceTracking();

  // Track scroll performance
  const { startScrollTracking, endScrollTracking } = useScrollPerformanceTracking('main-list');

  // Get real-time metrics
  const { metrics, refreshMetrics } = usePerformanceMetrics();

  // Example animation tracking
  const handleAnimatePress = () => {
    const animationId = 'button-press';
    startAnimation(animationId, 'transition');

    // Your animation code here
    Animated.timing(animatedValue, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      endAnimation(animationId);
    });
  };

  return (
    <View>
      <Text>Renders: {renderCount}</Text>
      <Text>FPS: {metrics.fps?.fps || 'N/A'}</Text>
      <TouchableOpacity onPress={handleAnimatePress}>
        <Text>Animate</Text>
      </TouchableOpacity>
    </View>
  );
};
```

### 3. Add Performance Dashboard

```typescript
import PerformanceDashboard from '@/components/performance/PerformanceDashboard.component';

// In your dev/debug screens
const DebugScreen = () => {
  return (
    <View style={{ flex: 1 }}>
      <PerformanceDashboard />
    </View>
  );
};
```

## Individual Services

### Performance Monitor Service

Main orchestrator that aggregates metrics from all other services.

```typescript
import { performanceMonitor } from '@/services/performance';

// Get comprehensive performance summary
const summary = performanceMonitor.getPerformanceSummary();
console.log(`Performance Score: ${summary.performanceScore}/100`);

// Track navigation performance
performanceMonitor.trackNavigation('HomeScreen', 450, false);

// Generate full report
const report = performanceMonitor.generateReport();
console.log(report);
```

### Memory Leak Detector

Advanced memory leak detection with component and timer tracking.

```typescript
import { memoryLeakDetector } from '@/services/performance';

// Track component lifecycle
memoryLeakDetector.trackComponentMount('MyComponent', 3); // 3MB estimated
memoryLeakDetector.trackComponentUnmount('MyComponent', 3);

// Track event listeners
memoryLeakDetector.trackListenerAdded('scroll');
memoryLeakDetector.trackListenerRemoved('scroll');

// Get active leak suspects
const suspects = memoryLeakDetector.getActiveLeakSuspects();
suspects.forEach(suspect => {
  console.warn(
    `Leak suspect: ${suspect.name} (${suspect.suspicionScore}% suspicion)`
  );
});
```

### FPS Monitor

Real-time FPS monitoring and animation performance tracking.

```typescript
import { fpsMonitor } from '@/services/performance';

// Track animation performance
fpsMonitor.startAnimationTracking('slide-animation', 'transition');
fpsMonitor.updateAnimationTracking('slide-animation');
const performance = fpsMonitor.completeAnimationTracking('slide-animation');

console.log(`Animation scored ${performance.performanceScore}/100`);

// Track scroll performance
fpsMonitor.startScrollTracking('product-list');
fpsMonitor.updateScrollTracking('product-list', 1000, 50); // distance, velocity
const scrollPerf = fpsMonitor.completeScrollTracking('product-list');
```

### Startup Monitor

App startup and screen transition performance analysis.

```typescript
import { startupMonitor } from '@/services/performance';

// Track screen transitions
startupMonitor.startScreenTransition('Home', 'Profile', 'push', false);
// ... navigation code ...
startupMonitor.completeScreenTransition(150); // render time in ms

// Track user interactions
const startTime = Date.now();
// ... user interaction ...
startupMonitor.trackInteraction('tap', 'button', 'HomeScreen', startTime, true);

// Get startup analysis
const analysis = startupMonitor.getStartupSummary();
console.log(`Cold start: ${analysis.averageColdStart}ms`);
```

### Performance Alerting

Configurable alerting system with multiple notification channels.

```typescript
import { performanceAlerting } from '@/services/performance';

// Process a metric (usually done automatically)
performanceAlerting.processMetric('memory', 'memory_usage', 180); // 180MB

// Get active alerts
const activeAlerts = performanceAlerting.getActiveAlerts();
const criticalAlerts = performanceAlerting.getAlertsBySeverity('critical');

// Manage alerts
performanceAlerting.acknowledgeAlert('alert-id');
performanceAlerting.resolveAlert('alert-id');

// Get alert statistics
const stats = performanceAlerting.getAlertStats();
console.log(
  `${stats.activeAlerts} active alerts, ${stats.alertFrequency} alerts/hour`
);
```

### Bundle Monitor

Bundle size and asset loading performance tracking.

```typescript
import { bundleMonitor } from '@/services/performance';

// Track asset loading
const startTime = Date.now();
// ... load image ...
bundleMonitor.trackAssetLoading(
  '/images/hero.jpg',
  'image',
  startTime,
  524288,
  false
);

// Track code splitting
const chunkStartTime = Date.now();
// ... load chunk ...
bundleMonitor.trackCodeSplittingChunk(
  'profile-screen',
  chunkStartTime,
  102400,
  false,
  5,
  'lazy'
);

// Get optimization suggestions
const suggestions = bundleMonitor.generateAssetOptimizationSuggestions();
suggestions.forEach(suggestion => {
  console.log(
    `${suggestion.description}: Save ${suggestion.potentialSavings} bytes`
  );
});

// Analyze bundle performance
const analysis = bundleMonitor.getBundleAnalysis();
console.log(
  `Bundle size: ${analysis.totalSize} bytes, Score: ${analysis.loadPerformanceScore}/100`
);
```

## Advanced Usage

### Custom Alert Rules

```typescript
import { performanceAlerting } from '@/services/performance';

// Add custom alert rule
performanceAlerting.addAlertRule({
  id: 'custom_memory_rule',
  name: 'Custom Memory Alert',
  description: 'Alert when memory usage is high for extended period',
  thresholds: [
    {
      id: 'memory_sustained',
      source: 'memory',
      metricName: 'memory_usage',
      operator: 'gt',
      value: 180,
      windowMs: 120000, // 2 minutes
      severity: 'high',
      enabled: true,
      description: 'Memory above 180MB for 2+ minutes',
    },
  ],
  cooldownMs: 300000, // 5 minutes
  autoResolveMs: 600000, // 10 minutes
  notificationChannels: [
    { type: 'console', severityFilter: ['high'], enabled: true },
    { type: 'analytics', severityFilter: ['high'], enabled: true },
  ],
  enabled: true,
});
```

### Integration with React Navigation

```typescript
import { NavigationContainer } from '@react-navigation/native';
import { startupMonitor } from '@/services/performance';

const App = () => {
  const navigationRef = useRef();

  const onStateChange = (state) => {
    const currentRoute = getCurrentRoute(state);
    const previousRoute = getPreviousRoute(state);

    if (currentRoute && previousRoute) {
      // Track navigation performance
      startupMonitor.startScreenTransition(
        previousRoute.name,
        currentRoute.name,
        'push',
        false
      );

      // Complete tracking after a short delay
      setTimeout(() => {
        startupMonitor.completeScreenTransition();
      }, 100);
    }
  };

  return (
    <NavigationContainer
      ref={navigationRef}
      onStateChange={onStateChange}
    >
      {/* Your navigation stack */}
    </NavigationContainer>
  );
};
```

### Integration with Image Loading

```typescript
import { Image } from 'expo-image';
import { bundleMonitor } from '@/services/performance';

const OptimizedImage = ({ source, ...props }) => {
  const [loadStartTime] = useState(Date.now());

  const handleLoad = (event) => {
    bundleMonitor.trackAssetLoading(
      source.uri,
      'image',
      loadStartTime,
      event.nativeEvent?.source?.width * event.nativeEvent?.source?.height * 4, // Estimated size
      false
    );
  };

  return (
    <Image
      source={source}
      onLoad={handleLoad}
      {...props}
    />
  );
};
```

## Production Configuration

### Disable in Production

```typescript
// In your main app file
if (__DEV__) {
  // Only initialize in development
  unifiedPerformanceSystem.initialize();
}
```

### Selective Monitoring

```typescript
// Initialize only specific services
import {
  performanceMonitor,
  performanceAlerting,
} from '@/services/performance';

// Only monitor critical metrics in production
await performanceMonitor.initialize();
await performanceAlerting.initialize();
```

### Configure Alert Thresholds for Production

```typescript
// More conservative thresholds for production
performanceAlerting.updateAlertRule('memory_high_usage', {
  thresholds: [
    {
      id: 'memory_critical_prod',
      source: 'memory',
      metricName: 'memory_usage',
      operator: 'gt',
      value: 250, // Higher threshold for production
      windowMs: 300000, // 5 minutes
      severity: 'critical',
      enabled: true,
      description: 'Production memory critical',
    },
  ],
  notificationChannels: [
    { type: 'analytics', severityFilter: ['critical'], enabled: true },
    // Disable console notifications in production
  ],
});
```

## Performance Impact

The monitoring system itself is designed to have minimal performance impact:

- **Memory overhead**: ~2-5MB depending on active monitoring
- **CPU overhead**: <1% on modern devices
- **Storage overhead**: Metrics are kept in memory with configurable limits
- **Network overhead**: Analytics tracking only (configurable)

### Reducing Performance Impact

```typescript
// Reduce monitoring frequency
const { metrics } = usePerformanceMetrics(10000); // 10 seconds instead of 5

// Disable FPS monitoring in production
if (__DEV__) {
  fpsMonitor.startMonitoring();
}

// Use selective component tracking
const { renderCount } = useComponentPerformanceTracking(
  'MyComponent',
  __DEV__ ? 2 : 0 // Only track in development
);
```

## Troubleshooting

### Common Issues

1. **High Memory Usage Alerts**
   - Check for components not properly unmounting
   - Look for event listeners not being removed
   - Review timer usage and cleanup

2. **Low FPS Alerts**
   - Profile animations for complexity
   - Check for main thread blocking operations
   - Review recent code changes

3. **Slow Startup Times**
   - Analyze bundle size and loading
   - Check for synchronous operations during startup
   - Consider lazy loading non-critical features

### Debug Commands

```typescript
// Generate comprehensive report
console.log(unifiedPerformanceSystem.generateSystemReport());

// Check system status
console.log(unifiedPerformanceSystem.getSystemStatus());

// Get memory leak report
console.log(memoryLeakDetector.generateLeakReport());

// Check active alerts
console.log(performanceAlerting.getActiveAlerts());
```

### Emergency Procedures

```typescript
// Emergency stop all monitoring
unifiedPerformanceSystem.emergencyStop();

// Reset all data if needed
unifiedPerformanceSystem.resetAllData();

// Restart monitoring
await unifiedPerformanceSystem.initialize();
```

## Contributing

When adding new performance monitoring features:

1. Follow the established patterns in existing services
2. Add proper TypeScript types
3. Include analytics tracking for important events
4. Add corresponding React hooks if needed
5. Update documentation with usage examples
6. Consider performance impact of the monitoring itself

## API Reference

See individual service files for detailed API documentation:

- `PerformanceMonitor.service.ts` - Main monitoring orchestrator
- `MemoryLeakDetector.service.ts` - Memory leak detection
- `FPSMonitor.service.ts` - FPS and animation monitoring
- `StartupMonitor.service.ts` - Startup and navigation performance
- `PerformanceAlerting.service.ts` - Alerting and notifications
- `BundleMonitor.service.ts` - Bundle and asset monitoring
- `usePerformanceMonitoring.hook.ts` - React hooks for easy integration
