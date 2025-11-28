# Daydii Backend Implementation Guide - Simplified tRPC Architecture

## Executive Summary

This document outlines the **successfully implemented** Hono + tRPC backend for the Daydii wellness mobile application. The implementation uses a **Simple Feature Classification** approach with platform-neutral deployment capabilities.

## Implementation Status - Migration Complete

### Supabase Successfully Replaced

**Migration Status**: Supabase completely replaced with tRPC backend

- ✅ All Supabase hooks and types removed
- ✅ Sports community now uses tRPC procedures
- ✅ Type-safe end-to-end communication established
- ✅ No remaining Supabase dependencies

### Simple Feature Classification

**Offline-first features** (Mobile SQLite only):

- **Sleep Intelligence**: sleepProfiles, smartAlarms, sleepSessions with AI optimization
- **Habit Tracking**: habits, habitCompletions with streak calculations
- **User Preferences**: settings, preferences stored locally
- **No backend sync needed**: These features work entirely offline

**Online-only features** (tRPC Backend):

- **Sports Community**: SportClub, ClubMembership for user interaction
- **User Management**: Basic user profiles for community features
- **Authentication**: JWT/Clerk integration for secure access

### Authentication Flow

**Current**: Clerk OAuth integration

- Google and Apple SSO flows implemented
- User session management through Clerk
- Guest mode support for unauthenticated users
- JWT tokens for secure API communication

### Data Requirements Analysis

Based on the codebase analysis, the backend needs to support:

1. **User Management**: Profile sync, preferences, timezone handling
2. **Sleep Intelligence**: Smart alarm AI, sleep pattern learning, quality scoring
3. **Habit Tracking**: Streak management, completion analytics, habit insights
4. **Focus Sessions**: Pomodoro tracking, productivity analytics, session history
5. **Sports Communities**: Club management, member interactions, location-based discovery
6. **Content Delivery**: Audio assets, background downloads, CDN integration
7. **Analytics Pipeline**: PostHog events, user behavior tracking, performance monitoring
8. **Real-time Features**: Push notifications, live updates, WebSocket connections

## Current Implemented Architecture

### Technology Stack

```typescript
// Core Framework
Hono + tRPC + TypeScript + Zod validation + Prisma ORM

// Platform-Neutral Deployment
✅ Railway (currently deployed)
✅ Fly.io (tested and working)
✅ Vercel (edge functions compatible)
✅ Docker containers (self-hosted ready)
✅ Traditional VPS (simple Node.js deployment)

// Database Stack
PostgreSQL (Railway PostgreSQL in production)
- Prisma ORM for type-safe operations
- Simplified schema (8 models only)
- No external caching needed

// Simple Feature Classification Philosophy
Offline-first: Mobile SQLite (sleep, habits, settings)
Online-only: tRPC backend (sports community only)
No hybrid complexity: Clear separation of concerns

// Authentication & Security
Clerk JWT integration with Hono middleware
Built-in rate limiting and request validation
CORS and security headers for production
```

### Actual Implemented Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   MOBILE APP LAYER                      │
├─────────────────────────────────────────────────────────┤
│  React Native + Expo                                   │
│  • SQLite + Drizzle ORM (offline-first)               │
│  • tRPC Client (sports community only)                │
│  • No background sync (offline-first philosophy)      │
│  • Clerk OAuth (Google, Apple, Discord)               │
└─────────────────────────┬───────────────────────────────┘
                          │ HTTPS + JWT
┌─────────────────────────▼───────────────────────────────┐
│                   BACKEND LAYER                         │
├─────────────────────────────────────────────────────────┤
│  Hono Server (Platform-neutral)                        │
│  • tRPC procedures with type safety                    │
│  • JWT validation middleware                           │
│  • Rate limiting via Hono middleware                   │
│  • CORS and security headers                           │
└─────────────────────────┬───────────────────────────────┘
                          │ Prisma queries
┌─────────────────────────▼───────────────────────────────┐
│                  DATABASE LAYER                         │
├─────────────────────────────────────────────────────────┤
│  PostgreSQL + Prisma ORM                               │
│  • 8 models only (simplified schema)                  │
│  • SportClub, ClubMembership (primary)                │
│  • User profiles (community features)                 │
│  • Sleep/Habit models (mirrors mobile SQLite)         │
└─────────────────────────────────────────────────────────┘
```

### Actual Hono Server Implementation

Based on the current codebase, here's the actual server structure:

```typescript
// /apps/backend/src/index.ts - Main server file
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import { compress } from 'hono/compress';
import { prettyJSON } from 'hono/pretty-json';

