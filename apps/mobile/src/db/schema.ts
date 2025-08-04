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

// Enhanced sleep sessions with full AsyncStorage data migration
export const dailySleepRecords = sqliteTable('daily_sleep_records', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  date: text('date').notNull(), // YYYY-MM-DD format

  // Core Timing (from AsyncStorage DailySleepRecord)
  plannedBedtime: text('planned_bedtime').notNull(), // ISO timestamp
  actualBedtime: text('actual_bedtime').notNull(), // ISO timestamp
  wakeUpGoal: text('wake_up_goal').notNull(), // ISO timestamp
  actualWakeUp: text('actual_wake_up').notNull(), // ISO timestamp
  sleepDuration: integer('sleep_duration').notNull(), // minutes
  sleepLatency: integer('sleep_latency').notNull().default(0), // minutes to fall asleep

  // Performance
  snoozeCount: integer('snooze_count').notNull().default(0),
  snoozeTotal: integer('snooze_total').notNull().default(0), // total snooze time in minutes
  wakeUpMethod: text('wake_up_method').notNull(), // 'music', 'podcast', 'rain_sounds'
  wakeUpSuccess: integer('wake_up_success', { mode: 'boolean' })
    .notNull()
    .default(false),

  // Quality Indicators
  sleepQuality: integer('sleep_quality').notNull(), // 1-5 scale
  morningMood: text('morning_mood').notNull(), // 'terrible', 'poor', 'okay', 'good', 'amazing'
  energyLevel: integer('energy_level').notNull(), // 1-5 scale

  // Lifestyle Context
  screenTimeBeforeBed: integer('screen_time_before_bed').notNull().default(0), // minutes
  lastScreenUsage: text('last_screen_usage').notNull(), // ISO timestamp
  physicalActivity: integer('physical_activity').notNull().default(0), // minutes of exercise
  caffeineIntake: text('caffeine_intake', { mode: 'json' }).$type<
    Array<{ time: Date; amount: number }>
  >(),

  // Environmental
  roomTemperature: real('room_temperature'),
  weatherCondition: text('weather_condition'),
  noiseLevel: text('noise_level'), // 'quiet', 'moderate', 'noisy'

  // Habit Integration
  bedtimeRoutineCompleted: integer('bedtime_routine_completed', {
    mode: 'boolean',
  })
    .notNull()
    .default(false),
  morningRoutineCompleted: integer('morning_routine_completed', {
    mode: 'boolean',
  })
    .notNull()
    .default(false),
  meditationTime: integer('meditation_time'), // minutes
  readingTime: integer('reading_time'), // minutes

  // Analytics
  sleepDebt: integer('sleep_debt').notNull().default(0), // cumulative sleep debt in minutes
  weeklyConsistency: integer('weekly_consistency').notNull().default(0), // 0-100%
  optimalBedtimeRecommendation: text(
    'optimal_bedtime_recommendation'
  ).notNull(), // ISO timestamp

  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Sleep analytics and summaries (materialized views from AsyncStorage)
export const sleepAnalytics = sqliteTable('sleep_analytics', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),

  // Time period
  type: text('type').notNull(), // 'weekly', 'monthly'
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(), // YYYY-MM-DD

  // Weekly summary data (from AsyncStorage WeeklySleepSummary)
  averageSleepDuration: real('average_sleep_duration'),
  consistencyScore: integer('consistency_score'), // 0-100%
  successRate: real('success_rate'), // percentage of goals met
  dominantPattern: text('dominant_pattern'), // 'consistent', 'improving', 'declining', etc.
  landscapePoints: text('landscape_points', { mode: 'json' }).$type<number[]>(), // mountain/valley heights
  waveAmplitude: real('wave_amplitude'), // consistency wave strength
  streakDays: integer('streak_days').notNull().default(0),
  bestDay: text('best_day'), // day of week
  challengingDay: text('challenging_day'), // day of week

  // Monthly analytics data (from AsyncStorage MonthlySleepAnalytics)
  gardenGrowthStage: text('garden_growth_stage'), // 'seeds', 'sprouts', 'saplings', 'trees', 'flowers'
  architecturalProgress: integer('architectural_progress'), // building blocks height
  riverFlowSmoothness: integer('river_flow_smoothness'), // 0-100% flow consistency
  chronotype: text('chronotype'), // 'early_bird', 'night_owl', 'flexible'
  optimalSleepDuration: integer('optimal_sleep_duration'), // minutes
  naturalBedtime: text('natural_bedtime'), // ISO timestamp
  naturalWakeTime: text('natural_wake_time'), // ISO timestamp

  // Correlation data (JSON stored)
  correlationData: text('correlation_data', { mode: 'json' }).$type<{
    screenTimeImpact?: {
      strength: number;
      description: string;
      confidence: number;
    };
    exerciseImpact?: {
      strength: number;
      description: string;
      confidence: number;
    };
    caffeineImpact?: {
      strength: number;
      description: string;
      confidence: number;
    };
  }>(),

  // Visual themes (JSON stored)
  visualData: text('visual_data', { mode: 'json' }).$type<{
    colorProfile?: {
      primary: string;
      secondary: string;
      accent: string;
      intensity: number;
    };
    visualMotif?: { type: string; complexity: number; symmetry: number };
  }>(),

  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Sleep streaks tracking (from AsyncStorage streak data)
export const sleepStreaks = sqliteTable('sleep_streaks', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),

  currentStreak: integer('current_streak').notNull().default(0),
  bestStreak: integer('best_streak').notNull().default(0),
  streakType: text('streak_type').notNull(), // 'sleep_goal', 'consistency', 'quality'
  lastUpdated: text('last_updated').default(
    sql`(datetime('now', 'localtime'))`
  ),

  // Streak metadata
  metadata: text('metadata', { mode: 'json' }).$type<{
    streakStartDate?: string;
    lastSuccessDate?: string;
    goalsMet?: number;
    totalDays?: number;
  }>(),

  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Music assets and metadata (from AsyncStorage LocalStore)
export const musicAssets = sqliteTable('music_assets', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),

  // Basic metadata
  title: text('title').notNull(),
  artist: text('artist'),
  duration: integer('duration'), // seconds
  category: text('category').notNull(), // 'sleep', 'focus', 'healing', 'ambient'
  isPremium: integer('is_premium', { mode: 'boolean' })
    .notNull()
    .default(false),

  // Download information
  downloadUrl: text('download_url').notNull(),
  localPath: text('local_path'), // null if not downloaded
  fileSize: integer('file_size').notNull(), // bytes
  checksum: text('checksum'),

  // Usage tracking
  downloadedAt: text('downloaded_at'),
  lastAccessedAt: text('last_accessed_at'),
  playCount: integer('play_count').notNull().default(0),

  // Preferences
  isFavorite: integer('is_favorite', { mode: 'boolean' })
    .notNull()
    .default(false),
  isPreloaded: integer('is_preloaded', { mode: 'boolean' })
    .notNull()
    .default(false),

  createdAt: text('created_at').default(sql`(datetime('now', 'localtime'))`),
  updatedAt: text('updated_at').default(sql`(datetime('now', 'localtime'))`),
});

