import {
  sqliteTable,
  text,
  integer,
  real,
  blob,
} from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Users table for local user data and preferences
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  avatar: text('avatar'), // Base64 or URI
  timezone: text('timezone').notNull().default('UTC'),
  preferences: text('preferences', { mode: 'json' }).$type<{
    theme: 'light' | 'dark' | 'auto';
    soundEnabled: boolean;
    vibrationEnabled: boolean;
    defaultAlarmSound: string;
    wakeUpTimeGoal?: string; // HH:MM format
  }>(),
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Smart Sleep Profiles - replaces traditional alarms
export const sleepProfiles = sqliteTable('sleep_profiles', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sleepDurationGoal: real('sleep_duration_goal').notNull().default(8.0), // hours
  latestWakeTimeWeekday: text('latest_wake_time_weekday')
    .notNull()
    .default('08:00'), // HH:MM
  latestWakeTimeWeekend: text('latest_wake_time_weekend')
    .notNull()
    .default('10:00'), // HH:MM
  yoloWeekendMode: integer('yolo_weekend_mode', { mode: 'boolean' })
    .notNull()
    .default(false),
  avgSleepOnset: real('avg_sleep_onset').notNull().default(20), // minutes to fall asleep
  sleepDebt: real('sleep_debt').notNull().default(0), // accumulated sleep deficit in hours
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),

  // Adaptive learning parameters
  learningData: text('learning_data', { mode: 'json' }).$type<{
    bedtimePattern?: number[]; // average bedtime by day of week (minutes since midnight)
    sleepOnsetPattern?: number[]; // average sleep onset by day of week (minutes)
    wakeQualityPattern?: number[]; // average wake quality by day of week (1-5)
    optimalSleepDuration?: number; // learned optimal duration
    environmentalFactors?: {
      temperature?: number;
      noise?: 'quiet' | 'moderate' | 'loud';
      lighting?: 'dark' | 'dim' | 'bright';
    };
  }>(),

  // Preferences
  preferences: text('preferences', { mode: 'json' }).$type<{
    soundFile: string;
    volume: number;
    vibrate: boolean;
    gradualWakeup: boolean;
    smartSnooze: boolean; // AI-powered snooze decisions
    communityAccountability: boolean; // share sleep goals with friends
  }>(),

  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Smart Alarms - dynamic alarms created by the system