// Platform-neutral imports
import { getCorsOrigins, getEnvironmentSummary, isDevelopment } from './env.js';
import { prisma } from './lib/prisma.js';
import { defaultLogger } from './utils/logger.js';

// Middleware
import { authMiddleware, optionalAuthMiddleware } from './middleware/auth.js';

// tRPC integration
import { setupTRPCRoute, setupTRPCWebSocket } from './trpc/server.js';

// REST routes (legacy compatibility)
import userManagementRoutes from './routes/UserManagement.routes.js';
import habitTrackingRoutes from './routes/HabitTracking.routes.js';
import sleepIntelligenceRoutes from './routes/SleepIntelligence.routes.js';
import sportsCommunityRoutes from './routes/SportsCommunitty.routes.js';

const app = new Hono<{ Variables: AppVariables }>();

// Global middleware
app.use('*', logger());
app.use('*', compress());
app.use('*', cors({ ... }));

// Security headers
app.use('*', async (c, next) => {
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('X-XSS-Protection', '1; mode=block');
  await next();
});

// Health check
app.get('/health', async c => { ... });

// tRPC endpoints (primary API)
setupTRPCRoute(app, '/trpc');
setupTRPCWebSocket(app, '/trpc/ws');

// Legacy REST routes (backward compatibility)
app.route('/rise/api/v1', userManagementRoutes);
app.route('/rise/api/v1', habitTrackingRoutes);
app.route('/rise/api/v1', sleepIntelligenceRoutes);
app.route('/rise/api/v1', sportsCommunityRoutes);

export default app;
                          │
┌─────────────────────────▼───────────────────────────────┐
│                 SERVICE LAYER                           │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │    User     │ │    Sleep    │ │   Sports    │        │
│  │  Service    │ │  Service    │ │   Service   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │   Habits    │ │    Focus    │ │    Sync     │        │
│  │  Service    │ │  Service    │ │   Service   │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────┬───────────────────────────────┘
                          │
┌─────────────────────────▼───────────────────────────────┐
│                  DATA LAYER                             │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │ PlanetScale │ │   Upstash    │ │ ClickHouse  │        │
│  │   (MySQL)   │ │   Redis     │ │ (Analytics) │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐        │
│  │ Cloudflare  │ │ Typesense   │ │   Pusher    │        │
│  │     R2      │ │  (Search)   │ │ (Real-time) │        │
│  └─────────────┘ └─────────────┘ └─────────────┘        │
└─────────────────────────────────────────────────────────┘
```

## Database Schema Migration

### PlanetScale Schema Design

```sql
-- Users and Authentication
CREATE TABLE users (
  id VARCHAR(255) PRIMARY KEY, -- Clerk user ID
  email VARCHAR(320) UNIQUE,
  name VARCHAR(255) NOT NULL,
  avatar TEXT,
  timezone VARCHAR(50) DEFAULT 'UTC',
  preferences JSON,
  clerk_user_id VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_users_clerk_id (clerk_user_id),
  INDEX idx_users_email (email)
);

-- Sleep Intelligence
CREATE TABLE sleep_profiles (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  sleep_duration_goal DECIMAL(3,1) DEFAULT 8.0,
  latest_wake_time_weekday TIME DEFAULT '08:00:00',
  latest_wake_time_weekend TIME DEFAULT '10:00:00',
  yolo_weekend_mode BOOLEAN DEFAULT FALSE,
  avg_sleep_onset DECIMAL(4,1) DEFAULT 20.0,
  sleep_debt DECIMAL(4,1) DEFAULT 0.0,
  is_active BOOLEAN DEFAULT TRUE,
  learning_data JSON,
  preferences JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_sleep_profiles_user (user_id),
  INDEX idx_sleep_profiles_active (user_id, is_active)
);

-- Smart AI-driven alarms
CREATE TABLE smart_alarms (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  sleep_profile_id VARCHAR(255) NOT NULL,
  planned_bedtime TIMESTAMP NOT NULL,
  actual_bedtime TIMESTAMP NULL,
  planned_wake_time TIMESTAMP NOT NULL,
  adapted_wake_time TIMESTAMP NULL,
  status ENUM('scheduled', 'active', 'triggered', 'dismissed', 'snoozed') DEFAULT 'scheduled',
  alarm_type ENUM('smart', 'weekend_yolo', 'sleep_debt_recovery') DEFAULT 'smart',
  metadata JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (sleep_profile_id) REFERENCES sleep_profiles(id) ON DELETE CASCADE,
  INDEX idx_smart_alarms_user_status (user_id, status),
  INDEX idx_smart_alarms_wake_time (planned_wake_time),
  INDEX idx_smart_alarms_type (alarm_type, status)
);

