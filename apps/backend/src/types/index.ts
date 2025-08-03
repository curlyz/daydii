/**
 * Core type definitions for Daydii backend
 */

// Import the actual Drizzle transaction type
import type { PgTransaction } from 'drizzle-orm/pg-core';
import type { PostgresJsQueryResultHKT } from 'drizzle-orm/postgres-js';
import type { ExtractTablesWithRelations } from 'drizzle-orm';

// Base types
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface TimestampedEntity extends BaseEntity {
  deletedAt?: Date;
}

// User types
export interface User extends BaseEntity {
  clerkId: string;
  email: string | null;
  name: string;
  avatar: string | null;
  timezone: string;
  preferences: UserPreferences;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  defaultAlarmSound: string;
  wakeUpTimeGoal?: string;
}

// Sleep types
export interface SleepProfile extends BaseEntity {
  userId: string;
  sleepDurationGoal: number;
  latestWakeTimeWeekday: string;
  latestWakeTimeWeekend: string;
  yoloWeekendMode: boolean;
  avgSleepOnset: number;
  sleepDebt: number;
  isActive: boolean;
  learningData: SleepLearningData;
  preferences: SleepPreferences;
}

export interface SleepLearningData {
  bedtimePattern?: number[];
  sleepOnsetPattern?: number[];
  wakeQualityPattern?: number[];
  optimalSleepDuration?: number;
  environmentalFactors?: {
    temperature?: number;
    noise?: 'quiet' | 'moderate' | 'loud';
    lighting?: 'dark' | 'dim' | 'bright';
  };
}

export interface SleepPreferences {
  soundFile: string;
  volume: number;
  vibrate: boolean;
  gradualWakeup: boolean;
  smartSnooze: boolean;
  communityAccountability: boolean;
}

export interface SmartAlarm extends BaseEntity {
  userId: string;
  sleepProfileId: string;
  plannedBedtime: Date;
  actualBedtime?: Date;
  plannedWakeTime: Date;
  adaptedWakeTime?: Date;
  status: 'scheduled' | 'active' | 'triggered' | 'dismissed' | 'snoozed';
  alarmType: 'smart' | 'weekend_yolo' | 'sleep_debt_recovery';
  metadata: SmartAlarmMetadata;
}

export interface SmartAlarmMetadata {
  notificationId?: string;
  sleepSessionId?: string;
  predictedSleepQuality?: number;
  reasonForWakeTime?: string;
  compromiseMode?: boolean;
  yoloModeActive?: boolean;
}

export interface SleepSession extends BaseEntity {
  userId: string;
  bedtime: Date;
  wakeTime?: Date;
  plannedWakeTime?: Date;
  sleepDuration?: number;
  sleepQuality?: 1 | 2 | 3 | 4 | 5;
  sleepScore?: number;
  interruptions: number;
  notes?: string;
  mood?: 1 | 2 | 3 | 4 | 5;
  metadata: SleepSessionMetadata;
}

export interface SleepSessionMetadata {
  alarmUsed?: boolean;
  snoozeCount?: number;
  activityBefore?: string;
  environment?: {
    temperature?: number;
    noise?: 'quiet' | 'moderate' | 'loud';
    lighting?: 'dark' | 'dim' | 'bright';
  };
}

// Sports types
export type SportType =
  | 'running'
  | 'cycling'
  | 'tennis'
  | 'basketball'
  | 'volleyball'
  | 'swimming'
  | 'hiking'
  | 'yoga'
  | 'soccer'
  | 'badminton'
  | 'table_tennis'
  | 'other';

export interface SportClub extends BaseEntity {
  name: string;
  description?: string;
  sportType: SportType;
  locationDescription: string;
  locationCountry: string;
  locationCity: string;
  locationWard?: string;
  latitude?: number;
  longitude?: number;
  isPublic: boolean;
  requiresApproval: boolean;
  maxMembers?: number;
  memberCount: number;
  createdBy: string;
  lastActive: Date;
}

export interface ClubMember extends BaseEntity {
  clubId: string;
  userId: string;
  username: string;
  role: 'creator' | 'admin' | 'member';
  status: 'active' | 'pending' | 'inactive';
  joinedAt: Date;
  lastSeen?: Date;
  joinMessage?: string;
}

export interface Activity extends BaseEntity {
  creatorId: string;
  title: string;
  description?: string;
  scheduledTime: Date;
  duration: number;
  type: 'workout' | 'meditation' | 'study' | 'custom';
  maxParticipants?: number;
  currentParticipants: number;
  status: 'scheduled' | 'active' | 'completed' | 'cancelled';
  isPrivate: boolean;
  location?: string;
  tags?: string[];
  metadata: ActivityMetadata;
}

export interface ActivityMetadata {
  backgroundGradient?: string[];
  icon?: string;
  reminders?: number[];
}

// Habit types
export interface Habit extends BaseEntity {
  userId: string;
  name: string;
  description?: string;
  category: 'health' | 'productivity' | 'mindfulness' | 'custom';
  icon?: string;
  color: string;
  targetFrequency: 'daily' | 'weekly' | 'custom';
  targetCount: number;
  streak: number;
  longestStreak: number;
  totalCompletions: number;
  isActive: boolean;
  reminders: HabitReminders;
}

export interface HabitReminders {
  enabled: boolean;
  times: string[];
}

