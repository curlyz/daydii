# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Rise** is a React Native mobile app built with Expo that focuses on smart alarm systems, sleep tracking, habit building, and sports club discovery. It's an all-in-one wellness platform with sophisticated UI animations and offline-first architecture.

## Core Technologies

- **Framework**: React Native (0.79.5) with Expo (53.0.20)
- **Language**: TypeScript with relaxed strictness
- **Database**: SQLite with Drizzle ORM for local-first architecture + tRPC for online-only features
- **State Management**: React Context (BackgroundContext, ModalNavigationContext, NavigationPreferencesContext)
- **Navigation**: Custom swipe-based navigation with react-native-pager-view
- **Animations**: react-native-reanimated (3.17.4) + react-native-skia for advanced effects
- **Storage**: expo-sqlite for local data, tRPC backend for online-only features

## Development Commands

```bash
# Start development (DO NOT RUN - user already has it running)
npm run dev              # Expo development client
npm run dev:tunnel       # With tunnel for physical devices

# Platform-specific
npm run ios             # iOS simulator
npm run android         # Android emulator
npm run web             # Web browser (testing only)

# Code Quality (ALWAYS run before committing)
npm run quality-check   # Runs lint:check + format:check + type-check
npm run lint            # ESLint with auto-fix
npm run lint:check      # ESLint check only
npm run format          # Prettier format
npm run format:check    # Prettier check only
npm run type-check      # TypeScript compilation check
npm run type-check:watch # TypeScript watch mode

# Building
npm run build           # Expo export for web
npm run build:dev       # EAS development build
npm run build:dev:ios   # iOS development build
npm run build:dev:android # Android development build
```

**CRITICAL**: Always run `npm run quality-check` before committing. No tests are configured yet.

## Analytics & Tracking

**PostHog Integration**: The app uses PostHog for product analytics, user behavior tracking, feature flags, and session replay. This replaces the previous complex enterprise logging system.

**Key Events Tracked**:

- Sleep session analytics (duration, quality, wake methods)
- Habit completion and streak tracking
- Navigation patterns and screen engagement
- Feature usage and interaction patterns
- Error tracking and performance insights

## Architecture Highlights

### Smart Navigation System

- **Custom Swipe Navigation**: Uses PagerView with 4 main screens (Sleep, Focus, Habit, Sport)
- **Navigation Persistence**: SQLite-based system remembers last screen and tracks usage analytics
- **Context-Driven**: NavigationContext provides screen state to all components
- **Scroll-to-Top**: Automatic scroll reset when switching screens

### Sophisticated Background System

- **Dynamic Gradients**: BackgroundContext manages living, animated gradients
- **Brightness-Filtered Palettes**: Automatically filters colors by brightness for dark theme consistency
- **Animation Types**: heartbeat, wave, wind, breathing animations
- **Screen-Specific**: Each screen has its own gradient theme

### Database Architecture (Hybrid: SQLite + tRPC)

**Local SQLite tables** in `src/db/schema.ts` (offline-first):

- **sleepProfiles**: Smart sleep profiling (replaces traditional alarms)
- **smartAlarms**: AI-generated wake times based on sleep patterns
- **alarms**: Legacy alarm support
- **habits**: Habit tracking with streaks
- **sleepSessions**: Detailed sleep analytics
- **syncStatus**: Local data state management

**Online-only features** via tRPC (`src/services/api/SimpleAPI.service.ts`):

- **Sports Community**: Club discovery, joining, basic CRUD operations
- **Future**: AI-powered insights, social features, leaderboards

### Component System (Glass Design)

Comprehensive glass morphism component library in `src/components/`:

- All components prefixed with "Glass" (GlassButton, GlassModal, etc.)
- Consistent theming through `useUIColors` hook
- Advanced animations with Skia canvas integration

### Modal Navigation

- **ModalNavigator**: Sophisticated modal presentation system
- **Context-Based**: useModalNavigation for presenting/dismissing modals
- **Full-Screen Support**: Seamless modal transitions

## TypeScript Configuration

- **Relaxed Strictness**: `strict: false` for faster development
- **Path Mapping**: `@/*` aliases for clean imports
- **Type Safety**: Custom types for database schema, contexts, and components

## Code Style & Patterns

### Import Organization

```typescript
// External libraries first
import React from 'react';
import { View, StyleSheet } from 'react-native';

// Internal imports with path mapping
import { useBackground } from '@/contexts/BackgroundContext';
import GlassButton from '@/components/GlassButton';
```

### Component Patterns

- **Functional Components**: All components use function syntax
- **Custom Hooks**: Extensive use of custom hooks for logic separation
- **Memoization**: React.memo and useMemo for performance optimization
- **Context Integration**: Most components consume background/navigation contexts

### Database Patterns

- **Drizzle ORM**: Type-safe SQL with `src/db/schema.ts` for offline features
- **Hook-Based**: Database operations wrapped in custom hooks (`useAlarms`, `useDatabase`)
- **Offline-First**: Local SQLite for core features, tRPC for online-only features
- **Simple API Integration**: `SimpleAPI.service.ts` provides tRPC hooks (`useSportsClubs`, `useCreateClub`)

### Animation Patterns

- **Native Driver**: Always use `useNativeDriver: true` where possible
- **Reanimated**: Complex animations use react-native-reanimated
- **Skia Integration**: Advanced graphics use @shopify/react-native-skia

## Key Architectural Decisions

### Swipe Navigation vs Tab Navigation

- Custom swipe-based navigation for smooth UX
- No traditional tab bar - uses collapsible header with screen indicators
- Screen persistence remembers user's last location