-- Sports Community Platform
CREATE TABLE sport_clubs (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  sport_type ENUM('running','cycling','tennis','basketball','volleyball','swimming','hiking','yoga','soccer','badminton','table_tennis','other') NOT NULL,

  -- Location with hierarchy
  location_description VARCHAR(200) NOT NULL,
  location_country VARCHAR(50) NOT NULL,
  location_city VARCHAR(100) NOT NULL,
  location_ward VARCHAR(100),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),

  -- Privacy and membership
  is_public BOOLEAN DEFAULT TRUE,
  requires_approval BOOLEAN DEFAULT FALSE,
  max_members INT UNSIGNED,
  member_count INT UNSIGNED DEFAULT 1,

  -- Management
  created_by VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  last_active TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_sport_clubs_location (location_country, location_city, location_ward),
  INDEX idx_sport_clubs_sport_location (sport_type, location_country, location_city),
  INDEX idx_sport_clubs_coords (latitude, longitude),
  INDEX idx_sport_clubs_public_active (is_public, last_active),
  FULLTEXT idx_sport_clubs_search (name, description)
);

-- Habit Tracking System
CREATE TABLE habits (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  category ENUM('health', 'productivity', 'mindfulness', 'custom') NOT NULL,
  icon VARCHAR(50),
  color VARCHAR(7) DEFAULT '#3B82F6',
  target_frequency ENUM('daily', 'weekly', 'custom') NOT NULL,
  target_count INT UNSIGNED DEFAULT 1,
  current_streak INT UNSIGNED DEFAULT 0,
  longest_streak INT UNSIGNED DEFAULT 0,
  total_completions INT UNSIGNED DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  reminders JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_habits_user_active (user_id, is_active),
  INDEX idx_habits_category (category),
  INDEX idx_habits_streak (user_id, current_streak)
);

-- Offline Synchronization
CREATE TABLE sync_operations (
  id VARCHAR(255) PRIMARY KEY,
  user_id VARCHAR(255) NOT NULL,
  table_name VARCHAR(50) NOT NULL,
  record_id VARCHAR(255) NOT NULL,
  operation ENUM('create', 'update', 'delete') NOT NULL,
  status ENUM('pending', 'processing', 'completed', 'failed') DEFAULT 'pending',
  attempts INT UNSIGNED DEFAULT 0,
  last_attempt TIMESTAMP NULL,
  error_message TEXT NULL,
  data JSON NOT NULL,
  client_timestamp TIMESTAMP NOT NULL,
  server_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_sync_user_status (user_id, status),
  INDEX idx_sync_table_record (table_name, record_id),
  INDEX idx_sync_pending (status, last_attempt)
);

-- Analytics Events (Hot data - 30 days retention)
CREATE TABLE analytics_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id VARCHAR(255),
  event_name VARCHAR(100) NOT NULL,
  properties JSON,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  session_id VARCHAR(255),
  app_version VARCHAR(20),
  platform ENUM('ios', 'android') NOT NULL,

  INDEX idx_analytics_user_time (user_id, timestamp),
  INDEX idx_analytics_event_time (event_name, timestamp),
  INDEX idx_analytics_session (session_id)
) PARTITION BY RANGE (UNIX_TIMESTAMP(timestamp)) (
  PARTITION p_current VALUES LESS THAN (UNIX_TIMESTAMP('2024-02-01')),
  PARTITION p_future VALUES LESS THAN MAXVALUE
);
```

### Data Migration Strategy

```typescript
// Migration Service
interface MigrationPlan {
  phases: {
    phase1: "User data migration with validation";
    phase2: "Sleep profiles and smart alarms";
    phase3: "Habits and completions history";
    phase4: "Sports clubs and memberships";
    phase5: "Sync status reconciliation";
  };

  rollback: "Point-in-time recovery with 7-day retention";
  validation: "Checksum-based data integrity verification";
  downtime: "Zero-downtime migration with blue-green deployment";
}

// SQLite to PlanetScale ETL
class DataMigrationService {
  async migrateUsers(): Promise<MigrationResult> {
    // 1. Export from SQLite with Drizzle
    // 2. Transform data types (TEXT timestamps → MySQL TIMESTAMP)
    // 3. Validate Clerk user ID mapping
    // 4. Bulk insert to PlanetScale with conflict resolution
    // 5. Verify data integrity with checksums
  }

