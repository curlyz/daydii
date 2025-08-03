/**
 * Sleep Session Service
 * Handles sleep session tracking, creation, updates, and basic analysis
 */

import { differenceInHours } from 'date-fns';
import { prisma } from '../../lib/prisma.js';
import type { SleepSession, SleepProfile, User } from '@prisma/client';
import { nanoid } from 'nanoid';
import { HTTPException } from 'hono/http-exception';
import { BusinessLogicService } from '../BusinessLogic.service.js';
import { SleepProfileService } from './SleepProfileService.js';
import { CircadianService } from './CircadianService.js';
import { SleepUtils } from './utils.js';
import type { TransactionContext } from '../../types/index.js';
import type {
  SleepSessionData,
  SessionQueryOptions,
  SleepCycleData,
  SleepQualityFactors,
  EnvironmentalFactors,
  SleepPatterns,
} from './types.js';

export class SleepSessionService extends BusinessLogicService {
  // In-memory cache for performance
  private static readonly sessionCache = new Map<string, any[]>();

  /**
   * Create a new sleep session
   */
  static async createSleepSession(
    userId: string,
    sessionData: SleepSessionData,
  ) {
    const db = getDatabase();
    return db.transaction(async tx => {
      const duration = sessionData.wakeTime
        ? differenceInHours(sessionData.wakeTime, sessionData.bedtime)
        : null;

      // Validate session data
      if (sessionData.wakeTime) {
        const errors = SleepUtils.validateSleepData(
          sessionData.bedtime,
          sessionData.wakeTime,
        );
        if (errors.length > 0) {
          throw new HTTPException(400, {
            message: `Invalid sleep data: ${errors.join(', ')}`,
          });
        }
      }

      // Calculate sleep cycles and quality if we have wake time
      let sleepCycles: SleepCycleData | undefined;
      let sleepEfficiency: number | undefined;
      let qualityFactors: SleepQualityFactors | undefined;

      if (sessionData.wakeTime && duration) {
        sleepCycles = SleepUtils.calculateSleepCycles(
          duration,
          sessionData.qualityScore || 3,
        );
        sleepEfficiency = SleepUtils.calculateSleepEfficiency(
          sessionData.bedtime,
          sessionData.wakeTime,
        );
        qualityFactors = await this.calculateSleepQualityFactors(
          tx,
          userId,
          sessionData,
        );
      }

      const sessionId = nanoid();
      await tx.insert(schema.sleepSessions).values({
        id: sessionId,
        userId,
        smartAlarmId: sessionData.smartAlarmId,
        bedtime: sessionData.bedtime,
        wakeTime: sessionData.wakeTime,
        duration: duration ? Number(duration.toFixed(1)) : null,
        qualityScore: sessionData.qualityScore,
        moodRating: sessionData.moodRating,
        energyLevel: sessionData.energyLevel,
        notes: sessionData.notes,
        deepSleepPercentage: sleepCycles?.deepSleep,
        remSleepPercentage: sleepCycles?.remSleep,
        createdAt: new Date(),
      });

      // Update sleep debt calculation
      if (duration) {
        await SleepProfileService.updateSleepDebtInProfile(
          tx,
          userId,
          duration,
        );
      }

      // Clear relevant caches
      this.sessionCache.delete(userId);

      return {
        sessionId,
        duration,
        sleepCycles,
        sleepEfficiency,
        qualityFactors,
        insights: await this.generateSessionInsights(tx, userId, sessionData),
      };
    });
  }

  /**
   * Get sleep sessions for a user
   */
  static async getSleepSessions(
    userId: string,
    options: SessionQueryOptions = {},
  ) {
    const db = getDatabase();
    let query = db
      .select()
      .from(schema.sleepSessions)
      .where(eq(schema.sleepSessions.userId, userId));

    if (options.startDate && options.endDate) {
      query = query.where(
        and(
          eq(schema.sleepSessions.userId, userId),
          between(
            schema.sleepSessions.bedtime,
            options.startDate,
            options.endDate,
          ),
        ),
      );
    }

    const sessions = await query
      .orderBy(desc(schema.sleepSessions.bedtime))
      .limit(options.limit || 30)
      .offset(options.offset || 0);

    // Cache the results
    this.sessionCache.set(userId, sessions);

    let analytics;
    if (options.includeAnalytics) {
      // Import analytics service only when needed to avoid circular deps
      const { SleepAnalyticsService } = await import(
        './SleepAnalyticsService.js'
      );
      analytics = await SleepAnalyticsService.calculateSleepAnalytics(userId, {
        timeframe: 'month',
      });
    }

    return {
      sessions,
      total: sessions.length,
      analytics,
      patterns: await this.identifySleepPatterns(sessions),
    };
  }

