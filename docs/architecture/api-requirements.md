# Daydii tRPC API Requirements

Backend API specification for the Daydii wellness mobile application using tRPC for type-safe API communication.

## Overview

The Daydii tRPC API provides type-safe backend services following the **Simple Feature Classification**:

- **Sports Community**: Primary online-only feature requiring backend coordination
- **Sleep Intelligence, Habits, Focus**: Secondary features with offline-first mobile SQLite + optional backend sync
- **User Management**: Authentication and profile synchronization

## Core tRPC Routers

### 🔐 User Management Router (`trpc.user.*`)

#### Authentication & Profile

```typescript
// User registration and profile management
trpc.user.register.mutate({ email, name, password, timezone, profile });
trpc.user.login.mutate({ email, password });
trpc.user.refresh.mutate({ refreshToken });
trpc.user.profile.useQuery(); // Get current user profile
trpc.user.updateProfile.mutate({ name, avatar, timezone, preferences });
trpc.user.changePassword.mutate({ currentPassword, newPassword });
trpc.user.forgotPassword.mutate({ email });
trpc.user.deleteAccount.mutate(); // Soft delete user account
```

**Authentication**: JWT-based authentication with bcrypt password hashing and refresh token support

**User Data Schema:**

```typescript
interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  timezone: string;
  preferences?: JsonValue; // JSON for flexible settings
  metadata?: JsonValue; // Additional user data
  clerkUserId?: string; // External OAuth provider ID
  createdAt: DateTime;
  updatedAt: DateTime;
  lastActiveAt?: DateTime;
}
```

### 🏃 Sports Community Router (`trpc.sports.*`) - PRIMARY ONLINE FEATURE

#### Sports Club Discovery & Management

```typescript
// Club discovery and search
trpc.sports.clubs.search.useQuery({
  sportType: "running",
  location: {
    latitude: 10.7769,
    longitude: 106.7009,
    country: "Vietnam",
    city: "Ho Chi Minh City",
  },
  radiusKm: 10,
  skillLevel: "intermediate",
  searchTerm: "morning runners",
  limit: 20,
  offset: 0,
});

// Club management
trpc.sports.clubs.create.mutate({
  name: "HCMC Running Club",
  description: "Weekly running group",
  sportType: "running",
  locationDescription: "District 1, HCMC",
  locationCountry: "Vietnam",
  locationCity: "Ho Chi Minh City",
  locationWard: "Ben Nghe Ward",
  latitude: 10.7769,
  longitude: 106.7009,
  isPublic: true,
  requiresApproval: false,
  maxMembers: 50,
});

trpc.sports.clubs.getById.useQuery({ clubId });
trpc.sports.clubs.update.mutate({ clubId, updates: { name, description } });
trpc.sports.clubs.delete.mutate({ clubId });
```

#### Club Membership Management

```typescript
// Membership operations
trpc.sports.clubs.join.mutate({
  clubId,
  membershipData: {
    introduction: "Looking forward to running with the group!",
    skillLevel: "intermediate",
    availability: ["weekday_morning", "weekend_morning"],
    goals: "Improve fitness and meet people",
    emergencyContact: { name: "John Doe", phone: "+84..." },
  },
});
trpc.sports.clubs.leave.mutate({ clubId, reason: "Schedule conflicts" });
trpc.sports.clubs.getMembers.useQuery({ clubId, filters: { role: "member" } });
trpc.sports.clubs.updateMemberRole.mutate({
  clubId,
  userId,
  roleUpdate: { role: "admin" },
});
trpc.sports.clubs.removeMember.mutate({
  clubId,
  userId,
  reason: "Violation of rules",
});
```

#### Event Management

```typescript
// Event operations
trpc.sports.events.getByClub.useQuery({
  clubId,
  filters: {
    startDate: "2025-01-01",
    endDate: "2025-01-31",
    eventType: "group_run",
    status: "active",
  },
});

trpc.sports.events.create.mutate({
  clubId,
  eventData: {
    title: "Morning Group Run",
    description: "Weekly 5K run in the park",
    eventType: "group_run",
    startTime: "2025-01-15T06:00:00Z",
    endTime: "2025-01-15T07:30:00Z",
    location: "Tao Dan Park, District 1",
    maxParticipants: 20,
    skillLevel: "all_levels",
    cost: 0,
  },
});

trpc.sports.events.register.mutate({
  clubId,
  eventId,
  registration: { notes: "First time!" },
});
trpc.sports.events.unregister.mutate({ clubId, eventId });
trpc.sports.events.cancel.mutate({ clubId, eventId, reason: "Weather" });
```

