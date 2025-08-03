/**
 * Sleep Cycle Calculator Service
 * Focused service for sleep cycle calculations and optimization
 */

import { SleepCycle } from '../value-objects/SleepCycle.js';
import { CircadianProfile } from '../value-objects/CircadianProfile.js';

export interface SleepWindow {
  optimalBedtime: Date;
  earliestWakeTime: Date;
  smartWakeWindow: { start: Date; end: Date };
  bedtimeReminder: Date;
  analysis: {
    recommendedCycles: number;
    sleepOnsetTime: number;
    totalSleepTime: number;
    confidence: number;
  };
  confidence: number;
}

export class SleepCycleCalculator {
  private static readonly CYCLE_DURATION_MINUTES = 90;
  private static readonly OPTIMAL_CYCLES = [5, 6]; // 7.5 or 9 hours
  private static readonly SLEEP_ONSET_DEFAULT = 15; // minutes
  private static readonly WAKE_WINDOW_MINUTES = 30;

  /**
   * Calculate optimal sleep window based on target wake time
   */
  static calculateOptimalSleepWindow(
    targetWakeTime: Date,
    targetSleepDuration: number,
    circadianProfile: CircadianProfile,
    sleepOnsetMinutes: number = SleepCycleCalculator.SLEEP_ONSET_DEFAULT,
    smartAlarmWindow: number = 30,
  ): SleepWindow {
    // Calculate recommended cycles based on target duration
    const targetMinutes = targetSleepDuration * 60;
    const recommendedCycles = Math.round(
      targetMinutes / SleepCycleCalculator.CYCLE_DURATION_MINUTES,
    );
    const clampedCycles = Math.max(4, Math.min(7, recommendedCycles));

    // Calculate optimal bedtime accounting for sleep onset
    const totalSleepTime =
      clampedCycles * SleepCycleCalculator.CYCLE_DURATION_MINUTES;
    const timeNeededInBed = totalSleepTime + sleepOnsetMinutes;

    const optimalBedtime = new Date(
      targetWakeTime.getTime() - timeNeededInBed * 60 * 1000,
    );

    // Calculate smart wake window (earlier wake time for lighter sleep phases)
    const earliestWakeTime = new Date(
      targetWakeTime.getTime() - smartAlarmWindow * 60 * 1000,
    );

    const smartWakeWindow = {
      start: earliestWakeTime,
      end: targetWakeTime,
    };

    // Bedtime reminder (1 hour before optimal bedtime)
    const bedtimeReminder = new Date(optimalBedtime.getTime() - 60 * 60 * 1000);

    // Calculate alignment with circadian rhythm
    const circadianAlignment =
      circadianProfile.calculateAlignment(optimalBedtime);

    // Confidence score based on various factors
    const confidence = this.calculateConfidence(
      clampedCycles,
      circadianAlignment,
      sleepOnsetMinutes,
      targetSleepDuration,
    );

    return {
      optimalBedtime,
      earliestWakeTime,
      smartWakeWindow,
      bedtimeReminder,
      analysis: {
        recommendedCycles: clampedCycles,
        sleepOnsetTime: sleepOnsetMinutes,
        totalSleepTime,
        confidence,
      },
      confidence,
    };
  }

  /**
   * Calculate sleep cycles from actual sleep session
   */
  static calculateSleepCycles(
    durationHours: number,
    qualityScore: number = 3,
  ): SleepCycle {
    return SleepCycle.fromDurationAndQuality(durationHours, qualityScore);
  }

  /**
   * Find optimal wake times within a time range
   */
  static findOptimalWakeWindows(
    bedtime: Date,
    sleepOnsetMinutes: number = SleepCycleCalculator.SLEEP_ONSET_DEFAULT,
  ): Date[] {
    const sleepStart = new Date(
      bedtime.getTime() + sleepOnsetMinutes * 60 * 1000,
    );
    const wakeWindows: Date[] = [];

    // Generate wake windows for cycles 4-7 (6-10.5 hours of sleep)
    for (let cycles = 4; cycles <= 7; cycles++) {
      const sleepDuration =
        cycles * SleepCycleCalculator.CYCLE_DURATION_MINUTES;
      const wakeTime = new Date(
        sleepStart.getTime() + sleepDuration * 60 * 1000,
      );
      wakeWindows.push(wakeTime);
    }

    return wakeWindows;
  }