export interface HabitCompletion extends BaseEntity {
  habitId: string;
  userId: string;
  completedAt: Date;
  date: string;
  count: number;
  notes?: string;
  mood?: 1 | 2 | 3 | 4 | 5;
}

// Notification types
export interface Notification extends BaseEntity {
  userId: string;
  type: 'alarm' | 'activity' | 'habit' | 'community' | 'system';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  scheduledFor?: Date;
  sentAt?: Date;
  readAt?: Date;
  actionTaken?: 'dismissed' | 'opened' | 'snoozed';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  category?: string;
  isRead: boolean;
}

// Sync types
export interface SyncOperation extends BaseEntity {
  userId: string;
  tableName: string;
  recordId: string;
  operation: 'create' | 'update' | 'delete';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  attempts: number;
  lastAttempt?: Date;
  errorMessage?: string;
  data: Record<string, unknown>;
  clientTimestamp: Date;
  serverTimestamp: Date;
}

// Settings types
export interface Setting extends BaseEntity {
  userId?: string;
  category: 'general' | 'notifications' | 'privacy' | 'sync';
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  isGlobal: boolean;
}

// File types
export interface FileUpload extends BaseEntity {
  userId: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  category: 'avatar' | 'club_image' | 'activity_image' | 'other';
}

// Analytics types
export interface AnalyticsEvent {
  userId?: string;
  eventName: string;
  properties: Record<string, unknown>;
  timestamp: Date;
  sessionId?: string;
  appVersion?: string;
  platform: 'ios' | 'android';
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Error types
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  stack?: string;
}

// Authentication types
export interface AuthenticatedUser {
  id: string;
  clerkId: string;
  email: string | null;
  name: string;
  authProvider: 'clerk' | 'jwt';
  role?: string | undefined;
  permissions?: string[] | undefined;
}

export interface JWTPayload {
  sub: string;
  email?: string;
  name?: string;
  exp: number;
  iat: number;
}

// Location types
export interface LocationData {
  country: string;
  city: string;
  ward?: string;
  latitude?: number;
  longitude?: number;
}

export interface GeospatialQuery {
  latitude: number;
  longitude: number;
  radiusKm: number;
}

// Search types
export interface SearchQuery {
  query?: string;
  filters?: Record<string, unknown>;
  sort?: string;
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

// Real-time types
export interface RealtimeEvent {
  type: string;
  data: Record<string, unknown>;
  timestamp: Date;
  userId?: string;
  channel: string;
}

// AI types
export interface AIRecommendation {
  type: 'sleep' | 'habit' | 'activity' | 'club';
  title: string;
  description: string;
  confidence: number;
  data: Record<string, unknown>;
}

export interface SleepOptimization {
  recommendedBedtime: Date;
  recommendedWakeTime: Date;
  sleepDuration: number;
  reasoning: string;
  confidence: number;
  adjustments: string[];
}

// Logger types
export interface Logger {
  info: (message: string, ...args: unknown[]) => void;
  warn: (message: string, ...args: unknown[]) => void;
  error: (message: string, ...args: unknown[]) => void;
  debug: (message: string, ...args: unknown[]) => void;
}

export interface DatabaseQueryResult {
  result: unknown;
  timestamp: number;
  ttl: number;
}

export interface DatabaseConnectionHealth {
  isHealthy: boolean;
  lastCheck: number;
  consecutiveFailures: number;
  totalQueries: number;
  averageLatency: number;
}

export interface PostgresNotice {
  message: string;
  severity: string;
  code: string;
}

export interface DatabaseHealthCheck {
  status: 'healthy' | 'unhealthy';
  latency?: number | undefined;
  error?: string | undefined;
  details: {
    connected: boolean;
    poolSize?: number;
    activeConnections?: number;
  };
}

export interface DatabaseStats {
  tables: Record<string, number>;
  totalRows: number;
  databaseSize: string;
}

export interface TableStats {
  schemaname: string;
  tablename: string;
  inserts: string;
  updates: string;
  deletes: string;
  live_rows: string;
}

export interface DatabaseSizeResult {
  size: string;
}

// Extended user types for business logic
export interface UserWithProfile {
  id: string;
  email: string | null;
  name: string;
  clerkUserId?: string;
  timezone: string;
  preferences: Record<string, unknown>;
  sleepProfile?: SleepProfile;
  habits: Habit[];
  clubMemberships: Array<{
    clubId: string;
    clubName: string;
    role: string;
  }>;
  analytics: {
    activeHabitsCount: number;
    totalClubMemberships: number;
    sleepGoalAchieved: boolean;
    profileCompleteness: number;
  };
  cacheTime: number;
}

export interface HabitStreakData {
  current: number;
  max: number;
}

export interface HabitAchievement {
  type: string;
  description: string;
  unlockedAt: Date;
}

export interface SleepRecommendation {
  recommendation: string;
  confidence: number;
  averageDuration?: number;
  targetDuration?: number;
  adjustment?: string;
}

export type TransactionContext = PgTransaction<
  PostgresJsQueryResultHKT,
  Record<string, unknown>,
  ExtractTablesWithRelations<Record<string, unknown>>
>;

// Hono context types using Variables approach (removed duplicate declarations)

// Hono context types
export interface AppVariables {
  requestId: string;
  user?: AuthenticatedUser;
}
