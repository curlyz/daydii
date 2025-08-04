import { eq, and, desc, inArray, sql } from 'drizzle-orm';
import { getDb } from '../../db/database';
import {
  withSyncTransaction,
  withBatchTransaction,
} from '../../db/utils/TransactionManager';
import { alarms, type Alarm, type NewAlarm } from '../../db/schema';
import { generateId } from '../../utils/idGenerator';
import { databasePerformanceService } from './DatabasePerformance.service';
import { queryCacheService } from './QueryCache.service';
import type { IAlarmService } from './interfaces/AlarmServiceInterface';

/**
 * PERFORMANCE-OPTIMIZED Alarm Service
 *
 * This service eliminates N+1 query patterns, implements efficient caching,
 * uses composite indexes, and provides performance monitoring.
 *
 * KEY OPTIMIZATIONS:
 * - Composite index usage for user_id + enabled + time queries
 * - Result caching with intelligent TTL and invalidation
 * - Single-query operations instead of multiple SELECT statements
 * - Efficient SQL aggregations for statistics
 * - Database-level filtering instead of JavaScript filtering
 */
export class OptimizedAlarmService implements IAlarmService {
  /**
   * Create a new alarm (with performance monitoring)
   */
  static async createAlarm(
    alarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Alarm> {
    const newAlarm: NewAlarm = {
      id: generateId('alarm'),
      ...alarmData,
    };

    const result = await withSyncTransaction(
      async tx => {
        return await databasePerformanceService.measureQuery(
          'createAlarm',
          async () => {
            await tx.insert(alarms).values(newAlarm);

            const createdAlarm = await tx
              .select()
              .from(alarms)
              .where(eq(alarms.id, newAlarm.id!))
              .get();

            if (!createdAlarm) {
              throw new Error('Failed to create alarm');
            }

            return createdAlarm;
          },
          [alarmData]
        );
      },
      {
        tableName: 'alarms',
        recordId: newAlarm.id!,
        action: 'create',
        data: alarmData,
      },
      'create_alarm'
    );

    // Invalidate related cache entries
    queryCacheService.invalidate(`*alarms*${result.userId}*`);

    return result;
  }

  /**
   * Get all alarms for a user (PERFORMANCE OPTIMIZED with caching)
   * Uses composite index: idx_alarms_user_time
   */
  static async getUserAlarms(userId: string): Promise<Alarm[]> {
    const cacheKey = `user_alarms:${userId}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getUserAlarms',
          async () => {
            const db = getDb();
            return await db
              .select()
              .from(alarms)
              .where(eq(alarms.userId, userId))
              .orderBy(desc(alarms.time))
              .all();
          },
          [userId]
        );
      },
      { ttl: 2 * 60 * 1000 } // 2 minutes cache
    );
  }

  /**
   * Get active (enabled) alarms for a user (PERFORMANCE OPTIMIZED)
   * Uses composite index: idx_alarms_user_enabled_time
   */
  static async getActiveAlarms(userId: string): Promise<Alarm[]> {
    const cacheKey = `active_alarms:${userId}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getActiveAlarms',
          async () => {
            const db = getDb();
            return await db
              .select()
              .from(alarms)
              .where(and(eq(alarms.userId, userId), eq(alarms.enabled, true)))
              .orderBy(desc(alarms.time))
              .all();
          },
          [userId]
        );
      },
      { ttl: 1 * 60 * 1000 } // 1 minute cache (more frequent updates for active status)
    );
  }

  /**
   * Get alarm by ID (with caching)
   */
  static async getAlarmById(alarmId: string): Promise<Alarm | null> {
    const cacheKey = `alarm:${alarmId}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getAlarmById',
          async () => {
            const db = getDb();
            const alarm = await db
              .select()
              .from(alarms)
              .where(eq(alarms.id, alarmId))
              .get();

            return alarm || null;
          },
          [alarmId]
        );
      },
      { ttl: 5 * 60 * 1000 } // 5 minutes cache for individual alarms
    );
  }

  /**
   * Get alarms that should trigger today (OPTIMIZED - eliminated N+1 pattern)
   * Single query with JSON filtering instead of loading all active alarms
   */
  static async getTodaysAlarms(userId: string): Promise<Alarm[]> {
    const today = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
    const cacheKey = `todays_alarms:${userId}:${today}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getTodaysAlarms',
          async () => {
            const db = getDb();

            // Use raw SQL for efficient JSON filtering with composite index
            const result = await db.all(
              sql`
                SELECT * FROM alarms 
                WHERE user_id = ${userId} 
                  AND enabled = 1 
                  AND JSON_EXTRACT(days, '$') LIKE '%${today}%'
                ORDER BY 
                  CAST(SUBSTR(time, 1, 2) AS INTEGER) * 60 + 
                  CAST(SUBSTR(time, 4, 2) AS INTEGER) ASC
              `
            );

            // Type-safe result transformation
            return result as Alarm[];
          },
          [userId, today]
        );
      },
      {
        ttl: 30 * 60 * 1000, // 30 minutes cache (changes only when day changes)
      }
    );
  }

  /**
   * Get next upcoming alarm for a user (HEAVILY OPTIMIZED)
   * Single efficient query with time-based filtering
   */
  static async getNextAlarm(userId: string): Promise<Alarm | null> {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const today = now.getDay();
    const cacheKey = `next_alarm:${userId}:${Math.floor(Date.now() / (5 * 60 * 1000))}`; // 5-minute cache buckets

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getNextAlarm',
          async () => {
            const db = getDb();

            // First, try to find next alarm today after current time
            const todayResult = (await db.all(
              sql`
                SELECT * FROM alarms 
                WHERE user_id = ${userId} 
                  AND enabled = 1 
                  AND JSON_EXTRACT(days, '$') LIKE '%${today}%'
                  AND (
                    CAST(SUBSTR(time, 1, 2) AS INTEGER) * 60 + 
                    CAST(SUBSTR(time, 4, 2) AS INTEGER)
                  ) > ${currentTime}
                ORDER BY 
                  CAST(SUBSTR(time, 1, 2) AS INTEGER) * 60 + 
                  CAST(SUBSTR(time, 4, 2) AS INTEGER) ASC
                LIMIT 1
              `
            )) as Alarm[];

            if (todayResult.length > 0) {
              return todayResult[0];
            }

            // If no alarm today, find the earliest alarm for any future day
            const futureResult = (await db.all(
              sql`
                SELECT * FROM alarms 
                WHERE user_id = ${userId} 
                  AND enabled = 1
                ORDER BY 
                  CAST(SUBSTR(time, 1, 2) AS INTEGER) * 60 + 
                  CAST(SUBSTR(time, 4, 2) AS INTEGER) ASC
                LIMIT 1
              `
            )) as Alarm[];

            return futureResult.length > 0 ? futureResult[0] : null;
          },
          [userId, currentTime, today]
        );
      },
      {
        ttl: 5 * 60 * 1000, // 5 minutes cache
      }
    );
  }

  /**
   * Update an alarm (OPTIMIZED with cache invalidation)
   */
  static async updateAlarm(
    alarmId: string,
    updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Alarm> {
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const result = await withSyncTransaction(
      async tx => {
        return await databasePerformanceService.measureQuery(
          'updateAlarm',
          async () => {
            await tx
              .update(alarms)
              .set(updatedData)
              .where(eq(alarms.id, alarmId));

            const updatedAlarm = await tx
              .select()
              .from(alarms)
              .where(eq(alarms.id, alarmId))
              .get();

            if (!updatedAlarm) {
              throw new Error('Failed to update alarm');
            }

            return updatedAlarm;
          },
          [alarmId, updates]
        );
      },
      {
        tableName: 'alarms',
        recordId: alarmId,
        action: 'update',
        data: updates,
      },
      'update_alarm'
    );

    // Invalidate related cache entries
    queryCacheService.invalidate(`*alarms*${result.userId}*`);
    queryCacheService.delete(`alarm:${alarmId}`);

    return result;
  }

  /**
   * Toggle alarm enabled/disabled (with cache invalidation)
   */
  static async toggleAlarm(alarmId: string): Promise<Alarm> {
    const currentAlarm = await this.getAlarmById(alarmId);
    if (!currentAlarm) {
      throw new Error('Alarm not found');
    }

    return await this.updateAlarm(alarmId, {
      enabled: !currentAlarm.enabled,
    });
  }

  /**
   * Delete an alarm (OPTIMIZED with cache invalidation)
   */
  static async deleteAlarm(alarmId: string): Promise<void> {
    // Get alarm before deletion for cache invalidation
    const alarmToDelete = await this.getAlarmById(alarmId);

    await withSyncTransaction(
      async tx => {
        await databasePerformanceService.measureQuery(
          'deleteAlarm',
          async () => {
            await tx.delete(alarms).where(eq(alarms.id, alarmId));
          },
          [alarmId]
        );
      },
      {
        tableName: 'alarms',
        recordId: alarmId,
        action: 'delete',
      },
      'delete_alarm'
    );

    // Invalidate related cache entries
    if (alarmToDelete?.userId) {
      queryCacheService.invalidate(`*alarms*${alarmToDelete.userId}*`);
    }
    queryCacheService.delete(`alarm:${alarmId}`);
  }

  /**
   * Update alarm metadata (for notification IDs, last triggered, etc.)
   */
  static async updateAlarmMetadata(
    alarmId: string,
    metadata: Partial<NonNullable<Alarm['metadata']>>
  ): Promise<Alarm> {
    const result = await withSyncTransaction(
      async tx => {
        return await databasePerformanceService.measureQuery(
          'updateAlarmMetadata',
          async () => {
            const currentAlarm = await tx
              .select()
              .from(alarms)
              .where(eq(alarms.id, alarmId))
              .get();

            if (!currentAlarm) {
              throw new Error('Alarm not found');
            }

            const updatedMetadata = {
              ...currentAlarm.metadata,
              ...metadata,
            };

            const updatedData = {
              metadata: updatedMetadata,
              updatedAt: new Date().toISOString(),
            };

            await tx
              .update(alarms)
              .set(updatedData)
              .where(eq(alarms.id, alarmId));

            const updatedAlarm = await tx
              .select()
              .from(alarms)
              .where(eq(alarms.id, alarmId))
              .get();

            if (!updatedAlarm) {
              throw new Error('Failed to update alarm metadata');
            }

            return updatedAlarm;
          },
          [alarmId, metadata]
        );
      },
      {
        tableName: 'alarms',
        recordId: alarmId,
        action: 'update',
        data: { metadata },
      },
      'update_alarm_metadata'
    );

    // Invalidate cache for this specific alarm
    queryCacheService.delete(`alarm:${alarmId}`);

    return result;
  }

  /**
   * Bulk operations for efficiency (OPTIMIZED with batch processing)
   */
  static async createMultipleAlarms(
    alarmsData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>[]
  ): Promise<Alarm[]> {
    if (alarmsData.length === 0) {
      return [];
    }

    const newAlarms: NewAlarm[] = alarmsData.map(alarmData => ({
      id: generateId('alarm'),
      ...alarmData,
    }));

    const firstAlarmUserId = newAlarms[0]?.userId;
    if (!firstAlarmUserId) {
      throw new Error('Invalid alarm data - missing userId');
    }

    const result = await withSyncTransaction(
      async tx => {
        return await databasePerformanceService.measureQuery(
          'createMultipleAlarms',
          async () => {
            // Insert all alarms in one batch operation
            await tx.insert(alarms).values(newAlarms);

            // Use efficient IN query to retrieve created alarms
            const alarmIds = newAlarms.map(alarm => alarm.id!);
            const createdAlarms = await tx
              .select()
              .from(alarms)
              .where(inArray(alarms.id, alarmIds))
              .orderBy(desc(alarms.createdAt))
              .all();

            if (createdAlarms.length !== newAlarms.length) {
              throw new Error(
                `Expected ${newAlarms.length} alarms, but only ${createdAlarms.length} were created`
              );
            }

            return createdAlarms;
          },
          [alarmsData.length]
        );
      },
      {
        tableName: 'alarms',
        recordId: firstAlarmUserId,
        action: 'create',
        data: { count: alarmsData.length, alarms: alarmsData },
      },
      'create_multiple_alarms'
    );

    // Invalidate cache for affected users
    const affectedUsers = [
      ...new Set(alarmsData.map(a => a.userId).filter(Boolean)),
    ];
    affectedUsers.forEach(userId => {
      if (userId) {
        queryCacheService.invalidate(`*alarms*${userId}*`);
      }
    });

    return result;
  }

  /**
   * Search alarms by title (OPTIMIZED with database-level filtering)
   */
  static async searchAlarms(userId: string, query: string): Promise<Alarm[]> {
    if (!query.trim()) {
      return [];
    }

    const cacheKey = `search_alarms:${userId}:${query.toLowerCase()}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'searchAlarms',
          async () => {
            const db = getDb();

            // Use database-level case-insensitive search with composite index
            return (await db.all(
              sql`
                SELECT * FROM alarms 
                WHERE user_id = ${userId} 
                  AND LOWER(title) LIKE ${'%' + query.toLowerCase() + '%'}
                ORDER BY 
                  CASE WHEN enabled = 1 THEN 0 ELSE 1 END,
                  time DESC
              `
            )) as Alarm[];
          },
          [userId, query]
        );
      },
      {
        ttl: 10 * 60 * 1000, // 10 minutes cache for search results
      }
    );
  }

  /**
   * Get alarm statistics for a user (HEAVILY OPTIMIZED with SQL aggregations)
   * Uses efficient SQL aggregations instead of loading all records
   */
  static async getAlarmStats(userId: string): Promise<{
    total: number;
    active: number;
    inactive: number;
    averageWakeTime: string | null;
    mostUsedSounds: Array<{ sound: string; count: number }>;
  }> {
    const cacheKey = `alarm_stats:${userId}`;

    return await queryCacheService.getOrExecute(
      cacheKey,
      async () => {
        return await databasePerformanceService.measureQuery(
          'getAlarmStats',
          async () => {
            const db = getDb();

            // Single efficient query for basic counts using composite index
            const [basicStats] = (await db.all(
              sql`
                SELECT 
                  COUNT(*) as total,
                  SUM(CASE WHEN enabled = 1 THEN 1 ELSE 0 END) as active,
                  SUM(CASE WHEN enabled = 0 THEN 1 ELSE 0 END) as inactive
                FROM alarms 
                WHERE user_id = ${userId}
              `
            )) as Array<{ total: number; active: number; inactive: number }>;

            // Calculate average wake time for active alarms only
            let averageWakeTime: string | null = null;
            if (basicStats.active > 0) {
              const [avgTimeResult] = (await db.all(
                sql`
                  SELECT AVG(
                    CAST(SUBSTR(time, 1, 2) AS INTEGER) * 60 + 
                    CAST(SUBSTR(time, 4, 2) AS INTEGER)
                  ) as avg_minutes
                  FROM alarms 
                  WHERE user_id = ${userId} AND enabled = 1
                `
              )) as Array<{ avg_minutes: number }>;

              if (avgTimeResult.avg_minutes) {
                const avgMinutes = Math.round(avgTimeResult.avg_minutes);
                const avgHours = Math.floor(avgMinutes / 60);
                const avgMins = avgMinutes % 60;
                averageWakeTime = `${avgHours.toString().padStart(2, '0')}:${avgMins.toString().padStart(2, '0')}`;
              }
            }

            // Get most used sounds with efficient aggregation
            const soundStats = (await db.all(
              sql`
                SELECT sound_file as sound, COUNT(*) as count
                FROM alarms 
                WHERE user_id = ${userId}
                GROUP BY sound_file
                ORDER BY count DESC, sound ASC
                LIMIT 5
              `
            )) as Array<{ sound: string; count: number }>;

            return {
              total: basicStats.total,
              active: basicStats.active,
              inactive: basicStats.inactive,
              averageWakeTime,
              mostUsedSounds: soundStats,
            };
          },
          [userId]
        );
      },
      {
        ttl: 15 * 60 * 1000, // 15 minutes cache (stats change infrequently)
      }
    );
  }

  /**
   * Batch update multiple alarms efficiently
   */
  static async batchUpdateAlarms(
    updates: Array<{
      alarmId: string;
      updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>;
    }>
  ): Promise<Alarm[]> {
    if (updates.length === 0) {
      return [];
    }

    return await withBatchTransaction(
      updates.map(({ alarmId, updates: alarmUpdates }) => ({
        operation: async tx => {
          const updatedData = {
            ...alarmUpdates,
            updatedAt: new Date().toISOString(),
          };

          await tx
            .update(alarms)
            .set(updatedData)
            .where(eq(alarms.id, alarmId));

          const updatedAlarm = await tx
            .select()
            .from(alarms)
            .where(eq(alarms.id, alarmId))
            .get();

          if (!updatedAlarm) {
            throw new Error(`Failed to update alarm ${alarmId}`);
          }

          return updatedAlarm;
        },
        syncMetadata: {
          tableName: 'alarms',
          recordId: alarmId,
          action: 'update',
          data: alarmUpdates,
        },
      })),
      'batch_update_alarms'
    );
  }

  /**
   * Performance monitoring - get service metrics
   */
  static getPerformanceMetrics() {
    return {
      database: databasePerformanceService.getHealthMetrics(),
      cache: queryCacheService.getMetrics(),
    };
  }

  /**
   * Cache warming for common queries
   */
  static async warmupCache(userId: string): Promise<void> {
    await queryCacheService.warmup([
      {
        key: `user_alarms:${userId}`,
        executor: () => this.getUserAlarms(userId),
        ttl: 2 * 60 * 1000,
      },
      {
        key: `active_alarms:${userId}`,
        executor: () => this.getActiveAlarms(userId),
        ttl: 1 * 60 * 1000,
      },
      {
        key: `alarm_stats:${userId}`,
        executor: () => this.getAlarmStats(userId),
        ttl: 15 * 60 * 1000,
      },
    ]);
  }

  /**
   * Cleanup expired or invalid alarms (OPTIMIZED)
   */
  static async cleanupExpiredAlarms(beforeDate?: Date): Promise<number> {
    const cutoffDate =
      beforeDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago by default

    return await databasePerformanceService.measureQuery(
      'cleanupExpiredAlarms',
      async () => {
        return await withSyncTransaction(
          async tx => {
            const result = await tx
              .delete(alarms)
              .where(
                and(
                  eq(alarms.enabled, false),
                  sql`datetime(updated_at) < datetime(${cutoffDate.toISOString()})`
                )
              );

            const deletedCount = result.changes || 0;

            // Clear related cache entries for affected users
            if (deletedCount > 0) {
              queryCacheService.invalidatePattern('*alarms*');
            }

            return deletedCount;
          },
          {
            tableName: 'alarms',
            recordId: 'batch_cleanup',
            action: 'delete',
            data: { beforeDate: cutoffDate.toISOString() },
          },
          'cleanup_expired_alarms'
        );
      },
      [cutoffDate.toISOString()]
    );
  }
}
