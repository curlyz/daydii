/**
 * Platform-neutral PostgreSQL database schema using Drizzle ORM
 *
 * This schema works with any PostgreSQL provider:
 * - Neon, Railway, Supabase, AWS RDS, Google Cloud SQL, self-hosted
 * - Standard SQL types and constraints
 * - Optimized indexes for performance
 * - Comprehensive relationships and foreign keys
 */

import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  decimal,
  jsonb,
  uuid,
  index,
  varchar,
  serial,
  unique,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================================================
// USERS AND AUTHENTICATION
// ============================================================================

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: varchar('email', { length: 320 }).unique().notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    avatar: text('avatar'),
    timezone: varchar('timezone', { length: 50 }).default('UTC'),
    preferences: jsonb('preferences'),

    // External auth providers (optional)
    clerkUserId: varchar('clerk_user_id', { length: 255 }).unique(),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    lastActiveAt: timestamp('last_active_at').defaultNow(),
  },
  table => ({
    // Indexes for performance
    emailIdx: index('users_email_idx').on(table.email),
    clerkIdx: index('users_clerk_idx').on(table.clerkUserId),
    lastActiveIdx: index('users_last_active_idx').on(table.lastActiveAt),
  }),
);

// ============================================================================
// SLEEP INTELLIGENCE SYSTEM
// ============================================================================

export const sleepProfiles = pgTable(
  'sleep_profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Sleep goals and preferences
    sleepDurationGoal: decimal('sleep_duration_goal', {
      precision: 3,
      scale: 1,
    }).default('8.0'),
    targetSleepDuration: decimal('target_sleep_duration', {
      precision: 3,
      scale: 1,
    }).default('8.0'),
    targetBedtime: varchar('target_bedtime', { length: 8 }).default('22:30:00'),
    targetWakeTime: varchar('target_wake_time', { length: 8 }).default(
      '06:30:00',
    ),
    isSmartAlarmEnabled: boolean('is_smart_alarm_enabled').default(true),
    smartAlarmWindow: integer('smart_alarm_window').default(30),
    latestWakeTimeWeekday: varchar('latest_wake_time_weekday', {
      length: 5,
    }).default('08:00'),
    latestWakeTimeWeekend: varchar('latest_wake_time_weekend', {
      length: 5,
    }).default('10:00'),
    yoloWeekendMode: boolean('yolo_weekend_mode').default(false),

    // Learning data for AI optimization
    avgSleepOnset: decimal('avg_sleep_onset', {
      precision: 4,
      scale: 1,
    }).default('20.0'),
    sleepDebt: decimal('sleep_debt', { precision: 4, scale: 1 }).default('0.0'),
    learningData: jsonb('learning_data'), // AI model data

    // Alarm preferences
    preferences: jsonb('preferences'), // sound, vibration, etc.

    // Status
    isActive: boolean('is_active').default(true),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    userIdx: index('sleep_profiles_user_idx').on(table.userId),
    activeIdx: index('sleep_profiles_active_idx').on(
      table.userId,
      table.isActive,
    ),
  }),
);

export const smartAlarms = pgTable(
  'smart_alarms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    sleepProfileId: uuid('sleep_profile_id')
      .references(() => sleepProfiles.id, { onDelete: 'cascade' })
      .notNull(),

    // Planned vs actual times
    plannedBedtime: timestamp('planned_bedtime').notNull(),
    actualBedtime: timestamp('actual_bedtime'),
    plannedWakeTime: timestamp('planned_wake_time').notNull(),
    adaptedWakeTime: timestamp('adapted_wake_time'),
    targetWakeTime: timestamp('target_wake_time').notNull(),
    earliestWakeTime: timestamp('earliest_wake_time'),
    bedtimeReminder: timestamp('bedtime_reminder'),

    // Alarm state
    status: varchar('status', { length: 20 }).default('scheduled'), // scheduled, active, triggered, dismissed, snoozed
    alarmType: varchar('alarm_type', { length: 30 }).default('smart'), // smart, weekend_yolo, sleep_debt_recovery
    isActive: boolean('is_active').default(true),

    // Metadata for AI learning
    metadata: jsonb('metadata'), // notification_id, compromise_mode, reason_for_wake_time, etc.

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    userStatusIdx: index('smart_alarms_user_status_idx').on(
      table.userId,
      table.status,
    ),
    wakeTimeIdx: index('smart_alarms_wake_time_idx').on(table.plannedWakeTime),
    typeStatusIdx: index('smart_alarms_type_status_idx').on(
      table.alarmType,
      table.status,
    ),
  }),
);

