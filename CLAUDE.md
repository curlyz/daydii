# CLAUDE.md

# Do not start dev server, or `start` server

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Daydii** (formerly "Wake Up") is a React Native mobile wellness application built with Expo that combines smart alarm systems, sleep tracking, habit building, focus sessions, and sports community discovery. The app demonstrates modern mobile architecture patterns with sophisticated animations, offline-first architecture, and a subscription-based business model.

## Monorepo Structure

This is a **Turborepo monorepo** with the following structure:

- `apps/mobile/` - React Native Expo app (main application)
- `packages/` - Shared packages (currently empty, reserved for future backend/UI components)
- Root-level Turbo configuration manages builds across workspaces

## Technology Stack

### Core Technologies

- **Framework**: React Native 0.79.5 with Expo 53.0.20
- **Language**: TypeScript with relaxed strictness (`strict: false`)
- **Package Manager**: **Yarn Classic** (`yarn@1.22.22`) - enforced across project
- **Build System**: Turborepo for monorepo orchestration
- **Database**: SQLite with Drizzle ORM for local-first architecture
- **State Management**: React Context (Background, ModalNavigation, NavigationPreferences)
- **Animations**: react-native-reanimated 3.17.4 (mandatory - no legacy Animated API)
- **Navigation**: Custom swipe-based navigation with react-native-pager-view

### Authentication & Payments

- **Authentication**: Clerk OAuth (Google, Apple, Discord)
- **Subscriptions**: RevenueCat (Native iOS/Android payments)
- **Analytics**: PostHog for product analytics and user behavior tracking

## Development Commands

**Root-level commands (Turborepo):**

```bash
# Build all workspaces
yarn build

# Development (starts all apps)
yarn dev

# Code quality across all workspaces
yarn lint           # Run linting
yarn format         # Format code
yarn type-check     # TypeScript compilation check
yarn test           # Run tests
yarn clean          # Clean build artifacts
```

**Mobile app specific commands:**

```bash
cd apps/mobile

# Development
yarn start          # Expo development server
yarn dev            # Expo development client (DO NOT RUN - user already has dev running)
yarn dev:tunnel     # Dev client with tunnel for physical devices

# Platform-specific
yarn ios            # iOS simulator
yarn android        # Android emulator
yarn web            # Web browser (testing only)

# Code quality (ALWAYS run before committing)
yarn quality-check  # Runs lint:check + format:check + type-check
yarn lint           # ESLint with auto-fix
yarn lint:check     # ESLint check only
yarn format         # Prettier format
yarn format:check   # Prettier check only
yarn type-check     # TypeScript compilation check
yarn type-check:watch # TypeScript watch mode

# Building & EAS
yarn build          # format + lint + type-check + expo export
yarn build:dev      # EAS development build
yarn build:dev:ios  # iOS development build
yarn build:dev:android # Android development build
```

**CRITICAL**: Always run `yarn quality-check` in the mobile app before committing. Test suite not yet configured.

## Architecture Highlights

### Advanced Navigation System

- **Custom Swipe Navigation**: PagerView-based navigation with 4 main screens (Sleep, Focus, Habit, Sport)
- **Navigation Persistence**: SQLite-based system remembers last screen and tracks analytics
- **Context-Driven**: NavigationContext provides screen state, scrolling, and navigation functions
- **Scroll-to-Top**: Automatic scroll reset when switching screens
- **Haptic Feedback**: Configurable haptic feedback on navigation

### Sophisticated Background System

- **Living Gradients**: `LivingGradient` component with animated, dynamic gradients
- **Brightness-Filtered Palettes**: Automatically filters colors by brightness for dark theme
- **Animation Types**: heartbeat, wave, wind, breathing animations for ambient background effects
- **Screen-Specific Themes**: Each screen has its own gradient theme defined in `SCREEN_CONFIG`

### Glass Morphism Design System

- **Comprehensive Component Library**: All UI components prefixed with "Glass" (GlassButton, GlassModal, etc.)
- **Consistent Theming**: `useUIColors` hook provides dynamic color adaptation
- **Performance-Optimized**: Proper memoization and efficient rendering
- **Skia Integration**: Advanced graphics and animations using @shopify/react-native-skia

### Database Architecture (Drizzle ORM)

**Core Tables in `src/db/schema.ts`:**

- `sleepProfiles` - Smart sleep profiling with AI learning (replaces traditional alarms)
- `smartAlarms` - AI-generated wake times based on sleep patterns and learning data
- `alarms` - Legacy alarm support for manual alarms
- `habits` - Habit tracking with streaks and completion analytics
- `activities` - Community sports activities and participation
- `sleepSessions` - Detailed sleep analytics and quality tracking
- `syncStatus` - Local data state management