#### Discovery & Recommendations

```typescript
// Location-based discovery
trpc.sports.discovery.nearby.useQuery({
  latitude: 10.7769,
  longitude: 106.7009,
  radiusKm: 15,
  sportType: "cycling",
});

// AI-powered recommendations
trpc.sports.discovery.recommended.useQuery({
  limit: 10,
  includeReasons: true,
});
```

#### Social Features

```typescript
// Discussion and social features
trpc.sports.social.createDiscussion.mutate({
  clubId,
  postData: {
    title: "Training Tips for Beginners",
    content: "Here are some tips...",
    postType: "tip",
    tags: ["training", "beginner"],
  },
});

trpc.sports.social.getDiscussions.useQuery({
  clubId,
  filters: { postType: "announcement", sortBy: "recent" },
});
```

#### Achievements & Gamification

```typescript
// Achievement tracking
trpc.sports.achievements.log.mutate({
  type: "distance_milestone",
  category: "running",
  value: 100,
  unit: "kilometers",
  clubId: "optional-club-id",
});

trpc.sports.achievements.getByUser.useQuery({
  category: "running",
  timeRange: 30, // last 30 days
  includeAnalytics: true,
});

// Leaderboards
trpc.sports.leaderboards.get.useQuery({
  type: "club",
  clubId,
  category: "points",
  timeframe: "monthly",
});
```

#### Challenges

```typescript
// Challenge system
trpc.sports.challenges.create.mutate({
  title: "100K January Challenge",
  description: "Run 100 kilometers in January",
  challengeType: "distance",
  startDate: "2025-01-01",
  endDate: "2025-01-31",
  targetValue: 100,
  targetUnit: "kilometers",
  points: 500,
  isPublic: true,
});

trpc.sports.challenges.getAvailable.useQuery({
  category: "endurance",
  difficulty: "moderate",
  isTeamBased: false,
});
```

#### Real-time Subscriptions

```typescript
// Live updates
trpc.sports.subscriptions.onClubUpdates.useSubscription({ clubId });
trpc.sports.subscriptions.onEventUpdates.useSubscription({ eventId });
```

**Sports Club Data Schema:**

```typescript
interface SportClub {
  id: string;
  name: string;
  description?: string;
  sportType: string; // 'running' | 'cycling' | 'tennis' | 'swimming' | etc.

  // Hierarchical location support
  locationDescription: string;
  locationCountry: string;
  locationCity: string;
  locationWard?: string;

  // Geospatial coordinates
  latitude?: Decimal;
  longitude?: Decimal;

  // Club settings
  isPublic: boolean;
  requiresApproval: boolean;
  maxMembers?: number;
  memberCount: number;
  isActive: boolean;

  // Management
  createdBy: string;
  lastActive: DateTime;
  createdAt: DateTime;
  updatedAt: DateTime;
}

interface ClubMembership {
  id: string;
  clubId: string;
  userId: string;
  role: "member" | "admin" | "owner";
  status: "active" | "pending" | "suspended";
  joinMessage?: string;
  joinedAt: DateTime;
  approvedAt?: DateTime;
  leftAt?: DateTime;
}
```

### 💤 Sleep Intelligence Router (`trpc.sleep.*`) - SECONDARY SYNC FEATURE

#### Sleep Profile & Smart Alarms (Mirrors Mobile SQLite)

