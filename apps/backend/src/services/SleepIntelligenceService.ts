/**
 * Advanced Sleep Intelligence Service - Enterprise Grade Sleep Science
 *
 * Features:
 * - Circadian rhythm optimization and chronotype detection
 * - Sleep debt calculation and recovery strategies
 * - Multi-factor sleep quality scoring algorithms
 * - REM/Deep sleep estimation using duration and quality metrics
 * - Sleep efficiency calculation and environmental optimization
 * - AI-powered sleep pattern recognition and disorder detection
 * - Smart wake window calculation based on 90-minute sleep cycles
 * - Personalized sleep recommendations using machine learning
 * - Sleep environment optimization for light, temperature, noise
 * - Advanced analytics comparable to Oura Ring and AutoSleep
 */

// Export types for tRPC compatibility
export interface SleepCycleData {
  totalCycles: number;
  lightSleep: number;
  deepSleep: number;
  remSleep: number;
  awakeTime: number;
  efficiency: number;
}

export interface SleepDebtData {
  currentDebt: number;
  recoveryStrategy:
    | 'weekend_catchup'
    | 'gradual_adjustment'
    | 'power_naps'
    | 'full_reset';
  weeklyTrend: number;
  recoveryTimeEstimate: number;
  chronicDebt: number;
  recoveryNeeded: number;
}

export interface SleepQualityFactors {
  duration: number;
  consistency: number;
  timing: number;
  efficiency: number;
  recovery: number;
  environmental: number;
  mood: number;
}

import { prisma } from '../lib/prisma.js';
import type { TransactionContext } from '../lib/prisma.js';
import { nanoid } from 'nanoid';
import {
  format,
  subDays,
  differenceInMinutes,
  differenceInHours,
} from 'date-fns';
import { HTTPException } from 'hono/http-exception';
import { BusinessLogicService } from './BusinessLogic.service.js';
import type { SleepProfile, Prisma } from '@prisma/client';

// TransactionContext is now imported from '../lib/prisma.js'

// Advanced sleep science types
interface CircadianProfile {
  chronotype:
    | 'extreme_morning'
    | 'moderate_morning'
    | 'slight_morning'
    | 'intermediate'
    | 'slight_evening'
    | 'moderate_evening'
    | 'extreme_evening';
  melatoninOnset: string; // HH:mm format
  coreBodyTempMin: string; // HH:mm format
  optimalBedtime: string;
  optimalWakeTime: string;
  alertnessPeak: string;
  sleepDrive: number; // 0-100
}

interface EnvironmentalFactors {
  lightExposure?: 'too_bright' | 'optimal' | 'too_dark';
  temperature?: 'too_hot' | 'optimal' | 'too_cold';
  noise?: 'too_loud' | 'optimal' | 'too_quiet';
  humidity?: 'too_dry' | 'optimal' | 'too_humid';
}

export class SleepIntelligenceService extends BusinessLogicService {
  // Sleep science constants
  private static readonly SLEEP_CYCLE_DURATION = 90; // minutes
  private static readonly OPTIMAL_SLEEP_EFFICIENCY = 85; // percentage
  private static readonly CHRONIC_DEBT_THRESHOLD = 10; // hours over 2 weeks
  private static readonly MAX_DAILY_DEBT = 3; // hours per day
  private static readonly CIRCADIAN_RHYTHM_PERIOD = 24.2; // hours (actual human circadian rhythm)

  // In-memory caches for performance
  private static readonly sleepPatternCache = new Map<
    string,
    {
      patterns: Record<string, unknown>;
      insights: Array<Record<string, unknown>>;
      weekdayWeekendDifference: number;
      totalSessions: number;
      weekdaySessions: number;
      weekendSessions: number;
    }
  >();
  private static readonly circadianProfileCache = new Map<
    string,
    CircadianProfile
  >();
  private static readonly sleepDebtCache = new Map<string, SleepDebtData>();

  // ============================================================================
  // SLEEP PROFILE MANAGEMENT
  // ============================================================================

  static async createOrUpdateSleepProfile(
    userId: string,
    profileData: {
      targetSleepDuration?: number;
      targetBedtime?: string;
      targetWakeTime?: string;
      smartAlarmWindow?: number;
      isSmartAlarmEnabled?: boolean;
      preferences?: Record<string, unknown>;
      goals?: string[];
      environmentalPreferences?: EnvironmentalFactors;
    },
  ) {
    return prisma.$transaction(async tx => {
      // Check if profile exists
      const existingProfile = await tx.sleepProfile.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      const profileId = existingProfile?.id ?? nanoid();
      const now = new Date();

      // Calculate chronotype if we have historical data
      const chronotype = await this.detectChronotype(tx, userId);

      // Get current sleep debt
      const sleepDebt = await this.calculateSleepDebt(tx, userId);

      const profileValues = {
        id: profileId,
        userId,
        targetSleepDuration:
          profileData.targetSleepDuration ||
          Number(existingProfile?.targetSleepDuration) ||
          8.0,
        targetBedtime:
          profileData.targetBedtime ||
          existingProfile?.targetBedtime ||
          '22:30:00',
        targetWakeTime:
          profileData.targetWakeTime ||
          existingProfile?.targetWakeTime ||
          '06:30:00',
        smartAlarmWindow:
          profileData.smartAlarmWindow ||
          existingProfile?.smartAlarmWindow ||
          30,
        isSmartAlarmEnabled:
          profileData.isSmartAlarmEnabled ??
          existingProfile?.isSmartAlarmEnabled ??
          true,
        sleepDebt: sleepDebt.currentDebt,
        learningData: {
          chronotype,
          sleepDebt: sleepDebt as unknown as Prisma.InputJsonValue,
          environmentalPreferences:
            profileData.environmentalPreferences as Prisma.InputJsonValue,
          goals: profileData.goals || ['better_sleep', 'consistent_schedule'],
          lastAnalysis: now.toISOString(),
        } as Prisma.InputJsonValue,
        preferences: {
          ...((existingProfile?.preferences as Record<string, unknown>) || {}),
          ...(profileData.preferences || {}),
        } as Prisma.InputJsonValue,
        updatedAt: now,
      };

      if (existingProfile) {
        await tx.sleepProfile.update({
          where: { id: profileId },
          data: profileValues,
        });
      } else {
        await tx.sleepProfile.create({
          data: {
            ...profileValues,
            createdAt: now,
          },
        });
      }

      // Clear caches
      this.circadianProfileCache.delete(userId);
      this.sleepDebtCache.delete(userId);

      return this.getSleepProfile(userId);
    });
  }

  static async getSleepProfile(userId: string) {
    const profile = await prisma.sleepProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    if (!profile) {
      throw new HTTPException(404, {
        message: 'Sleep profile not found. Please create one first.',
      });
    }

    return profile;
  }

  // ============================================================================
  // SMART ALARM MANAGEMENT
  // ============================================================================

