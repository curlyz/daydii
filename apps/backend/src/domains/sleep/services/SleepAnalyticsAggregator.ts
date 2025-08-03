/**
 * Sleep Analytics Aggregator Service
 * Focused service for aggregating and analyzing sleep data trends
 */

import { SleepCycle } from '../value-objects/SleepCycle.js';
import { SleepDebt } from '../value-objects/SleepDebt.js';

export interface SleepTrend {
  trend: number; // -1 to 1, negative = declining, positive = improving
  current: number;
  average: number;
  direction: 'improving' | 'declining' | 'stable';
  significance: 'none' | 'slight' | 'moderate' | 'significant';
}

export interface SleepConsistency {
  bedtimeVariation: number; // minutes
  waketimeVariation: number; // minutes
  consistency: number; // 0-100 score
  socialJetLag: number; // hours difference weekday vs weekend
}

export interface SleepOverview {
  totalSessions: number;
  avgDuration: number;
  avgQuality: number;
  avgMood: number;
  avgEnergy: number;
  avgEfficiency: number;
  sleepDebt: number;
}

export interface SleepAnalytics {
  overview: SleepOverview;
  trends: {
    duration: SleepTrend;
    quality: SleepTrend;
    mood: SleepTrend;
    energy: SleepTrend;
    efficiency: SleepTrend;
  };
  consistency: SleepConsistency;
  qualityFactors: {
    duration: number;
    consistency: number;
    timing: number;
    efficiency: number;
    recovery: number;
    environmental: number;
    mood: number;
  };
}

export interface SleepSessionSummary {
  bedtime: Date;
  wakeTime: Date;
  duration: number;
  qualityScore?: number;
  moodRating?: number;
  energyLevel?: number;
  efficiency?: number;
}

export class SleepAnalyticsAggregator {
  /**
   * Generate comprehensive sleep analytics from session data
   */
  static generateAnalytics(
    sessions: SleepSessionSummary[],
    targetSleepDuration: number = 8,
  ): SleepAnalytics {
    if (sessions.length === 0) {
      return this.getEmptyAnalytics();
    }

    const overview = this.calculateOverview(sessions, targetSleepDuration);
    const trends = this.calculateTrends(sessions);
    const consistency = this.calculateConsistency(sessions);
    const qualityFactors = this.calculateQualityFactors(
      sessions,
      targetSleepDuration,
    );

    return {
      overview,
      trends,
      consistency,
      qualityFactors,
    };
  }

  /**
   * Calculate sleep efficiency trends over time
   */
  static calculateEfficiencyTrends(sessions: SleepSessionSummary[]): {
    current: number;
    trend: number;
    weeklyAverages: number[];
  } {
    if (sessions.length === 0) {
      return { current: 0, trend: 0, weeklyAverages: [] };
    }

    // Calculate weekly averages
    const weeklyAverages: number[] = [];
    const weeksToAnalyze = Math.min(8, Math.floor(sessions.length / 7));

    for (let week = 0; week < weeksToAnalyze; week++) {
      const weekStart = week * 7;
      const weekEnd = Math.min(weekStart + 7, sessions.length);
      const weekSessions = sessions.slice(weekStart, weekEnd);

      const weekAvg =
        weekSessions.reduce((sum, s) => sum + (s.efficiency || 85), 0) /
        weekSessions.length;
      weeklyAverages.push(weekAvg);
    }

    const current = weeklyAverages[0] ?? 85;
    const trend =
      weeklyAverages.length >= 2
        ? this.calculateLinearTrend(weeklyAverages.reverse())
        : 0;

    return { current, trend, weeklyAverages: weeklyAverages.reverse() };
  }

