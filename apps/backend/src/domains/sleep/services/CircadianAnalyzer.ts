/**
 * Circadian Analyzer Service
 * Focused service for circadian rhythm analysis and chronotype detection
 */

import {
  CircadianProfile,
  type Chronotype,
} from '../value-objects/CircadianProfile.js';
import { SleepDebt } from '../value-objects/SleepDebt.js';

export interface CircadianAlignment {
  alignment: number; // 0-100 score
  chronotype: Chronotype;
  optimalBedtime: string;
  currentAvgBedtime: string;
  recommendation: string;
}

export interface SleepPatternData {
  bedtime: Date;
  wakeTime: Date;
  duration: number;
  qualityScore?: number;
}

export class CircadianAnalyzer {
  private static readonly CHRONOTYPE_THRESHOLDS = {
    extreme_morning: { bedtime: 21.0, wakeTime: 5.5 },
    moderate_morning: { bedtime: 22.0, wakeTime: 6.5 },
    slight_morning: { bedtime: 22.5, wakeTime: 7.0 },
    intermediate: { bedtime: 23.0, wakeTime: 7.5 },
    slight_evening: { bedtime: 23.5, wakeTime: 8.0 },
    moderate_evening: { bedtime: 24.0, wakeTime: 8.5 },
    extreme_evening: { bedtime: 1.0, wakeTime: 9.5 },
  };

  /**
   * Detect chronotype from sleep pattern data
   */
  static detectChronotype(sleepPatterns: SleepPatternData[]): CircadianProfile {
    if (sleepPatterns.length < 7) {
      // Default to intermediate if insufficient data
      return CircadianProfile.fromChronotype('intermediate');
    }

    const avgBedtime = this.calculateAverageBedtimeHours(sleepPatterns);
    const avgWakeTime = this.calculateAverageWakeTimeHours(sleepPatterns);

    // Find closest chronotype match
    let bestMatch: Chronotype = 'intermediate';
    let bestScore = Infinity;

    for (const [chronotype, thresholds] of Object.entries(
      this.CHRONOTYPE_THRESHOLDS,
    )) {
      const bedtimeDiff = Math.abs(avgBedtime - thresholds.bedtime);
      const wakeTimeDiff = Math.abs(avgWakeTime - thresholds.wakeTime);
      const totalDiff = bedtimeDiff + wakeTimeDiff;

      if (totalDiff < bestScore) {
        bestScore = totalDiff;
        bestMatch = chronotype as Chronotype;
      }
    }

    return CircadianProfile.fromChronotype(bestMatch);
  }

  /**
   * Analyze circadian alignment for a user's sleep patterns
   */
  static analyzeCircadianAlignment(
    sleepPatterns: SleepPatternData[],
    circadianProfile: CircadianProfile,
  ): CircadianAlignment {
    if (sleepPatterns.length === 0) {
      return {
        alignment: 50, // Neutral score with no data
        chronotype: 'intermediate',
        optimalBedtime: '23:00',
        currentAvgBedtime: '23:00',
        recommendation: 'Start tracking sleep to analyze circadian alignment',
      };
    }

    const currentAvgBedtime = this.calculateAverageBedtimeString(sleepPatterns);
    const alignmentScores = sleepPatterns.map(pattern =>
      circadianProfile.calculateAlignment(pattern.bedtime),
    );

    const avgAlignment =
      alignmentScores.reduce((sum, score) => sum + score, 0) /
      alignmentScores.length;

    const recommendation = this.generateAlignmentRecommendation(
      avgAlignment,
      circadianProfile,
      currentAvgBedtime,
    );

    return {
      alignment: Math.round(avgAlignment),
      chronotype: circadianProfile.chronotype,
      optimalBedtime: circadianProfile.optimalBedtime,
      currentAvgBedtime,
      recommendation,
    };
  }

  /**
   * Calculate sleep debt from sleep patterns
   */
  static calculateSleepDebt(
    sleepPatterns: SleepPatternData[],
    targetSleepDuration: number = 8,
  ): SleepDebt {
    if (sleepPatterns.length === 0) {
      return SleepDebt.create(0, [], 0);
    }

    // Calculate current debt (last 3 days)
    const recentPatterns = sleepPatterns.slice(0, 3);
    const currentDeficit = recentPatterns.reduce((deficit, pattern) => {
      return deficit + Math.max(0, targetSleepDuration - pattern.duration);
    }, 0);

    // Calculate historical deficit (last 14 days)
    const historicalDeficits = sleepPatterns
      .slice(0, 14)
      .map(pattern => Math.max(0, targetSleepDuration - pattern.duration));

    // Calculate weekly trend
    const firstWeek = sleepPatterns.slice(0, 7);
    const secondWeek = sleepPatterns.slice(7, 14);

    let weeklyTrend = 0;
    if (firstWeek.length >= 7 && secondWeek.length >= 7) {
      const firstWeekAvg =
        firstWeek.reduce((sum, p) => sum + p.duration, 0) / 7;
      const secondWeekAvg =
        secondWeek.reduce((sum, p) => sum + p.duration, 0) / 7;
      weeklyTrend = firstWeekAvg - secondWeekAvg; // Positive = improving, negative = worsening
    }

    return SleepDebt.create(currentDeficit, historicalDeficits, weeklyTrend);
  }