  /**
   * Calculate sleep efficiency percentage
   */
  static calculateSleepEfficiency(bedtime: Date, wakeTime: Date): number {
    const timeInBed = (wakeTime.getTime() - bedtime.getTime()) / (1000 * 60); // minutes
    const sleepCycles = SleepCycle.fromDurationAndQuality(timeInBed / 60, 3);

    // Efficiency = time asleep / time in bed
    const timeAsleep = timeInBed * (1 - sleepCycles.awakeTime / 100);
    return Math.round((timeAsleep / timeInBed) * 100);
  }

  /**
   * Determine best wake time from multiple options
   */
  static selectBestWakeTime(
    wakeTimeOptions: Date[],
    circadianProfile: CircadianProfile,
    preferences: {
      preferEarlier?: boolean;
      maxSleepDuration?: number;
      minSleepDuration?: number;
    } = {},
  ): Date {
    if (wakeTimeOptions.length === 0) {
      throw new Error('No wake time options provided');
    }

    let bestWakeTime: Date = wakeTimeOptions[0]!;
    let bestScore = 0;

    for (const wakeTime of wakeTimeOptions) {
      let score = 0;

      // Circadian alignment bonus
      const alignment = circadianProfile.calculateAlignment(wakeTime);
      score += alignment * 0.4;

      // Cycle completion bonus (prefer complete 90-minute cycles)
      const cycleAlignment = this.calculateCycleAlignment(wakeTime);
      score += cycleAlignment * 0.3;

      // Preference adjustments
      if (preferences.preferEarlier) {
        const earliness = (Date.now() - wakeTime.getTime()) / (1000 * 60 * 60);
        score += Math.max(0, earliness) * 0.2;
      }

      // Duration constraints
      if (preferences.maxSleepDuration || preferences.minSleepDuration) {
        const durationHours =
          (wakeTime.getTime() - Date.now()) / (1000 * 60 * 60);

        if (
          preferences.maxSleepDuration &&
          durationHours > preferences.maxSleepDuration
        ) {
          score -= (durationHours - preferences.maxSleepDuration) * 10;
        }

        if (
          preferences.minSleepDuration &&
          durationHours < preferences.minSleepDuration
        ) {
          score -= (preferences.minSleepDuration - durationHours) * 10;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestWakeTime = wakeTime;
      }
    }

    return bestWakeTime;
  }

  private static calculateConfidence(
    cycles: number,
    circadianAlignment: number,
    sleepOnset: number,
    targetDuration: number,
  ): number {
    let confidence = 70; // Base confidence

    // Optimal cycle count bonus
    if (SleepCycleCalculator.OPTIMAL_CYCLES.includes(cycles)) {
      confidence += 15;
    } else {
      confidence -= Math.abs(cycles - 5.5) * 5;
    }

    // Circadian alignment bonus
    confidence += (circadianAlignment - 50) * 0.3;

    // Sleep onset adjustment
    if (sleepOnset >= 10 && sleepOnset <= 20) {
      confidence += 10;
    } else {
      confidence -= Math.abs(sleepOnset - 15) * 0.5;
    }

    // Target duration reasonableness
    if (targetDuration >= 7 && targetDuration <= 9) {
      confidence += 5;
    } else {
      confidence -= Math.abs(targetDuration - 8) * 5;
    }

    return Math.max(0, Math.min(100, Math.round(confidence)));
  }

  private static calculateCycleAlignment(wakeTime: Date): number {
    const minutes = wakeTime.getMinutes();

    // Prefer times that align with 90-minute cycle endings
    // (00, 30 minutes past the hour for typical bedtimes)
    const cycleMinutes = minutes % 30;
    const deviation = Math.min(cycleMinutes, 30 - cycleMinutes);

    return Math.max(0, 100 - deviation * 3.33); // Scale 0-15 minute deviation to 0-50 point penalty
  }
}