export const smartAlarms = sqliteTable('smart_alarms', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sleepProfileId: text('sleep_profile_id')
    .references(() => sleepProfiles.id, { onDelete: 'cascade' })
    .notNull(),

  // Calculated times
  plannedBedtime: text('planned_bedtime').notNull(), // ISO timestamp
  actualBedtime: text('actual_bedtime'), // ISO timestamp when user went to bed
  plannedWakeTime: text('planned_wake_time').notNull(), // ISO timestamp
  adaptedWakeTime: text('adapted_wake_time'), // Final calculated wake time

  // Alarm state
  status: text('status').notNull().default('scheduled'), // 'scheduled', 'active', 'triggered', 'dismissed', 'snoozed'
  alarmType: text('alarm_type').notNull().default('smart'), // 'smart', 'weekend_yolo', 'sleep_debt_recovery'

  // Metadata
  metadata: text('metadata', { mode: 'json' }).$type<{
    notificationId?: string;
    sleepSessionId?: string;
    predictedSleepQuality?: number;
    reasonForWakeTime?: string; // explanation for user
    compromiseMode?: boolean; // true if sleep goal was compromised for deadline
    yoloModeActive?: boolean;
  }>(),

  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Keep traditional alarms table for backwards compatibility and manual alarms
export const alarms = sqliteTable('alarms', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  time: text('time').notNull(), // HH:MM format
  days: text('days', { mode: 'json' }).$type<number[]>().notNull(), // [0,1,2,3,4,5,6] for Sun-Sat
  enabled: integer('enabled', { mode: 'boolean' }).notNull().default(true),
  soundFile: text('sound_file').notNull(),
  volume: real('volume').notNull().default(1.0),
  vibrate: integer('vibrate', { mode: 'boolean' }).notNull().default(true),
  snoozeEnabled: integer('snooze_enabled', { mode: 'boolean' })
    .notNull()
    .default(true),
  snoozeDuration: integer('snooze_duration').notNull().default(5), // minutes
  gradualWakeup: integer('gradual_wakeup', { mode: 'boolean' })
    .notNull()
    .default(false),
  isSmartAlarm: integer('is_smart_alarm', { mode: 'boolean' })
    .notNull()
    .default(false), // legacy vs smart
  metadata: text('metadata', { mode: 'json' }).$type<{
    notificationId?: string;
    lastTriggered?: string;
    snoozeCount?: number;
  }>(),
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Community activities/sessions
export const activities = sqliteTable('activities', {
  id: text('id').primaryKey(),
  creatorId: text('creator_id').references(() => users.id),
  title: text('title').notNull(),
  description: text('description'),
  scheduledTime: text('scheduled_time').notNull(), // ISO timestamp
  duration: integer('duration').notNull().default(30), // minutes
  type: text('type').notNull(), // 'workout', 'meditation', 'study', 'custom'
  maxParticipants: integer('max_participants'),
  currentParticipants: integer('current_participants').notNull().default(0),
  status: text('status').notNull().default('scheduled'), // 'scheduled', 'active', 'completed', 'cancelled'
  isPrivate: integer('is_private', { mode: 'boolean' })
    .notNull()
    .default(false),
  location: text('location'), // Optional location description
  tags: text('tags', { mode: 'json' }).$type<string[]>(),
  metadata: text('metadata', { mode: 'json' }).$type<{
    backgroundGradient?: string[];
    icon?: string;
    reminders?: number[]; // minutes before activity
  }>(),
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// User participation in activities
export const participations = sqliteTable('participations', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  activityId: text('activity_id').references(() => activities.id, {
    onDelete: 'cascade',
  }),
  status: text('status').notNull().default('joined'), // 'joined', 'completed', 'missed', 'left'
  joinedAt: text('joined_at').default(sql`(datetime('now', 'localtime'))`),
  completedAt: text('completed_at'),
  feedback: text('feedback'), // Optional user feedback
  rating: integer('rating'), // 1-5 stars
});

// Habits tracking
export const habits = sqliteTable('habits', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  category: text('category').notNull(), // 'health', 'productivity', 'mindfulness', 'custom'
  icon: text('icon'),
  color: text('color').notNull().default('#3B82F6'),
  targetFrequency: text('target_frequency').notNull(), // 'daily', 'weekly', 'custom'
  targetCount: integer('target_count').notNull().default(1), // per frequency period
  streak: integer('streak').notNull().default(0),
  longestStreak: integer('longest_streak').notNull().default(0),
  totalCompletions: integer('total_completions').notNull().default(0),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  reminders: text('reminders', { mode: 'json' }).$type<{
    enabled: boolean;
    times: string[]; // HH:MM format
  }>(),
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Habit completion tracking
export const habitCompletions = sqliteTable('habit_completions', {
  id: text('id').primaryKey(),
  habitId: text('habit_id').references(() => habits.id, {
    onDelete: 'cascade',
  }),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  completedAt: text('completed_at').notNull(),
  date: text('date').notNull(), // YYYY-MM-DD format for easy querying
  count: integer('count').notNull().default(1), // How many times completed on this date
  notes: text('notes'),
  mood: integer('mood'), // 1-5 scale, optional mood tracking
});

// Sleep tracking data
export const sleepSessions = sqliteTable('sleep_sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  bedtime: text('bedtime').notNull(), // ISO timestamp
  wakeTime: text('wake_time'), // ISO timestamp, null if still sleeping
  plannedWakeTime: text('planned_wake_time'), // User's intended wake time
  sleepDuration: integer('sleep_duration'), // minutes, calculated when session ends
  sleepQuality: integer('sleep_quality'), // 1-5 scale, user-reported
  sleepScore: real('sleep_score'), // Calculated score based on various factors
  interruptions: integer('interruptions').notNull().default(0),
  notes: text('notes'),
  mood: integer('mood'), // Morning mood rating 1-5
  metadata: text('metadata', { mode: 'json' }).$type<{
    alarmUsed?: boolean;
    snoozeCount?: number;
    activityBefore?: string; // What user did before sleep
    environment?: {
      temperature?: number;
      noise?: 'quiet' | 'moderate' | 'loud';
      lighting?: 'dark' | 'dim' | 'bright';
    };
  }>(),
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
});

// Notifications/reminders
export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // 'alarm', 'activity', 'habit', 'community', 'system'
  title: text('title').notNull(),
  message: text('message').notNull(),
  data: text('data', { mode: 'json' }).$type<Record<string, unknown>>(), // Additional payload
  scheduledFor: text('scheduled_for'), // ISO timestamp for scheduled notifications
  sentAt: text('sent_at'), // When notification was actually sent
  readAt: text('read_at'), // When user read the notification
  actionTaken: text('action_taken'), // What action user took ('dismissed', 'opened', 'snoozed')
  priority: text('priority').notNull().default('normal'), // 'low', 'normal', 'high', 'urgent'
  category: text('category'), // For notification grouping
  isRead: integer('is_read', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
});

// App settings and configuration
export const settings = sqliteTable('settings', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  category: text('category').notNull(), // 'general', 'notifications', 'privacy', 'sync'
  key: text('key').notNull(),
  value: text('value').notNull(),
  type: text('type').notNull().default('string'), // 'string', 'number', 'boolean', 'json'
  isGlobal: integer('is_global', { mode: 'boolean' }).notNull().default(false), // App-wide vs user-specific
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Sync status for offline-first architecture
export const syncStatus = sqliteTable('sync_status', {
  id: text('id').primaryKey(),
  tableName: text('table_name').notNull(),
  recordId: text('record_id').notNull(),
  action: text('action').notNull(), // 'create', 'update', 'delete'
  status: text('status').notNull().default('pending'), // 'pending', 'synced', 'failed'
  attempts: integer('attempts').notNull().default(0),
  lastAttempt: text('last_attempt'),
  errorMessage: text('error_message'),
  data: blob('data'), // Serialized record data for conflict resolution
  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
});

// Export all tables for easy import
export const schema = {
  users,
  sleepProfiles,
  smartAlarms,
  alarms, // legacy
  activities,
  participations,
  habits,
  habitCompletions,
  sleepSessions,
  notifications,
  settings,
  syncStatus,
};

// Type exports for TypeScript
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type SleepProfile = typeof sleepProfiles.$inferSelect;
export type NewSleepProfile = typeof sleepProfiles.$inferInsert;

export type SmartAlarm = typeof smartAlarms.$inferSelect;
export type NewSmartAlarm = typeof smartAlarms.$inferInsert;

export type Alarm = typeof alarms.$inferSelect;
export type NewAlarm = typeof alarms.$inferInsert;

export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;

export type Participation = typeof participations.$inferSelect;
export type NewParticipation = typeof participations.$inferInsert;

export type Habit = typeof habits.$inferSelect;
export type NewHabit = typeof habits.$inferInsert;

export type HabitCompletion = typeof habitCompletions.$inferSelect;
export type NewHabitCompletion = typeof habitCompletions.$inferInsert;

export type SleepSession = typeof sleepSessions.$inferSelect;
export type NewSleepSession = typeof sleepSessions.$inferInsert;

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;

export type Setting = typeof settings.$inferSelect;
export type NewSetting = typeof settings.$inferInsert;

export type SyncStatus = typeof syncStatus.$inferSelect;
export type NewSyncStatus = typeof syncStatus.$inferInsert;