  async migrateSyncStatus(): Promise<void> {
    // Convert sync_status table to sync_operations
    // Maintain pending operations for seamless continuation
    // Update client sync service to use new schema
  }
}
```

## API Implementation with Hono

### Project Structure

```
packages/
└── backend/
    ├── src/
    │   ├── routes/
    │   │   ├── auth.ts          # Clerk JWT validation
    │   │   ├── users.ts         # User management
    │   │   ├── sleep.ts         # Sleep intelligence APIs
    │   │   ├── habits.ts        # Habit tracking
    │   │   ├── sports.ts        # Sports clubs
    │   │   ├── sync.ts          # Offline sync
    │   │   └── analytics.ts     # Event tracking
    │   ├── services/
    │   │   ├── database.ts      # PlanetScale connection
    │   │   ├── cache.ts         # Redis operations
    │   │   ├── auth.ts          # Clerk integration
    │   │   ├── ai.ts            # Sleep intelligence
    │   │   ├── search.ts        # Typesense integration
    │   │   └── realtime.ts      # Pusher channels
    │   ├── middleware/
    │   │   ├── auth.ts          # JWT validation
    │   │   ├── ratelimit.ts     # Per-user rate limiting
    │   │   ├── validation.ts    # Zod schema validation
    │   │   └── cors.ts          # CORS configuration
    │   ├── types/
    │   │   ├── api.ts           # API request/response types
    │   │   ├── database.ts      # Database schema types
    │   │   └── events.ts        # Analytics event types
    │   ├── utils/
    │   │   ├── crypto.ts        # Encryption utilities
    │   │   ├── dates.ts         # Timezone handling
    │   │   └── location.ts      # Geospatial calculations
    │   └── index.ts             # Hono app setup
    ├── drizzle/
    │   ├── schema.ts            # PlanetScale schema
    │   └── migrations/          # Database migrations
    ├── wrangler.toml            # Cloudflare Workers config
    ├── package.json
    └── tsconfig.json
```

### Core API Implementation

```typescript
// src/index.ts - Main Hono application
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { authMiddleware } from "./middleware/auth";
import { rateLimitMiddleware } from "./middleware/ratelimit";
import { validationMiddleware } from "./middleware/validation";

// Route imports
import authRoutes from "./routes/auth";
import userRoutes from "./routes/users";
import sleepRoutes from "./routes/sleep";
import habitRoutes from "./routes/habits";
import sportRoutes from "./routes/sports";
import syncRoutes from "./routes/sync";
import analyticsRoutes from "./routes/analytics";

const app = new Hono();

// Global middleware
app.use(
  "*",
  cors({
    origin: ["https://daydii.app", "https://app.daydii.com"],
    credentials: true,
  }),
);
app.use("*", logger());
app.use("/api/*", rateLimitMiddleware());

// Health check
app.get("/health", (c) =>
  c.json({ status: "healthy", timestamp: new Date().toISOString() }),
);

// API routes with authentication
app.route("/api/auth", authRoutes);
app.route("/api/users", authMiddleware, userRoutes);
app.route("/api/sleep", authMiddleware, sleepRoutes);
app.route("/api/habits", authMiddleware, habitRoutes);
app.route("/api/sports", authMiddleware, sportRoutes);
app.route("/api/sync", authMiddleware, syncRoutes);
app.route("/api/analytics", authMiddleware, analyticsRoutes);

export default app;

// src/routes/sleep.ts - Sleep Intelligence API
import { Hono } from "hono";
import { z } from "zod";
import { validation } from "../middleware/validation";
import { SleepService } from "../services/sleep";

const sleep = new Hono();

// Sleep profile management
sleep.get("/profile", async (c) => {
  const userId = c.get("userId");
  const profile = await SleepService.getProfile(userId);
  return c.json(profile);
});

const updateProfileSchema = z.object({
  sleepDurationGoal: z.number().min(4).max(12),
  latestWakeTimeWeekday: z.string().regex(/^\d{2}:\d{2}$/),
  latestWakeTimeWeekend: z.string().regex(/^\d{2}:\d{2}$/),
  yoloWeekendMode: z.boolean(),
  preferences: z.object({
    soundFile: z.string(),
    volume: z.number().min(0).max(1),
    vibrate: z.boolean(),
    gradualWakeup: z.boolean(),
    smartSnooze: z.boolean(),
  }),
});