  /**
   * Analyze sleep debt patterns and recovery effectiveness
   */
  static analyzeDebtPatterns(
    sessions: SleepSessionSummary[],
    targetDuration: number,
  ): {
    currentDebt: SleepDebt;
    debtHistory: number[];
    recoveryEvents: Array<{ date: Date; debtReduced: number; method: string }>;
    chronicDebtRisk: number; // 0-100
  } {
    const debtHistory: number[] = [];
    const recoveryEvents: Array<{
      date: Date;
      debtReduced: number;
      method: string;
    }> = [];
    let cumulativeDebt = 0;

    // Calculate debt progression
    for (let i = sessions.length - 1; i >= 0; i--) {
      const session = sessions[i];
      if (!session) continue;

      const dailyDeficit = Math.max(0, targetDuration - session.duration);
      cumulativeDebt += dailyDeficit;

      // Check for recovery (longer sleep that reduces debt)
      if (session.duration > targetDuration && cumulativeDebt > 0) {
        const recovery = Math.min(
          cumulativeDebt,
          session.duration - targetDuration,
        );
        if (recovery > 0.5) {
          // Significant recovery
          recoveryEvents.push({
            date: session.wakeTime,
            debtReduced: recovery,
            method: this.identifyRecoveryMethod(session, sessions[i + 1]),
          });
        }
        cumulativeDebt = Math.max(0, cumulativeDebt - recovery);
      }

      debtHistory.unshift(cumulativeDebt);
    }

    // Calculate chronic debt risk
    const chronicDebtRisk = this.calculateChronicDebtRisk(debtHistory);

    // Create current debt object
    const weeklyTrend = this.calculateWeeklyDebtTrend(debtHistory);
    const currentDebt = SleepDebt.create(
      cumulativeDebt,
      debtHistory.slice(-14), // Last 2 weeks
      weeklyTrend,
    );

    return {
      currentDebt,
      debtHistory,
      recoveryEvents,
      chronicDebtRisk,
    };
  }

  /**
   * Calculate sleep phase distribution trends
   */
  static analyzePhaseDistribution(sessions: SleepSessionSummary[]): {
    avgPhases: { light: number; deep: number; rem: number; awake: number };
    phasesTrend: { light: number; deep: number; rem: number };
    optimalDistribution: boolean;
  } {
    if (sessions.length === 0) {
      return {
        avgPhases: { light: 50, deep: 20, rem: 20, awake: 10 },
        phasesTrend: { light: 0, deep: 0, rem: 0 },
        optimalDistribution: false,
      };
    }

    // Calculate average phases from sleep cycles
    const cycles = sessions.map(s =>
      SleepCycle.fromDurationAndQuality(s.duration, s.qualityScore || 3),
    );

    const avgPhases = {
      light: cycles.reduce((sum, c) => sum + c.lightSleep, 0) / cycles.length,
      deep: cycles.reduce((sum, c) => sum + c.deepSleep, 0) / cycles.length,
      rem: cycles.reduce((sum, c) => sum + c.remSleep, 0) / cycles.length,
      awake: cycles.reduce((sum, c) => sum + c.awakeTime, 0) / cycles.length,
    };

    // Calculate trends for each phase
    const recentCycles = cycles.slice(0, 7);
    const olderCycles = cycles.slice(7, 14);

    let phasesTrend = { light: 0, deep: 0, rem: 0 };

    if (recentCycles.length >= 3 && olderCycles.length >= 3) {
      const recentAvg = {
        light:
          recentCycles.reduce((sum, c) => sum + c.lightSleep, 0) /
          recentCycles.length,
        deep:
          recentCycles.reduce((sum, c) => sum + c.deepSleep, 0) /
          recentCycles.length,
        rem:
          recentCycles.reduce((sum, c) => sum + c.remSleep, 0) /
          recentCycles.length,
      };

      const olderAvg = {
        light:
          olderCycles.reduce((sum, c) => sum + c.lightSleep, 0) /
          olderCycles.length,
        deep:
          olderCycles.reduce((sum, c) => sum + c.deepSleep, 0) /
          olderCycles.length,
        rem:
          olderCycles.reduce((sum, c) => sum + c.remSleep, 0) /
          olderCycles.length,
      };

      phasesTrend = {
        light: recentAvg.light - olderAvg.light,
        deep: recentAvg.deep - olderAvg.deep,
        rem: recentAvg.rem - olderAvg.rem,
      };
    }

    // Check if distribution is optimal
    const optimalDistribution =
      avgPhases.deep >= 13 && avgPhases.rem >= 15 && avgPhases.awake <= 10;

    return { avgPhases, phasesTrend, optimalDistribution };
  }

