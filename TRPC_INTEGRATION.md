# tRPC Integration Guide for Daydii

This document outlines the tRPC integration strategy for the Daydii React Native app, maintaining our offline-first approach while adding selective online features.

## 🎯 Philosophy: Simple Feature Classification

**No complex sync or hybrid approaches.** Each feature is either:

- ✅ **Offline-First**: Lives entirely in SQLite, no network dependency
- 🌐 **Online-Only**: Lives entirely on server, requires network connection

No syncing, no conflict resolution, no complicated hybrid states.

## 📱 Offline-First Features (Core App)

These features remain 100% local and work without any network connection:

### Sleep & Alarms

- ✅ Smart alarm scheduling & notifications
- ✅ Sleep session recording
- ✅ Local sleep analytics & insights
- ✅ Sleep profile management
- ✅ Alarm sound & vibration settings

### Habit Tracking

- ✅ Habit creation & completion
- ✅ Streak calculations
- ✅ Local progress tracking
- ✅ Habit reminders & notifications
- ✅ Personal habit analytics

### UI & Navigation

- ✅ Screen navigation & preferences
- ✅ Background gradients & themes
- ✅ App settings & customization
- ✅ Glass morphism components

### Why Offline-First?

- **Reliability**: Core features always work
- **Performance**: Instant response times
- **Privacy**: Data stays on device
- **Battery**: No network usage for core features

## 🌐 Online-Only Features (Enhanced Experience)

These features require network connection and live entirely on the server:

### Sports Community

- 🌐 Club discovery & browsing
- 🌐 Joining/leaving clubs
- 🌐 Club member management
- 🌐 Community events & activities

### Social Features (Future)

- 🌐 Achievement sharing
- 🌐 Leaderboards
- 🌐 Friend connections
- 🌐 Community challenges

### AI-Powered Insights (Future)

- 🌐 Server-side sleep analysis
- 🌐 Personalized recommendations
- 🌐 Cross-user pattern analysis
- 🌐 Advanced analytics dashboard

### Why Online-Only?

- **Shared Data**: Community features need real-time shared state
- **Processing Power**: AI analysis requires server resources
- **Data Privacy**: Users choose what to share
- **Feature Gating**: Premium features can be server-controlled

## 🏗️ Technical Implementation

### Project Structure

```
apps/
├── mobile/                 # React Native App
│   ├── src/services/
│   │   ├── database/      # Offline-first services (SQLite)
│   │   └── api/           # Online-only services (tRPC)
│   └── src/lib/trpc.ts    # tRPC client config
├── backend/               # tRPC Backend
│   └── src/trpc/routers/  # Online feature endpoints
└── packages/
    └── shared-types/      # TypeScript types
```

### Offline Services (Existing)

```typescript
// Example: apps/mobile/src/services/database/Habit.service.ts
export class HabitService {
  // 100% local - no network calls
  static async createHabit(habitData) {
    return await db.insert(habitsTable).values(habitData);
  }

  static async completeHabit(habitId) {
    // Update local database immediately
    return await db
      .update(habitsTable)
      .set({
        totalCompletions: sql`${habitsTable.totalCompletions} + 1`,
        currentStreak: sql`${habitsTable.currentStreak} + 1`,
      })
      .where(eq(habitsTable.id, habitId));
  }
}
```

### Online Services (New)

```typescript
// Example: apps/mobile/src/services/api/SportsAPI.service.ts
export function useSportsClubs() {
  // 100% online - requires network
  const clubsQuery = trpc.sports.getClubs.useQuery(undefined, {
    enabled: isOnline, // Only run when online
    retry: false, // Don't retry - either works or doesn't
  });

  const joinClubMutation = trpc.sports.joinClub.useMutation();

  return {
    clubs: clubsQuery.data || [],
    isLoading: clubsQuery.isLoading,
    error: clubsQuery.error,
    joinClub: joinClubMutation.mutate,
  };
}
```

### Clear Feature Boundaries

```typescript
// In components - clear separation
function HabitsScreen() {
  // Offline features - always available
  const { habits, createHabit } = useLocalHabits();

  return (
    <View>
      <LocalHabitsList habits={habits} />
      <CreateHabitButton onPress={createHabit} />
    </View>
  );
}

function CommunityScreen() {
  const { isOnline } = useConnectionState();

  if (!isOnline) {
    return <OfflineMessage message="Community features require internet connection" />;
  }

  // Online features - only when connected
  const { clubs, joinClub } = useSportsClubs();

  return (
    <View>
      <ClubsList clubs={clubs} onJoinClub={joinClub} />
    </View>
  );
}
```