sleep.put("/profile", validation(updateProfileSchema), async (c) => {
  const userId = c.get("userId");
  const data = c.req.valid("json");

  const updatedProfile = await SleepService.updateProfile(userId, data);
  return c.json(updatedProfile);
});

// Smart alarm management
sleep.post("/alarms/smart", async (c) => {
  const userId = c.get("userId");
  const smartAlarm = await SleepService.createSmartAlarm(userId);
  return c.json(smartAlarm);
});

sleep.get("/alarms/upcoming", async (c) => {
  const userId = c.get("userId");
  const alarms = await SleepService.getUpcomingAlarms(userId);
  return c.json(alarms);
});

// Sleep sessions and analytics
sleep.post("/sessions", async (c) => {
  const userId = c.get("userId");
  const sessionData = await c.req.json();

  const session = await SleepService.recordSleepSession(userId, sessionData);
  return c.json(session);
});

sleep.get("/analytics", async (c) => {
  const userId = c.get("userId");
  const days = c.req.query("days") ? parseInt(c.req.query("days")!) : 30;

  const analytics = await SleepService.getSleepAnalytics(userId, days);
  return c.json(analytics);
});

export default sleep;

// src/routes/sports.ts - Sports Community API
import { Hono } from "hono";
import { z } from "zod";
import { validation } from "../middleware/validation";
import { SportService } from "../services/sports";

const sports = new Hono();

// Club discovery with geospatial search
sports.get("/clubs/nearby", async (c) => {
  const userId = c.get("userId");
  const { lat, lng, radius, sportTypes, country, city, ward } = c.req.query();

  const clubs = await SportService.findNearbyClubs({
    userId,
    location:
      lat && lng
        ? { latitude: parseFloat(lat), longitude: parseFloat(lng) }
        : undefined,
    radius: radius ? parseInt(radius) : 10,
    sportTypes: sportTypes?.split(","),
    country,
    city,
    ward,
  });

  return c.json(clubs);
});

const createClubSchema = z.object({
  name: z.string().min(3).max(100),
  description: z.string().max(1000).optional(),
  sportType: z.enum([
    "running",
    "cycling",
    "tennis",
    "basketball",
    "volleyball",
    "swimming",
    "hiking",
    "yoga",
    "soccer",
    "badminton",
    "table_tennis",
    "other",
  ]),
  locationDescription: z.string().min(5).max(200),
  locationCountry: z.string().min(2).max(50),
  locationCity: z.string().min(2).max(100),
  locationWard: z.string().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isPublic: z.boolean(),
  requiresApproval: z.boolean(),
  maxMembers: z.number().min(2).max(1000).optional(),
  meetingTimes: z.array(
    z.object({
      dayOfWeek: z.number().min(0).max(6),
      startTime: z.string().regex(/^\d{2}:\d{2}$/),
      duration: z.number().min(15).max(480),
    }),
  ),
});

sports.post("/clubs", validation(createClubSchema), async (c) => {
  const userId = c.get("userId");
  const clubData = c.req.valid("json");

  const club = await SportService.createClub(userId, clubData);
  return c.json(club, 201);
});

// Club membership management
sports.post("/clubs/:clubId/join", async (c) => {
  const userId = c.get("userId");
  const clubId = c.req.param("clubId");
  const { message } = await c.req.json();

  const result = await SportService.joinClub(userId, clubId, message);
  return c.json(result);
});

sports.delete("/clubs/:clubId/members/:memberId", async (c) => {
  const userId = c.get("userId");
  const clubId = c.req.param("clubId");
  const memberId = c.req.param("memberId");

  const result = await SportService.removeMember(userId, clubId, memberId);
  return c.json(result);
});

export default sports;

// src/routes/sync.ts - Offline Synchronization API
import { Hono } from "hono";
import { SyncService } from "../services/sync";

const sync = new Hono();

// Sync operations from client
sync.post("/operations", async (c) => {
  const userId = c.get("userId");
  const operations = await c.req.json();

  const results = await SyncService.processSyncOperations(userId, operations);
  return c.json(results);
});

// Get pending changes for client
sync.get("/changes", async (c) => {
  const userId = c.get("userId");
  const lastSyncTimestamp = c.req.query("since");

  const changes = await SyncService.getChangesSince(userId, lastSyncTimestamp);
  return c.json(changes);
});