  /**
   * Generate sleep insights based on pattern analysis
   */
  static generateInsights(
    analytics: SleepAnalytics,
    _sessions: SleepSessionSummary[],
  ): Array<{
    type: 'positive' | 'concern' | 'neutral';
    title: string;
    description: string;
    confidence: number;
  }> {
    const insights: Array<{
      type: 'positive' | 'concern' | 'neutral';
      title: string;
      description: string;
      confidence: number;
    }> = [];

    // Duration trend insights
    if (analytics.trends.duration.significance !== 'none') {
      const isImproving = analytics.trends.duration.direction === 'improving';
      insights.push({
        type: isImproving ? 'positive' : 'concern',
        title: `Sleep Duration ${isImproving ? 'Improving' : 'Declining'}`,
        description: `Your sleep duration has been ${analytics.trends.duration.direction} by ${Math.abs(analytics.trends.duration.trend * 60).toFixed(0)} minutes over recent weeks`,
        confidence: this.getConfidenceFromSignificance(
          analytics.trends.duration.significance,
        ),
      });
    }

    // Quality trend insights
    if (analytics.trends.quality.significance !== 'none') {
      const isImproving = analytics.trends.quality.direction === 'improving';
      insights.push({
        type: isImproving ? 'positive' : 'concern',
        title: `Sleep Quality ${isImproving ? 'Improving' : 'Declining'}`,
        description: `Your reported sleep quality has ${analytics.trends.quality.direction} by ${Math.abs(analytics.trends.quality.trend * 20).toFixed(0)}% recently`,
        confidence: this.getConfidenceFromSignificance(
          analytics.trends.quality.significance,
        ),
      });
    }

    // Consistency insights
    if (analytics.consistency.consistency < 70) {
      insights.push({
        type: 'concern',
        title: 'Inconsistent Sleep Schedule',
        description: `Your bedtime varies by ${Math.round(analytics.consistency.bedtimeVariation)} minutes. Consistency improves sleep quality.`,
        confidence: 0.85,
      });
    }

    // Social jet lag insights
    if (analytics.consistency.socialJetLag > 1) {
      insights.push({
        type: 'concern',
        title: 'Social Jet Lag Detected',
        description: `${analytics.consistency.socialJetLag.toFixed(1)} hour difference between weekday and weekend sleep schedules affects circadian rhythm`,
        confidence: 0.9,
      });
    }

    // Sleep debt insights
    if (analytics.overview.sleepDebt > 2) {
      insights.push({
        type: 'concern',
        title: 'Significant Sleep Debt',
        description: `${analytics.overview.sleepDebt.toFixed(1)} hours of sleep debt may be affecting cognitive performance and mood`,
        confidence: 0.95,
      });
    }

    return insights.slice(0, 5); // Return top 5 insights
  }

  private static calculateOverview(
    sessions: SleepSessionSummary[],
    targetDuration: number,
  ): SleepOverview {
    const totalSessions = sessions.length;
    const avgDuration =
      sessions.reduce((sum, s) => sum + s.duration, 0) / totalSessions;
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      totalSessions;
    const avgMood =
      sessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) / totalSessions;
    const avgEnergy =
      sessions.reduce((sum, s) => sum + (s.energyLevel || 0), 0) /
      totalSessions;
    const avgEfficiency =
      sessions.reduce((sum, s) => sum + (s.efficiency || 85), 0) /
      totalSessions;

    // Calculate current sleep debt
    let sleepDebt = 0;
    for (const session of sessions.slice(0, 7)) {
      // Last week
      sleepDebt += Math.max(0, targetDuration - session.duration);
    }