```typescript
// Sleep profile management (optional sync with mobile SQLite)
trpc.sleep.profiles.create.mutate({
  sleepDurationGoal: 8.0,
  latestWakeTimeWeekday: "08:00",
  latestWakeTimeWeekend: "10:00",
  yoloWeekendMode: false,
  avgSleepOnset: 20,
  preferences: {
    soundFile: "gentle-waves.mp3",
    volume: 75,
    vibrate: true,
    gradualWakeup: true,
    smartSnooze: true,
  },
});

trpc.sleep.profiles.update.mutate({
  profileId,
  updates: {
    sleepDurationGoal: 7.5,
    yoloWeekendMode: true,
  },
});

trpc.sleep.profiles.getActive.useQuery();
trpc.sleep.profiles.delete.mutate({ profileId });

// Smart alarm management (optional sync)
trpc.sleep.alarms.create.mutate({
  profileId,
  plannedBedtime: "2025-01-15T22:30:00Z",
  plannedWakeTime: "2025-01-16T06:30:00Z",
  alarmType: "smart",
  metadata: {
    predictedSleepQuality: 4.2,
    reasonForWakeTime: "Optimal sleep cycle completion",
  },
});

trpc.sleep.alarms.getByDateRange.useQuery({
  startDate: "2025-01-01",
  endDate: "2025-01-31",
  status: "scheduled",
});

trpc.sleep.alarms.update.mutate({
  alarmId,
  updates: {
    status: "dismissed",
    actualWakeTime: "2025-01-16T06:25:00Z",
  },
});

trpc.sleep.alarms.delete.mutate({ alarmId });

// Sleep session logging (optional sync)
trpc.sleep.sessions.create.mutate({
  alarmId: "optional-smart-alarm-id",
  bedtime: "2025-01-15T22:45:00Z",
  wakeTime: "2025-01-16T06:30:00Z",
  qualityScore: 4, // 1-5
  moodRating: 4, // 1-5
  energyLevel: 3, // 1-5
  notes: "Felt well rested",
  environment: {
    temperature: 22,
    noise: "quiet",
    lighting: "dark",
  },
});

trpc.sleep.sessions.getByDateRange.useQuery({
  startDate: "2025-01-01",
  endDate: "2025-01-31",
  includeAnalytics: true,
});

trpc.sleep.sessions.update.mutate({
  sessionId,
  updates: { qualityScore: 5, notes: "Amazing sleep!" },
});

// Analytics and insights
trpc.sleep.analytics.getOverview.useQuery({
  timeframe: "month",
  includeGoalProgress: true,
  includeTrends: true,
});

trpc.sleep.analytics.getDetailedAnalytics.useQuery({
  startDate: "2025-01-01",
  endDate: "2025-01-31",
  granularity: "daily",
  metrics: ["duration", "quality", "debt"],
});

trpc.sleep.insights.getPersonalized.useQuery({
  includeRecommendations: true,
  includePredictions: true,
});

// Quality assessments and reminders
trpc.sleep.quality.assess.mutate({
  sessionId,
  factors: {
    comfort: 4,
    temperature: 3,
    noise: 5,
    lighting: 4,
  },
});

trpc.sleep.reminders.setBedtime.mutate({
  profileId,
  reminderTime: "22:00",
  message: "Time to start winding down",
  isEnabled: true,
});

// Real-time subscriptions
trpc.sleep.subscriptions.onAlarmUpdates.useSubscription({ userId });
trpc.sleep.subscriptions.onSleepInsights.useSubscription({ userId });
```

**Sleep Intelligence Schema:**

```typescript
interface SleepProfile {
  id: string;
  userId: string;
  sleepDurationGoal: Decimal;
  targetSleepDuration: Decimal;
  targetBedtime: string; // HH:MM:SS format
  targetWakeTime: string;
  isSmartAlarmEnabled: boolean;
  smartAlarmWindow: number; // minutes
  latestWakeTimeWeekday: string;
  latestWakeTimeWeekend: string;
  yoloWeekendMode: boolean;
  avgSleepOnset: Decimal;
  sleepDebt: Decimal;
  learningData?: JsonValue; // AI optimization data
  preferences?: JsonValue;
  isActive: boolean;
}

interface SmartAlarm {
  id: string;
  userId: string;
  sleepProfileId: string;
  plannedBedtime: DateTime;
  actualBedtime?: DateTime;
  plannedWakeTime: DateTime;
  adaptedWakeTime?: DateTime;
  targetWakeTime: DateTime;
  earliestWakeTime?: DateTime;
  bedtimeReminder?: DateTime;
  status: "scheduled" | "active" | "triggered" | "dismissed" | "snoozed";
  alarmType: "smart" | "weekend_yolo" | "sleep_debt_recovery";
  isActive: boolean;
  metadata?: JsonValue;
}
```

### 🎯 Habits Router (`trpc.habits.*`) - SECONDARY SYNC FEATURE

#### Habit Tracking (Mirrors Mobile SQLite)