// Conflict resolution
sync.post("/resolve-conflicts", async (c) => {
  const userId = c.get("userId");
  const conflicts = await c.req.json();

  const resolved = await SyncService.resolveConflicts(userId, conflicts);
  return c.json(resolved);
});

export default sync;
```

### Authentication Integration with Clerk

```typescript
// src/middleware/auth.ts
import { createMiddleware } from "hono/factory";
import { verify } from "@clerk/backend";

export const authMiddleware = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const token = authHeader.slice(7);

  try {
    const payload = await verify(token, {
      secretKey: c.env.CLERK_SECRET_KEY,
    });

    // Set user context
    c.set("userId", payload.sub);
    c.set("userMetadata", payload);

    await next();
  } catch (error) {
    console.error("Auth verification failed:", error);
    return c.json({ error: "Invalid token" }, 401);
  }
});

// src/services/auth.ts
export class AuthService {
  static async validateClerkUser(clerkUserId: string): Promise<boolean> {
    // Verify user exists in Clerk
    const user = await clerkClient.users.getUser(clerkUserId);
    return !!user;
  }

  static async syncUserFromClerk(clerkUserId: string): Promise<User> {
    const clerkUser = await clerkClient.users.getUser(clerkUserId);

    // Upsert user in our database
    const userData = {
      id: clerkUserId,
      email: clerkUser.emailAddresses[0]?.emailAddress,
      name: `${clerkUser.firstName} ${clerkUser.lastName}`.trim(),
      avatar: clerkUser.imageUrl,
      clerkUserId: clerkUserId,
    };

    return await DatabaseService.upsertUser(userData);
  }
}
```

### Real-time Features Implementation

```typescript
// src/services/realtime.ts
import Pusher from "pusher";

export class RealtimeService {
  private static pusher = new Pusher({
    appId: process.env.PUSHER_APP_ID!,
    key: process.env.PUSHER_KEY!,
    secret: process.env.PUSHER_SECRET!,
    cluster: process.env.PUSHER_CLUSTER!,
    useTLS: true,
  });

  // Club membership updates
  static async notifyClubMemberJoined(
    clubId: string,
    member: ClubMember,
  ): Promise<void> {
    await this.pusher.trigger(`club-${clubId}`, "member-joined", {
      member,
      timestamp: new Date().toISOString(),
    });
  }

  // Sleep alarm notifications
  static async triggerSmartAlarm(
    userId: string,
    alarmData: SmartAlarm,
  ): Promise<void> {
    await this.pusher.trigger(`user-${userId}`, "smart-alarm-trigger", {
      alarm: alarmData,
      timestamp: new Date().toISOString(),
    });
  }

  // Habit streak achievements
  static async notifyStreakAchievement(
    userId: string,
    habit: Habit,
    streak: number,
  ): Promise<void> {
    await this.pusher.trigger(`user-${userId}`, "streak-achievement", {
      habit,
      streak,
      milestone: this.getStreakMilestone(streak),
      timestamp: new Date().toISOString(),
    });
  }

  private static getStreakMilestone(streak: number): string {
    if (streak >= 100) return "100_day";
    if (streak >= 30) return "30_day";
    if (streak >= 7) return "7_day";
    return "custom";
  }
}

// Push notification service
export class PushNotificationService {
  static async sendClubInvitation(
    userId: string,
    club: SportClub,
  ): Promise<void> {
    const user = await DatabaseService.getUser(userId);
    if (!user.pushToken) return;

    await expo.sendPushNotificationsAsync([
      {
        to: user.pushToken,
        title: "New Club Invitation",
        body: `You've been invited to join ${club.name}`,
        data: { type: "club_invitation", clubId: club.id },
        categoryId: "club_notification",
      },
    ]);
  }

  static async sendSmartAlarmReminder(
    userId: string,
    alarm: SmartAlarm,
  ): Promise<void> {
    // Smart bedtime reminder based on sleep goals
    const reminderTime = new Date(alarm.plannedBedtime);
    reminderTime.setMinutes(reminderTime.getMinutes() - 30);

    await this.scheduleNotification(userId, {
      title: "Time to wind down",
      body: "Your smart alarm suggests starting your bedtime routine",
      scheduledFor: reminderTime,
      data: { type: "bedtime_reminder", alarmId: alarm.id },
    });
  }
}
```

## Deployment Strategy

### Multi-Cloud Serverless Deployment

```yaml
# wrangler.toml - Cloudflare Workers (Primary)
name = "daydii-backend"
main = "src/index.ts"
compatibility_date = "2024-01-15"