// Storage statistics tracking (from AsyncStorage StorageStats)
export const storageStatistics = sqliteTable('storage_statistics', {
  id: text('id').primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),

  // Storage metrics
  totalSize: integer('total_size').notNull(), // bytes
  usedSize: integer('used_size').notNull(), // bytes
  availableSize: integer('available_size').notNull(), // bytes
  musicCount: integer('music_count').notNull().default(0),

  // Categorized usage
  sleepMusicSize: integer('sleep_music_size').notNull().default(0),
  focusMusicSize: integer('focus_music_size').notNull().default(0),
  healingMusicSize: integer('healing_music_size').notNull().default(0),
  ambientMusicSize: integer('ambient_music_size').notNull().default(0),

  // Cleanup tracking
  lastCleanup: text('last_cleanup'),
  itemsCleanedUp: integer('items_cleaned_up').notNull().default(0),
  bytesFreed: integer('bytes_freed').notNull().default(0),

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
  // New unified tables
  dailySleepRecords,
  sleepAnalytics,
  sleepStreaks,
  musicAssets,
  storageStatistics,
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

// New unified table types
export type DailySleepRecord = typeof dailySleepRecords.$inferSelect;
export type NewDailySleepRecord = typeof dailySleepRecords.$inferInsert;

export type SleepAnalytics = typeof sleepAnalytics.$inferSelect;
export type NewSleepAnalytics = typeof sleepAnalytics.$inferInsert;

export type SleepStreak = typeof sleepStreaks.$inferSelect;
export type NewSleepStreak = typeof sleepStreaks.$inferInsert;

export type MusicAsset = typeof musicAssets.$inferSelect;
export type NewMusicAsset = typeof musicAssets.$inferInsert;

export type StorageStatistics = typeof storageStatistics.$inferSelect;
export type NewStorageStatistics = typeof storageStatistics.$inferInsert;