```typescript
// Habit management (optional sync with mobile SQLite)
trpc.habits.create.mutate({
  name: "Morning Exercise",
  description: "Daily morning workout routine",
  category: "health",
  icon: "dumbbell",
  color: "#3B82F6",
  targetFrequency: "daily",
  targetCount: 1,
  targetUnit: "times",
  difficulty: "moderate",
  isPublic: false,
  tags: ["fitness", "morning"],
  reminders: {
    enabled: true,
    times: ["08:00"],
    message: "Time for your morning workout!",
  },
  behavioralTriggers: {
    stackingHabit: "wake_up",
    location: "home",
    timeOfDay: "morning",
  },
});

trpc.habits.list.useQuery({
  filters: {
    category: "health",
    isActive: true,
    difficulty: "moderate",
  },
  sortBy: "priority",
  limit: 50,
});

trpc.habits.get.useQuery({ habitId });

trpc.habits.update.mutate({
  habitId,
  updates: {
    name: "Updated Habit Name",
    targetCount: 2,
    difficulty: "easy",
  },
});

trpc.habits.delete.mutate({ habitId });

// Habit completion tracking (optional sync)
trpc.habits.complete.mutate({
  habitId,
  completedAt: "2025-01-15T08:30:00Z",
  value: 1,
  quality: 4, // 1-5 rating
  notes: "Great workout today!",
  mood: "energized",
  location: "home_gym",
  duration: 45, // minutes
});

trpc.habits.skip.mutate({
  habitId,
  reason: "sick",
  notes: "Will resume tomorrow",
});

trpc.habits.pause.mutate({
  habitId,
  reason: "vacation",
  resumeDate: "2025-01-20",
});

trpc.habits.resume.mutate({ habitId });

// Habit analytics and insights
trpc.habits.analytics.getHabitAnalytics.useQuery({
  habitId,
  timeframe: "month",
  includeStreaks: true,
  includeTrends: true,
  includeCorrelations: true,
});

trpc.habits.analytics.getOverallAnalytics.useQuery({
  timeframe: "year",
  categories: ["health", "productivity"],
  includeGoalProgress: true,
  includeInsights: true,
});

// Habit insights and recommendations
trpc.habits.insights.getPersonalized.useQuery({
  includeMotivation: true,
  includeOptimization: true,
  includePredictions: true,
});

trpc.habits.insights.getStreakInsights.useQuery({
  habitId,
  includeBreakPatterns: true,
  includeRecoveryTips: true,
});

// Habit templates and bulk operations
trpc.habits.templates.getPopular.useQuery({
  category: "productivity",
  limit: 20,
});

trpc.habits.templates.createFromHabit.mutate({
  habitId,
  templateName: "My Workout Routine",
  isPublic: false,
});

trpc.habits.bulk.updateMultiple.mutate({
  updates: [
    { habitId: "habit1", updates: { isActive: false } },
    { habitId: "habit2", updates: { targetCount: 3 } },
  ],
});

// Advanced habit features
trpc.habits.challenges.getAvailable.useQuery({
  category: "mindfulness",
  duration: 30, // days
  difficulty: "moderate",
});

trpc.habits.social.getAccountabilityPartners.useQuery();

trpc.habits.goals.trackProgress.useQuery({
  goalType: "streak",
  timeframe: "month",
});

// Real-time subscriptions
trpc.habits.subscriptions.onHabitUpdates.useSubscription({ userId });
trpc.habits.subscriptions.onStreakMilestones.useSubscription({ userId });
```

**Habit Tracking Schema:**

```typescript
interface Habit {
  id: string;
  userId: string;
  name: string;
  description?: string;
  category: string;
  icon?: string;
  color: string;
  targetFrequency: string;
  targetCount: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  reminders?: JsonValue;
  isActive: boolean;
}

interface HabitCompletion {
  id: string;
  habitId: string;
  userId: string;
  completedAt: DateTime;
  value: number;
  notes?: string;
}
```

## Simple Feature Classification

The Daydii architecture follows a **Simple Feature Classification** that determines whether features are handled locally on mobile (offline-first) or require backend coordination:

### 🏃 **PRIMARY ONLINE FEATURE: Sports Community**

- **Storage**: PostgreSQL + Prisma (backend only)
- **Sync Strategy**: Real-time tRPC procedures
- **Rationale**: Requires coordination between users, real-time updates, geospatial queries
- **Features**: Club discovery, event management, social discussions, leaderboards, challenges

### 💤 **SECONDARY OFFLINE-FIRST FEATURES: Sleep, Habits, Focus**