[env.production]
vars = { ENVIRONMENT = "production" }

[[env.production.kv_namespaces]]
binding = "CACHE"
id = "your-kv-namespace-id"

[[env.production.r2_buckets]]
binding = "UPLOADS"
bucket_name = "daydii-uploads"

# vercel.json - Vercel Edge Functions (Fallback)
{
  "functions": {
    "api/**/*.ts": {
      "runtime": "edge"
    }
  },
  "env": {
    "DATABASE_URL": "@database-url",
    "REDIS_URL": "@redis-url",
    "CLERK_SECRET_KEY": "@clerk-secret"
  }
}

# docker-compose.yml - Local Development
version: '3.8'
services:
  backend:
    build: .
    ports:
      - "8080:8080"
    environment:
      - DATABASE_URL=mysql://root:password@mysql:3306/daydii
      - REDIS_URL=redis://redis:6379
    depends_on:
      - mysql
      - redis

  mysql:
    image: mysql:8.0
    environment:
      MYSQL_ROOT_PASSWORD: password
      MYSQL_DATABASE: daydii
    ports:
      - "3306:3306"

  redis:
    image: redis:alpine
    ports:
      - "6379:6379"
```

### Performance Optimization

```typescript
// src/services/cache.ts - Redis Caching Strategy
export class CacheService {
  private static redis = new Redis(process.env.REDIS_URL);

  // User data caching (1 hour TTL)
  static async cacheUser(userId: string, userData: User): Promise<void> {
    await this.redis.setex(`user:${userId}`, 3600, JSON.stringify(userData));
  }

  // Sports club search caching (15 minutes TTL)
  static async cacheClubSearch(
    searchKey: string,
    results: SportClub[],
  ): Promise<void> {
    await this.redis.setex(`clubs:${searchKey}`, 900, JSON.stringify(results));
  }

  // Sleep analytics caching (6 hours TTL)
  static async cacheSleepAnalytics(
    userId: string,
    analytics: SleepAnalytics,
  ): Promise<void> {
    await this.redis.setex(
      `sleep:analytics:${userId}`,
      21600,
      JSON.stringify(analytics),
    );
  }

  // Invalidation patterns
  static async invalidateUserCache(userId: string): Promise<void> {
    const keys = await this.redis.keys(`user:${userId}*`);
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }
}

// Database connection optimization
export class DatabaseService {
  private static pool = createPool({
    uri: process.env.DATABASE_URL,
    max: 20, // Connection pool size
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  static async withTransaction<T>(
    fn: (tx: Transaction) => Promise<T>,
  ): Promise<T> {
    return await this.pool.transaction(fn);
  }

  // Batch operations for sync
  static async batchUpsert(tableName: string, records: any[]): Promise<void> {
    const chunks = this.chunk(records, 100); // Process in batches of 100

    for (const chunk of chunks) {
      await this.pool.query(this.buildBatchUpsertQuery(tableName, chunk));
    }
  }
}
```

## Migration Timeline

### Phase 1: Foundation (Week 1-2)

1. **Infrastructure Setup**

   - PlanetScale database provisioning
   - Cloudflare Workers deployment pipeline
   - Redis cache configuration
   - Monitoring and alerting setup

2. **Core API Development**
   - Authentication middleware with Clerk
   - User management endpoints
   - Database connection and ORM setup
   - Basic CRUD operations

### Phase 2: Core Features (Week 3-4)

1. **Sleep Intelligence API**

   - Smart alarm algorithms
   - Sleep profile management
   - Analytics and insights endpoints

2. **Habit Tracking System**
   - Habit CRUD operations
   - Streak calculation logic
   - Completion tracking APIs

### Phase 3: Community Features (Week 5-6)

1. **Sports Club Platform**

   - Geospatial club discovery
   - Membership management
   - Real-time notifications via Pusher

2. **Content Delivery**
   - Audio asset management
   - CDN integration with Cloudflare R2
   - Progressive download optimization

### Phase 4: Sync & Real-time (Week 7-8)

1. **Offline Synchronization**

   - Conflict resolution algorithms
   - Batch sync operations
   - Client-side sync status management

2. **Real-time Features**
   - WebSocket connections via Pusher
   - Push notification service
   - Live data updates

### Phase 5: Testing & Launch (Week 9-10)

1. **Performance Testing**

   - Load testing with artillery.io
   - Database query optimization
   - Cache hit ratio analysis

2. **Production Deployment**
   - Blue-green deployment strategy
   - Data migration execution
   - Monitoring and rollback procedures

## Security Considerations

### Data Protection

- **Encryption at rest**: PlanetScale native encryption
- **Encryption in transit**: TLS 1.3 for all API communications
- **Field-level encryption**: Sensitive data encrypted with user-specific keys
- **JWT validation**: Clerk token verification on every request

### Access Control

- **Row Level Security**: User-scoped data access in database queries
- **API rate limiting**: Per-user and per-endpoint limits via Cloudflare
- **CORS policies**: Restricted origins for web requests
- **Audit logging**: All data modifications logged for compliance

### Privacy Compliance

- **GDPR compliance**: User data export and deletion capabilities
- **Data minimization**: Only necessary data collected and stored
- **Consent management**: Clear user consent for analytics and features
- **Geographic data handling**: Location data encrypted and opt-in only

## Monitoring & Analytics

### Application Monitoring

```typescript
// Error tracking with Sentry
import * as Sentry from "@sentry/node";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.ENVIRONMENT,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Sentry.Integrations.Mysql(),
  ],
  tracesSampleRate: 0.1,
});