    return {
      totalSessions,
      avgDuration: Number(avgDuration.toFixed(1)),
      avgQuality: Number(avgQuality.toFixed(1)),
      avgMood: Number(avgMood.toFixed(1)),
      avgEnergy: Number(avgEnergy.toFixed(1)),
      avgEfficiency: Number(avgEfficiency.toFixed(1)),
      sleepDebt: Number(sleepDebt.toFixed(1)),
    };
  }

  private static calculateTrends(
    sessions: SleepSessionSummary[],
  ): SleepAnalytics['trends'] {
    const trends = {
      duration: this.calculateTrendForMetric(sessions, 'duration'),
      quality: this.calculateTrendForMetric(sessions, 'qualityScore'),
      mood: this.calculateTrendForMetric(sessions, 'moodRating'),
      energy: this.calculateTrendForMetric(sessions, 'energyLevel'),
      efficiency: this.calculateTrendForMetric(sessions, 'efficiency'),
    };

    return trends;
  }

  private static calculateTrendForMetric(
    sessions: SleepSessionSummary[],
    metric: keyof SleepSessionSummary,
  ): SleepTrend {
    if (sessions.length < 7) {
      return {
        trend: 0,
        current: 0,
        average: 0,
        direction: 'stable',
        significance: 'none',
      };
    }

    const values = sessions.map(s => Number(s[metric]) || 0);
    const current = values[0] ?? 0;
    const average = values.reduce((sum, v) => sum + v, 0) / values.length;
    const trend = this.calculateLinearTrend(values.reverse()); // Reverse for chronological order

    const direction =
      trend > 0.05 ? 'improving' : trend < -0.05 ? 'declining' : 'stable';
    const significance = this.assessTrendSignificance(
      Math.abs(trend),
      values.length,
    );

    return {
      trend: Number(trend.toFixed(3)),
      current,
      average: Number(average.toFixed(1)),
      direction,
      significance,
    };
  }

  private static calculateConsistency(
    sessions: SleepSessionSummary[],
  ): SleepConsistency {
    if (sessions.length < 3) {
      return {
        bedtimeVariation: 0,
        waketimeVariation: 0,
        consistency: 50,
        socialJetLag: 0,
      };
    }

    // Calculate bedtime variation
    const bedtimeMinutes = sessions.map(
      s => s.bedtime.getHours() * 60 + s.bedtime.getMinutes(),
    );
    const bedtimeVariation = this.calculateVariation(bedtimeMinutes);

    // Calculate wake time variation
    const waketimeMinutes = sessions.map(
      s => s.wakeTime.getHours() * 60 + s.wakeTime.getMinutes(),
    );
    const waketimeVariation = this.calculateVariation(waketimeMinutes);

    // Calculate consistency score
    const consistency = Math.max(
      0,
      100 - (bedtimeVariation + waketimeVariation) / 2,
    );

    // Calculate social jet lag
    const weekdaySessions = sessions.filter(s => !this.isWeekend(s.bedtime));
    const weekendSessions = sessions.filter(s => this.isWeekend(s.bedtime));

    let socialJetLag = 0;
    if (weekdaySessions.length >= 2 && weekendSessions.length >= 2) {
      const weekdayAvg =
        weekdaySessions.reduce(
          (sum, s) => sum + s.bedtime.getHours() + s.bedtime.getMinutes() / 60,
          0,
        ) / weekdaySessions.length;
      const weekendAvg =
        weekendSessions.reduce(
          (sum, s) => sum + s.bedtime.getHours() + s.bedtime.getMinutes() / 60,
          0,
        ) / weekendSessions.length;
      socialJetLag = Math.abs(weekendAvg - weekdayAvg);
    }

    return {
      bedtimeVariation: Number(bedtimeVariation.toFixed(1)),
      waketimeVariation: Number(waketimeVariation.toFixed(1)),
      consistency: Number(consistency.toFixed(1)),
      socialJetLag: Number(socialJetLag.toFixed(1)),
    };
  }

  private static calculateQualityFactors(
    sessions: SleepSessionSummary[],
    targetDuration: number,
  ): SleepAnalytics['qualityFactors'] {
    if (sessions.length === 0) {
      return {
        duration: 0,
        consistency: 0,
        timing: 0,
        efficiency: 0,
        recovery: 0,
        environmental: 0,
        mood: 0,
      };
    }

    const avgDuration =
      sessions.reduce((sum, s) => sum + s.duration, 0) / sessions.length;
    const avgEfficiency =
      sessions.reduce((sum, s) => sum + (s.efficiency || 85), 0) /
      sessions.length;
    const avgMood =
      sessions.reduce((sum, s) => sum + (s.moodRating || 0), 0) /
      sessions.length;
    const avgQuality =
      sessions.reduce((sum, s) => sum + (s.qualityScore || 0), 0) /
      sessions.length;

    // Duration factor
    const duration =
      avgDuration >= 7 && avgDuration <= 9
        ? 100
        : Math.max(0, 100 - Math.abs(targetDuration - avgDuration) * 20);

    // Consistency factor
    const consistency = this.calculateConsistency(sessions).consistency;

    // Timing factor (simplified - would need circadian profile for full accuracy)
    const avgBedtimeHour =
      sessions.reduce(
        (sum, s) => sum + s.bedtime.getHours() + s.bedtime.getMinutes() / 60,
        0,
      ) / sessions.length;
    const timing = Math.max(0, 100 - Math.abs(22.5 - avgBedtimeHour) * 15);

    // Other factors
    const efficiency = avgEfficiency;
    const recovery = Math.max(
      0,
      100 - this.calculateOverview(sessions, targetDuration).sleepDebt * 10,
    );
    const environmental = (avgQuality / 5) * 100;
    const mood = (avgMood / 5) * 100;

    return {
      duration: Number(duration.toFixed(1)),
      consistency: Number(consistency.toFixed(1)),
      timing: Number(timing.toFixed(1)),
      efficiency: Number(efficiency.toFixed(1)),
      recovery: Number(recovery.toFixed(1)),
      environmental: Number(environmental.toFixed(1)),
      mood: Number(mood.toFixed(1)),
    };
  }

  private static calculateLinearTrend(values: number[]): number {
    if (values.length < 2) return 0;

    const n = values.length;
    const sumX = (n * (n - 1)) / 2; // Sum of indices 0, 1, 2, ...
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = values.reduce((sum, val, index) => sum + val * index, 0);
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6; // Sum of squares of indices

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    return slope;
  }

  private static calculateVariation(values: number[]): number {
    if (values.length < 2) return 0;

    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance =
      values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) /
      values.length;
    return Math.sqrt(variance);
  }

  private static assessTrendSignificance(
    trendMagnitude: number,
    sampleSize: number,
  ): 'none' | 'slight' | 'moderate' | 'significant' {
    const confidenceFactor = Math.min(1, sampleSize / 14); // More confidence with more data
    const adjustedMagnitude = trendMagnitude * confidenceFactor;

    if (adjustedMagnitude < 0.1) return 'none';
    if (adjustedMagnitude < 0.2) return 'slight';
    if (adjustedMagnitude < 0.4) return 'moderate';
    return 'significant';
  }

  private static getConfidenceFromSignificance(significance: string): number {
    switch (significance) {
      case 'significant':
        return 0.9;
      case 'moderate':
        return 0.75;
      case 'slight':
        return 0.6;
      default:
        return 0.5;
    }
  }

  private static calculateChronicDebtRisk(debtHistory: number[]): number {
    if (debtHistory.length < 14) return 0;

    // Look at last 2 weeks
    const recentDebt = debtHistory.slice(-14);
    const avgDebt = recentDebt.reduce((sum, debt) => sum + debt, 0) / 14;
    const maxDebt = Math.max(...recentDebt);
    const daysWithDebt = recentDebt.filter(debt => debt > 1).length;

    // Risk factors
    const avgDebtRisk = Math.min(100, avgDebt * 10);
    const maxDebtRisk = Math.min(100, maxDebt * 5);
    const frequencyRisk = (daysWithDebt / 14) * 100;

    return Math.round((avgDebtRisk + maxDebtRisk + frequencyRisk) / 3);
  }

  private static calculateWeeklyDebtTrend(debtHistory: number[]): number {
    if (debtHistory.length < 14) return 0;

    const thisWeek = debtHistory.slice(-7);
    const lastWeek = debtHistory.slice(-14, -7);

    const thisWeekAvg = thisWeek.reduce((sum, debt) => sum + debt, 0) / 7;
    const lastWeekAvg = lastWeek.reduce((sum, debt) => sum + debt, 0) / 7;

    return thisWeekAvg - lastWeekAvg; // Positive = debt increasing, negative = debt decreasing
  }

  private static identifyRecoveryMethod(
    currentSession: SleepSessionSummary,
    _previousSession?: SleepSessionSummary,
  ): string {
    const isWeekend = this.isWeekend(currentSession.wakeTime);
    const extraSleep = currentSession.duration - 8; // Assuming 8h baseline

    if (isWeekend && extraSleep > 1) {
      return 'weekend_catchup';
    } else if (extraSleep > 0.5 && extraSleep < 1.5) {
      return 'gradual_adjustment';
    } else if (extraSleep > 2) {
      return 'extended_sleep';
    }

    return 'natural_recovery';
  }

  private static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6;
  }

  private static getEmptyAnalytics(): SleepAnalytics {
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
        duration: {
          trend: 0,
          current: 0,
          average: 0,
          direction: 'stable',
          significance: 'none',
        },
        quality: {
          trend: 0,
          current: 0,
          average: 0,
          direction: 'stable',
          significance: 'none',
        },
        mood: {
          trend: 0,
          current: 0,
          average: 0,
          direction: 'stable',
          significance: 'none',
        },
        energy: {
          trend: 0,
          current: 0,
          average: 0,
          direction: 'stable',
          significance: 'none',
        },
        efficiency: {
          trend: 0,
          current: 0,
          average: 0,
          direction: 'stable',
          significance: 'none',
        },
      },
      consistency: {
        bedtimeVariation: 0,
        waketimeVariation: 0,
        consistency: 0,
        socialJetLag: 0,
      },
      qualityFactors: {
        duration: 0,
        consistency: 0,
        timing: 0,
        efficiency: 0,
        recovery: 0,
        environmental: 0,
        mood: 0,
      },
    };
  }
}