- **Primary Storage**: Mobile SQLite with Drizzle ORM
- **Backend Storage**: Optional PostgreSQL sync for cross-device and analytics
- **Sync Strategy**: Optional tRPC procedures for cloud backup and insights
- **Rationale**: Core functionality works offline, personal data doesn't require real-time coordination

#### Mobile SQLite Schema (Primary)

```typescript
// Core tables stored locally for offline functionality
export const sleepProfiles = sqliteTable("sleep_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id),
  sleepDurationGoal: real("sleep_duration_goal").notNull().default(8.0),
  latestWakeTimeWeekday: text("latest_wake_time_weekday")
    .notNull()
    .default("08:00"),
  yoloWeekendMode: integer("yolo_weekend_mode", { mode: "boolean" }).default(
    false,
  ),
  learningData: text("learning_data", { mode: "json" }),
  // ... other fields
});

export const smartAlarms = sqliteTable("smart_alarms", {
  id: text("id").primaryKey(),
  sleepProfileId: text("sleep_profile_id").references(() => sleepProfiles.id),
  plannedBedtime: text("planned_bedtime").notNull(),
  status: text("status").notNull().default("scheduled"),
  // ... other fields
});

export const habits = sqliteTable("habits", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id),
  name: text("name").notNull(),
  category: text("category").notNull(),
  currentStreak: integer("current_streak").notNull().default(0),
  // ... other fields
});
```

### 🔄 **SYNC ARCHITECTURE**

#### Data Flow Strategy

1. **Mobile-First Operation**: All sleep, habit, and focus features work completely offline
2. **Background Sync**: Optional sync to backend for cloud backup and cross-device access
3. **Analytics Enhancement**: Backend aggregates data for advanced insights and ML recommendations
4. **Conflict Resolution**: Mobile data takes precedence, backend provides analytics and suggestions

#### Benefits of This Architecture

- **Reliability**: Core features work without internet connection
- **Performance**: Local SQLite queries are instant
- **Privacy**: Personal data stays on device unless user opts for cloud features
- **Scalability**: Backend only handles coordination-requiring features
- **Development Simplicity**: Clear separation of local vs networked features

## Technical Architecture

### Database Schema (PostgreSQL + Prisma)

#### Primary Tables (Backend - PostgreSQL)

- **users**: User accounts and authentication (JWT-based)
- **sport_clubs**: Sports community clubs and groups
- **club_memberships**: User membership in sports clubs
- **sport_events**: Club events and activities
- **event_registrations**: User event participation
- **discussions**: Club social feed and discussions
- **achievements**: Sports achievements and gamification
- **challenges**: Sports challenges and competitions
- **leaderboards**: User rankings and scores

#### Secondary Tables (Optional Sync from Mobile SQLite)

- **sleep_profiles**: Sleep goals and AI learning data (synced from mobile)
- **smart_alarms**: AI-generated wake times (synced from mobile)
- **sleep_sessions**: Sleep tracking and quality metrics (synced from mobile)
- **habits**: Habit definitions and tracking (synced from mobile)
- **habit_completions**: Daily habit completion records (synced from mobile)

#### Key Relationships

- Users → Many SportClubs (as creator), ClubMemberships, Achievements
- SportClubs → Many ClubMemberships, SportEvents, Discussions
- SportEvents → Many EventRegistrations
- Users → Many SleepProfiles, SmartAlarms, Habits (optional sync)
- SleepProfiles → Many SmartAlarms (optional sync)
- Habits → Many HabitCompletions (optional sync)

### tRPC Integration Benefits

- **End-to-end Type Safety**: Automatic TypeScript types from database to mobile
- **Zero API Documentation Drift**: Types are always in sync
- **Better DX**: IntelliSense and autocomplete for all procedures
- **Efficient Network**: Only send necessary data with strong typing
- **Real-time Ready**: Built-in subscription support for live updates

### Security Implementation

#### Authentication & Authorization

- **JWT Authentication**: Custom JWT implementation with access and refresh tokens
- **Password Security**: bcrypt hashing with configurable salt rounds
- **Protected Procedures**: Server-side JWT verification for authenticated routes
- **Row-Level Security**: User data isolation at database level
- **Rate Limiting**: Configurable per-route rate limiting via Hono middleware
- **Input Validation**: Zod schemas for all procedure inputs with comprehensive validation rules

#### Data Protection

- **HTTPS Enforced**: TLS 1.3 in production
- **CORS Configuration**: Proper mobile app domain restrictions
- **SQL Injection Prevention**: Prisma ORM with parameterized queries
- **Request Sanitization**: Input validation and sanitization via tRPC/Zod