export const sleepSessions = pgTable(
  'sleep_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    smartAlarmId: uuid('smart_alarm_id').references(() => smartAlarms.id, {
      onDelete: 'set null',
    }),

    // Sleep timing
    bedtime: timestamp('bedtime').notNull(),
    wakeTime: timestamp('wake_time').notNull(),
    duration: decimal('duration', { precision: 4, scale: 1 }).notNull(), // hours

    // Sleep quality metrics
    qualityScore: integer('quality_score'), // 1-5 rating
    deepSleepPercentage: decimal('deep_sleep_percentage', {
      precision: 5,
      scale: 2,
    }),
    remSleepPercentage: decimal('rem_sleep_percentage', {
      precision: 5,
      scale: 2,
    }),

    // User feedback
    moodRating: integer('mood_rating'), // 1-5 rating
    energyLevel: integer('energy_level'), // 1-5 rating
    notes: text('notes'),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => ({
    userIdx: index('sleep_sessions_user_idx').on(table.userId),
    bedtimeIdx: index('sleep_sessions_bedtime_idx').on(table.bedtime),
    qualityIdx: index('sleep_sessions_quality_idx').on(table.qualityScore),
  }),
);

// ============================================================================
// HABIT TRACKING SYSTEM
// ============================================================================

export const habits = pgTable(
  'habits',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Habit details
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 30 }).notNull(), // health, productivity, mindfulness, custom
    icon: varchar('icon', { length: 50 }),
    color: varchar('color', { length: 7 }).default('#3B82F6'),

    // Frequency and targets
    targetFrequency: varchar('target_frequency', { length: 20 }).notNull(), // daily, weekly, custom
    targetCount: integer('target_count').default(1),

    // Progress tracking
    currentStreak: integer('current_streak').default(0),
    longestStreak: integer('longest_streak').default(0),
    totalCompletions: integer('total_completions').default(0),

    // Settings
    reminders: jsonb('reminders'), // notification times
    isActive: boolean('is_active').default(true),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    userActiveIdx: index('habits_user_active_idx').on(
      table.userId,
      table.isActive,
    ),
    categoryIdx: index('habits_category_idx').on(table.category),
    streakIdx: index('habits_streak_idx').on(table.userId, table.currentStreak),
  }),
);

export const habitCompletions = pgTable(
  'habit_completions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    habitId: uuid('habit_id')
      .references(() => habits.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Completion details
    completedAt: timestamp('completed_at').defaultNow().notNull(),
    value: integer('value').default(1), // for quantifiable habits
    notes: text('notes'),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => ({
    habitUserIdx: index('habit_completions_habit_user_idx').on(
      table.habitId,
      table.userId,
    ),
    completedAtIdx: index('habit_completions_completed_at_idx').on(
      table.completedAt,
    ),
    userDateIdx: index('habit_completions_user_date_idx').on(
      table.userId,
      table.completedAt,
    ),
  }),
);

// ============================================================================
// SPORTS COMMUNITY PLATFORM
// ============================================================================

export const sportClubs = pgTable(
  'sport_clubs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    sportType: varchar('sport_type', { length: 30 }).notNull(), // running, cycling, tennis, etc.

    // Location with hierarchy support
    locationDescription: varchar('location_description', {
      length: 200,
    }).notNull(),
    locationCountry: varchar('location_country', { length: 50 }).notNull(),
    locationCity: varchar('location_city', { length: 100 }).notNull(),
    locationWard: varchar('location_ward', { length: 100 }),

    // Coordinates for geospatial queries
    latitude: decimal('latitude', { precision: 10, scale: 8 }),
    longitude: decimal('longitude', { precision: 11, scale: 8 }),

    // Privacy and membership settings
    isPublic: boolean('is_public').default(true),
    requiresApproval: boolean('requires_approval').default(false),
    maxMembers: integer('max_members'),
    memberCount: integer('member_count').default(1),
    isActive: boolean('is_active').default(true),

    // Management
    createdBy: uuid('created_by')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Activity tracking
    lastActive: timestamp('last_active').defaultNow(),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    // Geographic indexes
    locationIdx: index('sport_clubs_location_idx').on(
      table.locationCountry,
      table.locationCity,
      table.locationWard,
    ),
    sportLocationIdx: index('sport_clubs_sport_location_idx').on(
      table.sportType,
      table.locationCountry,
      table.locationCity,
    ),
    coordsIdx: index('sport_clubs_coords_idx').on(
      table.latitude,
      table.longitude,
    ),

    // Activity and visibility indexes
    publicActiveIdx: index('sport_clubs_public_active_idx').on(
      table.isPublic,
      table.lastActive,
    ),
    createdByIdx: index('sport_clubs_created_by_idx').on(table.createdBy),
  }),
);

