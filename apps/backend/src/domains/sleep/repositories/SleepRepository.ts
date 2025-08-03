/**
 * Sleep Repository Interface
 * Abstracts data access for sleep domain
 */

export interface SleepSessionData {
  id: string;
  userId: string;
  bedtime: Date;
  wakeTime: Date;
  duration: number;
  qualityScore?: number;
  moodRating?: number;
  energyLevel?: number;
  notes?: string;
  deepSleepPercentage?: number;
  remSleepPercentage?: number;
  smartAlarmId?: string;
}

export interface SleepProfileData {
  id: string;
  userId: string;
  targetSleepDuration: number;
  targetBedtime: string;
  targetWakeTime: string;
  isSmartAlarmEnabled: boolean;
  smartAlarmWindow: number;
  avgSleepOnset: number;
  sleepDebt: number;
  preferences?: Record<string, unknown>;
  isActive: boolean;
}

export interface SmartAlarmData {
  id: string;
  userId: string;
  sleepProfileId: string;
  plannedBedtime: Date;
  plannedWakeTime: Date;
  targetWakeTime: Date;
  earliestWakeTime?: Date;
  bedtimeReminder?: Date;
  adaptedWakeTime?: Date;
  status: string;
  alarmType: string;
  metadata?: Record<string, unknown>;
}

export interface QueryOptions {
  limit?: number;
  offset?: number;
  startDate?: Date;
  endDate?: Date;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
}

export interface SleepRepository {
  // Sleep Sessions
  createSleepSession(
    data: Omit<SleepSessionData, 'id'>,
  ): Promise<SleepSessionData>;
  findSleepSession(
    id: string,
    userId: string,
  ): Promise<SleepSessionData | null>;
  findSleepSessionsByUser(
    userId: string,
    options?: QueryOptions,
  ): Promise<SleepSessionData[]>;
  updateSleepSession(
    id: string,
    userId: string,
    updates: Partial<SleepSessionData>,
  ): Promise<SleepSessionData>;
  deleteSleepSession(id: string, userId: string): Promise<void>;

  // Sleep Profile
  createSleepProfile(
    data: Omit<SleepProfileData, 'id'>,
  ): Promise<SleepProfileData>;
  findActiveSleepProfile(userId: string): Promise<SleepProfileData | null>;
  updateSleepProfile(
    id: string,
    userId: string,
    updates: Partial<SleepProfileData>,
  ): Promise<SleepProfileData>;

  // Smart Alarms
  createSmartAlarm(data: Omit<SmartAlarmData, 'id'>): Promise<SmartAlarmData>;
  findSmartAlarm(id: string, userId: string): Promise<SmartAlarmData | null>;
  findSmartAlarmsByUser(
    userId: string,
    options?: QueryOptions,
  ): Promise<SmartAlarmData[]>;
  updateSmartAlarm(
    id: string,
    userId: string,
    updates: Partial<SmartAlarmData>,
  ): Promise<SmartAlarmData>;
  deleteSmartAlarm(id: string, userId: string): Promise<void>;

  // Analytics queries
  getSleepSessionsInDateRange(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<SleepSessionData[]>;
  getRecentSleepSessions(
    userId: string,
    days: number,
  ): Promise<SleepSessionData[]>;
  getSleepSessionStats(userId: string): Promise<{
    totalSessions: number;
    avgDuration: number;
    avgQuality: number;
  }>;

  // Transaction support
  withTransaction<T>(
    callback: (repository: SleepRepository) => Promise<T>,
  ): Promise<T>;
}