### Glass Morphism Design System

- **Consistent visual language** across all components
- **Dynamic color adaptation** based on background gradients
- **Performance-optimized** with proper memoization

**Advanced Glassmorphism Chart System:**

- **GlassChartContainer**: Sophisticated chart wrapper component
  - **Dynamic blur backgrounds** using `expo-blur` for depth
  - **Chapter-adaptive theming** that blends with story progression
  - **Interactive micro-animations**: breathing effects, press feedback
  - **Haptic feedback** on all user interactions
  - **Shimmer effects** synchronized with narrative context
  - **Spring physics** for premium feel interactions

### Smart Alarm Architecture

- **Sleep Profiles**: Replace traditional alarms with AI-driven wake times
- **Adaptive Learning**: System learns user's sleep patterns over time
- **Legacy Support**: Traditional alarms still supported for compatibility

### Context-Heavy State Management

- **BackgroundContext**: Manages dynamic gradients and screen themes
- **ModalNavigationContext**: Handles modal presentation/dismissal
- **NavigationPreferencesContext**: User navigation settings and persistence

## Platform-Specific Considerations

### iOS

- Background audio processing for alarm functionality
- HealthKit integration ready (permissions configured)
- Full-screen intent handling for alarms

### Android

- Wake lock permissions for reliable alarms
- Foreground service capabilities
- Edge-to-edge display support

## Performance Optimization

- **Reanimated**: Use for complex animations
- **Native Driver**: Enabled for most animations
- **Memoization**: Extensive use of React.memo, useMemo, useCallback
- **Lazy Loading**: Screens and components load on demand
- **SQLite**: Local-first data with Supabase sync for performance

## Common Development Patterns

### Adding a New Screen

1. Create component in `src/screens/`
2. Add to `SCREEN_CONFIG` in `SwipeNavigator.tsx`
3. Define background gradient in `BackgroundContext.tsx`

### Adding Glass Components

1. Follow naming pattern: `Glass[ComponentName].tsx`
2. Use `useUIColors()` for theming
3. Implement consistent props interface
4. Export from `src/components/index.ts`

### Adding Chart Visualizations

1. **Wrap with GlassChartContainer**: Use glassmorphism wrapper
2. **Pass chapter color**: Use `chapterColor` prop for theme adaptation
3. **Implement animations**: Use `react-native-reanimated` exclusively
4. **Add haptic feedback**: Use `expo-haptics` for interactions
5. **Follow chart patterns**: Reference existing Sleep chart components

### Database Operations

1. Define schema in `src/db/schema.ts`
2. Create service in `src/db/services/`
3. Wrap in custom hook in `src/db/hooks/`
4. Add sync logic for Supabase integration

## File Structure Key Areas

- `src/screens/`: Main screen components (Sleep, Focus, Habit, Sport)
- `src/components/`: Glass design system components
  - `src/components/ui/layout/GlassChartContainer.tsx`: Advanced glassmorphism chart wrapper
  - `src/components/sleep/`: Sleep visualization chart components
- `src/contexts/`: React contexts for global state
- `src/db/`: Database schema, services, and hooks
- `src/navigation/`: Custom navigation system
- `src/services/`: Business logic services (includes analytics and notifications)
- `src/hooks/`: Reusable custom hooks (includes analytics)
  - `src/hooks/useChapterColor.hook.ts`: Chapter color management for chart theming
- `src/types/`: TypeScript type definitions

### Analytics Structure

- `src/services/analytics/`: PostHog integration and event definitions
- `src/hooks/useAnalytics.hook.ts`: React hooks for tracking user events

### Sleep Chart Visualization System

**Chart Components (6 types):**

1. **SleepRiverTimeline**: Flowing river visualization with animated water flow
2. **SleepLandscape**: Mountain terrain charts with drifting clouds
3. **SleepMandala**: Circular pattern visualization with rotation animations
4. **SleepWavePatterns**: Wave rhythm analysis with multiple flowing patterns
5. **SleepArchitecture**: Building structure charts for habit progression
6. **SleepGarden**: Growth visualization with plant stage animations

**Technical Implementation:**

- **SVG-based graphics** using `react-native-svg`
- **Advanced animations** with `react-native-reanimated` (no legacy Animated API)
- **Chapter-specific theming** that adapts to story progression
- **Interactive elements** with haptic feedback
- **Mock data generation** for development and testing
- **Performance optimized** with proper memoization patterns

### Notification Structure

- `src/services/notifications/`: Notification service and alarm management
- `src/services/database/SmartAlarm.service.ts`: Smart alarm logic with real notifications

## Development Notes

- **Notifications**: Smart alarm system fully implemented with expo-notifications
- **No Tests**: Test suite not yet configured (`echo 'No tests configured'`)
- **ESLint**: Configured with React Native specific rules
- **Chart System**: All sleep visualizations use glassmorphism containers with chapter-adaptive theming
- **Animation Architecture**: Exclusive use of `react-native-reanimated` - legacy `Animated` API is banned
- **Prettier**: Integrated for code formatting
- **TypeScript**: Relaxed config for rapid development
- **Package Manager**: npm (no yarn.lock present)

## Critical Integration Points

### Supabase Integration

- Real-time subscriptions for live data
- File storage for user-generated content
- Authentication system ready for implementation

### Expo Configuration

- Push notifications configured
- Camera/microphone permissions for sleep analysis
- Background processing for alarm reliability

### Native Modules

- expo-haptics for tactile feedback
- expo-sensors for device motion detection
- expo-sqlite for local database storage
