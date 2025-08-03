/**
 * Prisma Sleep Repository Implementation
 * Concrete implementation of SleepRepository using Prisma
 */

import { prisma } from '../../../lib/prisma.js';
import type { TransactionContext } from '../../../lib/prisma.js';
import { nanoid } from 'nanoid';
import type {
  SleepRepository,
  SleepSessionData,
  SleepProfileData,
  SmartAlarmData,
  QueryOptions,
} from './SleepRepository.js';

export class PrismaSleepRepository implements SleepRepository {
  constructor(private readonly db = prisma) {}

  // Sleep Sessions
  async createSleepSession(
    data: Omit<SleepSessionData, 'id'>,
  ): Promise<SleepSessionData> {
    const session = await this.db.sleepSession.create({
      data: {
        id: nanoid(),
        ...data,
      },
    });

    return this.mapSleepSession(session);
  }

  async findSleepSession(
    id: string,
    userId: string,
  ): Promise<SleepSessionData | null> {
    const session = await this.db.sleepSession.findFirst({
      where: { id, userId },
    });

    return session ? this.mapSleepSession(session) : null;
  }

  async findSleepSessionsByUser(
    userId: string,
    options: QueryOptions = {},
  ): Promise<SleepSessionData[]> {
    const sessions = await this.db.sleepSession.findMany({
      where: {
        userId,
        ...(options.startDate &&
          options.endDate && {
            bedtime: {
              gte: options.startDate,
              lte: options.endDate,
            },
          }),
      },
      orderBy: {
        [options.orderBy || 'bedtime']: options.orderDirection || 'desc',
      },
      take: options.limit,
      skip: options.offset,
    });

    return sessions.map(this.mapSleepSession);
  }

  async updateSleepSession(
    id: string,
    userId: string,
    updates: Partial<SleepSessionData>,
  ): Promise<SleepSessionData> {
    const session = await this.db.sleepSession.update({
      where: { id, userId },
      data: updates,
    });

    return this.mapSleepSession(session);
  }

  async deleteSleepSession(id: string, userId: string): Promise<void> {
    await this.db.sleepSession.delete({
      where: { id, userId },
    });
  }

  // Sleep Profile
  async createSleepProfile(
    data: Omit<SleepProfileData, 'id'>,
  ): Promise<SleepProfileData> {
    const profile = await this.db.sleepProfile.create({
      data: {
        id: nanoid(),
        userId: data.userId,
        targetSleepDuration: data.targetSleepDuration,
        targetBedtime: data.targetBedtime,
        targetWakeTime: data.targetWakeTime,
        isSmartAlarmEnabled: data.isSmartAlarmEnabled,
        smartAlarmWindow: data.smartAlarmWindow,
        avgSleepOnset: data.avgSleepOnset,
        sleepDebt: data.sleepDebt,
        preferences: data.preferences as any,
        isActive: data.isActive,
      },
    });

    return this.mapSleepProfile(profile);
  }

  async findActiveSleepProfile(
    userId: string,
  ): Promise<SleepProfileData | null> {
    const profile = await this.db.sleepProfile.findFirst({
      where: { userId, isActive: true },
    });

    return profile ? this.mapSleepProfile(profile) : null;
  }

  async updateSleepProfile(
    id: string,
    userId: string,
    updates: Partial<SleepProfileData>,
  ): Promise<SleepProfileData> {
    const updateData: any = {};

    if (updates.targetSleepDuration !== undefined)
      updateData.targetSleepDuration = updates.targetSleepDuration;
    if (updates.targetBedtime !== undefined)
      updateData.targetBedtime = updates.targetBedtime;
    if (updates.targetWakeTime !== undefined)
      updateData.targetWakeTime = updates.targetWakeTime;
    if (updates.isSmartAlarmEnabled !== undefined)
      updateData.isSmartAlarmEnabled = updates.isSmartAlarmEnabled;
    if (updates.smartAlarmWindow !== undefined)
      updateData.smartAlarmWindow = updates.smartAlarmWindow;
    if (updates.avgSleepOnset !== undefined)
      updateData.avgSleepOnset = updates.avgSleepOnset;
    if (updates.sleepDebt !== undefined)
      updateData.sleepDebt = updates.sleepDebt;
    if (updates.preferences !== undefined)
      updateData.preferences = updates.preferences;
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;

    const profile = await this.db.sleepProfile.update({
      where: { id, userId },
      data: updateData,
    });

    return this.mapSleepProfile(profile);
  }

  // Smart Alarms
  async createSmartAlarm(
    data: Omit<SmartAlarmData, 'id'>,
  ): Promise<SmartAlarmData> {
    const alarm = await this.db.smartAlarm.create({
      data: {
        id: nanoid(),
        ...data,
        metadata: data.metadata as any,
      },
    });

    return this.mapSmartAlarm(alarm);
  }