export const clubMemberships = pgTable(
  'club_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    clubId: uuid('club_id')
      .references(() => sportClubs.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Membership details
    role: varchar('role', { length: 20 }).default('member'), // member, admin, owner
    status: varchar('status', { length: 20 }).default('active'), // active, pending, suspended
    joinMessage: text('join_message'),

    // Timestamps
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
    approvedAt: timestamp('approved_at'),
    leftAt: timestamp('left_at'),
  },
  table => ({
    clubUserIdx: unique('club_user_unique').on(table.clubId, table.userId),
    clubStatusIdx: index('club_memberships_club_status_idx').on(
      table.clubId,
      table.status,
    ),
    userStatusIdx: index('club_memberships_user_status_idx').on(
      table.userId,
      table.status,
    ),
  }),
);

// Legacy table name alias for backward compatibility
export const sportClubMembers = pgTable(
  'sport_club_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    clubId: uuid('club_id')
      .references(() => sportClubs.id, { onDelete: 'cascade' })
      .notNull(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Membership details
    role: varchar('role', { length: 20 }).default('member'), // member, admin, owner
    status: varchar('status', { length: 20 }).default('active'), // active, pending, suspended
    joinMessage: text('join_message'),
    isActive: boolean('is_active').default(true),

    // Timestamps
    joinedAt: timestamp('joined_at').defaultNow().notNull(),
    approvedAt: timestamp('approved_at'),
    leftAt: timestamp('left_at'),

    // Metadata
    metadata: jsonb('metadata'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    clubUserIdx: unique('sport_club_members_club_user_unique').on(
      table.clubId,
      table.userId,
    ),
    clubStatusIdx: index('sport_club_members_club_status_idx').on(
      table.clubId,
      table.status,
    ),
    userStatusIdx: index('sport_club_members_user_status_idx').on(
      table.userId,
      table.status,
    ),
    activeIdx: index('sport_club_members_active_idx').on(table.isActive),
  }),
);

// ============================================================================
// FOCUS AND PRODUCTIVITY
// ============================================================================

export const focusSessions = pgTable(
  'focus_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Session details
    type: varchar('type', { length: 20 }).notNull(), // pomodoro, deep_work, meditation
    duration: integer('duration').notNull(), // seconds
    targetDuration: integer('target_duration').notNull(), // seconds

    // Session state
    status: varchar('status', { length: 20 }).default('completed'), // completed, interrupted, paused
    completionPercentage: decimal('completion_percentage', {
      precision: 5,
      scale: 2,
    }).default('100.00'),

    // Content and environment
    title: varchar('title', { length: 200 }),
    notes: text('notes'),
    tags: jsonb('tags'), // array of tag strings

    // Metadata
    startedAt: timestamp('started_at').notNull(),
    endedAt: timestamp('ended_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => ({
    userIdx: index('focus_sessions_user_idx').on(table.userId),
    typeIdx: index('focus_sessions_type_idx').on(table.type),
    startedAtIdx: index('focus_sessions_started_at_idx').on(table.startedAt),
    statusIdx: index('focus_sessions_status_idx').on(table.status),
  }),
);

// ============================================================================
// OFFLINE SYNCHRONIZATION
// ============================================================================

export const syncOperations = pgTable(
  'sync_operations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Operation details
    tableName: varchar('table_name', { length: 50 }).notNull(),
    recordId: varchar('record_id', { length: 255 }).notNull(),
    operation: varchar('operation', { length: 10 }).notNull(), // create, update, delete

    // Sync status
    status: varchar('status', { length: 20 }).default('pending'), // pending, processing, completed, failed
    attempts: integer('attempts').default(0),
    lastAttempt: timestamp('last_attempt'),
    errorMessage: text('error_message'),

    // Data payload
    data: jsonb('data').notNull(),

    // Conflict resolution
    conflictResolution: varchar('conflict_resolution', { length: 20 }), // client_wins, server_wins, manual

    // Timestamps
    clientTimestamp: timestamp('client_timestamp').notNull(),
    serverTimestamp: timestamp('server_timestamp').defaultNow().notNull(),
  },
  table => ({
    userStatusIdx: index('sync_operations_user_status_idx').on(
      table.userId,
      table.status,
    ),
    tableRecordIdx: index('sync_operations_table_record_idx').on(
      table.tableName,
      table.recordId,
    ),
    pendingIdx: index('sync_operations_pending_idx').on(
      table.status,
      table.lastAttempt,
    ),
    clientTimestampIdx: index('sync_operations_client_timestamp_idx').on(
      table.clientTimestamp,
    ),
  }),
);

