/**
 * AsyncStorage to SQLite Migration Service
 *
 * CRITICAL DATABASE UNIFICATION TOOL
 *
 * Migrates all AsyncStorage data to unified SQLite architecture:
 * - Sleep data (DailySleepRecord, WeeklySleepSummary, MonthlySleepAnalytics, Streaks)
 * - Music metadata and storage statistics
 * - Authentication tokens
 *
 * ARCHITECTURE TRANSFORMATION:
 * Before: Fragmented AsyncStorage + SQLite
 * After:  Unified SQLite with proper relationships and foreign keys
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { eq, and } from 'drizzle-orm';
import { getDb } from '../../db/database';
import {
  dailySleepRecords,
  sleepAnalytics,
  sleepStreaks,
  musicAssets,
  storageStatistics,
  settings,
  type NewDailySleepRecord,
  type NewSleepAnalytics,
  type NewSleepStreak,
  type NewMusicAsset,
  type NewStorageStatistics,
} from '../../db/schema';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../logger';

// Migration interfaces for AsyncStorage data
interface AsyncStorageSleepRecord {
  id?: string;
  date?: string;
  sleepTime?: string;
  wakeTime?: string;
  quality?: number;
  notes?: string;
  duration?: number;
  [key: string]: unknown;
}

interface AsyncStorageSleepSummary {
  week?: string;
  totalSleep?: number;
  averageQuality?: number;
  [key: string]: unknown;
}

interface AsyncStorageAnalytics {
  type?: string;
  data?: unknown;
  timestamp?: string;
  [key: string]: unknown;
}

interface AsyncStorageAsset {
  id?: string;
  url?: string;
  localPath?: string;
  size?: number;
  [key: string]: unknown;
}

// AsyncStorage keys (from existing services)
const STORAGE_KEYS = {
  // Sleep data keys
  DAILY_RECORDS: '@sleep_daily_records',
  WEEKLY_SUMMARIES: '@sleep_weekly_summaries',
  MONTHLY_ANALYTICS: '@sleep_monthly_analytics',
  CURRENT_STREAK: '@sleep_current_streak',
  BEST_STREAK: '@sleep_best_streak',

  // Music data keys
  MUSIC_METADATA: '@daydii_music_metadata',
  STORAGE_STATS: '@daydii_storage_stats',

  // Auth data keys
  CLERK_SESSION_TOKEN: 'clerk-session-token',
};

// Migration status tracking
interface MigrationStatus {
  isCompleted: boolean;
  migratedTables: string[];
  failedTables: string[];
  totalRecords: number;
  migratedRecords: number;
  startedAt: string;
  completedAt?: string;
  errors: Array<{ table: string; error: string; timestamp: string }>;
}

class AsyncStorageMigrationService {
  private readonly USER_ID = 'demo-user-1'; // Using demo user for now
  private migrationStatus: MigrationStatus;

  constructor() {
    this.migrationStatus = {
      isCompleted: false,
      migratedTables: [],
      failedTables: [],
      totalRecords: 0,
      migratedRecords: 0,
      startedAt: new Date().toISOString(),
      errors: [],
    };
  }

  /**
   * MAIN MIGRATION ENTRY POINT
   * Orchestrates the complete migration process
   */
  async migrateAllData(): Promise<MigrationStatus> {
    logger.info('🚀 Starting AsyncStorage to SQLite migration');

    try {
      // Check if migration already completed
      if (await this.isMigrationCompleted()) {
        logger.info('Migration already completed, skipping');
        return await this.getMigrationStatus();
      }

      // Execute migrations in dependency order
      await this.migrateSleepData();
      await this.migrateMusicData();
      await this.migrateAuthData();

      // Mark migration as completed
      await this.markMigrationCompleted();

      logger.success('✅ AsyncStorage migration completed successfully', {
        totalRecords: this.migrationStatus.migratedRecords,
        migratedTables: this.migrationStatus.migratedTables,
      });

      return this.migrationStatus;
    } catch (error) {
      logger.error('❌ Migration failed', error);
      this.migrationStatus.errors.push({
        table: 'migration_process',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      });
      throw error;
    }
  }

  /**
   * SLEEP DATA MIGRATION
   * Migrates all sleep-related AsyncStorage data to unified SQLite tables
   */
  private async migrateSleepData(): Promise<void> {
    logger.info('📊 Migrating sleep data from AsyncStorage to SQLite');

    try {
      // Migrate daily sleep records
      await this.migrateDailySleepRecords();

      // Migrate weekly/monthly analytics
      await this.migrateSleepAnalytics();

      // Migrate streak data
      await this.migrateSleepStreaks();

      logger.success('Sleep data migration completed');
    } catch (error) {
      logger.error('Sleep data migration failed', error);
      this.migrationStatus.failedTables.push('sleep_data');
      throw error;
    }
  }

  /**
   * MUSIC DATA MIGRATION
   * Migrates music metadata and storage statistics
   */
  private async migrateMusicData(): Promise<void> {
    logger.info('🎵 Migrating music data from AsyncStorage to SQLite');

    try {
      // Migrate music metadata
      await this.migrateMusicAssets();

      // Migrate storage statistics
      await this.migrateStorageStatistics();

      logger.success('Music data migration completed');
    } catch (error) {
      logger.error('Music data migration failed', error);
      this.migrationStatus.failedTables.push('music_data');
      throw error;
    }
  }

  /**
   * AUTH DATA MIGRATION
   * Migrates authentication tokens to settings table
   */
  private async migrateAuthData(): Promise<void> {
    logger.info('🔐 Migrating auth data from AsyncStorage to SQLite');

    try {
      const token = await AsyncStorage.getItem(
        STORAGE_KEYS.CLERK_SESSION_TOKEN
      );

      if (token) {
        const db = getDb();
        await db
          .insert(settings)
          .values({
            id: generateId('setting'),
            userId: this.USER_ID,
            category: 'authentication',
            key: 'clerk_session_token',
            value: token,
            type: 'string',
            isGlobal: false,
          })
          .onConflictDoUpdate({
            target: settings.key,
            set: { value: token, updatedAt: new Date().toISOString() },
          });

        this.migrationStatus.migratedRecords++;
        logger.debug('Auth token migrated successfully');
      }

      this.migrationStatus.migratedTables.push('authentication');
      logger.success('Auth data migration completed');
    } catch (error) {
      logger.error('Auth data migration failed', error);
      this.migrationStatus.failedTables.push('authentication');
      throw error;
    }
  }

  /**
   * DAILY SLEEP RECORDS MIGRATION
   * Convert AsyncStorage DailySleepRecord[] to SQLite dailySleepRecords table
   */
  private async migrateDailySleepRecords(): Promise<void> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_RECORDS);
    if (!data) {
      logger.debug('No daily sleep records to migrate');
      return;
    }

    try {
      const records = JSON.parse(data) as AsyncStorageSleepRecord[];
      const db = getDb();

      logger.info(`Migrating ${records.length} daily sleep records`);

      for (const record of records) {
        const newRecord: NewDailySleepRecord = {
          id: record.id || generateId('sleep_record'),
          userId: this.USER_ID,
          date: new Date(record.date).toISOString().split('T')[0], // YYYY-MM-DD

          // Core timing
          plannedBedtime: new Date(record.plannedBedtime).toISOString(),
          actualBedtime: new Date(record.actualBedtime).toISOString(),
          wakeUpGoal: new Date(record.wakeUpGoal).toISOString(),
          actualWakeUp: new Date(record.actualWakeUp).toISOString(),
          sleepDuration: record.sleepDuration,
          sleepLatency: record.sleepLatency || 0,

          // Performance
          snoozeCount: record.snoozeCount || 0,
          snoozeTotal: record.snoozeTotal || 0,
          wakeUpMethod: record.wakeUpMethod,
          wakeUpSuccess: record.wakeUpSuccess || false,

          // Quality indicators
          sleepQuality: record.sleepQuality,
          morningMood: record.morningMood,
          energyLevel: record.energyLevel,

          // Lifestyle context
          screenTimeBeforeBed: record.screenTimeBeforeBed || 0,
          lastScreenUsage: new Date(record.lastScreenUsage).toISOString(),
          physicalActivity: record.physicalActivity || 0,
          caffeineIntake: JSON.stringify(record.caffeineIntake || []),

          // Environmental (optional)
          roomTemperature: record.roomTemperature,
          weatherCondition: record.weatherCondition,
          noiseLevel: record.noiseLevel,

          // Habit integration
          bedtimeRoutineCompleted: record.bedtimeRoutineCompleted || false,
          morningRoutineCompleted: record.morningRoutineCompleted || false,
          meditationTime: record.meditationTime,
          readingTime: record.readingTime,

          // Analytics
          sleepDebt: record.sleepDebt || 0,
          weeklyConsistency: record.weeklyConsistency || 0,
          optimalBedtimeRecommendation: new Date(
            record.optimalBedtimeRecommendation
          ).toISOString(),
        };

        await db
          .insert(dailySleepRecords)
          .values(newRecord)
          .onConflictDoNothing();
        this.migrationStatus.migratedRecords++;
      }

      this.migrationStatus.migratedTables.push('daily_sleep_records');
      logger.success(`Migrated ${records.length} daily sleep records`);
    } catch (error) {
      logger.error('Failed to migrate daily sleep records', error);
      throw error;
    }
  }

  /**
   * SLEEP ANALYTICS MIGRATION
   * Convert AsyncStorage weekly/monthly summaries to SQLite sleepAnalytics table
   */
  private async migrateSleepAnalytics(): Promise<void> {
    await this.migrateWeeklySummaries();
    await this.migrateMonthlyAnalytics();
  }

  private async migrateWeeklySummaries(): Promise<void> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.WEEKLY_SUMMARIES);
    if (!data) {
      return;
    }

    try {
      const summaries = JSON.parse(data) as AsyncStorageSleepSummary[];
      const db = getDb();

      for (const summary of summaries) {
        const analytics: NewSleepAnalytics = {
          id: summary.id || generateId('sleep_analytics'),
          userId: this.USER_ID,
          type: 'weekly',
          startDate: new Date(summary.weekStartDate)
            .toISOString()
            .split('T')[0],
          endDate: new Date(summary.weekEndDate).toISOString().split('T')[0],

          // Weekly data
          averageSleepDuration: summary.averageSleepDuration,
          consistencyScore: summary.consistencyScore,
          successRate: summary.successRate,
          dominantPattern: summary.dominantPattern,
          landscapePoints: JSON.stringify(summary.landscapePoints || []),
          waveAmplitude: summary.waveAmplitude,
          streakDays: summary.streakDays || 0,
          bestDay: summary.bestDay,
          challengingDay: summary.challengingDay,

          // Visual data
          visualData: JSON.stringify({
            colorProfile: summary.colorDominance,
          }),
        };

        await db.insert(sleepAnalytics).values(analytics).onConflictDoNothing();
        this.migrationStatus.migratedRecords++;
      }

      logger.success(`Migrated ${summaries.length} weekly summaries`);
    } catch (error) {
      logger.error('Failed to migrate weekly summaries', error);
      throw error;
    }
  }

  private async migrateMonthlyAnalytics(): Promise<void> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_ANALYTICS);
    if (!data) {
      return;
    }

    try {
      const analytics = JSON.parse(data) as AsyncStorageAnalytics[];
      const db = getDb();

      for (const monthlyData of analytics) {
        const newAnalytics: NewSleepAnalytics = {
          id: monthlyData.id || generateId('sleep_analytics'),
          userId: this.USER_ID,
          type: 'monthly',
          startDate: `${monthlyData.year}-${monthlyData.month.toString().padStart(2, '0')}-01`,
          endDate: new Date(monthlyData.year, monthlyData.month, 0)
            .toISOString()
            .split('T')[0],

          // Monthly data
          gardenGrowthStage: monthlyData.gardenGrowthStage,
          architecturalProgress: monthlyData.architecturalProgress,
          riverFlowSmoothness: monthlyData.riverFlowSmoothness,
          chronotype: monthlyData.chronotype,
          optimalSleepDuration: monthlyData.optimalSleepDuration,
          naturalBedtime: new Date(monthlyData.naturalBedtime).toISOString(),
          naturalWakeTime: new Date(monthlyData.naturalWakeTime).toISOString(),

          // Correlation data
          correlationData: JSON.stringify({
            screenTimeImpact: monthlyData.screenTimeImpact,
            exerciseImpact: monthlyData.exerciseImpact,
            caffeineImpact: monthlyData.caffeineImpact,
          }),

          // Visual data
          visualData: JSON.stringify({
            colorProfile: monthlyData.dominantColorScheme,
            visualMotif: monthlyData.primaryVisualMotif,
          }),
        };

        await db
          .insert(sleepAnalytics)
          .values(newAnalytics)
          .onConflictDoNothing();
        this.migrationStatus.migratedRecords++;
      }

      logger.success(`Migrated ${analytics.length} monthly analytics`);
    } catch (error) {
      logger.error('Failed to migrate monthly analytics', error);
      throw error;
    }
  }

  /**
   * SLEEP STREAKS MIGRATION
   * Convert AsyncStorage streak integers to SQLite sleepStreaks table
   */
  private async migrateSleepStreaks(): Promise<void> {
    try {
      const currentStreak = await AsyncStorage.getItem(
        STORAGE_KEYS.CURRENT_STREAK
      );
      const bestStreak = await AsyncStorage.getItem(STORAGE_KEYS.BEST_STREAK);

      if (currentStreak || bestStreak) {
        const db = getDb();
        const streak: NewSleepStreak = {
          id: generateId('sleep_streak'),
          userId: this.USER_ID,
          currentStreak: parseInt(currentStreak || '0', 10),
          bestStreak: parseInt(bestStreak || '0', 10),
          streakType: 'sleep_goal',
          metadata: JSON.stringify({
            lastUpdated: new Date().toISOString(),
          }),
        };

        await db.insert(sleepStreaks).values(streak).onConflictDoNothing();
        this.migrationStatus.migratedRecords++;
        this.migrationStatus.migratedTables.push('sleep_streaks');
      }

      logger.success('Sleep streaks migrated');
    } catch (error) {
      logger.error('Failed to migrate sleep streaks', error);
      throw error;
    }
  }

  /**
   * MUSIC ASSETS MIGRATION
   * Convert AsyncStorage MusicAsset[] to SQLite musicAssets table
   */
  private async migrateMusicAssets(): Promise<void> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.MUSIC_METADATA);
    if (!data) {
      return;
    }

    try {
      const assets = JSON.parse(data) as AsyncStorageAsset[];
      const db = getDb();

      for (const asset of assets) {
        const newAsset: NewMusicAsset = {
          id: asset.id,
          userId: this.USER_ID,
          title: asset.title,
          artist: asset.artist,
          duration: asset.duration,
          category: asset.category,
          isPremium: asset.isPremium || false,
          downloadUrl: asset.downloadUrl,
          localPath: asset.localPath,
          fileSize: asset.fileSize,
          checksum: asset.checksum,
          downloadedAt: asset.downloadedAt,
          lastAccessedAt: asset.lastAccessedAt,
          playCount: 0, // New field
          isFavorite: false, // New field
          isPreloaded: false, // New field
        };

        await db.insert(musicAssets).values(newAsset).onConflictDoNothing();
        this.migrationStatus.migratedRecords++;
      }

      this.migrationStatus.migratedTables.push('music_assets');
      logger.success(`Migrated ${assets.length} music assets`);
    } catch (error) {
      logger.error('Failed to migrate music assets', error);
      throw error;
    }
  }

  /**
   * STORAGE STATISTICS MIGRATION
   * Convert AsyncStorage StorageStats to SQLite storageStatistics table
   */
  private async migrateStorageStatistics(): Promise<void> {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.STORAGE_STATS);
    if (!data) {
      return;
    }

    try {
      const stats = JSON.parse(data) as any;
      const db = getDb();

      const newStats: NewStorageStatistics = {
        id: generateId('storage_stats'),
        userId: this.USER_ID,
        totalSize: stats.totalSize,
        usedSize: stats.usedSize,
        availableSize: stats.availableSize,
        musicCount: stats.musicCount,
        // New categorized fields (set to 0 initially)
        sleepMusicSize: 0,
        focusMusicSize: 0,
        healingMusicSize: 0,
        ambientMusicSize: 0,
        lastCleanup: stats.lastCleanup,
        itemsCleanedUp: 0,
        bytesFreed: 0,
      };

      await db.insert(storageStatistics).values(newStats).onConflictDoNothing();
      this.migrationStatus.migratedRecords++;
      this.migrationStatus.migratedTables.push('storage_statistics');

      logger.success('Storage statistics migrated');
    } catch (error) {
      logger.error('Failed to migrate storage statistics', error);
      throw error;
    }
  }

  /**
   * MIGRATION STATUS MANAGEMENT
   */
  private async isMigrationCompleted(): Promise<boolean> {
    try {
      const db = getDb();
      const result = await db
        .select({ value: settings.value })
        .from(settings)
        .where(
          and(
            eq(settings.category, 'migration'),
            eq(settings.key, 'asyncstorage_migration_completed')
          )
        )
        .limit(1);

      return result.length > 0 && result[0].value === 'true';
    } catch (error) {
      logger.error('Failed to check migration status', error);
      return false;
    }
  }

  private async markMigrationCompleted(): Promise<void> {
    try {
      const db = getDb();
      this.migrationStatus.isCompleted = true;
      this.migrationStatus.completedAt = new Date().toISOString();

      await db
        .insert(settings)
        .values({
          id: generateId('setting'),
          userId: this.USER_ID,
          category: 'migration',
          key: 'asyncstorage_migration_completed',
          value: 'true',
          type: 'boolean',
          isGlobal: false,
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: { value: 'true', updatedAt: new Date().toISOString() },
        });

      // Store detailed migration status
      await db
        .insert(settings)
        .values({
          id: generateId('setting'),
          userId: this.USER_ID,
          category: 'migration',
          key: 'asyncstorage_migration_status',
          value: JSON.stringify(this.migrationStatus),
          type: 'json',
          isGlobal: false,
        })
        .onConflictDoUpdate({
          target: settings.key,
          set: {
            value: JSON.stringify(this.migrationStatus),
            updatedAt: new Date().toISOString(),
          },
        });
    } catch (error) {
      logger.error('Failed to mark migration as completed', error);
      throw error;
    }
  }

  private async getMigrationStatus(): Promise<MigrationStatus> {
    try {
      const db = getDb();
      const result = await db
        .select({ value: settings.value })
        .from(settings)
        .where(
          and(
            eq(settings.category, 'migration'),
            eq(settings.key, 'asyncstorage_migration_status')
          )
        )
        .limit(1);

      if (result.length > 0) {
        return JSON.parse(result[0].value) as MigrationStatus;
      }

      return this.migrationStatus;
    } catch (error) {
      logger.error('Failed to get migration status', error);
      return this.migrationStatus;
    }
  }

  /**
   * VERIFICATION METHODS
   */
  async verifyMigration(): Promise<{
    isValid: boolean;
    issues: string[];
    migrationSummary: {
      dailySleepRecords: number;
      sleepAnalytics: number;
      sleepStreaks: number;
      musicAssets: number;
      storageStatistics: number;
    };
  }> {
    const issues: string[] = [];
    const db = getDb();

    try {
      // Count migrated records
      const dailySleepCount = await db
        .select({ count: dailySleepRecords.id })
        .from(dailySleepRecords)
        .where(eq(dailySleepRecords.userId, this.USER_ID));

      const sleepAnalyticsCount = await db
        .select({ count: sleepAnalytics.id })
        .from(sleepAnalytics)
        .where(eq(sleepAnalytics.userId, this.USER_ID));

      const sleepStreaksCount = await db
        .select({ count: sleepStreaks.id })
        .from(sleepStreaks)
        .where(eq(sleepStreaks.userId, this.USER_ID));

      const musicAssetsCount = await db
        .select({ count: musicAssets.id })
        .from(musicAssets)
        .where(eq(musicAssets.userId, this.USER_ID));

      const storageStatsCount = await db
        .select({ count: storageStatistics.id })
        .from(storageStatistics)
        .where(eq(storageStatistics.userId, this.USER_ID));

      const migrationSummary = {
        dailySleepRecords: dailySleepCount.length,
        sleepAnalytics: sleepAnalyticsCount.length,
        sleepStreaks: sleepStreaksCount.length,
        musicAssets: musicAssetsCount.length,
        storageStatistics: storageStatsCount.length,
      };

      // Verify data integrity
      if (migrationSummary.dailySleepRecords === 0) {
        issues.push('No daily sleep records found in SQLite');
      }

      logger.info('Migration verification completed', {
        migrationSummary,
        issues,
      });

      return {
        isValid: issues.length === 0,
        issues,
        migrationSummary,
      };
    } catch (error) {
      logger.error('Migration verification failed', error);
      issues.push(
        `Verification error: ${error instanceof Error ? error.message : String(error)}`
      );

      return {
        isValid: false,
        issues,
        migrationSummary: {
          dailySleepRecords: 0,
          sleepAnalytics: 0,
          sleepStreaks: 0,
          musicAssets: 0,
          storageStatistics: 0,
        },
      };
    }
  }

  /**
   * CLEANUP METHODS (use after successful migration)
   */
  async cleanupAsyncStorage(): Promise<void> {
    logger.info('🧹 Cleaning up AsyncStorage after successful migration');

    try {
      // Remove all migrated keys (but keep a backup first)
      const keysToRemove = Object.values(STORAGE_KEYS);

      for (const key of keysToRemove) {
        const data = await AsyncStorage.getItem(key);
        if (data) {
          // Store backup in settings before removing
          const db = getDb();
          await db
            .insert(settings)
            .values({
              id: generateId('setting'),
              userId: this.USER_ID,
              category: 'migration_backup',
              key: `asyncstorage_backup_${key.replace('@', '').replace('clerk-', '')}`,
              value: data,
              type: 'json',
              isGlobal: false,
            })
            .onConflictDoNothing();

          // Remove from AsyncStorage
          await AsyncStorage.removeItem(key);
          logger.debug(`Cleaned up AsyncStorage key: ${key}`);
        }
      }

      logger.success('AsyncStorage cleanup completed');
    } catch (error) {
      logger.error('AsyncStorage cleanup failed', error);
      throw error;
    }
  }
}

// Export singleton instance
export const asyncStorageMigration = new AsyncStorageMigrationService();
export default AsyncStorageMigrationService;