#### Privacy & Compliance

- **User Data Control**: Soft delete and data export capabilities
- **Minimal Data Collection**: Only necessary data for core features
- **Data Retention**: Clear policies for sleep, habit, and user data
- **Audit Logging**: Request tracking and user activity logs

### Performance & Scalability

#### Performance Targets

- **Sub-100ms Response Times**: tRPC procedures optimized for speed
- **10K+ Concurrent Users**: Horizontally scalable tRPC server architecture
- **99.9% Uptime**: Health checks and graceful error handling
- **Real-time Updates**: WebSocket subscriptions for live sports club updates

#### Optimization Strategy

- **Database Optimization**: Proper indexing on frequently queried fields
- **Query Optimization**: Prisma optimized queries with joins and includes
- **Caching Layer**: In-memory caching for frequently accessed data
- **Response Compression**: Hono middleware for response compression
- **Connection Pooling**: PostgreSQL connection pooling via Prisma

### Real-time Features (Future)

#### tRPC Subscriptions (Planned)

```typescript
// Real-time sports club updates
trpc.sports.clubUpdates.useSubscription({ clubId });

// Live membership changes
trpc.sports.membershipUpdates.useSubscription({ userId });

// Sleep session real-time tracking
trpc.sleep.sessionUpdates.useSubscription({ userId });
```

#### Push Notifications (Mobile-Handled)

- **Local Notifications**: Mobile app handles sleep alarms locally
- **Club Invitations**: Sports club join requests and approvals
- **Sync Notifications**: Data sync status and conflicts
- **Premium Features**: Subscription and feature unlock notifications

## Infrastructure Requirements

### Deployment Architecture

- **tRPC Server**: Node.js with Hono framework for optimal performance
- **Database**: PostgreSQL with Prisma ORM for type-safe queries
- **Authentication**: Clerk OAuth integration with JWT validation
- **Caching**: Redis for session management and frequently accessed data
- **File Storage**: Cloud storage for user avatars and optional media
- **CDN**: Global edge network for API distribution

### Monitoring & Observability

- **tRPC Performance**: Request latency and success rates per procedure
- **Database Monitoring**: Query performance and connection health
- **User Analytics**: Feature usage, retention, and engagement metrics
- **Sports Community**: Club creation, membership, and activity tracking
- **Error Tracking**: Comprehensive error logging with request context

### Third-party Integrations

#### Core Services

- **Authentication**: Custom JWT implementation with bcrypt password hashing
- **Database**: PostgreSQL with Prisma ORM for backend, SQLite with Drizzle ORM for mobile
- **Geolocation**: Sports club location services with geospatial queries
- **Push Notifications**: Native mobile notifications (handled client-side)
- **Analytics**: PostHog for user behavior tracking

#### Future Integrations

- **Maps API**: Enhanced location services for sports clubs
- **Weather API**: Weather-aware smart alarm adjustments
- **Health Tracking**: Apple HealthKit, Google Fit for sleep data
- **Calendar Integration**: Schedule-aware smart alarm timing
- **Payment Processing**: RevenueCat for premium feature gating

## API Documentation & Standards

### tRPC Documentation

- **Auto-generated Types**: TypeScript types exported for mobile app
- **tRPC Playground**: Interactive API explorer in development
- **IntelliSense Support**: Full autocomplete and type checking
- **Error Handling**: Structured error responses with proper HTTP codes
- **Version Control**: Type-safe API versioning and migration support

## Development Roadmap

### Phase 1 (COMPLETED) - Core Implementation

1. ✅ Custom JWT authentication with user management (register, login, profile, changePassword, deleteAccount)
2. ✅ Sports community tRPC procedures (club search, create, join, event management, discussions, achievements)
3. ✅ User router with full authentication flow
4. ✅ Prisma database schema with comprehensive sports community models
5. ✅ Mobile SQLite schema with Drizzle ORM (offline-first architecture)

### Phase 2 (IMPLEMENTED) - Sports Community Features

1. ✅ Sports club discovery with geospatial search
2. ✅ Club membership management (join, leave, role updates)
3. ✅ Event creation and registration system
4. ✅ Social discussions and community features
5. ✅ Achievement logging and leaderboards
6. ✅ Challenge system with gamification
7. ✅ Real-time subscription scaffolding (mock implementation)

