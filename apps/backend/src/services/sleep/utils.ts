/**
 * Shared utilities for Sleep Intelligence Services
 * Contains common helper functions used across sleep modules
 */

import { differenceInMinutes, differenceInHours, format } from 'date-fns';
import type { SleepConsistency, SleepCycleData } from './types.js';
import { SLEEP_CONSTANTS } from './types.js';

/**
 * Sleep calculation utilities
 */
export class SleepUtils {
  /**
   * Calculate sleep cycles based on duration and quality
   */
  static calculateSleepCycles(
    duration: number,
    quality: number,
  ): SleepCycleData {
    // Note: Cycle calculation currently uses quality-based estimates
    // Future: Could use precise cycle timing with totalMinutes / SLEEP_CONSTANTS.SLEEP_CYCLE_DURATION

    // Estimates based on sleep research and quality indicators
    const qualityMultiplier = quality / 5; // Normalize to 0-1

    const lightSleep = 45 + 10 * (1 - qualityMultiplier); // 45-55%
    const deepSleep = 15 + 5 * qualityMultiplier; // 15-20%
    const remSleep = 20 + 5 * qualityMultiplier; // 20-25%
    const awakeTime = Math.max(5 - 2 * qualityMultiplier, 1); // 1-5%

    const efficiency = 100 - awakeTime;

    return {
      lightSleep: Number(lightSleep.toFixed(1)),
      deepSleep: Number(deepSleep.toFixed(1)),
      remSleep: Number(remSleep.toFixed(1)),
      awakeTime: Number(awakeTime.toFixed(1)),
      efficiency: Number(efficiency.toFixed(1)),
    };
  }

  /**
   * Calculate sleep efficiency percentage
   */
  static calculateSleepEfficiency(bedtime: Date, wakeTime: Date): number {
    const timeInBed = differenceInMinutes(wakeTime, bedtime);
    const actualSleep = timeInBed * 0.9; // Assume 90% efficiency baseline
    return Math.min((actualSleep / timeInBed) * 100, 100);
  }

  /**
   * Calculate sleep consistency metrics
   */
  static calculateSleepConsistency(sessions: any[]): SleepConsistency {
    if (sessions.length < 7) {
      return { bedtimeVariation: 0, waketimeVariation: 0, consistency: 0 };
    }

    const bedtimes = sessions.map(s => this.timeToMinutes(new Date(s.bedtime)));
    const waketimes = sessions
      .filter(s => s.wakeTime)
      .map(s => this.timeToMinutes(new Date(s.wakeTime)));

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

  /**
   * Calculate statistical variation for time series
   */
  static calculateVariation(times: number[]): number {
    if (times.length === 0) return 0;

    const mean = times.reduce((sum, time) => sum + time, 0) / times.length;
    const variance =
      times.reduce((sum, time) => sum + Math.pow(time - mean, 2), 0) /
      times.length;
    return Math.sqrt(variance);
  }

  /**
   * Convert time to minutes since midnight
   */
  static timeToMinutes(date: Date): number {
    return date.getHours() * 60 + date.getMinutes();
  }

  /**
   * Calculate average bedtime from sessions
   */
  static calculateAverageBedtime(sessions: any[]): Date {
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

  /**
   * Calculate average wake time from sessions
   */
  static calculateAverageWakeTime(sessions: any[]): Date {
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

  /**
   * Parse time string (HH:mm) to Date object
   */
  static parseTimeString(timeStr: string): Date {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const date = new Date();
    date.setHours(hours || 0, minutes || 0, 0, 0);
    return date;
  }

  /**
   * Get time difference in minutes between two times
   */
  static getTimeDifference(time1: Date, time2: Date): number {
    return Math.abs(differenceInMinutes(time1, time2));
  }

  /**
   * Calculate trend from array of values using linear regression
   */
  static calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;

    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((sum, val) => sum + val, 0);
    const sumXY = values.reduce((sum, val, idx) => sum + val * idx, 0);
    const sumXX = (n * (n - 1) * (2 * n - 1)) / 6;

    return (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  }

  /**
   * Check if date is weekend
   */
  static isWeekend(date: Date): boolean {
    const day = date.getDay();
    return day === 0 || day === 6; // Sunday or Saturday
  }

  /**
   * Calculate circadian alignment score (0-1)
   */
  static calculateCircadianAlignment(
    bedtime: Date,
    optimalBedtime: string,
  ): number {
    const optimal = this.parseTimeString(optimalBedtime);
    const difference = this.getTimeDifference(bedtime, optimal);

    // Perfect alignment = 1.0, decreases with larger differences
    return Math.max(0, 1 - difference / 120); // 2 hours = 0 alignment
  }

  /**
   * Calculate sleep window confidence score
   */
  static calculateSleepWindowConfidence(
    hasLearningData: boolean,
    chronotypeDetected: boolean,
    sleepDebt: number,
  ): number {
    let confidence = 0.5; // Base confidence

    // Increase confidence based on data quality
    if (hasLearningData) confidence += 0.2;
    if (chronotypeDetected) confidence += 0.2;
    if (sleepDebt < 2) confidence += 0.1;

    return Math.min(confidence, 1.0);
  }

  /**
   * Format time for display
   */
  static formatTime(date: Date): string {
    return format(date, 'HH:mm');
  }

  /**
   * Format duration in hours to readable string
   */
  static formatDuration(hours: number): string {
    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);

    if (wholeHours === 0) {
      return `${minutes}m`;
    } else if (minutes === 0) {
      return `${wholeHours}h`;
    } else {
      return `${wholeHours}h ${minutes}m`;
    }
  }

  /**
   * Calculate optimal number of sleep cycles for duration
   */
  static calculateOptimalCycles(targetDuration: number): number {
    return Math.round(
      targetDuration / (SLEEP_CONSTANTS.SLEEP_CYCLE_DURATION / 60),
    );
  }

  /**
   * Get sleep phase based on time since sleep onset
   */
  static getSleepPhase(minutesSinceSleep: number): 'light' | 'deep' | 'rem' {
    const cyclePosition =
      minutesSinceSleep % SLEEP_CONSTANTS.SLEEP_CYCLE_DURATION;

    if (cyclePosition < 15) return 'light';
    if (cyclePosition < 50) return 'deep';
    if (cyclePosition < 75) return 'light';
    return 'rem';
  }

  /**
   * Validate sleep data for consistency
   */
  static validateSleepData(bedtime: Date, wakeTime?: Date): string[] {
    const errors: string[] = [];

    if (wakeTime) {
      const duration = differenceInHours(wakeTime, bedtime);

      if (duration < 0) {
        errors.push('Wake time cannot be before bedtime');
      } else if (duration < 2) {
        errors.push('Sleep duration seems too short (less than 2 hours)');
      } else if (duration > 16) {
        errors.push('Sleep duration seems too long (more than 16 hours)');
      }
    }

    const bedtimeHour = bedtime.getHours();
    if (bedtimeHour > 4 && bedtimeHour < 18) {
      errors.push('Bedtime seems unusual (during typical daytime hours)');
    }

    return errors;
  }
}