  /**
   * Predict optimal bedtime for specific wake time
   */
  static predictOptimalBedtime(
    targetWakeTime: Date,
    circadianProfile: CircadianProfile,
    targetSleepDuration: number = 8,
    sleepOnsetMinutes: number = 15,
  ): Date {
    // Start with duration-based calculation
    const durationBasedBedtime = new Date(
      targetWakeTime.getTime() -
        (targetSleepDuration * 60 + sleepOnsetMinutes) * 60 * 1000,
    );

    // Adjust for circadian rhythm
    const optimalBedtimeMinutes = this.timeStringToMinutes(
      circadianProfile.optimalBedtime,
    );
    const durationBedtimeMinutes =
      durationBasedBedtime.getHours() * 60 + durationBasedBedtime.getMinutes();

    // Find compromise between duration needs and circadian preference
    const adjustment = this.calculateBedtimeAdjustment(
      durationBedtimeMinutes,
      optimalBedtimeMinutes,
      circadianProfile.chronotype,
    );

    return new Date(durationBasedBedtime.getTime() + adjustment * 60 * 1000);
  }

  /**
   * Calculate social jet lag (weekday vs weekend difference)
   */
  static calculateSocialJetLag(sleepPatterns: SleepPatternData[]): number {
    const weekdayPatterns = sleepPatterns.filter(
      p => !this.isWeekend(p.bedtime),
    );
    const weekendPatterns = sleepPatterns.filter(p =>
      this.isWeekend(p.bedtime),
    );

    if (weekdayPatterns.length === 0 || weekendPatterns.length === 0) {
      return 0;
    }

    const weekdayAvgSleep = this.calculateAverageBedtimeHours(weekdayPatterns);
    const weekendAvgSleep = this.calculateAverageBedtimeHours(weekendPatterns);

    return Math.abs(weekendAvgSleep - weekdayAvgSleep);
  }

  /**
   * Generate personalized circadian recommendations
   */
  static generateCircadianRecommendations(
    circadianProfile: CircadianProfile,
    currentAlignment: number,
    socialJetLag: number,
  ): string[] {
    const recommendations: string[] = [];

    // Alignment recommendations
    if (currentAlignment < 70) {
      recommendations.push(
        `Gradually shift bedtime toward ${circadianProfile.optimalBedtime} by 15 minutes per day`,
      );
    }

    // Social jet lag recommendations
    if (socialJetLag > 1) {
      recommendations.push(
        'Limit weekend sleep-ins to reduce social jet lag and maintain circadian rhythm',
      );
    }

    // Chronotype-specific recommendations
    if (circadianProfile.isMorningType()) {
      recommendations.push(
        'Get bright light exposure within 30 minutes of waking',
      );
      recommendations.push(
        'Avoid caffeine after 12 PM to protect evening sleep drive',
      );
    } else if (circadianProfile.isEveningType()) {
      recommendations.push(
        'Use light therapy or bright screens in the morning',
      );
      recommendations.push(
        'Dim lights and avoid screens 2 hours before bedtime',
      );
      recommendations.push(
        'Consider melatonin supplementation 30 minutes before bedtime',
      );
    }

    // General circadian hygiene
    recommendations.push(
      'Maintain consistent meal times to support circadian rhythm',
    );
    recommendations.push(
      'Keep bedroom temperature between 65-68°F for optimal sleep',
    );

    return recommendations;
  }

  private static calculateAverageBedtimeHours(
    patterns: SleepPatternData[],
  ): number {
    const totalMinutes = patterns.reduce((sum, pattern) => {
      const hours = pattern.bedtime.getHours();
      const minutes = pattern.bedtime.getMinutes();
      // Handle crossing midnight (bedtimes after midnight treated as next day)
      const adjustedHours = hours < 12 ? hours + 24 : hours;
      return sum + adjustedHours * 60 + minutes;
    }, 0);

    const avgMinutes = totalMinutes / patterns.length;
    return (avgMinutes / 60) % 24;
  }

  private static calculateAverageWakeTimeHours(
    patterns: SleepPatternData[],
  ): number {
    const totalMinutes = patterns.reduce((sum, pattern) => {
      const hours = pattern.wakeTime.getHours();
      const minutes = pattern.wakeTime.getMinutes();
      return sum + hours * 60 + minutes;
    }, 0);

    return totalMinutes / patterns.length / 60;
  }

  private static calculateAverageBedtimeString(
    patterns: SleepPatternData[],
  ): string {
    const avgHours = this.calculateAverageBedtimeHours(patterns);
    const hours = Math.floor(avgHours) % 24;
    const minutes = Math.round((avgHours % 1) * 60);

    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  private static timeStringToMinutes(timeString: string): number {
    const parts = timeString.split(':').map(Number);
    if (parts.length !== 2 || parts.some(isNaN)) {
      throw new Error(`Invalid time format: ${timeString}`);
    }
    const hours = parts[0]!;
    const minutes = parts[1]!;
    const adjustedHours = hours < 12 ? hours + 24 : hours; // Handle after midnight
    return adjustedHours * 60 + minutes;
  }

  private static calculateBedtimeAdjustment(
    durationBased: number,
    circadianOptimal: number,
    chronotype: Chronotype,
  ): number {
    const difference = circadianOptimal - durationBased;

    // Limit adjustment based on chronotype flexibility
    const maxAdjustment = chronotype.includes('extreme') ? 30 : 45; // minutes

    return Math.max(-maxAdjustment, Math.min(maxAdjustment, difference));
  }

  private static generateAlignmentRecommendation(
    alignment: number,
    profile: CircadianProfile,
    currentBedtime: string,
  ): string {
    if (alignment >= 85) {
      return 'Excellent circadian alignment! Maintain your current sleep schedule.';
    }

    if (alignment >= 70) {
      return 'Good circadian alignment. Minor adjustments could optimize further.';
    }

    if (alignment >= 50) {
      return `Consider shifting bedtime toward ${profile.optimalBedtime} for better alignment.`;
    }

    return `Significant circadian misalignment detected. Gradually adjust bedtime from ${currentBedtime} toward ${profile.optimalBedtime}.`;
  }

  private static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday = 0, Saturday = 6
  }
}
