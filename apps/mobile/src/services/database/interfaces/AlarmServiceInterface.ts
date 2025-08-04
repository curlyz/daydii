/**
 * Alarm Service Interface
 *
 * Defines the contract that all alarm service implementations must follow.
 * This ensures consistent API across different alarm service implementations
 * (standard, optimized, secure, etc.)
 */

import type { Alarm, NewAlarm } from '../../../db/schema';

/**
 * Static Alarm Service Interface
 * 
 * For TypeScript classes with static methods, we need to define the contract
 * for the constructor (class type) rather than instance methods.
 */
export interface IAlarmServiceStatic {
  /**
   * Create a new alarm
   */
  createAlarm(
    alarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Alarm>;

  /**
   * Get all alarms for a user
   */
  getUserAlarms(userId: string): Promise<Alarm[]>;

  /**
   * Get active (enabled) alarms for a user
   */
  getActiveAlarms(userId: string): Promise<Alarm[]>;

  /**
   * Get alarm by ID
   */
  getAlarmById(alarmId: string): Promise<Alarm | null>;

  /**
   * Update an alarm
   */
  updateAlarm(
    alarmId: string,
    updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Alarm>;

  /**
   * Toggle alarm enabled/disabled state
   */
  toggleAlarm(alarmId: string): Promise<Alarm>;

  /**
   * Delete an alarm
   */
  deleteAlarm(alarmId: string): Promise<void>;

  /**
   * Update alarm metadata (for notification IDs, last triggered, etc.)
   */
  updateAlarmMetadata?(
    alarmId: string,
    metadata: Partial<NonNullable<Alarm['metadata']>>
  ): Promise<Alarm>;

  /**
   * Get alarms that should trigger today
   */
  getTodaysAlarms?(userId: string): Promise<Alarm[]>;

  /**
   * Get next upcoming alarm for a user
   */
  getNextAlarm?(userId: string): Promise<Alarm | null>;

  /**
   * Bulk operations for multiple alarms
   */
  createMultipleAlarms?(
    alarmsData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>[]
  ): Promise<Alarm[]>;

  /**
   * Search alarms by title
   */
  searchAlarms?(userId: string, query: string): Promise<Alarm[]>;

  /**
   * Batch operations for multiple alarms
   */
  batchUpdateAlarms?(
    updates: Array<{
      alarmId: string;
      updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>;
    }>
  ): Promise<Alarm[]>;

  /**
   * Get alarm statistics for a user (optional, for optimized implementations)
   */
  getAlarmStats?(userId: string): Promise<{
    total: number;
    active: number;
    inactive: number;
    averageWakeTime: string | null;
    mostUsedSounds: Array<{ sound: string; count: number }>;
  }>;

  /**
   * Cleanup expired or invalid alarms (optional)
   */
  cleanupExpiredAlarms?(beforeDate?: Date): Promise<number>;
}

/**
 * Instance-based interface (for dependency injection scenarios)
 */
export interface IAlarmService {
  /**
   * Create a new alarm
   */
  createAlarm(
    alarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Alarm>;

  /**
   * Get all alarms for a user
   */
  getUserAlarms(userId: string): Promise<Alarm[]>;

  /**
   * Get active (enabled) alarms for a user
   */
  getActiveAlarms(userId: string): Promise<Alarm[]>;

  /**
   * Get alarm by ID
   */
  getAlarmById(alarmId: string): Promise<Alarm | null>;

  /**
   * Update an alarm
   */
  updateAlarm(
    alarmId: string,
    updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Alarm>;

  /**
   * Toggle alarm enabled/disabled state
   */
  toggleAlarm(alarmId: string): Promise<Alarm>;

  /**
   * Delete an alarm
   */
  deleteAlarm(alarmId: string): Promise<void>;
}

/**
 * Alarm Service Implementation Types
 * Used to identify which implementation is being used
 */
export enum AlarmServiceType {
  STANDARD = 'STANDARD',
  OPTIMIZED = 'OPTIMIZED',
  SECURE = 'SECURE',
  CACHED = 'CACHED',
}

/**
 * Alarm Service Configuration Interface
 */
export interface AlarmServiceConfig {
  type: AlarmServiceType;
  enableCaching?: boolean;
  enablePerformanceMonitoring?: boolean;
  enableSecurity?: boolean;
  cacheSettings?: {
    ttl: number;
    maxSize: number;
  };
}

/**
 * Factory interface for creating alarm service instances
 */
export interface IAlarmServiceFactory {
  createService(config: AlarmServiceConfig): IAlarmService;
  getDefaultService(): IAlarmService;
}
