/**
 * Circadian Service
 * Handles circadian rhythm analysis, chronotype detection, and sleep debt calculation
 */

import { subDays } from 'date-fns';
// import { prisma } from '../../lib/prisma.js';
// import type { SleepSession, SleepProfile, User } from '@prisma/client';
import { BusinessLogicService } from '../BusinessLogic.service.js';
import { SleepUtils } from './utils.js';
import type {
  CircadianProfile,
  SleepDebtData,
  // SLEEP_CONSTANTS,
} from './types.js';
import { SLEEP_CONSTANTS as CONSTANTS } from './types.js';
import type { TransactionContext } from '../../lib/prisma.js';

export class CircadianService extends BusinessLogicService {
  // In-memory caches for performance
  private static readonly circadianProfileCache = new Map<
    string,
    CircadianProfile
  >();
  private static readonly sleepDebtCache = new Map<string, SleepDebtData>();

  /**
   * Detect user's chronotype based on sleep patterns
   */
  static async detectChronotype(
    tx: TransactionContext,
    userId: string,
  ): Promise<CircadianProfile['chronotype']> {
    const sessions = await tx.sleepSession.findMany({
      where: { userId },
      orderBy: { bedtime: 'desc' },
      take: 14,
    });

    if (sessions.length < 7) {
      return 'intermediate'; // Default for insufficient data
    }

    const avgBedtime = SleepUtils.calculateAverageBedtime(sessions);
    const avgWakeTime = SleepUtils.calculateAverageWakeTime(sessions);

    const bedtimeHour = avgBedtime.getHours() + avgBedtime.getMinutes() / 60;
    const wakeTimeHour = avgWakeTime.getHours() + avgWakeTime.getMinutes() / 60;

    // Classify chronotype based on preferred sleep times
    if (bedtimeHour <= 21 && wakeTimeHour <= 6) return 'extreme_morning';
    if (bedtimeHour <= 22 && wakeTimeHour <= 7) return 'moderate_morning';
    if (bedtimeHour <= 23 && wakeTimeHour <= 8) return 'slight_morning';
    if (bedtimeHour >= 25 || wakeTimeHour >= 10) return 'extreme_evening';
    if (bedtimeHour >= 24 || wakeTimeHour >= 9) return 'moderate_evening';
    if (bedtimeHour >= 23.5 || wakeTimeHour >= 8.5) return 'slight_evening';

    return 'intermediate';
  }

  /**
   * Get comprehensive circadian profile for user
   */
  static async getCircadianProfile(
    tx: TransactionContext,
    userId: string,
  ): Promise<CircadianProfile> {
    // Check cache first
    const cached = this.circadianProfileCache.get(userId);
    if (cached) return cached;

    const chronotype = await this.detectChronotype(tx, userId);

    // Generate circadian profile based on chronotype
    const profiles = {
      extreme_morning: {
        bedtime: '20:30',
        wake: '05:30',
        melatonin: '18:30',
        temp: '03:30',
        alertness: '08:00',
      },
      moderate_morning: {
        bedtime: '21:30',
        wake: '06:30',
        melatonin: '19:30',
        temp: '04:30',
        alertness: '09:00',
      },
      slight_morning: {
        bedtime: '22:30',
        wake: '07:30',
        melatonin: '20:30',
        temp: '05:30',
        alertness: '10:00',
      },
      intermediate: {
        bedtime: '23:00',
        wake: '08:00',
        melatonin: '21:00',
        temp: '06:00',
        alertness: '11:00',
      },
      slight_evening: {
        bedtime: '23:30',
        wake: '08:30',
        melatonin: '21:30',
        temp: '06:30',
        alertness: '12:00',
      },
      moderate_evening: {
        bedtime: '00:30',
        wake: '09:30',
        melatonin: '22:30',
        temp: '07:30',
        alertness: '13:00',
      },
      extreme_evening: {
        bedtime: '01:30',
        wake: '10:30',
        melatonin: '23:30',
        temp: '08:30',
        alertness: '14:00',
      },
    };

    const profile = profiles[chronotype];
    const circadianProfile: CircadianProfile = {
      chronotype,
      melatoninOnset: profile.melatonin,
      coreBodyTempMin: profile.temp,
      optimalBedtime: profile.bedtime,
      optimalWakeTime: profile.wake,
      alertnessPeak: profile.alertness,
      sleepDrive: 50, // Will be calculated based on wake time and current time
    };

    this.circadianProfileCache.set(userId, circadianProfile);
    return circadianProfile;
  }