**Database Patterns:**

- Type-safe SQL with Drizzle ORM and auto-generated TypeScript types
- Hook-based database operations (`useAlarms`, `useDatabase`)
- Offline-first architecture with cloud sync via `syncStatus` table
- Foreign key relationships with cascade delete for data integrity

### Animation Architecture

**CRITICAL ANIMATION RULES:**

- **ONLY use react-native-reanimated** - legacy `Animated` API is banned via ESLint
- **Worklet Safety**: ESLint rules prevent JS functions in worklets (prevents crashes)
- **Direct .value Access**: Accessing shared values directly in render is banned via ESLint
- **Use useAnimatedStyle**: For animated styles that depend on shared values
- **Native Driver**: Always enabled for performance where possible

**Animation Patterns:**

```typescript
// ✅ CORRECT: Use useAnimatedStyle for animated values
const animatedStyle = useAnimatedStyle(() => ({
  opacity: opacity.value,
}));

// ❌ WRONG: Direct .value access in render
<View style={{ opacity: opacity.value }} />

// ✅ CORRECT: Import from centralized wrapper
import { AnimatedScrollView } from '@/components/utils/animatedComponents';

// ❌ WRONG: Direct import from react-native
import { Animated } from 'react-native';
```

## Code Style & Quality

### TypeScript Configuration

- **Relaxed Strictness**: `strict: false` for faster development
- **Path Mapping**: `@/*` aliases for clean imports from `src/`
- **Auto-generated Types**: Database schema generates TypeScript types
- **Type Safety**: Custom types for contexts, database, and components

### ESLint Configuration (Strict)

- **React Native Reanimated**: Specific rules to prevent worklet crashes
- **Import Restrictions**: Banned legacy Animated API imports
- **Render Safety**: Prevents direct shared value access during render
- **React Hooks**: Enforces hooks rules and dependency arrays
- **TypeScript**: No explicit `any`, unused variable warnings

### Import Organization

```typescript
// External libraries first
import React from "react";
import { View, StyleSheet } from "react-native";

// Internal imports with path mapping
import { useBackground } from "@/contexts/Background.context";
import GlassButton from "@/components/ui/buttons/GlassButton";
```

### Component Patterns

- **Functional Components**: All components use function syntax with hooks
- **Context Integration**: Most components consume background/navigation contexts
- **Memoization**: Heavy use of React.memo, useMemo, useCallback for performance
- **Custom Hooks**: Logic separation through custom hooks (database, analytics, UI)

## Key Architectural Decisions

### Smart Sleep vs Traditional Alarms

- **Sleep Profiles**: Replace traditional alarms with AI-driven wake times
- **Adaptive Learning**: System learns user sleep patterns over time in `learningData`
- **Dynamic Scheduling**: `smartAlarms` table creates contextual wake times
- **Legacy Compatibility**: Traditional `alarms` table still supported

### Context-Heavy State Management

- **BackgroundContext**: Manages dynamic gradients and screen themes
- **ModalNavigationContext**: Handles modal presentation/dismissal
- **NavigationPreferencesContext**: User navigation settings and persistence
- **MusicPlayerContext**: Audio playback state and controls

### Analytics Integration (PostHog)

- **Product Analytics**: User behavior tracking and feature usage
- **Event Tracking**: Sleep sessions, habit completions, navigation patterns
- **Performance Insights**: Error tracking and app performance metrics
- **Replacement for Legacy Logging**: Simplified enterprise-grade analytics

## Platform-Specific Considerations

### iOS

- **Background Audio**: Configured for alarm functionality
- **HealthKit Integration**: Ready for health data integration
- **Full-screen Alarms**: Wake lock and intent handling
- **Native Entitlements**: Configured in `Rise.entitlements`

### Android

- **Foreground Services**: Background alarm reliability
- **Wake Lock Permissions**: Reliable alarm functionality
- **Edge-to-Edge Display**: Modern Android UI patterns

## File Structure Patterns

### Core Directories

- `src/screens/` - Main screen components (Sleep, Focus, Habit, Sport)
- `src/components/` - Glass design system and reusable components
- `src/contexts/` - React contexts for global state management
- `src/db/` - Database schema, services, hooks, and migrations
- `src/navigation/` - Custom navigation system implementation
- `src/services/` - Business logic services (analytics, audio, data)
- `src/hooks/` - Reusable custom hooks and utilities

### Adding New Components

