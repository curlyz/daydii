# Daydii Mobile Development Guide

## Overview

Daydii is a React Native Expo app with a hybrid architecture:

- **SQLite + Drizzle ORM** for offline-first features (sleep, habits, alarms)
- **tRPC + React Query** for online-only features (sports clubs, social)
- **PostHog** for unified analytics and error tracking
- **Clerk** for authentication

## Prerequisites

1. **Node.js 18+** and **Yarn Classic** (`yarn@1.22.22`)
2. **Expo CLI**: `npm install -g @expo/cli`
3. **Expo Go app** on your phone (App Store/Play Store)
4. **Expo account** (create at expo.dev)
5. **iOS Simulator/Android Emulator** or physical device

## Quick Start

### 1. Install Dependencies

```bash
# Install all dependencies (uses Yarn workspaces)
yarn install

# Navigate to mobile app
cd apps/mobile
```

### 2. Environment Setup

```bash
# Copy environment template
cp .env.example .env.local

# Add required environment variables:
# EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
# EXPO_PUBLIC_POSTHOG_API_KEY=phc_...
# EXPO_PUBLIC_BACKEND_URL=http://localhost:8080
```

### 3. Start Development

```bash
# Start Expo development server
yarn start

# Or start with development client
yarn dev

# With tunnel for remote testing
yarn dev:tunnel
```

## Architecture Overview

### Hybrid Data Strategy

**SQLite (Offline-First)**:

- Sleep tracking and profiles
- Smart alarms and wake times
- Habit tracking and streaks
- User preferences and settings
- Navigation state persistence

**tRPC (Online-Only)**:

- Sports community features
- Social club creation/joining
- User discovery and matching
- Real-time notifications
- Analytics sync

### Key Services

```
src/services/
├── analytics/          # PostHog integration
│   ├── PostHog.service.ts
│   ├── events.ts
│   └── index.ts
├── api/                # tRPC hooks and client
│   ├── SimpleAPI.service.ts  # useSportsClubs, useCreateClub
│   └── HabitsAPI.service.ts
├── database/           # SQLite + Drizzle services
│   ├── Alarm.service.ts
│   ├── SmartAlarm.service.ts
│   └── User.service.ts
├── logger/             # Unified logging
│   ├── Logger.service.ts
│   └── index.ts
└── sync/               # Data synchronization
    ├── SyncService.ts
    └── index.ts
```

### Development Commands

```bash
# Code Quality (ALWAYS run before committing)
yarn quality-check      # lint:check + format:check + type-check
yarn lint              # ESLint with auto-fix
yarn format            # Prettier formatting
yarn type-check        # TypeScript compilation

# Development
yarn start             # Expo development server
yarn dev               # Development client
yarn ios               # iOS simulator
yarn android           # Android emulator
yarn web               # Web browser (testing only)

# Building
yarn build             # Export for production
yarn build:dev         # EAS development build
yarn build:dev:ios     # iOS development build
yarn build:dev:android # Android development build
```

## Backend Integration

### tRPC Configuration

The app uses tRPC for type-safe API communication:

```typescript
// Simple usage example
import { useSportsClubs, useCreateClub } from '@/services/api/SimpleAPI.service';

function SportScreen() {
  const { clubs, isLoading, joinClub } = useSportsClubs();
  const createClubMutation = useCreateClub();

  return (
    <ScrollView>
      {clubs.map(club => (
        <ClubCard
          key={club.id}
          club={club}
          onJoin={() => joinClub(club.id)}
        />
      ))}
    </ScrollView>
  );
}
```

### SQLite Database

Local-first features use Drizzle ORM:

```typescript
// Database schema example
export const sleepProfiles = sqliteTable('sleep_profiles', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  profileName: text('profile_name').notNull(),
  targetBedtime: text('target_bedtime').notNull(),
  targetWakeTime: text('target_wake_time').notNull(),
  learningData: text('learning_data', { mode: 'json' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
});
```

## Development Build Setup

### 1. Login to Expo

```bash
npx expo login
```

### 2. Build Development Client

For iOS (requires Apple Developer account):

```bash
yarn build:dev:ios
```

For Android:

```bash
yarn build:dev:android
```

### 3. Install Development Build

- **iOS**: Install via TestFlight (link provided after build)
- **Android**: Download APK from build completion email/dashboard

## Running on Device

### Option 1: Local Network (Recommended)

```bash
yarn dev
```

Scan QR code with your development build app

### Option 2: Tunnel (for different networks)

```bash
yarn dev:tunnel
```

Scan QR code with your development build app

## Troubleshooting

### Can't Connect to Development Server

1. Ensure both devices are on same WiFi
2. Try tunnel mode: `yarn dev:tunnel`
3. Check firewall settings on your computer
4. Verify backend is running at `http://localhost:8080`

### Build Issues

1. **Expo Authentication**: `npx expo whoami`
2. **Build Status**: `eas build:list`
3. **Apple Developer**: Ensure account is configured for iOS builds
4. **Dependencies**: Run `yarn install` and clear Metro cache: `yarn start --clear-cache`

### tRPC Connection Issues

1. **Backend Running**: Ensure backend server is running on port 8080
2. **Network Configuration**: Check iOS simulator uses `localhost`, Android emulator uses `10.0.2.2`
3. **Authentication**: Verify Clerk tokens are being passed correctly
4. **CORS**: Ensure backend allows requests from mobile client

### Database Issues

1. **Schema Changes**: Delete app and reinstall after schema migrations
2. **Type Errors**: Run `yarn type-check` to catch Drizzle type issues
3. **Performance**: Check SQLite operations aren't blocking UI thread

### Animation Issues

1. **react-native-reanimated**: Only use reanimated, never legacy Animated API
2. **Worklet Errors**: Check ESLint for worklet function violations
3. **Direct .value Access**: Use `useAnimatedStyle` instead of direct access in render

## Development Best Practices

### Code Quality Gates

```bash
# ALWAYS run before committing
yarn quality-check

# This runs:
# - ESLint check (no auto-fix)
# - Prettier check (no auto-fix)
# - TypeScript compilation check
```

### Simple Feature Classification

**When adding new features, decide:**

1. **Local SQLite**: Offline-first, user-specific data (sleep, habits)
2. **Remote tRPC**: Online-only, social features (clubs, discovery)
3. **Never Both**: Don't create hybrid sync complexity

### Error Handling

```typescript
// Use unified logger for all logging
import { logger } from '@/services/logger';

try {
  await riskyOperation();
} catch (error) {
  logger.error('Operation failed', error, {
    context: 'user_action',
    userId: user.id,
  });
}
```

### Analytics Tracking

```typescript
// Track user behavior with PostHog
import { analytics } from '@/services/analytics';

analytics.track('sleep_session_completed', {
  duration: 480,
  quality_score: 8.5,
  wake_method: 'smart_alarm',
});
```

## Development Build vs Expo Go

- **Expo Go**: Simple testing, no custom native code
- **Development Build**: Full features, custom native dependencies
- **Recommendation**: Use Development Build for this app (has custom native modules)

## Package Manager

**CRITICAL**: This project uses **Yarn Classic** exclusively:

- Never use `npm install` or `pnpm install`
- Never mix package managers (causes dependency conflicts)
- Always use `yarn` commands consistently
