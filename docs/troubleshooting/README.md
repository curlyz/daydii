# Daydii Troubleshooting Guide

Comprehensive troubleshooting documentation for common issues encountered in the Daydii mobile application and backend services.

## Table of Contents

- [Quick Diagnostics](#quick-diagnostics)
- [Development Issues](#development-issues)
- [Build & Deployment](#build--deployment)
- [Runtime Issues](#runtime-issues)
- [Performance Problems](#performance-problems)
- [Database Issues](#database-issues)
- [Authentication Problems](#authentication-problems)
- [API & Networking](#api--networking)
- [Animation Issues](#animation-issues)

## Quick Diagnostics

### Health Check Commands

```bash
# Mobile App Health Check
cd apps/mobile
yarn quality-check  # Runs lint, format, type-check

# Backend Health Check
cd apps/backend
yarn lint && yarn type-check

# Full Project Health Check
yarn build  # Builds all workspaces
```

### Common Symptoms & Quick Fixes

| Symptom           | Quick Fix                                     | Detailed Guide                            |
| ----------------- | --------------------------------------------- | ----------------------------------------- |
| App won't start   | Clear Metro cache: `yarn start --clear-cache` | [Development Issues](#development-issues) |
| TypeScript errors | Run `yarn type-check` to see all errors       | [TypeScript Issues](#typescript-issues)   |
| Animation crashes | Check ESLint for worklet violations           | [Animation Issues](#animation-issues)     |
| Build failures    | Check disk space and clear node_modules       | [Build Issues](#build-issues)             |
| Database errors   | Check schema migrations and SQLite status     | [Database Issues](#database-issues)       |

### Environment Verification

```bash
# Check required tools
node --version     # Should be 18.x or 20.x
yarn --version     # Should be 1.22.22
npx expo --version # Should be 53.0.20+

# Check Expo environment
npx expo doctor    # Diagnoses common Expo issues

# Check React Native environment
npx react-native doctor  # Diagnoses RN environment
```

## Development Issues

### Metro Bundle Issues

#### Problem: Metro cache corruption

**Symptoms:**

- Old code still running after changes
- Unexpected bundling errors
- Missing dependencies in bundle

**Solution:**

```bash
# Clear all caches
yarn start --clear-cache --reset-cache

# If that doesn't work, nuclear option:
cd apps/mobile
rm -rf node_modules/.cache
rm -rf .expo
npx expo start --clear
```

#### Problem: Metro can't resolve modules

**Symptoms:**

- `Unable to resolve module` errors
- Import errors for existing files

**Solution:**

```bash
# Check metro.config.cjs resolver settings
cat apps/mobile/metro.config.cjs

# Verify path mapping in tsconfig.json
cat apps/mobile/tsconfig.json

# Common fix: restart Metro with clean cache
yarn start --clear-cache
```

### TypeScript Issues

#### Problem: Path mapping not working

**Symptoms:**

- `Cannot find module '@/components/...'` errors
- IDE not resolving imports

**Solution:**

```json
// Verify tsconfig.json has correct baseUrl and paths
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },
    "strict": false
  }
}
```

#### Problem: Type errors in Drizzle ORM

**Symptoms:**

- Database operation type errors
- Schema type mismatches

**Solution:**

```bash
# Regenerate Drizzle types
cd apps/mobile
npx drizzle-kit generate:sqlite --schema=./src/db/schema.ts

# If using tRPC, regenerate tRPC types too
cd ../backend
yarn type-check
```

### iOS Development Issues

#### Problem: Pod installation failures

**Symptoms:**

- `pod install` fails
- iOS build errors related to native modules

**Solution:**

```bash
cd apps/mobile/ios
rm -rf Pods Podfile.lock
pod repo update
pod install --repo-update

# If still failing, try:
sudo xcode-select --install
pod cache clean --all
```

#### Problem: Simulator issues

**Symptoms:**

- App crashes on iOS simulator
- Simulator won't boot

**Solution:**

```bash
# Reset simulator
xcrun simctl erase all
xcrun simctl boot "iPhone 15 Pro"

# If Xcode issues:
sudo xcode-select --reset
```

### Android Development Issues

#### Problem: Gradle build failures

**Symptoms:**

- Android build fails with Gradle errors
- Out of memory errors during build

**Solution:**

```bash
cd apps/mobile/android
./gradlew clean
./gradlew build --stacktrace

# Increase Gradle memory
echo "org.gradle.jvmargs=-Xmx4096m" >> gradle.properties
```

#### Problem: Metro port conflicts on Android

**Symptoms:**

- `Port 8081 already in use`
- Connection refused errors

**Solution:**

```bash
# Kill processes using port 8081
lsof -ti:8081 | xargs kill -9

# Or use different port
yarn start --port 8082
```

## Build & Deployment

### EAS Build Issues

#### Problem: EAS build failures

**Symptoms:**

- Build fails in EAS cloud
- Different behavior locally vs EAS

**Solution:**

```bash
# Local EAS build for debugging
eas build --platform ios --local
eas build --platform android --local

# Check EAS build logs
eas build:view [build-id]

# Common issues:
# 1. Check eas.json configuration
# 2. Verify app.json/app.config.js
# 3. Check for platform-specific code issues
```

#### Problem: Bundle size too large

**Symptoms:**

- App store rejection for size
- Slow app downloads

**Solution:**

```bash
# Analyze bundle size
cd apps/mobile
npx react-native bundle \
  --platform ios \
  --dev false \
  --entry-file index.js \
  --bundle-output build/main.jsbundle \
  --assets-dest build/ \
  --verbose

# Use bundle analyzer
node scripts/bundle-analyzer.cjs
```

### Deployment Pipeline Issues

#### Problem: Turbo cache issues in CI

**Symptoms:**

- Inconsistent CI builds
- Cache misses in CI

**Solution:**

```yaml
# .github/workflows/ci.yml
- name: Setup Turbo Cache
  uses: actions/cache@v3
  with:
    path: .turbo
    key: ${{ runner.os }}-turbo-${{ github.sha }}
    restore-keys: |
      ${{ runner.os }}-turbo-

# Clear Turbo cache if needed
yarn turbo prune --scope=@daydii/mobile --docker
```

## Runtime Issues

### App Crashes

#### Problem: JavaScript crashes

**Symptoms:**

- App crashes with JS stack trace
- Red screen errors

**Solution:**

```typescript
// Add error boundary
import { ErrorBoundary } from '@/components/utils/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <YourAppContent />
    </ErrorBoundary>
  );
}

// Check error logs
import { logger } from '@/services/logger';
logger.error('Crash details:', error);
```

#### Problem: Native crashes

**Symptoms:**

- App crashes without JS error
- Native stack traces in logs

**Solution:**

```bash
# iOS: Check Xcode console for crash logs
# Android: Check adb logcat
adb logcat | grep "FATAL EXCEPTION"

# Common causes:
# 1. Native module issues
# 2. Memory problems
# 3. Threading issues with Reanimated
```

### Memory Issues

#### Problem: Memory leaks

**Symptoms:**

- App slows down over time
- Memory warnings on iOS
- Android OOM crashes

**Solution:**

```typescript
// Check for common leaks
useEffect(() => {
  const subscription = someObservable.subscribe();

  return () => {
    subscription.unsubscribe(); // Always cleanup
  };
}, []);

// Monitor memory usage
import { MemoryLeakDetector } from "@/services/performance/MemoryLeakDetector.service";

MemoryLeakDetector.startMonitoring();
```

## Performance Problems

### Slow App Performance

#### Problem: JavaScript thread blocking

**Symptoms:**

- UI freezes during operations
- Slow navigation
- Animation stuttering

**Solution:**

```typescript
// Move heavy operations to background
import { runOnJS, runOnUI } from "react-native-reanimated";

// Use InteractionManager for heavy tasks
import { InteractionManager } from "react-native";

InteractionManager.runAfterInteractions(() => {
  // Heavy computation here
});

// Check JavaScript thread usage
import { PerformanceMonitor } from "@/services/performance/PerformanceMonitor.service";
```

#### Problem: Slow database queries

**Symptoms:**

- Long loading times
- UI blocking during data operations

**Solution:**

```typescript
// Check query performance
import { db } from "@/db/database";

const startTime = performance.now();
const result = await db.select().from(sleepProfiles);
const duration = performance.now() - startTime;
console.log(`Query took ${duration}ms`);

// Add indexes for slow queries
await db.run(sql`CREATE INDEX IF NOT EXISTS idx_user_sleep_date 
                 ON sleep_sessions(user_id, sleep_date)`);
```

### Network Performance

#### Problem: Slow API calls

**Symptoms:**

- Long loading times
- Timeout errors

**Solution:**

```typescript
// Enable request/response logging
import { logger } from "@/services/logger";

// Add timeout configuration
const api = new TRPCClient({
  url: API_URL,
  fetch: (url, options) => {
    return fetch(url, {
      ...options,
      signal: AbortSignal.timeout(10000), // 10s timeout
    });
  },
});

// Check network conditions
import NetInfo from "@react-native-community/netinfo";
const netInfo = await NetInfo.fetch();
console.log("Network:", netInfo);
```

## Database Issues

### SQLite Problems

#### Problem: Database corruption

**Symptoms:**

- `database is locked` errors
- `database disk image is malformed`
- App crashes on database operations

**Solution:**

```typescript
// Check database integrity
import { db } from "@/db/database";

try {
  await db.run(sql`PRAGMA integrity_check`);
  console.log("Database integrity OK");
} catch (error) {
  console.error("Database corrupted:", error);

  // Nuclear option: recreate database
  await recreateDatabase();
}

// Backup before migrations
import { DatabaseBackup } from "@/services/database/DatabaseBackup.service";
await DatabaseBackup.createBackup();
```

#### Problem: Migration failures

**Symptoms:**

- App crashes after update
- Database schema mismatches
- Migration rollback needed

**Solution:**

```typescript
// Check migration status
import { getMigrationStatus } from "@/db/migrations";

const status = await getMigrationStatus();
console.log("Current schema version:", status.version);

// Manual migration rollback (use carefully)
import { rollbackToVersion } from "@/db/migrations";
await rollbackToVersion(previousVersion);
```

### Data Synchronization Issues

#### Problem: Sync conflicts

**Symptoms:**

- Data inconsistencies across devices
- Sync errors in logs
- Lost updates

**Solution:**

```typescript
// Check sync status
import { SyncService } from "@/services/sync/SyncService";

const pendingChanges = await SyncService.getPendingChanges();
console.log("Pending sync operations:", pendingChanges.length);

// Force sync resolution
await SyncService.resolveAllConflicts();

// Clear sync queue (use carefully)
await SyncService.clearSyncQueue();
```

## Authentication Problems

### Clerk Authentication Issues

#### Problem: Token expiration

**Symptoms:**

- Sudden 401 errors
- User logged out unexpectedly
- API calls failing

**Solution:**

```typescript
import { useAuth } from "@clerk/clerk-expo";

const { getToken, isSignedIn } = useAuth();

// Check token validity
const token = await getToken();
if (!token && isSignedIn) {
  console.error("Token expired but user still signed in");
  // Force re-authentication
}

// Add token refresh logic
const apiCall = async () => {
  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${await getToken()}` },
    });

    if (response.status === 401) {
      // Force token refresh
      const newToken = await getToken({ skipCache: true });
      // Retry with new token
    }
  } catch (error) {
    console.error("API call failed:", error);
  }
};
```

#### Problem: OAuth callback issues

**Symptoms:**

- Authentication flow doesn't complete
- Stuck on OAuth provider page
- Deep link issues

**Solution:**

```typescript
// Check deep link configuration
// app.json
{
  "expo": {
    "scheme": "daydii",
    "web": {
      "bundler": "metro"
    }
  }
}

// Verify Clerk configuration
import { ClerkProvider } from '@clerk/clerk-expo';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
if (!publishableKey) {
  throw new Error('Missing Clerk publishable key');
}
```

## API & Networking

### tRPC Issues

#### Problem: tRPC client errors

**Symptoms:**

- `TRPCClientError` exceptions
- Type mismatches between client and server
- Procedure not found errors

**Solution:**

```typescript
// Regenerate tRPC types
cd apps/backend
yarn build  # This generates fresh types

cd apps/mobile
yarn type-check  # Verify types match

// Check tRPC client setup
import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from '@daydii/backend';

export const trpc = createTRPCReact<AppRouter>();

// Debug tRPC calls
const utils = trpc.useContext();
utils.invalidate(); // Force refetch
```

#### Problem: Network request failures

**Symptoms:**

- Connection timeout errors
- Network request failed
- No response from server

**Solution:**

```typescript
// Add retry logic
import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});

// Check network connectivity
import NetInfo from "@react-native-community/netinfo";

const handleApiCall = async () => {
  const netInfo = await NetInfo.fetch();

  if (!netInfo.isConnected) {
    throw new Error("No network connection");
  }

  // Proceed with API call
};
```

## Animation Issues

### Reanimated Problems

#### Problem: Worklet crashes

**Symptoms:**

- App crashes when animations run
- `TypeError: Cannot read property` in worklets
- Silent animation failures

**Solution:**

```typescript
// Common worklet errors and fixes

// ❌ BAD: Using non-worklet function
const animatedStyle = useAnimatedStyle(() => {
  const value = someFunction(); // This crashes
  return { opacity: value };
});

// ✅ GOOD: Worklet-safe code
const animatedStyle = useAnimatedStyle(() => {
  'worklet';
  return { opacity: sharedValue.value };
});

// Check ESLint for worklet violations
yarn lint | grep "worklet"
```

#### Problem: Animation performance issues

**Symptoms:**

- Stuttering animations
- Dropped frames
- Memory leaks from animations

**Solution:**

```typescript
// Monitor animation performance
import { useFrameCallback, useSharedValue } from "react-native-reanimated";

const frameCount = useSharedValue(0);
const lastTime = useSharedValue(0);

useFrameCallback((frameInfo) => {
  "worklet";
  frameCount.value++;
  const fps = 1000 / (frameInfo.timestamp - lastTime.value);
  lastTime.value = frameInfo.timestamp;

  if (fps < 50) {
    console.log("Animation dropping frames:", fps);
  }
});

// Optimize animations
const optimizedStyle = useAnimatedStyle(() => {
  "worklet";
  return {
    transform: [
      { translateX: translateX.value }, // Use transforms instead of left/top
      { scale: scale.value },
    ],
  };
}, []); // Empty dependency array for static animations
```

### Layout Animation Issues

#### Problem: Layout animation conflicts

**Symptoms:**

- Unexpected layout jumps
- Animations not smooth
- Component positioning issues

**Solution:**

```typescript
// Use proper layout animation config
import { LayoutAnimation, UIManager, Platform } from "react-native";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Configure layout animations properly
const animateLayoutChange = () => {
  LayoutAnimation.configureNext({
    duration: 300,
    create: { type: "easeInEaseOut", property: "opacity" },
    update: { type: "easeInEaseOut", property: "scaleXY" },
    delete: { type: "easeInEaseOut", property: "opacity" },
  });
};
```

## Getting Help

### Debug Information Collection

When reporting issues, include:

```bash
# Environment info
npx react-native info > debug-info.txt

# Package versions
yarn list --depth=0 >> debug-info.txt

# Recent logs
# iOS: Xcode console logs
# Android: adb logcat | tail -100

# App state
# Include relevant Redux state, database state, etc.
```

### Contact Points

- **Development Team**: Create issue in GitHub repository
- **Technical Documentation**: Check `/docs` directory
- **Performance Issues**: Include performance profiling data
- **Critical Bugs**: Follow emergency escalation process

### Useful Commands Reference

```bash
# Clean everything (nuclear option)
yarn clean
rm -rf node_modules
yarn install

# Reset Expo
rm -rf .expo
npx expo start --clear

# Reset Metro
yarn start --reset-cache --clear-cache

# Reset iOS
cd ios && rm -rf Pods Podfile.lock && pod install

# Reset Android
cd android && ./gradlew clean

# Database debugging
cd apps/mobile/src && sqlite3 daydii.db ".tables"
```