### Phase 3 (PARTIALLY IMPLEMENTED) - Secondary Features

1. ✅ Sleep and Habits router schemas defined
2. 🔄 Sleep intelligence procedures (basic structure)
3. 🔄 Habit tracking procedures (basic structure)
4. 📋 Full analytics aggregation from mobile SQLite
5. 📋 Advanced ML recommendations and insights

### Phase 4 (FUTURE) - Advanced Features

1. 📋 Production WebSocket subscriptions for real-time updates
2. 📋 Advanced sleep analytics and AI recommendations
3. 📋 Integration with external health and calendar APIs
4. 📋 Performance optimization and caching layer

## Error Handling

### tRPC Error Codes

- **BAD_REQUEST**: Invalid input data (Zod validation failures)
- **UNAUTHORIZED**: Missing or invalid JWT token
- **FORBIDDEN**: User lacks permission for resource
- **NOT_FOUND**: Requested resource doesn't exist
- **CONFLICT**: Data conflict (e.g., duplicate club membership)
- **TOO_MANY_REQUESTS**: Rate limit exceeded
- **INTERNAL_SERVER_ERROR**: Unexpected server errors

### Error Response Format

```typescript
// tRPC Error Structure
interface TRPCError {
  code: 'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'TOO_MANY_REQUESTS' | 'INTERNAL_SERVER_ERROR';
  message: string;
  data?: {
    requestId: string;
    timestamp: string;
    path: string;
    details?: Record<string, any>;
  };
}

// Example error response
{
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid sleep duration goal",
    "data": {
      "requestId": "req_123",
      "timestamp": "2025-01-01T12:00:00Z",
      "path": "sleep.createProfile",
      "details": {
        "field": "sleepDurationGoal",
        "received": 25,
        "expected": "Number between 4 and 12"
      }
    }
  }
}
```

### Mobile Integration Examples

```typescript
// React Native tRPC Client Setup
import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from '@daydii/backend';

export const trpc = createTRPCReact<AppRouter>();

// Usage in React Native components
function SportsClubList() {
  const { data: searchResult, isLoading, error } = trpc.sports.clubs.search.useQuery({
    sportType: 'running',
    location: {
      latitude: 10.7769,
      longitude: 106.7009,
      country: 'Vietnam',
      city: 'Ho Chi Minh City'
    },
    radiusKm: 15,
    limit: 20,
    offset: 0
  });

  const joinClub = trpc.sports.clubs.join.useMutation({
    onSuccess: (result) => {
      // Handle successful club join with full type safety
      console.log('Joined club:', result.data.club.name);
      console.log('Welcome message:', result.data.onboarding.welcomeMessage);
    },
    onError: (error) => {
      // Handle tRPC errors with full type safety
      console.error('Join club failed:', error.message);
    }
  });

  const clubs = searchResult?.data.clubs || [];

  return (
    <View>
      {isLoading && <ActivityIndicator />}
      {clubs.map(club => (
        <ClubCard
          key={club.id}
          club={club}
          onJoin={() => joinClub.mutate({
            clubId: club.id,
            membershipData: {
              introduction: 'Excited to join this running community!',
              skillLevel: 'intermediate',
              availability: ['weekday_morning'],
              goals: 'Improve fitness and meet new people'
            }
          })}
        />
      ))}
    </View>
  );
}

// Example of offline-first habit tracking
function HabitTracker() {
  // Mobile SQLite operations (primary)
  const { habits } = useHabits(); // Drizzle ORM hook

  // Optional tRPC sync (secondary)
  const syncHabits = trpc.habits.bulk.updateMultiple.useMutation({
    onSuccess: () => console.log('Habits synced to cloud'),
    onError: (error) => console.warn('Sync failed:', error.message)
  });

  const handleCompleteHabit = async (habitId: string) => {
    // 1. Update local SQLite immediately (offline-first)
    await updateHabitCompletion(habitId);

    // 2. Optionally sync to backend (if online)
    try {
      await syncHabits.mutateAsync([{
        habitId,
        updates: { lastCompletedAt: new Date().toISOString() }
      }]);
    } catch (error) {
      // Sync will retry later - local data is authoritative
      console.warn('Background sync failed, will retry later');
    }
  };

  return (
    <View>
      {habits.map(habit => (
        <HabitCard
          key={habit.id}
          habit={habit}
          onComplete={() => handleCompleteHabit(habit.id)}
        />
      ))}
    </View>
  );
}
```
