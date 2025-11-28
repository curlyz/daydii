# Navigation System

## Overview

Daydii implements a custom swipe-based navigation system using **PagerView** with four main screens: Sleep, Focus, Habit, and Sport. The system includes comprehensive debug logging, screen headers, and was designed to integrate with background gradients (currently disabled due to crashes).

## Core Implementation

### SwipeNavigator (`/apps/mobile/src/navigation/Swipe.navigator.tsx`)

The primary navigation component that manages screen transitions and state.

**Architecture:**

```typescript
const SCREEN_TITLES = ["Sleep", "Focus", "Habit", "Sport"];
const SCREEN_SUBTITLES = [
  "Build better sleep habits",
  "Mindful productivity",
  "Build your morning routine",
  "Join sports clubs near you",
];

// Default to Habit screen (index 2)
const [currentIndex, setCurrentIndex] = useState(2);
```

**Key Features:**

- **Swipe Navigation**: Horizontal swipe between screens
- **Debug Logging**: Comprehensive navigation event tracking
- **Screen Headers**: Dynamic titles and subtitles
- **ScrollView Integration**: Each screen wrapped in ScrollView
- **Index Persistence**: Remembers current screen state

### PagerView Configuration

```typescript
<PagerView
  ref={pagerRef}
  style={styles.pager}
  initialPage={2}          // Start on Habit screen
  onPageSelected={onPageSelected}
  scrollEnabled={true}
  overdrag={true}          // Allow overdrag for better UX
  offscreenPageLimit={1}   // Keep adjacent screens in memory
>
```

### Screen Structure

Each screen is wrapped consistently:

```typescript
<View key="screenName" style={styles.screenContainer}>
  <ScrollView
    style={styles.scrollView}
    showsVerticalScrollIndicator={false}
  >
    <ScreenComponent />
  </ScrollView>
</View>
```

**Current Screens:**

1. **Sleep** (`/apps/mobile/src/screens/Sleep.screen.tsx`)
2. **Focus** (`/apps/mobile/src/screens/Focus.screen.tsx`)
3. **Habit** (`/apps/mobile/src/screens/Habit.screen.tsx`) - Default
4. **Sport** (`/apps/mobile/src/screens/Sport.screen.tsx`)

## Navigation Logging

### Debug Integration

```typescript
import { useDebugLogger } from "../hooks/useDebugLogger.hook";

const logger = useDebugLogger({
  componentName: "SwipeNavigator",
  enableLifecycleLogging: true,
});

// Detailed navigation tracking
logger.logNavigation("page_selected", SCREEN_TITLES[oldIndex], screenName, {
  oldIndex,
  newIndex: index,
  timestamp: Date.now(),
  triggerSource: "PagerView.onPageSelected",
});
```

### Event Data Structure

```typescript
interface NavigationEvent {
  oldIndex: number;
  newIndex: number;
  timestamp: number;
  triggerSource: string;
  fromScreen: string;
  toScreen: string;
}
```

## Screen Header System

### ScreenHeader Component (`/apps/mobile/src/components/ui/navigation/ScreenHeader.tsx`)

Dynamic header that updates based on current screen:

```typescript
<ScreenHeader
  title={SCREEN_TITLES[currentIndex]}
  subtitle={SCREEN_SUBTITLES[currentIndex]}
/>
```

**Features:**

- Glass morphism styling
- User avatar integration (ClerkUserButton)
- Dynamic content based on active screen
- Consistent typography using Glass design system

## Background Integration (Disabled)

**Previously Implemented:**

```typescript
// DISABLED - Caused native crashes
// const backgrounds = ['sleep', 'focus', 'habit', 'sport'] as const;
// setBackground(backgrounds[index]);
```

**Current Status:**

- Background changes disabled due to crashes
- Debug logging shows what would have been triggered
- Comments preserve implementation for future fixes

## Alternative Navigation Components

### Stack Navigator (`/apps/mobile/src/navigation/Stack.navigator.tsx`)

Traditional stack-based navigation (not currently used in main app).

### Simple Navigator (`/apps/mobile/src/navigation/Simple.navigator.tsx`)

Simplified navigation implementation.

### Tab Navigator (`/apps/mobile/src/navigation/Tab.navigator.tsx`)

Tab-based navigation alternative.

## State Management

### Local State

```typescript
const [currentIndex, setCurrentIndex] = useState(2); // Habit screen default
const pagerRef = useRef<PagerView>(null);
```

### Context Integration

The navigation system integrates with:

- **Background Context** (disabled)
- **Debug Context** (active logging)
- **Navigation Preferences Context** (for persistence)

## Performance Optimizations

### Memory Management

- **offscreenPageLimit={1}**: Keeps adjacent screens loaded
- **ScrollView optimization**: Vertical scroll within horizontal swipe
- **Reference management**: Proper ref cleanup

### Animation Performance

- **Native PagerView**: Uses native transitions
- **Overdrag enabled**: Smooth edge behavior
- **Hardware acceleration**: Leverages native performance

## Styling

```typescript
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A", // Dark theme
  },
  pager: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
});
```

## Implementation Status

✅ **Working:**

- Four-screen swipe navigation
- Screen persistence and state management
- Debug logging with comprehensive event tracking
- Dynamic screen headers
- ScrollView integration
- Proper memory management

⚠️ **Disabled Features:**

- Background gradient changes (due to native crashes)
- Navigation persistence across app restarts

❌ **Not Implemented:**

- Deep linking to specific screens
- Navigation gesture customization
- Screen transition animations
- Pull-to-refresh integration

## Usage Examples

### Programmatic Navigation

```typescript
// Navigate to specific screen
pagerRef.current?.setPage(0); // Sleep screen
```

### Screen Detection

```typescript
const onPageSelected = (event: { nativeEvent: { position: number } }) => {
  const index = event.nativeEvent.position;
  const screenName = SCREEN_TITLES[index];

  // Update app state based on screen
  setCurrentIndex(index);
};
```

### Debug Information

```typescript
// Access navigation logger
const logger = useDebugLogger({
  componentName: "SwipeNavigator",
  enableLifecycleLogging: true,
});

// Log custom navigation events
logger.logNavigation("custom_event", fromScreen, toScreen, metadata);
```

## Dependencies

```json
{
  "react-native-pager-view": "^6.x.x",
  "react-native": "0.79.5",
  "expo": "53.0.20"
}
```

## Migration Notes

**From Tab Navigation:**

- Replaced traditional tabs with swipe gestures
- Maintained screen state consistency
- Added comprehensive debug logging

**Background Context:**

- Originally integrated with living gradient backgrounds
- Disabled due to native crashes in background service
- Ready for re-enabling when crashes are resolved

## Troubleshooting

### Common Issues

1. **Screen not updating**: Check `currentIndex` state updates
2. **Swipe not working**: Verify `scrollEnabled={true}` on PagerView
3. **Memory issues**: Adjust `offscreenPageLimit` value
4. **Debug crashes**: Ensure logger is properly initialized

### Performance Tips

- Keep screen components lightweight
- Use React.memo for expensive child components
- Implement proper cleanup in useEffect hooks
- Monitor debug log output for navigation patterns
