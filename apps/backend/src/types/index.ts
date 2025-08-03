/**
 * Core type definitions for Daydii backend
 */

// Import Prisma types
import type { PrismaClient } from '@prisma/client';
import type { Decimal } from '@prisma/client/runtime/library';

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
  email: string;
  name: string;
  avatar: string | null;
  timezone: string;
  preferences: Record<string, unknown> | null;
  clerkUserId?: string | null;
  lastActiveAt: Date | null;
  metadata?: Record<string, unknown> | null;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  defaultAlarmSound: string;
  wakeUpTimeGoal?: string;
}

// Sleep types (matching Prisma schema exactly)
export interface SleepProfile extends BaseEntity {
  userId: string;
  sleepDurationGoal: Decimal;
  targetSleepDuration: Decimal;
  targetBedtime: string;
  targetWakeTime: string;
  isSmartAlarmEnabled: boolean;
  smartAlarmWindow: number;
  latestWakeTimeWeekday: string;
  latestWakeTimeWeekend: string;
  yoloWeekendMode: boolean;
  avgSleepOnset: Decimal;
  sleepDebt: Decimal;
  isActive: boolean;
  learningData?: Record<string, unknown> | null;
  preferences?: Record<string, unknown> | null;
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
  actualBedtime?: Date | null;
  plannedWakeTime: Date;
  adaptedWakeTime?: Date | null;
  targetWakeTime: Date;
  earliestWakeTime?: Date | null;
  bedtimeReminder?: Date | null;
  status: string;
  alarmType: string;
  isActive: boolean;
  metadata?: Record<string, unknown> | null;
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
  smartAlarmId?: string | null;
  bedtime: Date;
  wakeTime: Date;
  duration: Decimal;
  qualityScore?: number | null;
  deepSleepPercentage?: Decimal | null;
  remSleepPercentage?: Decimal | null;
  moodRating?: number | null;
  energyLevel?: number | null;
  notes?: string | null;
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
  description?: string | null;
  sportType: string;
  locationDescription: string;
  locationCountry: string;
  locationCity: string;
  locationWard?: string | null;
  latitude?: Decimal | null;
  longitude?: Decimal | null;
  isPublic: boolean;
  requiresApproval: boolean;
  maxMembers?: number | null;
  memberCount: number;
  createdBy: string;
  lastActive: Date;
  isActive: boolean;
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
  description?: string | null;
  category: string;
  icon?: string | null;
  color: string;
  targetFrequency: string;
  targetCount: number;
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  isActive: boolean;
  reminders?: Record<string, unknown> | null;
}

export interface HabitReminders {
  enabled: boolean;
  times: string[];
}

export interface HabitCompletion extends BaseEntity {
  habitId: string;
  userId: string;
  completedAt: Date;
  value: number;
  notes?: string | null;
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
  clerkUserId?: string | null;
  email: string | null;
  name: string;
  avatar?: string | null;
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

// Extended user types for business logic (using Prisma types)
export interface UserWithFullProfile {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  timezone: string;
  preferences: Record<string, unknown> | null;
  clerkUserId?: string | null;
  lastActiveAt: Date | null;
  metadata?: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
  sleepProfile?: SleepProfile;
  habits: Habit[];
  clubMemberships: Array<{
    clubId: string;
    clubName: string;
    role: string;
    joinedAt: Date;
  }>;
  analytics: {
    activeHabitsCount: number;
    totalClubMemberships: number;
    sleepGoalAchieved: boolean;
    profileCompleteness: number;
  };
  cacheTime: number;
}

// Legacy interface for backward compatibility
export interface UserWithProfile {
  id: string;
  email: string | null;
  name: string;
  avatar: string | null;
  clerkUserId?: string;
  timezone: string;
  preferences: Record<string, unknown>;
  isActive?: boolean;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  lastActiveAt: Date | null;
  sleepProfile?: SleepProfile;
  habits: Habit[];
  clubMemberships: Array<{
    clubId: string;
    clubName: string;
    role: string;
    joinedAt: Date;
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

export type TransactionContext = Omit<
  PrismaClient,
  '$connect' | '$disconnect' | '$on' | '$transaction' | '$use'
>;

// Drizzle ORM types for proper type safety
export type SleepProfileInsert = {
  id?: string;
  userId: string;
  targetSleepDuration?: string | number;
  targetBedtime?: string;
  targetWakeTime?: string;
  smartAlarmWindow?: number;
  isSmartAlarmEnabled?: boolean;
  sleepDebt?: string | number;
  learningData?: Record<string, unknown>;
  preferences?: Record<string, unknown>;
  createdAt?: Date;
  updatedAt?: Date;
  avgSleepOnset?: string | number;
  yoloWeekendMode?: boolean;
};

export type SleepProfileUpdate = Partial<
  Omit<SleepProfileInsert, 'id' | 'userId' | 'createdAt'>
> & {
  updatedAt?: Date;
};

export type SmartAlarmInsert = {
  id?: string;
  userId: string;
  sleepProfileId: string;
  plannedBedtime: Date;
  plannedWakeTime: Date;
  targetWakeTime: Date;
  earliestWakeTime?: Date;
  bedtimeReminder?: Date | null;
  alarmType: string;
  status: string;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  isActive?: boolean;
};

export type SleepSessionInsert = {
  id?: string;
  userId: string;
  smartAlarmId?: string;
  bedtime: Date;
  wakeTime?: Date | null;
  duration?: number | null;
  qualityScore?: number | null;
  moodRating?: number | null;
  energyLevel?: number | null;
  notes?: string | null;
  deepSleepPercentage?: number | null;
  remSleepPercentage?: number | null;
  createdAt?: Date;
};

// Hono context types using Variables approach (removed duplicate declarations)

// Hono context types
export interface AppVariables {
  requestId: string;
  user?: AuthenticatedUser;
}

// Service method parameter types to replace 'any'
export interface ServiceContext {
  db: unknown;
  user: AuthenticatedUser;
  transaction?: TransactionContext;
}

export interface SleepAnalysisParams {
  userId: string;
  sessionHistory: SleepSession[];
  insights: SleepInsight[];
  profileData: SleepProfile;
}

export interface SleepInsight {
  type: 'pattern' | 'recommendation' | 'warning' | 'achievement';
  title: string;
  description: string;
  confidence: number;
  data: Record<string, unknown>;
  createdAt: Date;
}

export interface ClubSearchFilters {
  sportType?: SportType;
  locationCity?: string;
  locationCountry?: string;
  isPublic?: boolean;
  hasAvailableSpots?: boolean;
  maxDistance?: number;
  latitude?: number;
  longitude?: number;
}

export interface ActivityFilters {
  type?: Activity['type'];
  status?: Activity['status'];
  dateFrom?: Date;
  dateTo?: Date;
  isPrivate?: boolean;
  creatorId?: string;
  participantId?: string;
}

export interface SmartAlarmUpdateParams {
  isActive?: boolean;
  preferences?: SleepPreferences;
  targetWakeTime?: Date;
  bedtimeReminder?: Date;
}

export interface DatabaseQueryParams {
  where?: Record<string, unknown>;
  orderBy?: Record<string, 'asc' | 'desc'>;
  limit?: number;
  offset?: number;
  include?: string[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}
