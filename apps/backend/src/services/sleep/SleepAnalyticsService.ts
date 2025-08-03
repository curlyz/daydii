/**
 * Sleep Analytics Service
 * Handles comprehensive sleep analytics, insights, and AI-powered recommendations
 */

import { subDays } from 'date-fns';
import { prisma } from '../../lib/prisma.js';
import type { SleepSession } from '@prisma/client';
import { BusinessLogicService } from '../BusinessLogic.service.js';
import { SleepProfileService } from './SleepProfileService.js';
import { CircadianService } from './CircadianService.js';
import { SleepSessionService } from './SleepSessionService.js';
import { SleepUtils } from './utils.js';
import type { TransactionContext } from '../../lib/prisma.js';
import type {
  AnalyticsOptions,
  SleepAnalytics,
  SleepTrends,
  SleepInsight,
  SleepPrediction,
  SleepRecommendation,
  SleepQualityFactors,
} from './types.js';

export class SleepAnalyticsService extends BusinessLogicService {
  // In-memory cache for performance
  private static readonly analyticsCache = new Map<
    string,
    {
      data: SleepAnalytics;
      timestamp: number;
    }
  >();

  /**
   * Calculate comprehensive sleep analytics
   */
  static async calculateSleepAnalytics(
    userId: string,
    options: AnalyticsOptions,
  ): Promise<SleepAnalytics> {
    const cacheKey = `${userId}-${options.timeframe}`;
    const cached = this.analyticsCache.get(cacheKey);
    if (cached && this.isCacheValid(cached.timestamp)) {
      return cached.data;
    }

    const days = this.getTimeframeDays(options.timeframe);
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
        overview: {
          totalSessions: 0,
          avgDuration: 0,
          avgQuality: 0,
          avgMood: 0,
          avgEnergy: 0,
          avgEfficiency: 0,
          sleepDebt: 0,
        },
        trends: {
          duration: { trend: 0, current: 0, average: 0 },
          quality: { trend: 0, current: 0, average: 0 },
          mood: { trend: 0, current: 0, average: 0 },
          energy: { trend: 0, current: 0, average: 0 },
        },
        consistency: {
          bedtimeVariation: 0,
          waketimeVariation: 0,
          consistency: 0,
        },
        qualityFactors: {
          duration: 0,
          efficiency: 0,
          consistency: 0,
          timing: 0,
          recovery: 0,
          environmental: 0,
          mood: 0,
        },
        sleepDebt: {
          currentDebt: 0,
          chronicDebt: 0,
          recoveryNeeded: 0,
          recoveryStrategy: 'gradual_adjustment' as const,
        },
        circadianAlignment: {
          alignment: 0,
          chronotype: 'intermediate' as const,
          optimalBedtime: '23:00',
          currentAvgBedtime: '23:00',
          recommendation: 'Start tracking your sleep to see analytics',
        },
        recommendations: ['Start tracking your sleep to see analytics'],
      };
    }

    return prisma.$transaction(async (tx: TransactionContext) => {
      // Calculate comprehensive metrics
      const analytics = await this.buildAnalytics(
        tx,
        userId,
        sessions,
        options.timeframe,
      );

      // Cache the results
      this.analyticsCache.set(cacheKey, {
        data: analytics,
        timestamp: Date.now(),
      });

      return analytics;
    });
  }

  /**
   * Generate AI-powered sleep insights
   */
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

    return prisma.$transaction(async (tx: TransactionContext) => {
      const insights: SleepInsight[] = [];
      const predictions: SleepPrediction[] = [];
      const recommendations: SleepRecommendation[] = [];

      // Pattern recognition
      const patterns =
        await SleepSessionService.identifySleepPatterns(sessions);
      if (patterns.weekdayWeekendDifference > 1) {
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
      const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);
      if (sleepDebt.currentDebt > 2) {
        insights.push({
          type: 'debt',
          title: 'Sleep Debt Accumulation',
          description: `You have ${sleepDebt.currentDebt.toFixed(1)} hours of sleep debt.`,
          confidence: 0.9,
          actionable: true,
          action: `Follow our ${sleepDebt.recoveryStrategy.replace('_', ' ')} recovery plan.`,
        });
      }

      // Quality trends
      const recentQuality =
        sessions
          .slice(0, 7)
          .reduce(
            (sum: number, s: SleepSession) => sum + (s.qualityScore || 0),
            0,
          ) / 7;
      const olderQuality =
        sessions
          .slice(7, 14)
          .reduce(
            (sum: number, s: SleepSession) => sum + (s.qualityScore || 0),
            0,
          ) / 7;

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
      const circadianProfile = await CircadianService.getCircadianProfile(
        tx,
        userId,
      );
      const avgBedtime = SleepUtils.calculateAverageBedtime(sessions);
      const optimalBedtime = SleepUtils.parseTimeString(
        circadianProfile.optimalBedtime,
      );
      const bedtimeDiff = SleepUtils.getTimeDifference(
        avgBedtime,
        optimalBedtime,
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
      const avgEfficiency = this.calculateAverageEfficiency(sessions);
      if (avgEfficiency < 85) {
        insights.push({
          type: 'efficiency',
          title: 'Sleep Efficiency Below Optimal',
          description: `Your sleep efficiency is ${avgEfficiency.toFixed(1)}%, below the optimal 85%.`,
          confidence: 0.85,
          actionable: true,
          action:
            'Consider sleep hygiene improvements and stress reduction techniques.',
        });
      }

      // Future predictions based on current trends
      const durationTrend = SleepUtils.calculateTrend(
        sessions.map((s: SleepSession) => Number(s.duration) || 0),
      );
      const qualityTrend = SleepUtils.calculateTrend(
        sessions.map((s: SleepSession) => Number(s.qualityScore) || 0),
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
          tx,
          userId,
          sessions,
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
            insights.reduce((sum, i) => sum + i.confidence, 0) /
            insights.length,
        },
      };
    });
  }

  /**
   * Build comprehensive analytics object
   */
  private static async buildAnalytics(
    tx: TransactionContext,
    userId: string,
    sessions: any[],
    _timeframe: string,
  ): Promise<SleepAnalytics> {
    const totalSessions = sessions.length;
    const avgDuration =
      sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / totalSessions;
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      totalSessions;
    const avgMood =
      sessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) / totalSessions;
    const avgEnergy =
      sessions.reduce((sum, s) => sum + (s.energyLevel || 0), 0) /
      totalSessions;

    // Sleep debt analysis
    const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);

    // Consistency analysis
    const consistency = SleepUtils.calculateSleepConsistency(sessions);

    // Quality factors
    const qualityFactors = await this.analyzeQualityFactors(sessions);

    // Sleep efficiency
    const avgEfficiency = this.calculateAverageEfficiency(sessions);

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
      trends: this.calculateSleepTrends(sessions),
      consistency,
      qualityFactors,
      sleepDebt,
      circadianAlignment: await CircadianService.analyzeCircadianAlignment(
        tx,
        userId,
        sessions,
      ),
      recommendations: await this.generateAdvancedRecommendations(
        tx,
        userId,
        sessions,
      ),
    };
  }

  /**
   * Generate personalized recommendations
   */
  private static async generatePersonalizedRecommendations(
    tx: TransactionContext,
    userId: string,
    sessions: any[],
    insights: SleepInsight[],
  ): Promise<SleepRecommendation[]> {
    const recommendations: SleepRecommendation[] = [];
    const sleepProfile = await SleepProfileService.getSleepProfile(userId);
    const circadianProfile = await CircadianService.getCircadianProfile(
      tx,
      userId,
    );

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
    const consistency = SleepUtils.calculateSleepConsistency(sessions);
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

  /**
   * Calculate sleep trends
   */
  private static calculateSleepTrends(sessions: any[]): SleepTrends {
    if (sessions.length < 7) {
      return {
        duration: { trend: 0, current: 0, average: 0 },
        quality: { trend: 0, current: 0, average: 0 },
        mood: { trend: 0, current: 0, average: 0 },
        energy: { trend: 0, current: 0, average: 0 },
      };
    }

    const durations = sessions.map(s => s.duration || 0);
    const qualities = sessions.map(s => s.qualityScore || 0);
    const moods = sessions.map(s => s.moodRating || 0);
    const energies = sessions.map(s => s.energyLevel || 0);

    return {
      duration: {
        trend: SleepUtils.calculateTrend(durations),
        current: durations[0],
        average: durations.reduce((sum, d) => sum + d, 0) / durations.length,
      },
      quality: {
        trend: SleepUtils.calculateTrend(qualities),
        current: qualities[0],
        average: qualities.reduce((sum, q) => sum + q, 0) / qualities.length,
      },
      mood: {
        trend: SleepUtils.calculateTrend(moods),
        current: moods[0],
        average: moods.reduce((sum, m) => sum + m, 0) / moods.length,
      },
      energy: {
        trend: SleepUtils.calculateTrend(energies),
        current: energies[0],
        average: energies.reduce((sum, e) => sum + e, 0) / energies.length,
      },
    };
  }

  /**
   * Analyze quality factors across sessions
   */
  private static async analyzeQualityFactors(
    sessions: any[],
  ): Promise<SleepQualityFactors> {
    const factors: SleepQualityFactors = {
      duration: 0,
      consistency: 0,
      timing: 0,
      efficiency: 0,
      recovery: 0,
      mood: 0,
      environmental: 0,
    };

    if (sessions.length === 0) return factors;

    // Duration factor (target 7-9 hours)
    const avgDuration =
      sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length;
    factors.duration =
      avgDuration >= 7 && avgDuration <= 9
        ? 100
        : Math.max(0, 100 - Math.abs(8 - avgDuration) * 20);

    // Consistency factor
    const consistency = SleepUtils.calculateSleepConsistency(sessions);
    factors.consistency = consistency.consistency;

    // Timing factor (based on optimal circadian timing)
    const avgBedtime = SleepUtils.calculateAverageBedtime(sessions);
    const optimalHour = 22.5; // 10:30 PM
    const actualHour = avgBedtime.getHours() + avgBedtime.getMinutes() / 60;
    factors.timing = Math.max(0, 100 - Math.abs(optimalHour - actualHour) * 15);

    // Efficiency factor
    factors.efficiency = this.calculateAverageEfficiency(sessions);

    // Mood factor
    const avgMood =
      sessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) /
      sessions.length;
    factors.mood = (avgMood / 5) * 100;

    // Environmental factor
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      sessions.length;
    factors.environmental = (avgQuality / 5) * 100;

    return factors;
  }

  /**
   * Calculate average sleep efficiency
   */
  private static calculateAverageEfficiency(sessions: any[]): number {
    const validSessions = sessions.filter(s => s.bedtime && s.wakeTime);
    if (validSessions.length === 0) return 0;

    return (
      validSessions.reduce((sum, s) => {
        return sum + SleepUtils.calculateSleepEfficiency(s.bedtime, s.wakeTime);
      }, 0) / validSessions.length
    );
  }

  /**
   * Analyze environmental factors
   */
  private static async analyzeEnvironmentalFactors(_sessions: any[]) {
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

  /**
   * Generate advanced recommendations
   */
  private static async generateAdvancedRecommendations(
    tx: TransactionContext,
    userId: string,
    sessions: any[],
  ): Promise<string[]> {
    const recommendations: string[] = [];

    if (sessions.length < 3) {
      return [
        'Track your sleep for at least 3 nights to receive personalized recommendations',
      ];
    }

    const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);
    const circadianProfile = await CircadianService.getCircadianProfile(
      tx,
      userId,
    );
    const avgDuration =
      sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length;
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      sessions.length;

    // Duration recommendations
    if (avgDuration < 7) {
      recommendations.push(
        'Aim for 7-9 hours of sleep nightly by going to bed earlier',
      );
    }

    // Quality recommendations
    if (avgQuality < 3.5) {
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
    const alignment = await CircadianService.analyzeCircadianAlignment(
      tx,
      userId,
      sessions,
    );
    if (alignment.alignment < 70) {
      recommendations.push(
        `Align your sleep schedule with your ${circadianProfile.chronotype} chronotype`,
      );
    }

    // Consistency recommendations
    const consistency = SleepUtils.calculateSleepConsistency(sessions);
    if (consistency.consistency < 70) {
      recommendations.push(
        'Maintain consistent sleep and wake times, even on weekends',
      );
    }

    return recommendations;
  }

  /**
   * Helper methods
   */
  private static getTimeframeDays(timeframe: string): number {
    switch (timeframe) {
      case 'week':
        return 7;
      case 'month':
        return 30;
      case 'quarter':
        return 90;
      case 'year':
        return 365;
      default:
        return 30;
    }
  }

  private static isCacheValid(timestamp: number): boolean {
    const cacheAge = Date.now() - timestamp;
    const maxAge = 5 * 60 * 1000; // 5 minutes
    return cacheAge < maxAge;
  }

  /**
   * Clear analytics cache
   */
  static clearCache(userId?: string) {
    if (userId) {
      // Clear user-specific cache entries
      for (const key of this.analyticsCache.keys()) {
        if (key.startsWith(userId)) {
          this.analyticsCache.delete(key);
        }
      }
    } else {
      this.analyticsCache.clear();
    }
  }
}