## 📋 Implementation Status

### ✅ Completed

- [x] tRPC backend setup with simplified routes
- [x] Monorepo type sharing (`packages/shared-types`)
- [x] React Native tRPC client configuration
- [x] TRPCProvider integration with Clerk auth
- [x] Network connectivity monitoring
- [x] Basic sports community API example
- [x] **Removed complex sync service** (not needed for offline-first)
- [x] **Simplified API services** to online-only pattern (`SimpleAPI.service.ts`)
- [x] **Updated mobile app docs** to reflect offline/online split
- [x] **Removed redundant database models** (SyncOperation, SportClubMember, Notification, UserSetting)
- [x] **Simplified BusinessLogic service** to use ClubMembership model
- [x] **Removed enterprise documentation system** (not used by mobile)
- [x] **Removed TightlyCoupled routes** (over-engineered for mobile)

### 🎯 Architecture Successfully Simplified

The implementation now **perfectly follows** the "Simple Feature Classification" philosophy:

- **Offline-First**: Sleep, habits, alarms live entirely in mobile SQLite
- **Online-Only**: Sports community uses simple tRPC calls (`useSportsClubs`, `useCreateClub`)
- **No Complex Sync**: Zero sync operations, zero hybrid states

### 📅 Future Phases

- [ ] Enhanced sports community features (tournaments, events)
- [ ] Optional AI insights (server-side sleep analysis)
- [ ] Social features (achievements sharing, leaderboards)

## 🎨 User Experience Patterns

### Graceful Online Feature Handling

```typescript
function OnlineFeatureWrapper({ children, featureName }) {
  const { isOnline } = useConnectionState();

  if (!isOnline) {
    return (
      <View style={styles.offlineContainer}>
        <Text style={styles.offlineTitle}>📶 {featureName} Requires Internet</Text>
        <Text style={styles.offlineMessage}>
          Connect to WiFi or mobile data to access this feature
        </Text>
      </View>
    );
  }

  return children;
}

// Usage
<OnlineFeatureWrapper featureName="Sports Community">
  <SportsClubsList />
</OnlineFeatureWrapper>
```

### Feature Discovery

```typescript
function FeaturePromotion() {
  const { isOnline } = useConnectionState();

  return (
    <Card style={styles.promoCard}>
      <Text style={styles.promoTitle}>🌟 Discover Sports Communities</Text>
      <Text style={styles.promoDescription}>
        Find local sports clubs and join activities in your area
      </Text>
      {isOnline ? (
        <Button title="Explore Clubs" onPress={navigateToSports} />
      ) : (
        <Text style={styles.offlineNote}>
          Connect to internet to explore community features
        </Text>
      )}
    </Card>
  );
}
```

## 🔧 Development Guidelines

### Offline Services

- Use SQLite + Drizzle ORM
- No network calls
- Immediate responses
- Store in `src/services/database/`

### Online Services

- Use tRPC hooks
- Require network connection
- Handle loading states
- Store in `src/services/api/`

### Component Patterns

- Clearly separate offline vs online components
- Use `OnlineFeatureWrapper` for network-dependent features
- Provide helpful offline messages
- Never mix offline and online data in same component

## 🚀 Benefits of This Approach

### For Users

- **Core features always work** (habits, sleep, alarms)
- **Enhanced features when connected** (community, AI insights)
- **Clear expectations** - no confusing sync states
- **Fast performance** - no waiting for sync

### For Developers

- **Simple mental model** - feature is either local or remote
- **No sync complexity** - no conflict resolution needed
- **Easy debugging** - clear data flow
- **Gradual enhancement** - add online features incrementally

### For Product

- **Reliable core experience** - users can depend on core features
- **Premium online features** - create value for connected users
- **Data sovereignty** - users control what goes online
- **Competitive advantage** - works offline when competitors don't

## 📊 Performance Considerations

### Offline Features

- ✅ Instant response times
- ✅ No network latency
- ✅ Battery efficient
- ✅ Works on slow/unstable connections

### Online Features

- 🌐 Network-dependent response times
- 🌐 Requires stable connection
- 🌐 Uses data/battery for network
- 🌐 Rich server-side capabilities

## 🔐 Privacy & Data Control

### Offline Data

- Stays entirely on device
- User has full control
- No server dependency
- Can work in airplane mode

### Online Data

- User chooses what to share
- Required for community features
- Enables AI-powered insights
- Follows data protection guidelines

---

This simplified approach maintains Daydii's core strength (reliable offline-first experience) while enabling powerful online features for users who want them. No complicated sync logic, no hybrid states, just clear separation of concerns.