  /**
   * Update an existing sleep session
   */
  static async updateSleepSession(
    userId: string,
    sessionId: string,
    updates: {
      wakeTime?: Date;
      qualityScore?: number;
      moodRating?: number;
      energyLevel?: number;
      notes?: string;
    },
  ) {
    const db = getDatabase();
    return db.transaction(async tx => {
      const [session] = await tx
        .select()
        .from(schema.sleepSessions)
        .where(
          and(
            eq(schema.sleepSessions.id, sessionId),
            eq(schema.sleepSessions.userId, userId),
          ),
        );

      if (!session) {
        throw new HTTPException(404, { message: 'Sleep session not found' });
      }

      // Recalculate metrics if wake time is updated
      let additionalUpdates = {};
      if (updates.wakeTime && session.bedtime) {
        // Validate updated data
        const errors = SleepUtils.validateSleepData(
          session.bedtime,
          updates.wakeTime,
        );
        if (errors.length > 0) {
          throw new HTTPException(400, {
            message: `Invalid sleep data: ${errors.join(', ')}`,
          });
        }

        const duration = differenceInHours(updates.wakeTime, session.bedtime);
        const sleepCycles = SleepUtils.calculateSleepCycles(
          duration,
          updates.qualityScore || session.qualityScore || 3,
        );

        additionalUpdates = {
          duration: Number(duration.toFixed(1)),
          deepSleepPercentage: sleepCycles.deepSleep,
          remSleepPercentage: sleepCycles.remSleep,
        };

        // Update sleep debt
        await SleepProfileService.updateSleepDebtInProfile(
          tx,
          userId,
          duration,
        );
      }

      await tx
        .update(schema.sleepSessions)
        .set({
          ...updates,
          ...additionalUpdates,
        })
        .where(eq(schema.sleepSessions.id, sessionId));

      // Clear cache
      this.sessionCache.delete(userId);

      return tx
        .select()
        .from(schema.sleepSessions)
        .where(eq(schema.sleepSessions.id, sessionId));
    });
  }

  /**
   * Delete a sleep session
   */
  static async deleteSleepSession(userId: string, sessionId: string) {
    const db = getDatabase();
    const result = await db
      .delete(schema.sleepSessions)
      .where(
        and(
          eq(schema.sleepSessions.id, sessionId),
          eq(schema.sleepSessions.userId, userId),
        ),
      )
      .returning();

    if (result.length === 0) {
      throw new HTTPException(404, { message: 'Sleep session not found' });
    }

    // Clear cache
    this.sessionCache.delete(userId);

    return { deleted: true, session: result[0] };
  }

