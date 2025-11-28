# Navigation System

## Overview

The navigation system implements a sophisticated swipe-based interface with a collapsible header design. Users can swipe horizontally between three main screens (Sleep, Habit, Healing) while enjoying smooth transitions and adaptive UI elements.

## Architecture

### SwipeNavigator (`src/navigation/SwipeNavigator.tsx`)

The core navigation component that orchestrates the entire navigation experience:

- **PagerView Integration**: Uses `react-native-pager-view` for smooth horizontal swiping
- **Unified Scrolling**: Single ScrollView at navigator level for consistent scroll behavior
- **Background Management**: Centralized gradient background that covers the full screen
- **Screen State Management**: Tracks current/previous screen indices with context

### CollapsibleHeader (`src/components/CollapsibleHeader.tsx`)

A sophisticated header component that adapts to scroll position:

#### Features

- **Progressive Collapse**: Header shrinks from 120px to 60px as user scrolls
- **Animated Elements**: Logo, title, and subtitle scale and fade during scroll
- **Compact Navigation**: Minimal top nav appears when header fully collapses
- **Instant Updates**: Title/subtitle change immediately on screen swipe (no animations)

#### Animation Details

```typescript
const HEADER_MAX_HEIGHT = 120;
const HEADER_MIN_HEIGHT = 60;
const HEADER_SCROLL_DISTANCE = 60; // Collapse range
```

**Scroll-based Interpolations:**

- Header height: 120px → 60px
- Logo scale: 1.0 → 0.7 → 0 (fade out)
- Title scale: 1.0 → 0.8
- Subtitle scale: 1.0 → 0 (fade out at 50% scroll)
- Header opacity: 1.0 → 0.8 → 0

## Screen Configuration

Each screen is defined in `SCREEN_CONFIG` with:

```typescript
{
  name: 'Sleep',
  component: SleepScreen,
  backgroundType: 'sleep',
  title: 'Sleep',
  subtitle: 'Build better sleep habits',
  hapticPattern: [5]
}
```

### Screen Implementations

All screens follow a simplified structure:

- **No individual backgrounds**: Background handled at navigator level
- **No individual headers**: Header managed by CollapsibleHeader
- **No individual ScrollViews**: Scrolling unified at navigator level
- **Content containers only**: Focus purely on screen content

## Navigation Context

Provides navigation state to child components:

```typescript
interface NavigationContextType {
  currentScreenIndex: number;
  previousScreenIndex: number;
  navigateToScreen: (index: number) => void;
  canNavigateLeft: boolean;
  canNavigateRight: boolean;
  leftScreenName?: string;
  rightScreenName?: string;
}
```

## User Experience

### Gesture Interactions

- **Horizontal Swipe**: Navigate between screens
- **Vertical Scroll**: Collapse/expand header
- **Haptic Feedback**: Screen-specific vibration patterns on navigation

### Visual Feedback

- **Background Transitions**: Smooth gradient changes between screens
- **Header Animations**: Progressive collapse/expand with scroll
- **Dots Animation**: Brief highlight on screen changes (currently disabled)

### Performance Optimizations

- **Preloading**: `offscreenPageLimit={1}` preloads adjacent screens
- **Native Driver**: All animations use native driver where possible
- **Event Throttling**: Scroll events throttled to 16ms for 60fps

## Implementation History

### Phase 1: Basic Swipe Navigation

- Removed tab-based navigation
- Implemented PagerView for horizontal swiping
- Added background gradient management

### Phase 2: Header Evolution

- Created ScreenHeader with navigation arrows
- Moved header to navigator level for consistency
- Added animated title/subtitle transitions

### Phase 3: Collapsible Design

- Implemented unified ScrollView architecture
- Created scroll-based header collapse animations
- Added compact top navigation for collapsed state
- Fixed spacing issues and removed duplicate margins

### Phase 4: Polish & Optimization

- Removed text transition animations to prevent double fades
- Optimized spacing between header and content
- Ensured instant title updates on screen changes

## Key Design Decisions

### Unified Scrolling

**Why**: Enables header to respond to content scrolling consistently across all screens.
**Implementation**: Single ScrollView in SwipeNavigator with scroll event handling.

### Instant Title Updates

**Why**: Screen changes should feel immediate, not animated.
**Implementation**: Removed useEffect-based text transitions from CollapsibleHeader.

### Progressive Header Collapse

**Why**: Maximizes content space while maintaining navigation context.
**Implementation**: Multiple interpolated animations based on scroll position.

### Native Platform Integration

**Why**: Leverages platform-specific capabilities for better UX.
**Implementation**: iOS haptic feedback, optimized scroll performance.

## Future Considerations

### Potential Enhancements

- **Deep Linking**: URL-based navigation for specific screens
- **Accessibility**: VoiceOver/TalkBack optimization for header states
- **Landscape Support**: Adaptive layout for different orientations
- **Animation Customization**: User-configurable transition speeds

### Performance Monitoring

- **Scroll Performance**: Monitor frame drops during header animations
- **Memory Usage**: Track impact of preloaded screens
- **Gesture Responsiveness**: Ensure <100ms response times for swipes

## Related Files

- `src/navigation/SwipeNavigator.tsx` - Main navigation controller
- `src/components/CollapsibleHeader.tsx` - Adaptive header component
- `src/contexts/BackgroundContext.tsx` - Background state management
- `src/screens/SleepScreen.tsx` - Sleep habit configuration
- `src/screens/HabitScreen.tsx` - Habit tracking interface
- `src/screens/HealingScreen.tsx` - Wellness and mindfulness content