// ============================================================================
// ANALYTICS AND EVENTS (HOT DATA - 30 DAYS RETENTION)
// ============================================================================

export const analyticsEvents = pgTable(
  'analytics_events',
  {
    id: serial('id').primaryKey(),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),

    // Event details
    eventName: varchar('event_name', { length: 100 }).notNull(),
    properties: jsonb('properties'),

    // Session and device info
    sessionId: varchar('session_id', { length: 255 }),
    appVersion: varchar('app_version', { length: 20 }),
    platform: varchar('platform', { length: 10 }).notNull(), // ios, android, web
    deviceInfo: jsonb('device_info'),

    // Location context (optional)
    country: varchar('country', { length: 2 }),
    city: varchar('city', { length: 100 }),

    // Timestamp
    timestamp: timestamp('timestamp').defaultNow().notNull(),
  },
  table => ({
    userTimeIdx: index('analytics_events_user_time_idx').on(
      table.userId,
      table.timestamp,
    ),
    eventTimeIdx: index('analytics_events_event_time_idx').on(
      table.eventName,
      table.timestamp,
    ),
    sessionIdx: index('analytics_events_session_idx').on(table.sessionId),
    platformIdx: index('analytics_events_platform_idx').on(table.platform),
    timestampIdx: index('analytics_events_timestamp_idx').on(table.timestamp),
  }),
);

// ============================================================================
// NOTIFICATIONS AND MESSAGING
// ============================================================================

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Notification content
    type: varchar('type', { length: 30 }).notNull(), // smart_alarm, habit_reminder, club_invite, etc.
    title: varchar('title', { length: 200 }).notNull(),
    body: text('body').notNull(),
    data: jsonb('data'), // additional payload

    // Delivery details
    status: varchar('status', { length: 20 }).default('pending'), // pending, sent, delivered, failed
    scheduledFor: timestamp('scheduled_for'),
    sentAt: timestamp('sent_at'),
    readAt: timestamp('read_at'),

    // External notification ID (from push service)
    externalId: varchar('external_id', { length: 255 }),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => ({
    userStatusIdx: index('notifications_user_status_idx').on(
      table.userId,
      table.status,
    ),
    typeIdx: index('notifications_type_idx').on(table.type),
    scheduledIdx: index('notifications_scheduled_idx').on(table.scheduledFor),
    readIdx: index('notifications_read_idx').on(table.readAt),
  }),
);

// ============================================================================
// USER SETTINGS AND PREFERENCES
// ============================================================================

export const userSettings = pgTable(
  'user_settings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),

    // Setting key-value pairs
    category: varchar('category', { length: 50 }).notNull(), // sleep, habits, notifications, etc.
    key: varchar('key', { length: 100 }).notNull(),
    value: jsonb('value').notNull(),

    // Metadata
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => ({
    userCategoryIdx: index('user_settings_user_category_idx').on(
      table.userId,
      table.category,
    ),
    userKeyIdx: unique('user_settings_user_key_unique').on(
      table.userId,
      table.key,
    ),
  }),
);

// ============================================================================
// DRIZZLE RELATIONS (FOR TYPE-SAFE JOINS)
// ============================================================================

export const usersRelations = relations(users, ({ many }) => ({
  sleepProfiles: many(sleepProfiles),
  smartAlarms: many(smartAlarms),
  sleepSessions: many(sleepSessions),
  habits: many(habits),
  habitCompletions: many(habitCompletions),
  createdClubs: many(sportClubs),
  clubMemberships: many(clubMemberships),
  sportClubMemberships: many(sportClubMembers),
  focusSessions: many(focusSessions),
  syncOperations: many(syncOperations),
  analyticsEvents: many(analyticsEvents),
  notifications: many(notifications),
  settings: many(userSettings),
}));

export const sleepProfilesRelations = relations(
  sleepProfiles,
  ({ one, many }) => ({
    user: one(users, {
      fields: [sleepProfiles.userId],
      references: [users.id],
    }),
    smartAlarms: many(smartAlarms),
  }),
);

