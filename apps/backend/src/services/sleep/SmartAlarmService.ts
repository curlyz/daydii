/**
 * Smart Alarm Service
 * Handles intelligent alarm creation, management, and optimization
 */

import { prisma } from '../../lib/prisma.js';
import type { SmartAlarm, SleepProfile, User, Prisma } from '@prisma/client';
import { nanoid } from 'nanoid';
import { HTTPException } from 'hono/http-exception';
import { BusinessLogicService } from '../BusinessLogic.service.js';
import { SleepProfileService } from './SleepProfileService.js';
import { CircadianService } from './CircadianService.js';
import { SleepUtils } from './utils.js';
import type { TransactionContext } from '../../lib/prisma.js';
import type {
  SmartAlarmOptions,
  AlarmQueryOptions,
  AlarmType,
  AlarmPatterns,
  SleepWindow,
} from './types.js';

export class SmartAlarmService extends BusinessLogicService {
  /**
   * Create an advanced smart alarm with intelligent optimization
   */
  static async createAdvancedSmartAlarm(
    userId: string,
    targetWakeTime: Date,
    options: SmartAlarmOptions = {},
  ) {
    return prisma.$transaction(async tx => {
      const sleepProfile = await SleepProfileService.getSleepProfile(userId);
      const circadianProfile = await CircadianService.getCircadianProfile(
        tx,
        userId,
      );
      const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);

      // Determine alarm type based on context
      let alarmType: AlarmType = 'smart';

      if (options.prioritizeRecovery && sleepDebt.currentDebt > 2) {
        alarmType = 'sleep_debt_recovery';
      } else if (
        options.allowWeekendMode &&
        SleepUtils.isWeekend(targetWakeTime) &&
        sleepProfile.yoloWeekendMode
      ) {
        alarmType = 'weekend_yolo';
      }

      // Calculate optimal sleep window using advanced algorithms
      const sleepWindow = CircadianService.calculateOptimalSleepWindow(
        targetWakeTime,
        Number(sleepProfile.targetSleepDuration),
        circadianProfile,
        sleepDebt,
        alarmType,
        Number(sleepProfile.smartAlarmWindow),
        Number(sleepProfile.avgSleepOnset) || 15,
      );

      // Create smart alarm
      const alarmId = nanoid();
      await tx.smartAlarm.create({
        data: {
          id: alarmId,
          userId,
          sleepProfileId: sleepProfile.id,
          plannedBedtime: sleepWindow.optimalBedtime,
          plannedWakeTime: targetWakeTime,
          targetWakeTime,
          earliestWakeTime: sleepWindow.earliestWakeTime,
          bedtimeReminder: options.bedtimeReminder
            ? sleepWindow.bedtimeReminder
            : null,
          alarmType,
          status: 'scheduled',
          metadata: {
            sleepAnalysis: sleepWindow.analysis,
            circadianOptimization: circadianProfile,
            sleepDebtContext: sleepDebt,
            environmentalFactors: options.environmentalOptimization
              ? await this.getEnvironmentalRecommendations(tx, userId)
              : null,
            smartWakeWindow: sleepWindow.smartWakeWindow,
            confidenceScore: sleepWindow.confidence,
          } as unknown as Prisma.InputJsonValue,
        },
      });

      return {
        alarmId,
        ...sleepWindow,
        alarmType,
        recommendations: await this.generateSleepRecommendations(
          tx,
          userId,
          sleepWindow,
          circadianProfile,
        ),
      };
    });
  }

  /**
   * Get all alarms for a user
   */
  static async getAllUserAlarms(
    userId: string,
    options: AlarmQueryOptions = {},
  ) {
    const whereClause: any = { userId };

    if (!options.includeInactive) {
      whereClause.isActive = true;
    }

    const alarms = await prisma.smartAlarm.findMany({
      where: whereClause,
      orderBy: { plannedWakeTime: 'desc' },
    });

    return {
      alarms,
      total: alarms.length,
      upcoming: alarms.filter(
        a =>
          a.status === 'scheduled' && new Date(a.plannedWakeTime) > new Date(),
      ),
      analysis: await this.analyzeAlarmPatterns(alarms),
    };
  }

  /**
   * Update an existing alarm
   */
  static async updateAlarm(
    userId: string,
    alarmId: string,
    updates: {
      targetWakeTime?: Date;
      bedtimeReminder?: Date;
      isActive?: boolean;
      preferences?: Record<string, any>;
    },
  ) {
    return prisma.$transaction(async tx => {
      // Verify ownership
      const alarm = await tx.smartAlarm.findFirst({
        where: {
          id: alarmId,
          userId,
        },
      });

      if (!alarm) {
        throw new HTTPException(404, { message: 'Alarm not found' });
      }

      // If wake time is changing, recalculate optimal sleep window
      let sleepWindow: SleepWindow | undefined;
      if (updates.targetWakeTime) {
        const sleepProfile = await SleepProfileService.getSleepProfile(userId);
        const circadianProfile = await CircadianService.getCircadianProfile(
          tx,
          userId,
        );
        const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);

        sleepWindow = CircadianService.calculateOptimalSleepWindow(
          updates.targetWakeTime,
          Number(sleepProfile.targetSleepDuration),
          circadianProfile,
          sleepDebt,
          alarm.alarmType as AlarmType,
          Number(sleepProfile.smartAlarmWindow),
          Number(sleepProfile.avgSleepOnset) || 15,
        );
      }

      const updateData = {
        ...updates,
        ...(sleepWindow && {
          plannedBedtime: sleepWindow.optimalBedtime,
          plannedWakeTime: updates.targetWakeTime,
          targetWakeTime: updates.targetWakeTime,
          earliestWakeTime: sleepWindow.earliestWakeTime,
          metadata: {
            ...((alarm.metadata as Record<string, unknown>) || {}),
            sleepAnalysis: sleepWindow.analysis,
            smartWakeWindow: sleepWindow.smartWakeWindow,
            lastModified: new Date().toISOString(),
          } as unknown as Prisma.InputJsonValue,
        }),
        updatedAt: new Date(),
      };

      const updatedAlarm = await tx.smartAlarm.update({
        where: { id: alarmId },
        data: updateData,
      });

      return updatedAlarm;
    });
  }

  /**
   * Delete an alarm
   */
  static async deleteAlarm(userId: string, alarmId: string) {
    const alarm = await prisma.smartAlarm.findFirst({
      where: {
        id: alarmId,
        userId,
      },
    });

    if (!alarm) {
      throw new HTTPException(404, { message: 'Alarm not found' });
    }

    await prisma.smartAlarm.delete({
      where: { id: alarmId },
    });

    return { deleted: true, alarm };
  }

  /**
   * Mark alarm as triggered/used
   */
  static async triggerAlarm(
    userId: string,
    alarmId: string,
    actualWakeTime: Date,
  ) {
    return prisma.$transaction(async tx => {
      const alarm = await tx.smartAlarm.findFirst({
        where: {
          id: alarmId,
          userId,
        },
      });

      if (!alarm) {
        throw new HTTPException(404, { message: 'Alarm not found' });
      }

      // Calculate effectiveness metrics
      const targetWakeTime = new Date(alarm.targetWakeTime);
      const plannedWakeTime = new Date(alarm.plannedWakeTime);
      const earliestWakeTime = alarm.earliestWakeTime
        ? new Date(alarm.earliestWakeTime)
        : new Date(alarm.targetWakeTime);

      const wakeTimeDifference = Math.abs(
        (actualWakeTime.getTime() - targetWakeTime.getTime()) / (1000 * 60),
      ); // minutes

      const withinSmartWindow =
        actualWakeTime >= earliestWakeTime && actualWakeTime <= targetWakeTime;

      const effectiveness = withinSmartWindow
        ? Math.max(0, 100 - wakeTimeDifference)
        : Math.max(0, 50 - wakeTimeDifference);

      await tx.smartAlarm.update({
        where: { id: alarmId },
        data: {
          status: 'triggered',
          adaptedWakeTime: actualWakeTime,
          metadata: {
            ...((alarm.metadata as Record<string, unknown>) || {}),
            effectiveness: Number(effectiveness.toFixed(1)),
            wakeTimeDifference: Number(wakeTimeDifference.toFixed(1)),
            withinSmartWindow,
            triggeredAt: new Date().toISOString(),
          } as unknown as Prisma.InputJsonValue,
          updatedAt: new Date(),
        },
      });

      return {
        success: true,
        effectiveness: Number(effectiveness.toFixed(1)),
        withinSmartWindow,
        wakeTimeDifference: Number(wakeTimeDifference.toFixed(1)),
      };
    });
  }

  /**
   * Get alarm effectiveness analytics
   */
  static async getAlarmEffectiveness(
    userId: string,
    timeframe: 'week' | 'month' = 'month',
  ) {
    const days = timeframe === 'week' ? 7 : 30;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);

    const alarms = await prisma.smartAlarm.findMany({
      where: {
        userId,
        status: 'triggered',
      },
      orderBy: { adaptedWakeTime: 'desc' },
    });

    if (alarms.length === 0) {
      return {
        noData: true,
        message: 'No alarm data available for analysis',
      };
    }

    const validAlarms = alarms.filter(
      a =>
        a.adaptedWakeTime &&
        (a.metadata as Record<string, unknown>)?.effectiveness !== undefined,
    );

    const avgEffectiveness =
      validAlarms.reduce(
        (sum, a) =>
          sum +
          (((a.metadata as Record<string, unknown>)?.effectiveness as number) ||
            0),
        0,
      ) / validAlarms.length;

    const withinWindowCount = validAlarms.filter(
      a => (a.metadata as Record<string, unknown>)?.withinSmartWindow,
    ).length;
    const withinWindowPercentage =
      (withinWindowCount / validAlarms.length) * 100;

    const avgWakeTimeDifference =
      validAlarms.reduce(
        (sum, a) =>
          sum +
          (((a.metadata as Record<string, unknown>)
            ?.wakeTimeDifference as number) || 0),
        0,
      ) / validAlarms.length;

    return {
      totalAlarms: validAlarms.length,
      avgEffectiveness: Number(avgEffectiveness.toFixed(1)),
      withinWindowPercentage: Number(withinWindowPercentage.toFixed(1)),
      avgWakeTimeDifference: Number(avgWakeTimeDifference.toFixed(1)),
      recommendations: this.generateEffectivenessRecommendations(
        avgEffectiveness,
        withinWindowPercentage,
        avgWakeTimeDifference,
      ),
    };
  }

  /**
   * Analyze alarm usage patterns
   */
  private static async analyzeAlarmPatterns(
    alarms: any[],
  ): Promise<AlarmPatterns> {
    if (alarms.length === 0) {
      return {
        averageWakeTime: null,
        weekdayWeekendDifference: 0,
        consistencyScore: 0,
        smartAlarmUsage: 0,
      };
    }

    const patterns: AlarmPatterns = {
      averageWakeTime: null,
      weekdayWeekendDifference: 0,
      consistencyScore: 0,
      smartAlarmUsage: 0,
    };

    const wakeTimes = alarms.map(a => new Date(a.plannedWakeTime));
    const totalMinutes = wakeTimes.reduce(
      (sum, time) => sum + SleepUtils.timeToMinutes(time),
      0,
    );
    const avgMinutes = totalMinutes / wakeTimes.length;

    patterns.averageWakeTime = new Date();
    patterns.averageWakeTime.setHours(
      Math.floor(avgMinutes / 60),
      Math.floor(avgMinutes % 60),
      0,
      0,
    );

    const weekdayAlarms = alarms.filter(
      a => !SleepUtils.isWeekend(new Date(a.plannedWakeTime)),
    );
    const weekendAlarms = alarms.filter(a =>
      SleepUtils.isWeekend(new Date(a.plannedWakeTime)),
    );

    if (weekdayAlarms.length > 0 && weekendAlarms.length > 0) {
      const weekdayAvg =
        weekdayAlarms.reduce(
          (sum, a) =>
            sum + SleepUtils.timeToMinutes(new Date(a.plannedWakeTime)),
          0,
        ) / weekdayAlarms.length;
      const weekendAvg =
        weekendAlarms.reduce(
          (sum, a) =>
            sum + SleepUtils.timeToMinutes(new Date(a.plannedWakeTime)),
          0,
        ) / weekendAlarms.length;
      patterns.weekdayWeekendDifference =
        Math.abs(weekendAvg - weekdayAvg) / 60; // Convert to hours
    }

    const timeVariation = SleepUtils.calculateVariation(
      wakeTimes.map(time => SleepUtils.timeToMinutes(time)),
    );
    patterns.consistencyScore = Math.max(0, 100 - timeVariation / 2);

    patterns.smartAlarmUsage =
      (alarms.filter(a => a.alarmType === 'smart').length / alarms.length) *
      100;

    return patterns;
  }

  /**
   * Generate sleep recommendations based on alarm window
   */
  private static async generateSleepRecommendations(
    tx: TransactionContext,
    userId: string,
    sleepWindow: SleepWindow,
    circadianProfile: any,
  ) {
    const recommendations = [];

    // Bedtime recommendations
    recommendations.push({
      type: 'bedtime',
      title: 'Optimal Bedtime',
      description: `Based on your sleep cycles and chronotype, go to bed at ${SleepUtils.formatTime(sleepWindow.optimalBedtime)}.`,
      priority: 'high',
    });

    // Wind-down recommendations
    const windDownTime = new Date(
      sleepWindow.optimalBedtime.getTime() - 60 * 60 * 1000,
    );
    recommendations.push({
      type: 'routine',
      title: 'Wind-Down Routine',
      description: `Start your wind-down routine at ${SleepUtils.formatTime(windDownTime)} to prepare for sleep.`,
      priority: 'medium',
    });

    // Light exposure recommendations
    recommendations.push({
      type: 'environment',
      title: 'Light Management',
      description: `Dim lights after ${SleepUtils.formatTime(windDownTime)} and get bright light exposure within 30 minutes of waking.`,
      priority: 'medium',
    });

    // Chronotype-specific recommendations
    switch (circadianProfile.chronotype) {
      case 'extreme_morning':
      case 'moderate_morning':
        recommendations.push({
          type: 'chronotype',
          title: 'Morning Chronotype Optimization',
          description:
            'As a morning person, avoid caffeine after 12 PM and get sunlight exposure early in the day.',
          priority: 'low',
        });
        break;
      case 'extreme_evening':
      case 'moderate_evening':
        recommendations.push({
          type: 'chronotype',
          title: 'Evening Chronotype Optimization',
          description:
            'As an evening person, consider light therapy in the morning and avoid bright screens before bed.',
          priority: 'low',
        });
        break;
    }

    return recommendations;
  }

  /**
   * Get environmental recommendations for better sleep
   */
  private static async getEnvironmentalRecommendations(
    tx: TransactionContext,
    userId: string,
  ) {
    // This would analyze user's environmental preferences and past data
    // For now, return general best practices
    return {
      temperature: {
        optimal: '65-68°F (18-20°C)',
        reasoning: 'Core body temperature drops during sleep',
      },
      lighting: {
        optimal: 'Complete darkness',
        reasoning: 'Light suppresses melatonin production',
      },
      noise: {
        optimal: 'Quiet environment or consistent white noise',
        reasoning: 'Sudden noise changes can disrupt sleep cycles',
      },
      humidity: {
        optimal: '30-50%',
        reasoning: 'Prevents dryness and maintains comfort',
      },
    };
  }

  /**
   * Generate effectiveness improvement recommendations
   */
  private static generateEffectivenessRecommendations(
    avgEffectiveness: number,
    withinWindowPercentage: number,
    avgWakeTimeDifference: number,
  ): string[] {
    const recommendations: string[] = [];

    if (avgEffectiveness < 70) {
      recommendations.push(
        'Your alarm effectiveness is below optimal. Consider adjusting your smart alarm window or sleep schedule.',
      );
    }

    if (withinWindowPercentage < 80) {
      recommendations.push(
        "You're often waking outside your smart alarm window. Try going to bed earlier or adjusting your target wake time.",
      );
    }

    if (avgWakeTimeDifference > 15) {
      recommendations.push(
        "You're waking significantly different from your target time. Consider a more consistent sleep schedule.",
      );
    }

    if (recommendations.length === 0) {
      recommendations.push(
        'Great job! Your smart alarm usage is highly effective. Keep maintaining your consistent sleep schedule.',
      );
    }

    return recommendations;
  }
}