  async findSmartAlarm(
    id: string,
    userId: string,
  ): Promise<SmartAlarmData | null> {
    const alarm = await this.db.smartAlarm.findFirst({
      where: { id, userId },
    });

    return alarm ? this.mapSmartAlarm(alarm) : null;
  }

  async findSmartAlarmsByUser(
    userId: string,
    options: QueryOptions = {},
  ): Promise<SmartAlarmData[]> {
    const alarms = await this.db.smartAlarm.findMany({
      where: {
        userId,
        ...(options.startDate &&
          options.endDate && {
            plannedWakeTime: {
              gte: options.startDate,
              lte: options.endDate,
            },
          }),
      },
      orderBy: {
        [options.orderBy || 'plannedWakeTime']:
          options.orderDirection || 'desc',
      },
      take: options.limit,
      skip: options.offset,
    });

    return alarms.map(this.mapSmartAlarm);
  }

  async updateSmartAlarm(
    id: string,
    userId: string,
    updates: Partial<SmartAlarmData>,
  ): Promise<SmartAlarmData> {
    const alarm = await this.db.smartAlarm.update({
      where: { id, userId },
      data: {
        ...updates,
        ...(updates.metadata && { metadata: updates.metadata as any }),
      },
    });

    return this.mapSmartAlarm(alarm);
  }

  async deleteSmartAlarm(id: string, userId: string): Promise<void> {
    await this.db.smartAlarm.delete({
      where: { id, userId },
    });
  }

  // Analytics queries
  async getSleepSessionsInDateRange(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<SleepSessionData[]> {
    const sessions = await this.db.sleepSession.findMany({
      where: {
        userId,
        bedtime: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { bedtime: 'desc' },
    });

    return sessions.map(this.mapSleepSession);
  }

  async getRecentSleepSessions(
    userId: string,
    days: number,
  ): Promise<SleepSessionData[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return this.getSleepSessionsInDateRange(userId, startDate, new Date());
  }

  async getSleepSessionStats(userId: string): Promise<{
    totalSessions: number;
    avgDuration: number;
    avgQuality: number;
  }> {
    const result = await this.db.sleepSession.aggregate({
      where: { userId },
      _count: { id: true },
      _avg: {
        duration: true,
        qualityScore: true,
      },
    });

    return {
      totalSessions: result._count.id,
      avgDuration: Number(result._avg.duration) || 0,
      avgQuality: Number(result._avg.qualityScore) || 0,
    };
  }

  // Transaction support
  async withTransaction<T>(
    callback: (repository: SleepRepository) => Promise<T>,
  ): Promise<T> {
    return this.db.$transaction(async (tx: TransactionContext) => {
      const transactionalRepo = new PrismaSleepRepository(tx as any);
      return callback(transactionalRepo);
    });
  }

  // Private mapping methods
  private mapSleepSession(session: any): SleepSessionData {
    return {
      id: session.id,
      userId: session.userId,
      bedtime: session.bedtime,
      wakeTime: session.wakeTime,
      duration: Number(session.duration),
      qualityScore: session.qualityScore,
      moodRating: session.moodRating,
      energyLevel: session.energyLevel,
      notes: session.notes,
      deepSleepPercentage: session.deepSleepPercentage
        ? Number(session.deepSleepPercentage)
        : undefined,
      remSleepPercentage: session.remSleepPercentage
        ? Number(session.remSleepPercentage)
        : undefined,
      smartAlarmId: session.smartAlarmId,
    };
  }

  private mapSleepProfile(profile: any): SleepProfileData {
    return {
      id: profile.id,
      userId: profile.userId,
      targetSleepDuration: Number(profile.targetSleepDuration),
      targetBedtime: profile.targetBedtime,
      targetWakeTime: profile.targetWakeTime,
      isSmartAlarmEnabled: profile.isSmartAlarmEnabled,
      smartAlarmWindow: profile.smartAlarmWindow,
      avgSleepOnset: Number(profile.avgSleepOnset),
      sleepDebt: Number(profile.sleepDebt),
      preferences: profile.preferences as Record<string, unknown>,
      isActive: profile.isActive,
    };
  }

  private mapSmartAlarm(alarm: any): SmartAlarmData {
    return {
      id: alarm.id,
      userId: alarm.userId,
      sleepProfileId: alarm.sleepProfileId,
      plannedBedtime: alarm.plannedBedtime,
      plannedWakeTime: alarm.plannedWakeTime,
      targetWakeTime: alarm.targetWakeTime,
      earliestWakeTime: alarm.earliestWakeTime,
      bedtimeReminder: alarm.bedtimeReminder,
      adaptedWakeTime: alarm.adaptedWakeTime,
      status: alarm.status,
      alarmType: alarm.alarmType,
      metadata: alarm.metadata as Record<string, unknown>,
    };
  }
}