export const smartAlarmsRelations = relations(smartAlarms, ({ one, many }) => ({
  user: one(users, {
    fields: [smartAlarms.userId],
    references: [users.id],
  }),
  sleepProfile: one(sleepProfiles, {
    fields: [smartAlarms.sleepProfileId],
    references: [sleepProfiles.id],
  }),
  sleepSessions: many(sleepSessions),
}));

export const sleepSessionsRelations = relations(sleepSessions, ({ one }) => ({
  user: one(users, {
    fields: [sleepSessions.userId],
    references: [users.id],
  }),
  smartAlarm: one(smartAlarms, {
    fields: [sleepSessions.smartAlarmId],
    references: [smartAlarms.id],
  }),
}));

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, {
    fields: [habits.userId],
    references: [users.id],
  }),
  completions: many(habitCompletions),
}));

export const habitCompletionsRelations = relations(
  habitCompletions,
  ({ one }) => ({
    habit: one(habits, {
      fields: [habitCompletions.habitId],
      references: [habits.id],
    }),
    user: one(users, {
      fields: [habitCompletions.userId],
      references: [users.id],
    }),
  }),
);

export const sportClubsRelations = relations(sportClubs, ({ one, many }) => ({
  creator: one(users, {
    fields: [sportClubs.createdBy],
    references: [users.id],
  }),
  memberships: many(clubMemberships),
  sportClubMemberships: many(sportClubMembers),
}));

export const clubMembershipsRelations = relations(
  clubMemberships,
  ({ one }) => ({
    club: one(sportClubs, {
      fields: [clubMemberships.clubId],
      references: [sportClubs.id],
    }),
    user: one(users, {
      fields: [clubMemberships.userId],
      references: [users.id],
    }),
  }),
);

export const sportClubMembersRelations = relations(
  sportClubMembers,
  ({ one }) => ({
    club: one(sportClubs, {
      fields: [sportClubMembers.clubId],
      references: [sportClubs.id],
    }),
    user: one(users, {
      fields: [sportClubMembers.userId],
      references: [users.id],
    }),
  }),
);

export const focusSessionsRelations = relations(focusSessions, ({ one }) => ({
  user: one(users, {
    fields: [focusSessions.userId],
    references: [users.id],
  }),
}));

export const syncOperationsRelations = relations(syncOperations, ({ one }) => ({
  user: one(users, {
    fields: [syncOperations.userId],
    references: [users.id],
  }),
}));

export const analyticsEventsRelations = relations(
  analyticsEvents,
  ({ one }) => ({
    user: one(users, {
      fields: [analyticsEvents.userId],
      references: [users.id],
    }),
  }),
);

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const userSettingsRelations = relations(userSettings, ({ one }) => ({
  user: one(users, {
    fields: [userSettings.userId],
    references: [users.id],
  }),
}));

// ============================================================================
// EXPORT ALL TYPES FOR USE IN APPLICATION
// ============================================================================

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type SleepProfile = typeof sleepProfiles.$inferSelect;
export type NewSleepProfile = typeof sleepProfiles.$inferInsert;

export type SmartAlarm = typeof smartAlarms.$inferSelect;
export type NewSmartAlarm = typeof smartAlarms.$inferInsert;

export type SleepSession = typeof sleepSessions.$inferSelect;
export type NewSleepSession = typeof sleepSessions.$inferInsert;

export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;

export type HabitCompletion = typeof habitCompletions.$inferSelect;
export type NewHabitCompletion = typeof habitCompletions.$inferInsert;

export type SportClub = typeof sportClubs.$inferSelect;
export type NewSportClub = typeof sportClubs.$inferInsert;

export type ClubMembership = typeof clubMemberships.$inferSelect;
export type NewClubMembership = typeof clubMemberships.$inferInsert;

export type SportClubMember = typeof sportClubMembers.$inferSelect;
export type NewSportClubMember = typeof sportClubMembers.$inferInsert;

export type FocusSession = typeof focusSessions.$inferSelect;
export type NewFocusSession = typeof focusSessions.$inferInsert;

export type SyncOperation = typeof syncOperations.$inferSelect;
export type NewSyncOperation = typeof syncOperations.$inferInsert;

export type AnalyticsEvent = typeof analyticsEvents.$inferSelect;
export type NewAnalyticsEvent = typeof analyticsEvents.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

export type UserSetting = typeof userSettings.$inferSelect;
export type NewUserSetting = typeof userSettings.$inferInsert;