  /**
   * Get session statistics
   */
  static async getSessionStats(userId: string, sessionId: string) {
    const db = getDatabase();
    const [session] = await db
      .select()
      .from(schema.sleepSessions)
      .where(
        and(
          eq(schema.sleepSessions.id, sessionId),
          eq(schema.sleepSessions.userId, userId),
        ),
      );

    if (!session) {
      throw new HTTPException(404, { message: 'Sleep session not found' });
    }

    if (!session.wakeTime || !session.duration) {
      return {
        session,
        message: 'Complete session data not available yet',
      };
    }

    const sleepCycles = SleepUtils.calculateSleepCycles(
      session.duration,
      session.qualityScore || 3,
    );

    const sleepEfficiency = SleepUtils.calculateSleepEfficiency(
      session.bedtime,
      session.wakeTime,
    );

    // Get user profile for comparison
    const profile = await SleepProfileService.getSleepProfile(userId);
    const targetDuration = Number(profile.targetSleepDuration);
    const durationDifference = session.duration - targetDuration;

    return {
      session,
      cycles: sleepCycles,
      efficiency: sleepEfficiency,
      comparison: {
        targetDuration,
        actualDuration: session.duration,
        difference: Number(durationDifference.toFixed(1)),
        percentageOfTarget: Number(
          ((session.duration / targetDuration) * 100).toFixed(1),
        ),
      },
      phases: {
        totalCycles: Math.round(session.duration / 1.5), // 90-minute cycles
        lightSleep: SleepUtils.formatDuration(
          (session.duration * sleepCycles.lightSleep) / 100,
        ),
        deepSleep: SleepUtils.formatDuration(
          (session.duration * sleepCycles.deepSleep) / 100,
        ),
        remSleep: SleepUtils.formatDuration(
          (session.duration * sleepCycles.remSleep) / 100,
        ),
      },
    };
  }

  /**
   * Calculate comprehensive sleep quality factors
   */
  private static async calculateSleepQualityFactors(
    tx: TransactionContext,
    userId: string,
    sessionData: SleepSessionData,
  ): Promise<SleepQualityFactors> {
    const factors: SleepQualityFactors = {
      duration: 0,
      efficiency: 0,
      consistency: 0,
      timing: 0,
      recovery: 0,
      environmental: 0,
    };

    if (!sessionData.wakeTime) return factors;

    const duration = differenceInHours(
      sessionData.wakeTime,
      sessionData.bedtime,
    );

    const profile = await SleepProfileService.getSleepProfile(userId);
    const target = Number(profile.targetSleepDuration);

    // Duration factor (optimal 7-9 hours)
    factors.duration =
      duration >= 7 && duration <= 9
        ? 100
        : Math.max(0, 100 - Math.abs(8 - duration) * 15);

    // Efficiency factor
    factors.efficiency = SleepUtils.calculateSleepEfficiency(
      sessionData.bedtime,
      sessionData.wakeTime,
    );

    // Timing factor (based on circadian alignment)
    const circadianProfile = await CircadianService.getCircadianProfile(
      tx,
      userId,
    );
    const bedtimeAlignment = SleepUtils.calculateCircadianAlignment(
      sessionData.bedtime,
      circadianProfile.optimalBedtime,
    );
    factors.timing = bedtimeAlignment * 100;

    // Recovery factor (based on sleep debt)
    const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);
    factors.recovery = Math.max(0, 100 - sleepDebt.currentDebt * 10);

    // Environmental factor (based on quality score if available)
    if (sessionData.qualityScore) {
      factors.environmental = (sessionData.qualityScore / 5) * 100;
    } else {
      factors.environmental = 75; // Default assumption
    }

    // Consistency factor (requires historical data)
    const recentSessions = await tx
      .select()
      .from(schema.sleepSessions)
      .where(eq(schema.sleepSessions.userId, userId))
      .orderBy(desc(schema.sleepSessions.bedtime))
      .limit(7);

    if (recentSessions.length >= 3) {
      const consistency = SleepUtils.calculateSleepConsistency(recentSessions);
      factors.consistency = consistency.consistency;
    } else {
      factors.consistency = 50; // Default for insufficient data
    }