**Glass Design System Components:**

1. Follow naming: `Glass[ComponentName].tsx`
2. Use `useUIColors()` for consistent theming
3. Implement standard props interface (style, children, etc.)
4. Export from `src/components/index.ts`
5. Add to component library documentation

**New Screens:**

1. Create in `src/screens/[ScreenName].screen.tsx`
2. Add to `SCREEN_CONFIG` in `SwipeNavigator.tsx`
3. Define background gradient in `BackgroundContext.tsx`
4. Add navigation analytics tracking

**Database Operations:**

1. Define schema in `src/db/schema.ts` with proper types
2. Create service in `src/db/services/[ServiceName].service.ts`
3. Wrap in custom hook in `src/db/hooks/use[EntityName].ts`
4. Add proper database operations with Drizzle ORM

## Performance Optimization

### React Native Optimization

- **Reanimated**: Mandatory for all animations (60fps on UI thread)
- **Native Driver**: Enabled where possible for smooth animations
- **Memoization**: Extensive use of React.memo, useMemo, useCallback
- **Lazy Loading**: Screens and heavy components load on demand
- **Image Optimization**: expo-image for efficient image handling

### Database Performance

- **SQLite Local-First**: Fast local operations with background sync
- **Connection Pooling**: Drizzle ORM manages connections efficiently
- **Indexed Queries**: Strategic database indexes for common queries
- **Batch Operations**: Sync operations are batched for efficiency

## Business Model Integration

### Subscription Architecture

- **RevenueCat Integration**: Native payment processing
- **Tier-based Features**: Free, Premium ($4.99/month), Pro ($9.99/month)
- **Feature Gating**: Intelligent premium access control
- **Purchase Restoration**: Seamless subscription recovery

### Analytics & Insights

- **PostHog Events**: User behavior, feature adoption, conversion tracking
- **Business Intelligence**: MRR, churn rate, LTV calculations
- **Performance Monitoring**: Error rates, app performance metrics

## Critical Development Notes

### Package Manager Enforcement

- **Yarn Classic Only**: Project enforces `yarn@1.22.22` usage
- **No Mixed Managers**: Both yarn.lock and package-lock.json would be a critical error
- **Workspace Support**: Yarn workspaces for monorepo dependencies

### Git Safety & Workflow

- **Husky Pre-commit**: Runs lint-staged quality checks
- **Lint-staged**: Automatic formatting and linting on mobile app files
- **Turbo Caching**: Build outputs cached for faster rebuilds

### Testing Strategy

- **No Test Suite**: Tests not yet configured (`echo 'No tests configured'`)
- **Manual Testing**: Debug interfaces for real-time feature testing
- **Integration Testing**: Cross-service validation through debug tools

## Troubleshooting Common Issues

### Animation Crashes

- **Worklet Errors**: Check ESLint for worklet function violations
- **Direct .value Access**: Use useAnimatedStyle instead of direct access
- **Legacy Animated**: Ensure react-native-reanimated imports, not react-native

### Build Issues

- **Metro Cache**: Clear with `yarn start --clear-cache`
- **iOS Pod Issues**: `cd ios && pod install --repo-update`
- **Type Errors**: Run `yarn type-check` for detailed TypeScript errors

### Navigation Problems

- **Screen Not Persisting**: Check NavigationPreferences context initialization
- **Scroll Issues**: Verify AnimatedScrollView ref management in SwipeNavigator
- **Background Not Updating**: Ensure BackgroundContext receives proper screen changes

## Security Considerations

### Data Protection

- **Local Encryption**: SQLite database encryption for sensitive data
- **JWT Handling**: Secure token storage and refresh patterns
- **Data Validation**: Client-side validation with proper TypeScript types
- **Input Validation**: Both client and server-side data validation

### Privacy Compliance

- **Data Minimization**: Only collect necessary user data
- **Consent Management**: Clear user consent for analytics and features
- **Data Export**: User data export capabilities for GDPR compliance

---

## Summary

Daydii represents a sophisticated React Native application with enterprise-grade architecture, advanced animations, and modern development practices. The codebase emphasizes type safety, performance optimization, and maintainable patterns while delivering a premium user experience through glassmorphism design and smart automation features.

**Key Success Factors:**

- Always use react-native-reanimated (never legacy Animated)
- Follow the Glass design system patterns
- Maintain offline-first database architecture
- Leverage context-driven state management
- Ensure quality checks pass before commits

**Package Manager**: Yarn Classic (`yarn@1.22.22`)  
**Main Branch**: Not specified (check current branch)  
**Development Status**: Production-ready with active development