// Performance monitoring
export class MetricsService {
  static async trackApiCall(
    endpoint: string,
    duration: number,
    statusCode: number,
    userId?: string,
  ): Promise<void> {
    await ClickHouse.insert("api_metrics", {
      endpoint,
      duration,
      statusCode,
      userId,
      timestamp: new Date(),
    });
  }

  static async trackDatabaseQuery(
    query: string,
    duration: number,
    rowCount: number,
  ): Promise<void> {
    await ClickHouse.insert("db_metrics", {
      query: this.sanitizeQuery(query),
      duration,
      rowCount,
      timestamp: new Date(),
    });
  }
}
```

### Business Intelligence

- **User engagement metrics**: Session duration, feature adoption rates
- **Sleep quality insights**: Aggregated sleep data for health insights
- **Community analytics**: Club creation, membership growth patterns
- **Performance dashboards**: API response times, error rates, cache hit ratios

## Cost Optimization

### Serverless Cost Structure

```typescript
// Estimated monthly costs (USD)
const estimatedCosts = {
  "Cloudflare Workers": "$5/month (first 100k requests free)",
  PlanetScale: "$29/month (10M row reads, 10M row writes)",
  "Upstash Redis": "$10/month (10GB storage, 100k commands/day)",
  "Pusher Channels": "$15/month (100 concurrent connections)",
  "Cloudflare R2": "$5/month (100GB storage, 1M requests)",
  "ClickHouse Cloud": "$20/month (analytics data)",
  "Monitoring (Sentry/Grafana)": "$15/month",

  total: "$99/month for 10,000 active users",
};

// Cost per user: ~$0.01/month at scale
// Compare to Supabase: $25/month + $0.00325 per 1K API requests
```

### Optimization Strategies

- **Request deduplication**: Cache frequent queries at edge
- **Database query optimization**: Use indexes and query plans
- **Image optimization**: Cloudflare automatic resizing and WebP conversion
- **Analytics data lifecycle**: Hot data (30 days) → Cold storage (1 year) → Archive

## Success Metrics

### Technical KPIs

- **API Response Time**: P95 < 200ms globally
- **Database Query Performance**: P95 < 50ms for read queries
- **Cache Hit Ratio**: >85% for frequently accessed data
- **Uptime**: 99.9% availability (8.76 hours downtime/year)
- **Error Rate**: <0.1% of all API requests

### Business KPIs

- **User Engagement**: 80%+ daily active users retention
- **Feature Adoption**: 90%+ of users using core features within 7 days
- **Sync Performance**: 99.5%+ successful offline sync operations
- **Community Growth**: 25%+ monthly growth in sport club memberships

## Conclusion

This Hono-based serverless backend architecture provides a scalable, cost-effective replacement for Supabase while maintaining the sophisticated offline-first capabilities that make Daydii unique. The implementation leverages modern serverless technologies to deliver enterprise-grade performance at startup-friendly costs.

**Key Benefits:**

- **Cost Reduction**: 60% lower infrastructure costs compared to traditional cloud solutions
- **Performance**: Sub-200ms global response times with edge computing
- **Scalability**: Automatic scaling from 0 to millions of users without configuration
- **Developer Experience**: Type-safe APIs with excellent tooling and monitoring
- **Reliability**: Multi-cloud deployment with automatic failover capabilities

The phased migration approach ensures zero downtime while providing immediate value through improved performance and reduced operational complexity.