    return factors;
  }

  /**
   * Generate insights for a specific session
   */
  private static async generateSessionInsights(
    tx: TransactionContext,
    userId: string,
    sessionData: SleepSessionData,
  ): Promise<string[]> {
    const insights: string[] = [];

    // Duration insight
    if (sessionData.wakeTime) {
      const duration = differenceInHours(
        sessionData.wakeTime,
        sessionData.bedtime,
      );
      const profile = await SleepProfileService.getSleepProfile(userId);
      const target = Number(profile.targetSleepDuration);

      if (duration >= target - 0.5 && duration <= target + 0.5) {
        insights.push('Great! You hit your sleep duration target.');
      } else if (duration < target - 0.5) {
        insights.push(
          `You slept ${(target - duration).toFixed(1)} hours less than your target.`,
        );
      } else {
        insights.push(
          `You slept ${(duration - target).toFixed(1)} hours more than your target.`,
        );
      }
    }

    // Quality insight
    if (sessionData.qualityScore) {
      if (sessionData.qualityScore >= 4) {
        insights.push(
          'Excellent sleep quality! Your sleep strategies are working.',
        );
      } else if (sessionData.qualityScore <= 2) {
        insights.push(
          'Poor sleep quality detected. Consider reviewing your sleep environment and habits.',
        );
      }
    }

    // Mood and energy correlation
    if (sessionData.moodRating && sessionData.energyLevel) {
      if (sessionData.moodRating >= 4 && sessionData.energyLevel >= 4) {
        insights.push(
          'Great correlation between good sleep and positive mood/energy!',
        );
      } else if (sessionData.moodRating <= 2 || sessionData.energyLevel <= 2) {
        insights.push(
          'Low mood or energy may be related to sleep quality. Focus on sleep optimization.',
        );
      }
    }

    // Timing insights
    const circadianProfile = await CircadianService.getCircadianProfile(
      tx,
      userId,
    );
    const optimalBedtime = SleepUtils.parseTimeString(
      circadianProfile.optimalBedtime,
    );
    const bedtimeDiff = SleepUtils.getTimeDifference(
      sessionData.bedtime,
      optimalBedtime,
    );

    if (bedtimeDiff > 60) {
      insights.push(
        `Your bedtime was ${Math.round(bedtimeDiff)} minutes off from your optimal circadian window.`,
      );
    }

    return insights;
  }

  /**
   * Identify sleep patterns from sessions
   */
  static async identifySleepPatterns(sessions: any[]): Promise<SleepPatterns> {
    if (sessions.length < 7) {
      return {
        weekdayWeekendDifference: 0,
        totalSessions: sessions.length,
        weekdaySessions: 0,
        weekendSessions: 0,
        patterns: {
          socialJetLag: false,
          irregularSchedule: false,
          shortSleepDuration: false,
        },
      };
    }

    const weekdaySessions = sessions.filter(
      s => !SleepUtils.isWeekend(new Date(s.bedtime)),
    );
    const weekendSessions = sessions.filter(s =>
      SleepUtils.isWeekend(new Date(s.bedtime)),
    );

    const weekdayAvgBedtime =
      weekdaySessions.length > 0
        ? SleepUtils.calculateAverageBedtime(weekdaySessions)
        : null;
    const weekendAvgBedtime =
      weekendSessions.length > 0
        ? SleepUtils.calculateAverageBedtime(weekendSessions)
        : null;

    let weekdayWeekendDifference = 0;
    if (weekdayAvgBedtime && weekendAvgBedtime) {
      weekdayWeekendDifference = differenceInHours(
        weekendAvgBedtime,
        weekdayAvgBedtime,
      );
    }

    const consistency = SleepUtils.calculateSleepConsistency(sessions);
    const avgDuration =
      sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length;

    return {
      weekdayWeekendDifference,
      totalSessions: sessions.length,
      weekdaySessions: weekdaySessions.length,
      weekendSessions: weekendSessions.length,
      patterns: {
        socialJetLag: weekdayWeekendDifference > 1,
        irregularSchedule: consistency.consistency < 70,
        shortSleepDuration: avgDuration < 7,
      },
    };
  }

  /**
   * Get recent sessions for quick access
   */
  static async getRecentSessions(userId: string, limit: number = 7) {
    // Check cache first
    const cached = this.sessionCache.get(userId);
    if (cached && cached.length >= limit) {
      return cached.slice(0, limit);
    }

    const db = getDatabase();
    const sessions = await db
      .select()
      .from(schema.sleepSessions)
      .where(eq(schema.sleepSessions.userId, userId))
      .orderBy(desc(schema.sleepSessions.bedtime))
      .limit(limit);

    // Update cache
    this.sessionCache.set(userId, sessions);

    return sessions;
  }

  /**
   * Clear session cache
   */
  static clearCache(userId: string) {
    this.sessionCache.delete(userId);
  }

  /**
   * Clear all caches
   */
  static clearAllCaches() {
    this.sessionCache.clear();
  }
}