  /**
   * Calculate current sleep debt
   */
  static async calculateSleepDebt(
    tx: TransactionContext,
    userId: string,
  ): Promise<SleepDebtData> {
    // Check cache first
    const cached = this.sleepDebtCache.get(userId);
    if (cached) return cached;

    // Get user's target sleep duration
    const profile = await tx.sleepProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const targetDuration = Number(profile?.targetSleepDuration) || 8.0;

    const twoWeeksAgo = subDays(new Date(), 14);
    const sessions = await tx.sleepSession.findMany({
      where: {
        userId,
        bedtime: {
          gte: twoWeeksAgo,
        },
      },
    });

    let currentDebt = 0;
    let chronicDebt = 0;

    sessions.forEach(session => {
      if (session.duration) {
        const nightDebt = Math.max(
          0,
          targetDuration - Number(session.duration),
        );
        currentDebt += nightDebt;

        // Last 7 days for chronic debt
        const sessionDate = new Date(session.bedtime);
        if (sessionDate >= subDays(new Date(), 7)) {
          chronicDebt += nightDebt;
        }
      }
    });

    const recoveryNeeded = Math.min(currentDebt, CONSTANTS.MAX_DAILY_DEBT * 7); // Cap at reasonable amount

    let recoveryStrategy: SleepDebtData['recoveryStrategy'] =
      'gradual_adjustment';
    if (currentDebt > 10) recoveryStrategy = 'full_reset';
    else if (currentDebt > 5) recoveryStrategy = 'weekend_catchup';
    else if (currentDebt > 2) recoveryStrategy = 'power_naps';

    const sleepDebt = {
      currentDebt: Number(currentDebt.toFixed(1)),
      chronicDebt: Number(chronicDebt.toFixed(1)),
      recoveryNeeded: Number(recoveryNeeded.toFixed(1)),
      recoveryStrategy,
    };

    this.sleepDebtCache.set(userId, sleepDebt);
    return sleepDebt;
  }

  /**
   * Analyze circadian alignment with sleep patterns
   */
  static async analyzeCircadianAlignment(
    tx: TransactionContext,
    userId: string,
    sessions: any[],
  ) {
    const circadianProfile = await this.getCircadianProfile(tx, userId);

    if (sessions.length === 0) {
      return {
        alignment: 0,
        chronotype: circadianProfile.chronotype,
        optimalBedtime: circadianProfile.optimalBedtime,
        currentAvgBedtime: '00:00',
        recommendation: 'Start tracking sleep to analyze circadian alignment',
      };
    }

    const avgBedtime = SleepUtils.calculateAverageBedtime(sessions);
    const alignment = SleepUtils.calculateCircadianAlignment(
      avgBedtime,
      circadianProfile.optimalBedtime,
    );

    let recommendation = '';
    if (alignment < 0.7) {
      recommendation = `Your sleep timing is misaligned with your chronotype. Consider gradually shifting toward ${circadianProfile.optimalBedtime}.`;
    } else {
      recommendation =
        'Your sleep timing is well-aligned with your natural circadian rhythm.';
    }

    return {
      alignment: Number((alignment * 100).toFixed(1)),
      chronotype: circadianProfile.chronotype,
      optimalBedtime: circadianProfile.optimalBedtime,
      currentAvgBedtime: SleepUtils.formatTime(avgBedtime),
      recommendation,
    };
  }

  /**
   * Calculate optimal sleep window based on circadian factors
   */
  static calculateOptimalSleepWindow(
    targetWakeTime: Date,
    targetDuration: number,
    circadianProfile: CircadianProfile,
    sleepDebt: SleepDebtData,
    alarmType: 'smart' | 'weekend_yolo' | 'sleep_debt_recovery',
    smartAlarmWindow: number = 30,
    avgSleepOnset: number = 15, // minutes
  ) {
    let adjustedDuration = targetDuration;

    // Adjust for sleep debt recovery
    if (alarmType === 'sleep_debt_recovery' && sleepDebt.currentDebt > 0) {
      adjustedDuration += Math.min(sleepDebt.currentDebt / 2, 1.5); // Cap recovery at 1.5 hours per night
    }

    // Adjust for weekend mode
    if (alarmType === 'weekend_yolo') {
      adjustedDuration += 1; // Allow 1 extra hour on weekends
    }

    // Calculate optimal bedtime based on sleep cycles
    const sleepCycles = SleepUtils.calculateOptimalCycles(adjustedDuration);
    const cycleDuration =
      sleepCycles * CONSTANTS.SLEEP_CYCLE_DURATION * 60 * 1000; // in milliseconds
    const sleepOnsetTime = avgSleepOnset * 60 * 1000; // convert to milliseconds

    const optimalBedtime = new Date(
      targetWakeTime.getTime() - cycleDuration - sleepOnsetTime,
    );

    // Smart wake window (wake during light sleep phase)
    const earliestWakeTime = new Date(
      targetWakeTime.getTime() - smartAlarmWindow * 60 * 1000,
    );

    // Bedtime reminder (30 minutes before optimal bedtime)
    const bedtimeReminder = new Date(optimalBedtime.getTime() - 30 * 60 * 1000);

    // Calculate confidence score
    const confidence = SleepUtils.calculateSleepWindowConfidence(
      true, // hasLearningData
      circadianProfile.chronotype !== 'intermediate',
      sleepDebt.currentDebt,
    );

    return {
      optimalBedtime,
      earliestWakeTime,
      bedtimeReminder,
      smartWakeWindow: smartAlarmWindow,
      analysis: {
        targetDuration: adjustedDuration,
        sleepCycles,
        sleepOnsetTime: avgSleepOnset,
        debtRecovery:
          alarmType === 'sleep_debt_recovery' ? sleepDebt.currentDebt / 2 : 0,
        circadianAlignment: SleepUtils.calculateCircadianAlignment(
          optimalBedtime,
          circadianProfile.optimalBedtime,
        ),
      },
      confidence,
    };
  }

