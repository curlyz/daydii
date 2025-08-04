import { eq, and, desc, sql } from 'drizzle-orm';
import { getDb } from '../../db/database';
import {
  withSyncTransaction,
  withBatchTransaction,
} from '../../db/utils/TransactionManager';
import { alarms, type Alarm, type NewAlarm } from '../../db/schema';
import { generateId } from '../../utils/idGenerator';
import type { IAlarmServiceStatic } from './interfaces/AlarmServiceInterface';

/**
 * AlarmService - Static implementation of alarm database operations
 * 
 * This class implements the IAlarmServiceStatic interface through structural typing.
 * All methods are static to match the usage patterns throughout the codebase.
 */
export class AlarmService {
  /**
   * Create a new alarm
   */
  static async createAlarm(
    alarmData: Omit<NewAlarm, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Alarm> {
    const newAlarm: NewAlarm = {
      id: generateId('alarm'),
      ...alarmData,
    };

    return withSyncTransaction(
      async tx => {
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
      {
        tableName: 'alarms',
        recordId: newAlarm.id!,
        action: 'create',
        data: alarmData,
      },
      'create_alarm'
    );
  }

  /**
   * Get all alarms for a user
   */
  static async getUserAlarms(userId: string): Promise<Alarm[]> {
    const db = getDb();
    return await db
      .select()
      .from(alarms)
      .where(eq(alarms.userId, userId))
      .orderBy(desc(alarms.time))
      .all();
  }

  /**
   * Get active (enabled) alarms for a user
   */
  static async getActiveAlarms(userId: string): Promise<Alarm[]> {
    const db = getDb();
    return await db
      .select()
      .from(alarms)
      .where(and(eq(alarms.userId, userId), eq(alarms.enabled, true)))
      .orderBy(desc(alarms.time))
      .all();
  }

  /**
   * Get alarm by ID
   */
  static async getAlarmById(alarmId: string): Promise<Alarm | null> {
    const db = getDb();
    const alarm = await db
      .select()
      .from(alarms)
      .where(eq(alarms.id, alarmId))
      .get();

    return alarm || null;
  }

  /**
   * Update an alarm
   */
  static async updateAlarm(
    alarmId: string,
    updates: Partial<Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Alarm> {
    const updatedData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    return withSyncTransaction(
      async tx => {
        await tx.update(alarms).set(updatedData).where(eq(alarms.id, alarmId));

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
      {
        tableName: 'alarms',
        recordId: alarmId,
        action: 'update',
        data: updates,
      },
      'update_alarm'
    );
  }

  /**
   * Toggle alarm enabled/disabled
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
   * Delete an alarm
   */
  static async deleteAlarm(alarmId: string): Promise<void> {
    await withSyncTransaction(
      async tx => {
        await tx.delete(alarms).where(eq(alarms.id, alarmId));
      },
      {
        tableName: 'alarms',
        recordId: alarmId,
        action: 'delete',
      },
      'delete_alarm'
    );
  }

  /**
   * Update alarm metadata (for notification IDs, last triggered, etc.)
   */
  static async updateAlarmMetadata(
    alarmId: string,
    metadata: Partial<NonNullable<Alarm['metadata']>>
  ): Promise<Alarm> {
    return withSyncTransaction(
      async tx => {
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

        await tx.update(alarms).set(updatedData).where(eq(alarms.id, alarmId));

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
      {
        tableName: 'alarms',
        recordId: alarmId,
        action: 'update',
        data: { metadata },
      },
      'update_alarm_metadata'
    );
  }

  /**
   * Get alarms that should trigger today
   */
  static async getTodaysAlarms(userId: string): Promise<Alarm[]> {
    const today = new Date().getDay(); // 0 = Sunday, 1 = Monday, etc.
    const activeAlarms = await this.getActiveAlarms(userId);

    return activeAlarms.filter(alarm => {
      const alarmDays = alarm.days as number[];
      return alarmDays.includes(today);
    });
  }

  /**
   * Get next upcoming alarm for a user
   */
  static async getNextAlarm(userId: string): Promise<Alarm | null> {
    const todaysAlarms = await this.getTodaysAlarms(userId);

    if (todaysAlarms.length === 0) {
      return null;
    }

    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes(); // Convert to minutes since midnight

    // Find the next alarm today
    const futureAlarms = todaysAlarms.filter(alarm => {
      const timeParts = alarm.time.split(':');
      const hours = parseInt(timeParts[0] || '0', 10);
      const minutes = parseInt(timeParts[1] || '0', 10);
      const alarmTime = hours * 60 + minutes;
      return alarmTime > currentTime;
    });

    if (futureAlarms.length > 0) {
      // Sort by time and return the earliest
      futureAlarms.sort((a, b) => {
        const timePartsA = a.time.split(':');
        const timePartsB = b.time.split(':');
        const hoursA = parseInt(timePartsA[0] || '0', 10);
        const minutesA = parseInt(timePartsA[1] || '0', 10);
        const hoursB = parseInt(timePartsB[0] || '0', 10);
        const minutesB = parseInt(timePartsB[1] || '0', 10);
        return hoursA * 60 + minutesA - (hoursB * 60 + minutesB);
      });
      return futureAlarms[0] || null;
    }

    // If no alarms today, find the earliest alarm for tomorrow or later
    const allActiveAlarms = await this.getActiveAlarms(userId);
    if (allActiveAlarms.length === 0) {
      return null;
    }

    // This is a simplified version - in a real app you'd calculate the next occurrence across multiple days
    return allActiveAlarms[0] || null;
  }

  /**
   * Bulk operations for efficiency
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

    return withSyncTransaction(
      async tx => {
        // Insert all alarms in one operation
        await tx.insert(alarms).values(newAlarms);

        // Return the created alarms by querying for the specific IDs
        const alarmIds = newAlarms.map(alarm => alarm.id!);
        const createdAlarms = await Promise.all(
          alarmIds.map(async id => {
            const alarm = await tx
              .select()
              .from(alarms)
              .where(eq(alarms.id, id))
              .get();
            if (!alarm) {
              throw new Error(
                `Failed to retrieve created alarm with ID: ${id}`
              );
            }
            return alarm;
          })
        );

        return createdAlarms;
      },
      {
        tableName: 'alarms',
        recordId: firstAlarmUserId,
        action: 'create',
        data: { count: alarmsData.length, alarms: alarmsData },
      },
      'create_multiple_alarms'
    );
  }

  /**
   * Search alarms by title
   */
  static async searchAlarms(userId: string, query: string): Promise<Alarm[]> {
    // SQLite doesn't have case-insensitive LIKE by default, so we'll do it manually
    const userAlarms = await this.getUserAlarms(userId);

    return userAlarms.filter(alarm =>
      alarm.title.toLowerCase().includes(query.toLowerCase())
    );
  }

  /**
   * Get alarm statistics for a user
   */
  static async getAlarmStats(userId: string): Promise<{
    total: number;
    active: number;
    inactive: number;
    averageWakeTime: string | null;
    mostUsedSounds: Array<{ sound: string; count: number }>;
  }> {
    const userAlarms = await this.getUserAlarms(userId);

    const active = userAlarms.filter(a => a.enabled).length;
    const inactive = userAlarms.length - active;

    // Calculate average wake time
    let averageWakeTime: string | null = null;
    if (active > 0) {
      const activeAlarms = userAlarms.filter(a => a.enabled);
      const totalMinutes = activeAlarms.reduce((sum, alarm) => {
        const timeParts = alarm.time.split(':');
        const hours = parseInt(timeParts[0] || '0', 10);
        const minutes = parseInt(timeParts[1] || '0', 10);
        return sum + (hours * 60 + minutes);
      }, 0);

      const avgMinutes = Math.round(totalMinutes / active);
      const avgHours = Math.floor(avgMinutes / 60);
      const avgMins = avgMinutes % 60;
      averageWakeTime = `${avgHours.toString().padStart(2, '0')}:${avgMins.toString().padStart(2, '0')}`;
    }

    // Count sound usage
    const soundCounts = userAlarms.reduce(
      (acc, alarm) => {
        acc[alarm.soundFile] = (acc[alarm.soundFile] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const mostUsedSounds: Array<{ sound: string; count: number }> =
      Object.entries(soundCounts)
        .map(([sound, count]) => ({ sound, count: count as number }))
        .sort((a, b) => (b.count as number) - (a.count as number))
        .slice(0, 5);

    return {
      total: userAlarms.length,
      active,
      inactive,
      averageWakeTime,
      mostUsedSounds,
    };
  }

  /**
   * Batch update multiple alarms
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
   * Cleanup expired or invalid alarms
   */
  static async cleanupExpiredAlarms(beforeDate?: Date): Promise<number> {
    const cutoffDate =
      beforeDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000); // 30 days ago by default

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

        return result.changes || 0;
      },
      {
        tableName: 'alarms',
        recordId: 'batch_cleanup',
        action: 'delete',
        data: { beforeDate: cutoffDate.toISOString() },
      },
      'cleanup_expired_alarms'
    );
  }
}

// Type assertion to ensure AlarmService properly implements the static interface
const _alarmServiceTypeCheck: IAlarmServiceStatic = AlarmService;