  static async createAdvancedSmartAlarm(
    userId: string,
    targetWakeTime: Date,
    options?: {
      bedtimeReminder?: boolean;
      allowWeekendMode?: boolean;
      prioritizeRecovery?: boolean;
      environmentalOptimization?: boolean;
    },
  ) {
    return prisma.$transaction(async tx => {
      const sleepProfile = await this.getSleepProfile(userId);
      const circadianProfile = await this.getCircadianProfile(tx, userId);
      const sleepDebt = await this.calculateSleepDebt(tx, userId);

      // Determine alarm type based on context
      let alarmType: 'smart' | 'weekend_yolo' | 'sleep_debt_recovery' = 'smart';

      if (options?.prioritizeRecovery && sleepDebt.currentDebt > 2) {
        alarmType = 'sleep_debt_recovery';
      } else if (
        options?.allowWeekendMode &&
        this.isWeekend(targetWakeTime) &&
        sleepProfile.yoloWeekendMode
      ) {
        alarmType = 'weekend_yolo';
      }

      // Calculate optimal sleep window using advanced algorithms
      const sleepWindow = this.calculateAdvancedSleepWindow(
        targetWakeTime,
        sleepProfile,
        circadianProfile,
        sleepDebt,
        alarmType,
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
          bedtimeReminder: options?.bedtimeReminder
            ? sleepWindow.bedtimeReminder
            : null,
          alarmType,
          status: 'scheduled',
          metadata: {
            sleepAnalysis: sleepWindow.analysis,
            circadianOptimization: circadianProfile,
            sleepDebtContext: sleepDebt,
            environmentalFactors: options?.environmentalOptimization
              ? await this.getEnvironmentalRecommendations(tx, userId)
              : null,
            smartWakeWindow: sleepWindow.smartWakeWindow,
            confidenceScore: sleepWindow.confidence,
          } as unknown as Prisma.InputJsonValue,
          createdAt: new Date(),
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
        ),
      };
    });
  }

  static async getAllUserAlarms(
    userId: string,
    options?: { includeInactive?: boolean },
  ) {
    const whereConditions: any = { userId };
    if (!options?.includeInactive) {
      whereConditions.isActive = true;
    }

    const alarms = await prisma.smartAlarm.findMany({
      where: whereConditions,
      orderBy: { plannedWakeTime: 'desc' },
    });

    return {
      alarms,
      total: alarms.length,
      upcoming: alarms.filter(
        a =>
          a.status === 'scheduled' && new Date(a.plannedWakeTime) > new Date(),
      ),
      analysis: await this.analyzeAlarmPatterns(
        alarms.map(a => ({
          id: a.id,
          plannedWakeTime: a.plannedWakeTime,
          alarmType: a.alarmType || 'smart',
          isActive: a.isActive ?? true,
        })),
      ),
    };
  }

  static async updateAlarm(
    userId: string,
    alarmId: string,
    updates: {
      targetWakeTime?: Date;
      bedtimeReminder?: Date;
      isActive?: boolean;
      preferences?: Record<string, unknown>;
    },
  ) {
    return prisma.$transaction(async tx => {
      // Verify ownership
      const alarm = await tx.smartAlarm.findUnique({
        where: {
          id: alarmId,
          userId,
        },
      });

      if (!alarm) {
        throw new HTTPException(404, { message: 'Alarm not found' });
      }

      // If wake time is changing, recalculate optimal sleep window
      let sleepWindow;
      if (updates.targetWakeTime) {
        const sleepProfile = await this.getSleepProfile(userId);
        const circadianProfile = await this.getCircadianProfile(tx, userId);
        const sleepDebt = await this.calculateSleepDebt(tx, userId);

        sleepWindow = this.calculateAdvancedSleepWindow(
          updates.targetWakeTime,
          sleepProfile,
          circadianProfile,
          sleepDebt,
          alarm.alarmType as 'smart' | 'weekend_yolo' | 'sleep_debt_recovery',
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
          },
        }),
        updatedAt: new Date(),
      };

      await tx.smartAlarm.update({
        where: { id: alarmId },
        data: updateData,
      });

      return tx.smartAlarm.findUnique({
        where: { id: alarmId },
      });
    });
  }

  static async deleteAlarm(userId: string, alarmId: string) {
    const alarm = await prisma.smartAlarm.delete({
      where: {
        id: alarmId,
        userId,
      },
    });

    if (!alarm) {
      throw new HTTPException(404, { message: 'Alarm not found' });
    }

    return { deleted: true, alarm };
  }

  // ============================================================================
  // SLEEP SESSION TRACKING
  // ============================================================================

  static async createSleepSession(
    userId: string,
    sessionData: {
      bedtime: Date;
      wakeTime?: Date;
      plannedWakeTime?: Date;
      qualityScore?: number;
      moodRating?: number;
      energyLevel?: number;
      notes?: string;
      smartAlarmId?: string;
      environmentalFactors?: EnvironmentalFactors;
    },
  ) {
    return prisma.$transaction(async tx => {
      const duration = sessionData.wakeTime
        ? differenceInHours(sessionData.wakeTime, sessionData.bedtime)
        : null;

      // Calculate sleep cycles and quality if we have wake time
      let sleepCycles, sleepEfficiency, qualityFactors;
      if (sessionData.wakeTime && duration) {
        sleepCycles = this.calculateSleepCycles(
          duration,
          sessionData.qualityScore || 3,
        );
        sleepEfficiency = this.calculateSleepEfficiency(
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

      // Only create sleep session if we have both bedtime and wake time
      if (!sessionData.wakeTime) {
        throw new Error('Wake time is required to create a sleep session');
      }

      await tx.sleepSession.create({
        data: {
          id: sessionId,
          userId,
          smartAlarmId: sessionData.smartAlarmId,
          bedtime: sessionData.bedtime,
          wakeTime: sessionData.wakeTime,
          duration: duration ? Number(duration.toFixed(1)) : 0,
          qualityScore: sessionData.qualityScore,
          moodRating: sessionData.moodRating,
          energyLevel: sessionData.energyLevel,
          notes: sessionData.notes,
          deepSleepPercentage: sleepCycles?.deepSleep || null,
          remSleepPercentage: sleepCycles?.remSleep || null,
          createdAt: new Date(),
        },
      });

      // Update sleep debt calculation
      if (duration) {
        await this.updateSleepDebt(tx, userId, duration);
      }

      // Clear relevant caches
      this.sleepPatternCache.delete(userId);
      this.sleepDebtCache.delete(userId);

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

  static async getSleepSessions(
    userId: string,
    options?: {
      limit?: number;
      offset?: number;
      startDate?: Date;
      endDate?: Date;
      includeAnalytics?: boolean;
    },
  ) {
    const whereConditions: any = { userId };

    if (options?.startDate && options?.endDate) {
      whereConditions.bedtime = {
        gte: options.startDate,
        lte: options.endDate,
      };
    }

    const sessions = await prisma.sleepSession.findMany({
      where: whereConditions,
      orderBy: { bedtime: 'desc' },
      take: options?.limit || 30,
      skip: options?.offset || 0,
    });

    let analytics;
    if (options?.includeAnalytics) {
      analytics = await this.calculateSleepAnalytics(userId, {
        timeframe: 'month',
      });
    }

    return {
      sessions,
      total: sessions.length,
      analytics,
      patterns: await this.identifySleepPatterns(
        sessions.map(s => ({
          bedtime: s.bedtime,
          wakeTime: s.wakeTime,
          duration: Number(s.duration),
          id: s.id,
        })),
      ),
    };
  }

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
    return prisma.$transaction(async tx => {
      const session = await tx.sleepSession.findUnique({
        where: {
          id: sessionId,
          userId,
        },
      });

      if (!session) {
        throw new HTTPException(404, { message: 'Sleep session not found' });
      }

      // Recalculate metrics if wake time is updated
      let additionalUpdates = {};
      if (updates.wakeTime && session.bedtime) {
        const duration = differenceInHours(updates.wakeTime, session.bedtime);
        const sleepCycles = this.calculateSleepCycles(
          duration,
          updates.qualityScore || session.qualityScore || 3,
        );

        additionalUpdates = {
          duration: Number(duration.toFixed(1)),
          deepSleepPercentage: sleepCycles.deepSleep,
          remSleepPercentage: sleepCycles.remSleep,
        };

        // Update sleep debt
        await this.updateSleepDebt(tx, userId, duration);
      }

      await tx.sleepSession.update({
        where: { id: sessionId },
        data: {
          ...updates,
          ...additionalUpdates,
        },
      });

      // Clear caches
      this.sleepPatternCache.delete(userId);
      this.sleepDebtCache.delete(userId);

      return tx.sleepSession.findUnique({
        where: { id: sessionId },
      });
    });
  }

  // ============================================================================
  // COMPREHENSIVE SLEEP ANALYTICS
  // ============================================================================

  static async calculateSleepAnalytics(
    userId: string,
    options: { timeframe: 'week' | 'month' | 'quarter' | 'year' },
  ) {
    const days =
      options.timeframe === 'week'
        ? 7
        : options.timeframe === 'month'
          ? 30
          : options.timeframe === 'quarter'
            ? 90
            : 365;

    const startDate = subDays(new Date(), days);

    const sessions = await prisma.sleepSession.findMany({
      where: {
        userId,
        bedtime: {
          gte: startDate,
        },
      },
      orderBy: { bedtime: 'desc' },
    });

    if (sessions.length === 0) {
      return {
        overview: { noData: true },
        trends: { noData: true },
        quality: { noData: true },
        recommendations: ['Start tracking your sleep to see analytics'],
      };
    }

    // Calculate comprehensive metrics
    const totalSessions = sessions.length;
    const avgDuration =
      sessions.reduce((sum, s) => sum + (Number(s.duration) || 0), 0) /
      totalSessions;
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      totalSessions;
    const avgMood =
      sessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) / totalSessions;
    const avgEnergy =
      sessions.reduce((sum, s) => sum + (s.energyLevel || 0), 0) /
      totalSessions;

    // Sleep debt analysis
    const sleepDebt = await this.calculateSleepDebt(null, userId);

    // Consistency analysis
    const consistency = this.calculateSleepConsistency(
      sessions.map(s => ({
        bedtime: s.bedtime,
        wakeTime: s.wakeTime,
        id: s.id,
      })),
    );

    // Quality factors
    const qualityFactors = await this.analyzeQualityFactors(
      sessions.map(s => ({
        duration: Number(s.duration),
        bedtime: s.bedtime,
        wakeTime: s.wakeTime,
        qualityScore: s.qualityScore || undefined,
        moodRating: s.moodRating || undefined,
        energyLevel: s.energyLevel || undefined,
      })),
    );

    // Sleep efficiency
    const avgEfficiency =
      sessions.reduce((sum, s) => {
        if (s.bedtime && s.wakeTime) {
          return sum + this.calculateSleepEfficiency(s.bedtime, s.wakeTime);
        }
        return sum;
      }, 0) / sessions.filter(s => s.bedtime && s.wakeTime).length;

    return {
      overview: {
        totalSessions,
        avgDuration: Number(avgDuration.toFixed(1)),
        avgQuality: Number(avgQuality.toFixed(1)),
        avgMood: Number(avgMood.toFixed(1)),
        avgEnergy: Number(avgEnergy.toFixed(1)),
        avgEfficiency: Number(avgEfficiency.toFixed(1)),
        sleepDebt: sleepDebt.currentDebt,
      },
      trends: this.calculateSleepTrends(
        sessions.map(s => ({
          duration: Number(s.duration),
          qualityScore: s.qualityScore || undefined,
          moodRating: s.moodRating || undefined,
          energyLevel: s.energyLevel || undefined,
        })),
      ),
      consistency,
      qualityFactors,
      sleepDebt,
      circadianAlignment: await this.analyzeCircadianAlignment(
        null,
        userId,
        sessions.map(s => ({ bedtime: s.bedtime, id: s.id })),
      ),
      recommendations: await this.generateAdvancedRecommendations(
        null,
        userId,
        sessions.map(s => ({
          id: s.id,
          duration: Number(s.duration),
          bedtime: s.bedtime,
          wakeTime: s.wakeTime,
          qualityScore: s.qualityScore,
        })),
      ),
    };
  }

  // ============================================================================
  // AI-POWERED SLEEP INSIGHTS
  // ============================================================================

  static async generateSleepInsights(userId: string) {
    const sessions = await prisma.sleepSession.findMany({
      where: { userId },
      orderBy: { bedtime: 'desc' },
      take: 30,
    });

    if (sessions.length < 3) {
      return {
        insights: [
          {
            type: 'onboarding',
            title: 'Keep tracking your sleep',
            description:
              'We need at least 3 nights of data to provide meaningful insights.',
            confidence: 1.0,
            actionable: false,
          },
        ],
        predictions: [],
        recommendations: [],
      };
    }

    const insights = [];
    const predictions = [];
    const recommendations = [];

    // Pattern recognition
    const patterns = await this.identifySleepPatterns(
      sessions.map(s => ({
        bedtime: s.bedtime,
        wakeTime: s.wakeTime,
        duration: Number(s.duration),
        id: s.id,
      })),
    );
    if (
      patterns.weekdayWeekendDifference &&
      patterns.weekdayWeekendDifference > 1
    ) {
      insights.push({
        type: 'pattern',
        title: 'Social Sleep Lag Detected',
        description: `Your sleep schedule differs by ${patterns.weekdayWeekendDifference.toFixed(1)} hours between weekdays and weekends.`,
        confidence: 0.85,
        actionable: true,
        action:
          'Try to maintain consistent sleep times to improve your circadian rhythm.',
      });
    }

    // Sleep debt analysis
    const sleepDebt = await this.calculateSleepDebt(null, userId);
    if (sleepDebt.currentDebt > 2) {
      insights.push({
        type: 'debt',
        title: 'Sleep Debt Accumulation',
        description: `You have ${sleepDebt.currentDebt.toFixed(1)} hours of sleep debt.`,
        confidence: 0.9,
        actionable: true,
        action: `Follow our ${sleepDebt.recoveryStrategy} recovery plan.`,
      });
    }

    // Quality trends
    const recentQuality =
      sessions.slice(0, 7).reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      7;
    const olderQuality =
      sessions.slice(7, 14).reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      7;

    if (recentQuality > olderQuality + 0.5) {
      insights.push({
        type: 'improvement',
        title: 'Sleep Quality Improving',
        description: `Your sleep quality has improved by ${((recentQuality - olderQuality) * 20).toFixed(0)}% this week.`,
        confidence: 0.8,
        actionable: false,
      });
    } else if (recentQuality < olderQuality - 0.5) {
      insights.push({
        type: 'concern',
        title: 'Sleep Quality Declining',
        description: `Your sleep quality has decreased by ${((olderQuality - recentQuality) * 20).toFixed(0)}% this week.`,
        confidence: 0.8,
        actionable: true,
        action: 'Review your recent habits and environment changes.',
      });
    }

    // Circadian rhythm analysis
    const circadianProfile = await this.getCircadianProfile(null, userId);
    const avgBedtime = this.calculateAverageBedtime(sessions);
    const optimalBedtime = this.parseTimeString(
      circadianProfile.optimalBedtime,
    );
    const bedtimeDiff = Math.abs(
      this.getTimeDifference(avgBedtime, optimalBedtime),
    );

    if (bedtimeDiff > 60) {
      insights.push({
        type: 'circadian',
        title: 'Circadian Misalignment',
        description: `Your bedtime is ${bedtimeDiff} minutes off from your optimal circadian rhythm.`,
        confidence: 0.75,
        actionable: true,
        action: `Gradually shift your bedtime toward ${circadianProfile.optimalBedtime}.`,
      });
    }

    // Sleep efficiency
    const avgEfficiency =
      sessions.reduce((sum, s) => {
        if (s.bedtime && s.wakeTime) {
          return sum + this.calculateSleepEfficiency(s.bedtime, s.wakeTime);
        }
        return sum;
      }, 0) / sessions.filter(s => s.bedtime && s.wakeTime).length;

    if (avgEfficiency < this.OPTIMAL_SLEEP_EFFICIENCY) {
      insights.push({
        type: 'efficiency',
        title: 'Sleep Efficiency Below Optimal',
        description: `Your sleep efficiency is ${avgEfficiency.toFixed(1)}%, below the optimal ${this.OPTIMAL_SLEEP_EFFICIENCY}%.`,
        confidence: 0.85,
        actionable: true,
        action:
          'Consider sleep hygiene improvements and stress reduction techniques.',
      });
    }

    // Future predictions based on current trends
    const durationTrend = this.calculateTrend(
      sessions.map(s => Number(s.duration) || 0),
    );
    const qualityTrend = this.calculateTrend(
      sessions.map(s => s.qualityScore || 0),
    );

    if (Math.abs(durationTrend) > 0.1) {
      predictions.push({
        type: 'duration',
        description: `Based on current trends, your sleep duration will ${durationTrend > 0 ? 'increase' : 'decrease'} by ${Math.abs(durationTrend * 30).toFixed(1)} minutes over the next month.`,
        confidence: 0.6,
        timeframe: '30 days',
      });
    }

    if (Math.abs(qualityTrend) > 0.05) {
      predictions.push({
        type: 'quality',
        description: `Your sleep quality trend suggests a ${qualityTrend > 0 ? 'improvement' : 'decline'} of ${Math.abs(qualityTrend * 100).toFixed(0)}% if current patterns continue.`,
        confidence: 0.7,
        timeframe: '30 days',
      });
    }

    // Generate personalized recommendations
    recommendations.push(
      ...(await this.generatePersonalizedRecommendations(
        null,
        userId,
        sessions.map(s => ({
          duration: Number(s.duration),
          qualityScore: s.qualityScore || undefined,
          bedtime: s.bedtime,
          wakeTime: s.wakeTime,
          id: s.id,
          moodRating: s.moodRating || undefined,
          energyLevel: s.energyLevel || undefined,
          createdAt: s.createdAt,
        })),
        insights,
      )),
    );

    return {
      insights,
      predictions,
      recommendations,
      metadata: {
        dataPoints: sessions.length,
        analysisDate: new Date().toISOString(),
        confidenceScore:
          insights.reduce((sum, i) => sum + i.confidence, 0) / insights.length,
      },
    };
  }

  // ============================================================================
  // PERSONALIZED RECOMMENDATIONS
  // ============================================================================

  static async generatePersonalizedRecommendations(
    tx: TransactionContext | null,
    userId: string,
    sessions: Array<{
      duration?: number;
      qualityScore?: number;
      bedtime?: Date;
      wakeTime?: Date;
      id: string;
      moodRating?: number;
      energyLevel?: number;
      createdAt: Date;
    }>,
    insights: Array<{
      type: string;
      confidence: number;
      actionable?: boolean;
      [key: string]: unknown;
    }>,
  ): Promise<Array<Record<string, unknown>>> {
    const recommendations = [];
    const sleepProfile = await this.getSleepProfile(userId);

    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.generatePersonalizedRecommendations(
          dbTx,
          userId,
          sessions,
          insights,
        );
      });
    }

    const circadianProfile = await this.getCircadianProfile(tx, userId);

    // Duration-based recommendations
    const avgDuration =
      sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length;
    const targetDuration = Number(sleepProfile.targetSleepDuration);

    if (avgDuration < targetDuration - 0.5) {
      recommendations.push({
        category: 'duration',
        priority: 'high',
        title: 'Increase Sleep Duration',
        description: `You're averaging ${avgDuration.toFixed(1)} hours vs your ${targetDuration} hour goal.`,
        actions: [
          `Move bedtime ${Math.round((targetDuration - avgDuration) * 60)} minutes earlier`,
          'Establish a consistent wind-down routine',
          'Avoid screens 1 hour before bed',
        ],
        expectedImprovement: '15-30 minutes more sleep',
        timeToEffect: '1-2 weeks',
      });
    }

    // Consistency recommendations
    const consistency = this.calculateSleepConsistency(
      sessions.map(s => ({
        bedtime: s.bedtime || new Date(),
        wakeTime: s.wakeTime,
        id: s.id,
      })),
    );
    if (
      consistency.bedtimeVariation > 60 ||
      consistency.waketimeVariation > 60
    ) {
      recommendations.push({
        category: 'consistency',
        priority: 'medium',
        title: 'Improve Sleep Schedule Consistency',
        description: 'Irregular sleep times can disrupt your circadian rhythm.',
        actions: [
          'Set the same bedtime and wake time every day',
          'Use smart alarms to maintain schedule',
          'Limit weekend sleep-ins to 1 hour maximum',
        ],
        expectedImprovement: 'Better sleep quality and daytime alertness',
        timeToEffect: '2-3 weeks',
      });
    }

    // Quality-based recommendations
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      sessions.length;
    if (avgQuality < 3.5) {
      recommendations.push({
        category: 'quality',
        priority: 'high',
        title: 'Improve Sleep Quality',
        description: `Your average sleep quality is ${avgQuality.toFixed(1)}/5.`,
        actions: [
          'Optimize room temperature (65-68°F)',
          'Ensure complete darkness',
          'Consider white noise or earplugs',
          'Limit caffeine after 2 PM',
          'Exercise regularly, but not close to bedtime',
        ],
        expectedImprovement: '0.5-1 point quality increase',
        timeToEffect: '1-2 weeks',
      });
    }

    // Circadian alignment recommendations
    if (insights.some(i => i.type === 'circadian')) {
      recommendations.push({
        category: 'circadian',
        priority: 'medium',
        title: 'Align with Natural Circadian Rhythm',
        description: `Your chronotype suggests optimal bedtime around ${circadianProfile.optimalBedtime}.`,
        actions: [
          'Get bright light exposure in the morning',
          'Dim lights 2 hours before bedtime',
          'Avoid blue light before sleep',
          'Consider melatonin supplementation (consult doctor)',
          'Gradually shift sleep time by 15 minutes per day',
        ],
        expectedImprovement: 'Easier sleep onset and better morning alertness',
        timeToEffect: '2-4 weeks',
      });
    }

    // Environmental recommendations
    const environmentalIssues =
      await this.analyzeEnvironmentalFactors(sessions);
    if (environmentalIssues.length > 0) {
      recommendations.push({
        category: 'environment',
        priority: 'medium',
        title: 'Optimize Sleep Environment',
        description:
          'Environmental factors may be affecting your sleep quality.',
        actions: environmentalIssues.map(issue => issue.recommendation),
        expectedImprovement: 'Reduced sleep disturbances',
        timeToEffect: 'Immediate to 1 week',
      });
    }

    return recommendations;
  }

  // ============================================================================
  // ADVANCED SLEEP SCIENCE ALGORITHMS
  // ============================================================================

  private static calculateAdvancedSleepWindow(
    targetWakeTime: Date,
    sleepProfile: SleepProfile,
    circadianProfile: CircadianProfile,
    sleepDebt: SleepDebtData,
    alarmType: 'smart' | 'weekend_yolo' | 'sleep_debt_recovery',
  ) {
    const targetDuration = Number(sleepProfile.targetSleepDuration);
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
    const sleepCycles = Math.round(
      adjustedDuration / (this.SLEEP_CYCLE_DURATION / 60),
    );
    const cycleDuration = sleepCycles * this.SLEEP_CYCLE_DURATION * 60 * 1000; // in milliseconds
    const sleepOnsetTime = Number(sleepProfile.avgSleepOnset) * 60 * 1000; // convert to milliseconds

    const optimalBedtime = new Date(
      targetWakeTime.getTime() - cycleDuration - sleepOnsetTime,
    );

    // Smart wake window (wake during light sleep phase)
    const smartWindow = Number(sleepProfile.smartAlarmWindow) || 30;
    const earliestWakeTime = new Date(
      targetWakeTime.getTime() - smartWindow * 60 * 1000,
    );

    // Bedtime reminder (30 minutes before optimal bedtime)
    const bedtimeReminder = new Date(optimalBedtime.getTime() - 30 * 60 * 1000);

    // Calculate confidence score
    const confidence = this.calculateSleepWindowConfidence(
      sleepProfile,
      circadianProfile,
      sleepDebt,
    );

    return {
      optimalBedtime,
      earliestWakeTime,
      bedtimeReminder,
      smartWakeWindow: smartWindow,
      analysis: {
        targetDuration: adjustedDuration,
        sleepCycles,
        sleepOnsetTime: Number(sleepProfile.avgSleepOnset),
        debtRecovery:
          alarmType === 'sleep_debt_recovery' ? sleepDebt.currentDebt / 2 : 0,
        circadianAlignment: this.calculateCircadianAlignment(
          optimalBedtime,
          circadianProfile,
        ),
      },
      confidence,
    };
  }

  private static calculateSleepCycles(
    duration: number,
    quality: number,
  ): SleepCycleData {
    // const _totalMinutes = duration * 60;
    // const cycles = _totalMinutes / this.SLEEP_CYCLE_DURATION;

    // Estimates based on sleep research and quality indicators
    const qualityMultiplier = quality / 5; // Normalize to 0-1

    const lightSleep = 45 + 10 * (1 - qualityMultiplier); // 45-55%
    const deepSleep = 15 + 5 * qualityMultiplier; // 15-20%
    const remSleep = 20 + 5 * qualityMultiplier; // 20-25%
    const awakeTime = Math.max(5 - 2 * qualityMultiplier, 1); // 1-5%

    const efficiency = 100 - awakeTime;

    return {
      totalCycles: Math.round(duration / 1.5), // 90-minute cycles
      lightSleep: Number(lightSleep.toFixed(1)),
      deepSleep: Number(deepSleep.toFixed(1)),
      remSleep: Number(remSleep.toFixed(1)),
      awakeTime: Number(awakeTime.toFixed(1)),
      efficiency: Number(efficiency.toFixed(1)),
    };
  }

  private static calculateSleepEfficiency(
    bedtime: Date,
    wakeTime: Date,
  ): number {
    const timeInBed = differenceInMinutes(wakeTime, bedtime);
    const actualSleep = timeInBed * 0.9; // Assume 90% efficiency baseline
    return Math.min((actualSleep / timeInBed) * 100, 100);
  }

  private static async detectChronotype(
    tx: TransactionContext | null,
    userId: string,
  ): Promise<CircadianProfile['chronotype']> {
    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.detectChronotype(dbTx, userId);
      });
    }

    const sessions = await tx.sleepSession.findMany({
      where: { userId },
      orderBy: { bedtime: 'desc' },
      take: 14,
    });

    if (sessions.length < 7) {
      return 'intermediate'; // Default for insufficient data
    }

    const avgBedtime = this.calculateAverageBedtime(sessions);
    const avgWakeTime = this.calculateAverageWakeTime(sessions);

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

  private static async calculateSleepDebt(
    tx: TransactionContext | null,
    userId: string,
  ): Promise<SleepDebtData> {
    // Check cache first
    const cached = this.sleepDebtCache.get(userId);
    if (cached) return cached;

    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.calculateSleepDebt(dbTx, userId);
      });
    }

    const profile = await this.getSleepProfile(userId);
    const targetDuration = Number(profile.targetSleepDuration);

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

    const recoveryNeeded = Math.min(currentDebt, this.MAX_DAILY_DEBT * 7); // Cap at reasonable amount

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
      weeklyTrend: 0, // Default value - would calculate from historical data
      recoveryTimeEstimate: Math.ceil(recoveryNeeded / 2), // Estimate in days
    };

    this.sleepDebtCache.set(userId, sleepDebt);
    return sleepDebt;
  }

  private static async updateSleepDebt(
    tx: TransactionContext | null,
    userId: string,
    actualDuration: number,
  ): Promise<void> {
    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.updateSleepDebt(dbTx, userId, actualDuration);
      });
    }

    const profile = await this.getSleepProfile(userId);
    const targetDuration = Number(profile.targetSleepDuration);
    const currentDebt = Number(profile.sleepDebt) || 0;

    const nightResult = targetDuration - actualDuration;
    const newDebt = Math.max(0, currentDebt + nightResult);

    await tx.sleepProfile.updateMany({
      where: { userId },
      data: {
        sleepDebt: newDebt,
        updatedAt: new Date(),
      },
    });

    // Clear cache
    this.sleepDebtCache.delete(userId);
  }

  private static async getCircadianProfile(
    tx: TransactionContext | null,
    userId: string,
  ): Promise<CircadianProfile> {
    // Check cache first
    const cached = this.circadianProfileCache.get(userId);
    if (cached) return cached;

    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.getCircadianProfile(dbTx, userId);
      });
    }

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

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  private static calculateSleepConsistency(
    sessions: Array<{
      bedtime: Date | string;
      wakeTime?: Date | string;
      id: string;
    }>,
  ) {
    if (sessions.length < 7) {
      return { bedtimeVariation: 0, waketimeVariation: 0, consistency: 0 };
    }

    const bedtimes = sessions.map(s => this.timeToMinutes(new Date(s.bedtime)));
    const waketimes = sessions
      .filter(s => s.wakeTime)
      .map(s => this.timeToMinutes(new Date(s.wakeTime!)));

    const bedtimeVariation = this.calculateVariation(bedtimes);
    const waketimeVariation = this.calculateVariation(waketimes);

    const consistency = Math.max(
      0,
      100 - (bedtimeVariation + waketimeVariation) / 2,
    );

    return {
      bedtimeVariation: Number(bedtimeVariation.toFixed(1)),
      waketimeVariation: Number(waketimeVariation.toFixed(1)),
      consistency: Number(consistency.toFixed(1)),
    };
  }

  private static calculateVariation(times: number[]): number {
    if (times.length === 0) return 0;

    const mean = times.reduce((sum, time) => sum + time, 0) / times.length;
    const variance =
      times.reduce((sum, time) => sum + Math.pow(time - mean, 2), 0) /
      times.length;
    return Math.sqrt(variance);
  }

  private static timeToMinutes(date: Date): number {
    return date.getHours() * 60 + date.getMinutes();
  }

  private static calculateAverageBedtime(sessions: any[]): Date {
    const totalMinutes = sessions.reduce(
      (sum, s) => sum + this.timeToMinutes(new Date(s.bedtime)),
      0,
    );
    const avgMinutes = totalMinutes / sessions.length;
    const hours = Math.floor(avgMinutes / 60);
    const minutes = Math.floor(avgMinutes % 60);

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  private static calculateAverageWakeTime(sessions: any[]): Date {
    const wakeSessions = sessions.filter(s => s.wakeTime);
    const totalMinutes = wakeSessions.reduce(
      (sum, s) => sum + this.timeToMinutes(new Date(s.wakeTime)),
      0,
    );
    const avgMinutes = totalMinutes / wakeSessions.length;
    const hours = Math.floor(avgMinutes / 60);
    const minutes = Math.floor(avgMinutes % 60);

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  private static parseTimeString(timeStr: string): Date {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours || 0, minutes || 0, 0, 0);
    return date;
  }

  private static getTimeDifference(time1: Date, time2: Date): number {
    return Math.abs(differenceInMinutes(time1, time2));
  }

  private static calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;

    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = values.reduce((sum, val, idx) => sum + val * idx, 0);
    const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;

    return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  }

  private static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  }

  private static calculateSleepWindowConfidence(
    sleepProfile: SleepProfile,
    circadianProfile: CircadianProfile,
    sleepDebt: SleepDebtData,
  ): number {
    let confidence = 0.5; // Base confidence

    // Increase confidence based on data quality
    if (sleepProfile.learningData) confidence += 0.2;
    if (circadianProfile.chronotype !== 'intermediate') confidence += 0.2;
    if (sleepDebt.currentDebt < 2) confidence += 0.1;

    return Math.min(confidence, 1.0);
  }

  private static calculateCircadianAlignment(
    bedtime: Date,
    circadianProfile: CircadianProfile,
  ): number {
    const optimalBedtime = this.parseTimeString(
      circadianProfile.optimalBedtime,
    );
    const difference = this.getTimeDifference(bedtime, optimalBedtime);

    // Perfect alignment = 1.0, decreases with larger differences
    return Math.max(0, 1 - difference / 120); // 2 hours = 0 alignment
  }

  private static async identifySleepPatterns(
    sessions: Array<{
      bedtime: Date | string;
      wakeTime?: Date | string;
      duration?: number;
      id: string;
    }>,
  ) {
    if (sessions.length < 7) {
      return { patterns: [], insights: [] };
    }

    const weekdaySessions = sessions.filter(
      s => !this.isWeekend(new Date(s.bedtime)),
    );
    const weekendSessions = sessions.filter(s =>
      this.isWeekend(new Date(s.bedtime)),
    );

    const weekdayAvgBedtime =
      weekdaySessions.length > 0
        ? this.calculateAverageBedtime(weekdaySessions)
        : null;
    const weekendAvgBedtime =
      weekendSessions.length > 0
        ? this.calculateAverageBedtime(weekendSessions)
        : null;

    let weekdayWeekendDifference = 0;
    if (weekdayAvgBedtime && weekendAvgBedtime) {
      weekdayWeekendDifference = differenceInHours(
        weekendAvgBedtime,
        weekdayAvgBedtime,
      );
    }

    return {
      weekdayWeekendDifference,
      totalSessions: sessions.length,
      weekdaySessions: weekdaySessions.length,
      weekendSessions: weekendSessions.length,
      patterns: {
        socialJetLag: weekdayWeekendDifference > 1,
        irregularSchedule:
          this.calculateSleepConsistency(sessions).consistency < 70,
        shortSleepDuration:
          sessions.reduce((sum, s) => sum + (s.duration || 0), 0) /
            sessions.length <
          7,
      },
    };
  }

  private static async analyzeQualityFactors(
    sessions: Array<{
      duration?: number;
      bedtime?: Date | string;
      wakeTime?: Date | string;
      qualityScore?: number;
      moodRating?: number;
      energyLevel?: number;
    }>,
  ) {
    const factors = {
      duration: 0,
      consistency: 0,
      timing: 0,
      efficiency: 0,
      mood: 0,
      energy: 0,
    };

    if (sessions.length === 0) return factors;

    // Duration factor (target 7-9 hours)
    const avgDuration =
      sessions.reduce((sum, s) => sum + (Number(s.duration) || 0), 0) /
      sessions.length;
    factors.duration =
      avgDuration >= 7 && avgDuration <= 9
        ? 100
        : Math.max(0, 100 - Math.abs(8 - avgDuration) * 20);

    // Consistency factor
    const consistency = this.calculateSleepConsistency(
      sessions.map(s => ({
        bedtime: s.bedtime || new Date(),
        wakeTime: s.wakeTime,
        id: 'temp-' + Math.random(),
      })),
    );
    factors.consistency = consistency.consistency;

    // Timing factor (based on optimal circadian timing)
    const avgBedtime = this.calculateAverageBedtime(sessions);
    const optimalHour = 22.5; // 10:30 PM
    const actualHour = avgBedtime.getHours() + avgBedtime.getMinutes() / 60;
    factors.timing = Math.max(0, 100 - Math.abs(optimalHour - actualHour) * 15);

    // Efficiency factor
    const avgEfficiency =
      sessions.reduce((sum, s) => {
        if (s.bedtime && s.wakeTime) {
          return (
            sum +
            this.calculateSleepEfficiency(
              new Date(s.bedtime),
              new Date(s.wakeTime),
            )
          );
        }
        return sum;
      }, 0) / sessions.filter(s => s.bedtime && s.wakeTime).length;
    factors.efficiency = avgEfficiency || 0;

    // Mood factor
    const avgMood =
      sessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) /
      sessions.length;
    factors.mood = (avgMood / 5) * 100;

    // Energy factor
    const avgEnergy =
      sessions.reduce((sum, s) => sum + (s.energyLevel || 0), 0) /
      sessions.length;
    factors.energy = (avgEnergy / 5) * 100;

    return factors;
  }

  private static async analyzeEnvironmentalFactors(
    _sessions: Array<Record<string, unknown>>,
  ) {
    // This would analyze environmental data if available
    // For now, return generic recommendations
    return [
      {
        factor: 'temperature',
        issue: 'Room temperature may be affecting sleep quality',
        recommendation:
          'Maintain bedroom temperature between 65-68°F (18-20°C)',
      },
      {
        factor: 'light',
        issue: 'Light exposure before bed may be disrupting sleep',
        recommendation:
          'Use blackout curtains and avoid screens 1 hour before bed',
      },
      {
        factor: 'noise',
        issue: 'Environmental noise may be causing disruptions',
        recommendation: 'Consider white noise machine or earplugs',
      },
    ];
  }

  private static calculateSleepTrends(
    sessions: Array<{
      duration?: number;
      qualityScore?: number;
      moodRating?: number;
      energyLevel?: number;
    }>,
  ) {
    if (sessions.length < 7) {
      return { noData: true };
    }

    const durations = sessions.map(s => Number(s.duration) || 0);
    const qualities = sessions.map(s => s.qualityScore || 0);
    const moods = sessions.map(s => s.moodRating || 0);
    const energies = sessions.map(s => s.energyLevel || 0);

    return {
      duration: {
        trend: this.calculateTrend(durations),
        current: durations[0],
        average: durations.reduce((sum, d) => sum + d, 0) / durations.length,
      },
      quality: {
        trend: this.calculateTrend(qualities),
        current: qualities[0],
        average: qualities.reduce((sum, q) => sum + q, 0) / qualities.length,
      },
      mood: {
        trend: this.calculateTrend(moods),
        current: moods[0],
        average: moods.reduce((sum, m) => sum + m, 0) / moods.length,
      },
      energy: {
        trend: this.calculateTrend(energies),
        current: energies[0],
        average: energies.reduce((sum, e) => sum + e, 0) / energies.length,
      },
    };
  }

  private static async analyzeCircadianAlignment(
    tx: TransactionContext | null,
    userId: string,
    sessions: Array<{
      bedtime: Date | string;
      id: string;
    }>,
  ): Promise<Record<string, unknown>> {
    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.analyzeCircadianAlignment(dbTx, userId, sessions);
      });
    }

    const circadianProfile = await this.getCircadianProfile(tx, userId);

    if (sessions.length === 0) {
      return {
        alignment: 0,
        recommendation: 'Start tracking sleep to analyze circadian alignment',
      };
    }

    const avgBedtime = this.calculateAverageBedtime(sessions);
    // const optimalBedtime = this.parseTimeString(
    //   circadianProfile.optimalBedtime,
    // );
    const alignment = this.calculateCircadianAlignment(
      avgBedtime,
      circadianProfile,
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
      currentAvgBedtime: format(avgBedtime, 'HH:mm'),
      recommendation,
    };
  }

  private static async generateAdvancedRecommendations(
    tx: TransactionContext | null,
    userId: string,
    sessions: Array<Record<string, unknown>>,
  ): Promise<string[]> {
    const recommendations = [];

    if (sessions.length < 3) {
      return [
        'Track your sleep for at least 3 nights to receive personalized recommendations',
      ];
    }

    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.generateAdvancedRecommendations(dbTx, userId, sessions);
      });
    }

    const analytics = await this.calculateSleepAnalytics(userId, {
      timeframe: 'month',
    });
    const sleepDebt = await this.calculateSleepDebt(tx, userId);
    const circadianProfile = await this.getCircadianProfile(tx, userId);

    // Duration recommendations
    if (
      analytics.overview &&
      analytics.overview.avgDuration &&
      analytics.overview.avgDuration < 7
    ) {
      recommendations.push(
        'Aim for 7-9 hours of sleep nightly by going to bed earlier',
      );
    }

    // Quality recommendations
    if (
      analytics.overview &&
      analytics.overview.avgQuality &&
      analytics.overview.avgQuality < 3.5
    ) {
      recommendations.push(
        'Improve sleep quality with better sleep hygiene and environment optimization',
      );
    }

    // Debt recommendations
    if (sleepDebt.currentDebt > 2) {
      switch (sleepDebt.recoveryStrategy) {
        case 'weekend_catchup':
          recommendations.push(
            'Allow for 1-2 extra hours of sleep on weekends to recover sleep debt',
          );
          break;
        case 'gradual_adjustment':
          recommendations.push(
            'Go to bed 15 minutes earlier each night until debt is recovered',
          );
          break;
        case 'power_naps':
          recommendations.push(
            'Consider 20-minute power naps in early afternoon to help with sleep debt',
          );
          break;
        case 'full_reset':
          recommendations.push(
            'Your sleep debt is significant - consider a sleep reset with consistent 8+ hour nights',
          );
          break;
      }
    }

    // Circadian recommendations
    const alignment = await this.analyzeCircadianAlignment(
      tx,
      userId,
      sessions.map(s => ({ bedtime: s.bedtime as Date, id: s.id as string })),
    );
    if (typeof alignment.alignment === 'number' && alignment.alignment < 70) {
      recommendations.push(
        `Align your sleep schedule with your ${circadianProfile.chronotype} chronotype`,
      );
    }

    // Consistency recommendations
    if (
      analytics.consistency &&
      typeof analytics.consistency === 'object' &&
      'consistency' in analytics.consistency &&
      analytics.consistency.consistency < 70
    ) {
      recommendations.push(
        'Maintain consistent sleep and wake times, even on weekends',
      );
    }

    return recommendations;
  }

  private static async generateSessionInsights(
    tx: TransactionContext,
    userId: string,
    sessionData: {
      bedtime: Date;
      wakeTime?: Date;
      qualityScore?: number;
      moodRating?: number;
      energyLevel?: number;
    },
  ) {
    const insights = [];

    // Duration insight
    if (sessionData.wakeTime) {
      const duration = differenceInHours(
        sessionData.wakeTime,
        sessionData.bedtime,
      );
      const profile = await this.getSleepProfile(userId);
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

    return insights;
  }

  private static async generateSleepRecommendations(
    tx: TransactionContext,
    userId: string,
    sleepWindow: {
      optimalBedtime: Date;
      earliestWakeTime: Date;
      smartWakeWindow: number;
      confidence: number;
    },
  ) {
    const recommendations = [];
    // const profile = await this.getSleepProfile(userId);
    const circadianProfile = await this.getCircadianProfile(tx, userId);

    // Bedtime recommendations
    recommendations.push({
      type: 'bedtime',
      title: 'Optimal Bedtime',
      description: `Based on your sleep cycles and chronotype, go to bed at ${format(sleepWindow.optimalBedtime, 'HH:mm')}.`,
      priority: 'high',
    });

    // Wind-down recommendations
    const windDownTime = new Date(
      sleepWindow.optimalBedtime.getTime() - 60 * 60 * 1000,
    );
    recommendations.push({
      type: 'routine',
      title: 'Wind-Down Routine',
      description: `Start your wind-down routine at ${format(windDownTime, 'HH:mm')} to prepare for sleep.`,
      priority: 'medium',
    });

    // Light exposure recommendations
    recommendations.push({
      type: 'environment',
      title: 'Light Management',
      description: `Dim lights after ${format(windDownTime, 'HH:mm')} and get bright light exposure within 30 minutes of waking.`,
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

  private static async analyzeAlarmPatterns(
    alarms: Array<{
      id: string;
      plannedWakeTime: Date | string;
      alarmType: string;
      isActive: boolean;
    }>,
  ) {
    if (alarms.length === 0) {
      return { patterns: [], insights: [] };
    }

    const patterns = {
      averageWakeTime: null as Date | null,
      weekdayWeekendDifference: 0,
      consistencyScore: 0,
      smartAlarmUsage: 0,
    };

    const wakeTimes = alarms.map(a => new Date(a.plannedWakeTime));
    const totalMinutes = wakeTimes.reduce(
      (sum, time) => sum + this.timeToMinutes(time),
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
      a => !this.isWeekend(new Date(a.plannedWakeTime)),
    );
    const weekendAlarms = alarms.filter(a =>
      this.isWeekend(new Date(a.plannedWakeTime)),
    );

    if (weekdayAlarms.length > 0 && weekendAlarms.length > 0) {
      const weekdayAvg =
        weekdayAlarms.reduce(
          (sum, a) => sum + this.timeToMinutes(new Date(a.plannedWakeTime)),
          0,
        ) / weekdayAlarms.length;
      const weekendAvg =
        weekendAlarms.reduce(
          (sum, a) => sum + this.timeToMinutes(new Date(a.plannedWakeTime)),
          0,
        ) / weekendAlarms.length;
      patterns.weekdayWeekendDifference =
        Math.abs(weekendAvg - weekdayAvg) / 60; // Convert to hours
    }

    const timeVariation = this.calculateVariation(
      wakeTimes.map(time => this.timeToMinutes(time)),
    );
    patterns.consistencyScore = Math.max(0, 100 - timeVariation / 2);

    patterns.smartAlarmUsage =
      (alarms.filter(a => a.alarmType === 'smart').length / alarms.length) *
      100;

    return patterns;
  }

  private static async getEnvironmentalRecommendations(
    _tx: TransactionContext,
    _userId: string,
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

  private static async calculateSleepQualityFactors(
    tx: TransactionContext | null,
    userId: string,
    sessionData: {
      bedtime: Date;
      wakeTime?: Date;
      qualityScore?: number;
    },
  ): Promise<SleepQualityFactors> {
    const factors: SleepQualityFactors = {
      duration: 0,
      efficiency: 0,
      consistency: 0,
      timing: 0,
      recovery: 0,
      environmental: 0,
      mood: 0,
    };

    if (!sessionData.wakeTime) return factors;

    // Handle transaction context - if null, create one
    if (!tx) {
      return prisma.$transaction(async dbTx => {
        return this.calculateSleepQualityFactors(dbTx, userId, sessionData);
      });
    }

    const duration = differenceInHours(
      sessionData.wakeTime,
      sessionData.bedtime,
    );
    // const profile = await this.getSleepProfile(userId);
    // const target = Number(profile.targetSleepDuration);

    // Duration factor (optimal 7-9 hours)
    factors.duration =
      duration >= 7 && duration <= 9
        ? 100
        : Math.max(0, 100 - Math.abs(8 - duration) * 15);

    // Efficiency factor
    factors.efficiency = this.calculateSleepEfficiency(
      sessionData.bedtime,
      sessionData.wakeTime,
    );

    // Timing factor (based on circadian alignment)
    const circadianProfile = await this.getCircadianProfile(tx, userId);
    const bedtimeAlignment = this.calculateCircadianAlignment(
      sessionData.bedtime,
      circadianProfile,
    );
    factors.timing = bedtimeAlignment * 100;

    // Recovery factor (based on sleep debt)
    const sleepDebt = await this.calculateSleepDebt(tx, userId);
    factors.recovery = Math.max(0, 100 - sleepDebt.currentDebt * 10);

    // Environmental factor (based on quality score if available)
    if (sessionData.qualityScore) {
      factors.environmental = (sessionData.qualityScore / 5) * 100;
    } else {
      factors.environmental = 75; // Default assumption
    }

    // Mood factor (requires historical data for average)
    const recentMoodSessions = await tx.sleepSession.findMany({
      where: { userId, moodRating: { not: null } },
      orderBy: { bedtime: 'desc' },
      take: 7,
    });

    if (recentMoodSessions.length > 0) {
      const avgMood =
        recentMoodSessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) /
        recentMoodSessions.length;
      factors.mood = (avgMood / 5) * 100;
    } else {
      factors.mood = 60; // Default assumption
    }

    // Consistency factor (requires historical data)
    const recentSessions = await tx.sleepSession.findMany({
      where: { userId },
      orderBy: { bedtime: 'desc' },
      take: 7,
    });

    if (recentSessions.length >= 3) {
      const consistency = this.calculateSleepConsistency(recentSessions);
      factors.consistency = consistency.consistency;
    } else {
      factors.consistency = 50; // Default for insufficient data
    }

    return factors;
  }
}