  /**
   * Get personalized sleep timing recommendations
   */
  static async getSleepTimingRecommendations(
    tx: TransactionContext,
    userId: string,
  ) {
    const circadianProfile = await this.getCircadianProfile(tx, userId);
    const sleepDebt = await this.calculateSleepDebt(tx, userId);

    const recommendations = [];

    // Bedtime recommendations based on chronotype
    recommendations.push({
      type: 'bedtime',
      title: 'Optimal Bedtime',
      description: `Based on your ${circadianProfile.chronotype} chronotype, aim for bedtime around ${circadianProfile.optimalBedtime}.`,
      priority: 'high' as const,
    });

    // Wake time recommendations
    recommendations.push({
      type: 'wake',
      title: 'Optimal Wake Time',
      description: `Your natural wake time should be around ${circadianProfile.optimalWakeTime}.`,
      priority: 'high' as const,
    });

    // Light exposure recommendations
    recommendations.push({
      type: 'light',
      title: 'Light Exposure',
      description: `Get bright light exposure at ${circadianProfile.alertnessPeak} for optimal circadian alignment.`,
      priority: 'medium' as const,
    });

    // Melatonin timing
    recommendations.push({
      type: 'melatonin',
      title: 'Natural Melatonin Production',
      description: `Your body naturally produces melatonin around ${circadianProfile.melatoninOnset}. Dim lights 2 hours before this time.`,
      priority: 'medium' as const,
    });

    // Sleep debt recovery
    if (sleepDebt.currentDebt > 2) {
      recommendations.push({
        type: 'recovery',
        title: 'Sleep Debt Recovery',
        description: `You have ${sleepDebt.currentDebt.toFixed(1)} hours of sleep debt. Follow a ${sleepDebt.recoveryStrategy.replace('_', ' ')} approach.`,
        priority: 'high' as const,
      });
    }

    return recommendations;
  }

  /**
   * Calculate current sleep drive (homeostatic pressure)
   */
  static calculateSleepDrive(
    lastWakeTime: Date,
    currentTime: Date = new Date(),
  ): number {
    const hoursAwake =
      (currentTime.getTime() - lastWakeTime.getTime()) / (1000 * 60 * 60);

    // Sleep drive builds up exponentially, peaks around 16-18 hours
    const maxDrive = 100;
    const halfLife = 16; // Hours for 50% of max drive

    return Math.min(maxDrive, (hoursAwake / halfLife) * 100);
  }

  /**
   * Predict optimal nap timing
   */
  static calculateOptimalNapTime(
    lastWakeTime: Date,
    targetBedtime: Date,
    currentTime: Date = new Date(),
  ) {
    const hoursAwake =
      (currentTime.getTime() - lastWakeTime.getTime()) / (1000 * 60 * 60);
    const hoursUntilBedtime =
      (targetBedtime.getTime() - currentTime.getTime()) / (1000 * 60 * 60);

    // Optimal nap window is 6-8 hours after wake, but not within 6 hours of bedtime
    const optimalNapStart = 6;
    const optimalNapEnd = 8;
    const minTimeBeforeBed = 6;

    if (
      hoursAwake >= optimalNapStart &&
      hoursAwake <= optimalNapEnd &&
      hoursUntilBedtime >= minTimeBeforeBed
    ) {
      return {
        recommended: true,
        duration: 20, // Power nap duration in minutes
        timing: 'now',
        reasoning:
          "You're in the optimal nap window (6-8 hours after wake) with sufficient time before bedtime.",
      };
    }

    if (hoursUntilBedtime < minTimeBeforeBed) {
      return {
        recommended: false,
        duration: 0,
        timing: 'none',
        reasoning:
          'Too close to bedtime - napping now may interfere with nighttime sleep.',
      };
    }

    const nextOptimalNap = new Date(
      lastWakeTime.getTime() + optimalNapStart * 60 * 60 * 1000,
    );

    return {
      recommended: false,
      duration: 0,
      timing: SleepUtils.formatTime(nextOptimalNap),
      reasoning: `Optimal nap window is ${SleepUtils.formatTime(nextOptimalNap)} - ${SleepUtils.formatTime(new Date(nextOptimalNap.getTime() + 2 * 60 * 60 * 1000))}.`,
    };
  }

  /**
   * Clear circadian caches
   */
  static clearCache(userId: string) {
    this.circadianProfileCache.delete(userId);
    this.sleepDebtCache.delete(userId);
  }

  /**
   * Clear all caches
   */
  static clearAllCaches() {
    this.circadianProfileCache.clear();
    this.sleepDebtCache.clear();
  }
}
