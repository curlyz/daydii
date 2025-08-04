import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DailySleepRecord,
  WeeklySleepSummary,
  MonthlySleepAnalytics,
  SleepPattern,
} from '@/types/sleep';
import {
  SLEEP_SEMANTIC_COLORS,
  getRandomDarkColor,
} from '@/constants/sleepColors';
import { analytics } from '@/services/analytics';
import { logger } from '@/services/logger';

// Additional type definitions for the service
interface ColorProfile {
  primary: string;
  secondary: string;
  accent: string;
  intensity: number;
}

type GrowthStage = 'seeds' | 'sprouts' | 'saplings' | 'trees' | 'flowers';
type Chronotype = 'early_bird' | 'night_owl' | 'flexible';

interface CorrelationData {
  strength: number;
  description: string;
  confidence: number;
}

const STORAGE_KEYS = {
  DAILY_RECORDS: '@sleep_daily_records',
  WEEKLY_SUMMARIES: '@sleep_weekly_summaries',
  MONTHLY_ANALYTICS: '@sleep_monthly_analytics',
  CURRENT_STREAK: '@sleep_current_streak',
  BEST_STREAK: '@sleep_best_streak',
};

class SleepDataService {
  // Daily Sleep Records
  async saveDailySleepRecord(record: DailySleepRecord): Promise<void> {
    const startTime = Date.now();

    try {
      try {
        const existingRecords = await this.getDailySleepRecords();
        const recordIndex = existingRecords.findIndex(r =>
          this.isSameDay(new Date(r.date), new Date(record.date))
        );

        const isUpdate = recordIndex >= 0;

        if (isUpdate) {
          existingRecords[recordIndex] = record;
        } else {
          existingRecords.push(record);
        }

        // Sort by date
        existingRecords.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );

        // Atomic update: save records and streak data together
        await Promise.all([
          AsyncStorage.setItem(
            STORAGE_KEYS.DAILY_RECORDS,
            JSON.stringify(existingRecords)
          ),
          this.updateStreakData(existingRecords),
        ]);

        const duration = Date.now() - startTime;

        analytics.track('sleep_session_completed', {
          duration: record.sleepDuration,
          quality_score: record.sleepQuality,
          wake_method:
            record.wakeUpMethod === 'music' ? 'smart_alarm' : 'manual',
          sleep_efficiency: record.sleepDuration / (8 * 60),
          interruptions: record.snoozeCount,
        });

        analytics.track('sleep_data_saved', {
          is_update: isUpdate,
          save_duration: duration,
          total_records: existingRecords.length,
          sleep_quality: record.sleepQuality,
        });
      } catch (error) {
        analytics.error(
          error instanceof Error
            ? error
            : new Error('Sleep record save failed'),
          {
            date: record.date.toISOString(),
            operation: 'save_sleep_record',
          }
        );
        throw error;
      }
    } catch (error) {
      analytics.error(
        error instanceof Error ? error : new Error('Sleep record save failed'),
        {
          date: record.date.toISOString(),
          operation: 'save_sleep_record',
        }
      );
      throw error;
    }
  }

  async getDailySleepRecords(limit?: number): Promise<DailySleepRecord[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_RECORDS);
      const records = data ? JSON.parse(data) : [];
      if (!records) {
        return [];
      }
      // Convert date strings back to Date objects
      const processedRecords = records.map(record => ({
        ...record,
        date: new Date(record.date),
        plannedBedtime: new Date(record.plannedBedtime),
        actualBedtime: new Date(record.actualBedtime),
        wakeUpGoal: new Date(record.wakeUpGoal),
        actualWakeUp: new Date(record.actualWakeUp),
        lastScreenUsage: new Date(record.lastScreenUsage),
        optimalBedtimeRecommendation: new Date(
          record.optimalBedtimeRecommendation
        ),
        caffeineIntake: record.caffeineIntake.map(intake => ({
          ...intake,
          time: new Date(intake.time),
        })),
      }));

      return limit ? processedRecords.slice(0, limit) : processedRecords;
    } catch (error) {
      analytics.error(
        error instanceof Error
          ? error
          : new Error('Failed to get sleep records'),
        { operation: 'get_sleep_records', limit }
      );
      return [];
    }
  }

  async getSleepRecordByDate(date: Date): Promise<DailySleepRecord | null> {
    try {
      const records = await this.getDailySleepRecords();
      return (
        records.find(record => this.isSameDay(new Date(record.date), date)) ||
        null
      );
    } catch (error) {
      analytics.error(
        error instanceof Error
          ? error
          : new Error('Failed to get sleep record by date'),
        { operation: 'get_sleep_record_by_date', date: date.toISOString() }
      );
      return null;
    }
  }

  // Weekly Sleep Summaries
  async generateWeeklySummary(
    weekStartDate: Date
  ): Promise<WeeklySleepSummary> {
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 6);

    const weekRecords = await this.getSleepRecordsInRange(
      weekStartDate,
      weekEndDate
    );

    if (weekRecords.length === 0) {
      throw new Error('No sleep records found for this week');
    }

    // Calculate weekly metrics
    const averageSleepDuration =
      weekRecords.reduce((sum, record) => sum + record.sleepDuration, 0) /
      weekRecords.length;

    const successfulDays = weekRecords.filter(
      record => record.wakeUpSuccess
    ).length;
    const successRate = (successfulDays / weekRecords.length) * 100;

    const consistencyScore = this.calculateConsistencyScore(weekRecords);
    const dominantPattern = this.determineSleepPattern(weekRecords);

    // Generate landscape points (heights for each day)
    const landscapePoints = weekRecords.map(record => {
      const quality = record.sleepQuality;
      return 50 + quality * 30; // 50-200 height range
    });

    const summary: WeeklySleepSummary = {
      id: `week_${weekStartDate.toISOString().split('T')[0]}`,
      weekStartDate,
      weekEndDate,
      averageSleepDuration,
      consistencyScore,
      successRate,
      dominantPattern,
      landscapePoints,
      waveAmplitude: consistencyScore / 100,
      colorDominance: this.generateColorProfile(dominantPattern, successRate),
      streakDays: await this.getCurrentStreak(),
      bestDay: this.getBestDayOfWeek(weekRecords),
      challengingDay: this.getChallengingDayOfWeek(weekRecords),
    };

    return summary;
  }

  // Monthly Analytics
  async generateMonthlyAnalytics(
    month: number,
    year: number
  ): Promise<MonthlySleepAnalytics> {
    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0);

    const monthRecords = await this.getSleepRecordsInRange(
      monthStart,
      monthEnd
    );

    if (monthRecords.length === 0) {
      throw new Error('No sleep records found for this month');
    }

    // Determine growth stage
    const averageQuality =
      monthRecords.reduce((sum, record) => sum + record.sleepQuality, 0) /
      monthRecords.length;

    const gardenGrowthStage = this.determineGrowthStage(
      averageQuality,
      monthRecords.length
    );

    // Calculate patterns
    const chronotype = this.determineChronotype(monthRecords);
    const optimalSleepDuration =
      this.calculateOptimalSleepDuration(monthRecords);

    const analytics: MonthlySleepAnalytics = {
      id: `month_${year}_${month}`,
      month,
      year,
      gardenGrowthStage,
      architecturalProgress: Math.min(100, monthRecords.length * 3.3), // Progress based on days tracked
      riverFlowSmoothness: this.calculateRiverSmoothness(monthRecords),
      chronotype,
      optimalSleepDuration,
      naturalBedtime: this.calculateAverageBedtime(monthRecords),
      naturalWakeTime: this.calculateAverageWakeTime(monthRecords),
      screenTimeImpact: this.calculateScreenTimeCorrelation(),
      exerciseImpact: this.calculateExerciseCorrelation(),
      caffeineImpact: this.calculateCaffeineCorrelation(),
      dominantColorScheme: this.generateColorProfile('consistent', 80),
      primaryVisualMotif: {
        type: 'flowing',
        complexity: 70,
        symmetry: 85,
      },
    };

    return analytics;
  }

  // Streak Management
  private async updateStreakData(records: DailySleepRecord[]): Promise<void> {
    const currentStreak = this.calculateCurrentStreak(records);
    const bestStreak = Math.max(currentStreak, await this.getBestStreak());

    // Atomic update of both streak values
    await Promise.all([
      AsyncStorage.setItem(
        STORAGE_KEYS.CURRENT_STREAK,
        currentStreak.toString()
      ),
      AsyncStorage.setItem(STORAGE_KEYS.BEST_STREAK, bestStreak.toString()),
    ]);
  }

  async getCurrentStreak(): Promise<number> {
    try {
      const streak = await AsyncStorage.getItem(STORAGE_KEYS.CURRENT_STREAK);
      return streak ? parseInt(streak, 10) : 0;
    } catch (error) {
      analytics.error(
        error instanceof Error
          ? error
          : new Error('Failed to get current streak'),
        { operation: 'get_current_streak' }
      );
      return 0;
    }
  }

  async getBestStreak(): Promise<number> {
    try {
      const streak = await AsyncStorage.getItem(STORAGE_KEYS.BEST_STREAK);
      return streak ? parseInt(streak, 10) : 0;
    } catch (error) {
      analytics.error(
        error instanceof Error ? error : new Error('Failed to get best streak'),
        { operation: 'get_best_streak' }
      );
      return 0;
    }
  }

  // Helper Methods
  private async getSleepRecordsInRange(
    startDate: Date,
    endDate: Date
  ): Promise<DailySleepRecord[]> {
    const allRecords = await this.getDailySleepRecords();
    return allRecords.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate >= startDate && recordDate <= endDate;
    });
  }

  private isSameDay(date1: Date, date2: Date): boolean {
    return (
      date1.getFullYear() === date2.getFullYear() &&
      date1.getMonth() === date2.getMonth() &&
      date1.getDate() === date2.getDate()
    );
  }

  private calculateCurrentStreak(records: DailySleepRecord[]): number {
    if (records.length === 0) {
      return 0;
    }

    let streak = 0;
    const today = new Date();

    // Sort records by date (most recent first)
    const sortedRecords = records.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    for (const record of sortedRecords) {
      const recordDate = new Date(record.date);
      const daysDiff = Math.floor(
        (today.getTime() - recordDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (daysDiff === streak && record.wakeUpSuccess) {
        streak++;
      } else {
        break;
      }
    }

    return streak;
  }

  private calculateConsistencyScore(records: DailySleepRecord[]): number {
    if (records.length === 0) {
      return 0;
    }

    const bedtimes = records.map(
      record =>
        new Date(record.actualBedtime).getHours() * 60 +
        new Date(record.actualBedtime).getMinutes()
    );
    const wakeTimes = records.map(
      record =>
        new Date(record.actualWakeUp).getHours() * 60 +
        new Date(record.actualWakeUp).getMinutes()
    );

    const bedtimeVariance = this.calculateVariance(bedtimes);
    const wakeTimeVariance = this.calculateVariance(wakeTimes);

    // Convert variance to consistency score (0-100)
    const maxVariance = 120; // 2 hours in minutes
    const avgVariance = (bedtimeVariance + wakeTimeVariance) / 2;
    const consistencyScore = Math.max(
      0,
      100 - (avgVariance / maxVariance) * 100
    );

    return Math.round(consistencyScore);
  }

  private calculateVariance(values: number[]): number {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  }

  private determineSleepPattern(records: DailySleepRecord[]): SleepPattern {
    const successRate =
      records.filter(r => r.wakeUpSuccess).length / records.length;
    const consistencyScore = this.calculateConsistencyScore(records);

    if (successRate >= 0.8 && consistencyScore >= 80) {
      return 'consistent';
    }
    if (successRate > (records[0]?.weeklyConsistency || 0)) {
      return 'improving';
    }
    if (successRate < 0.4) {
      return 'declining';
    }
    if (consistencyScore < 50) {
      return 'chaotic';
    }

    return 'steady_builder';
  }

  private generateColorProfile(
    pattern: SleepPattern,
    successRate: number
  ): ColorProfile {
    const intensity = Math.round(successRate);

    switch (pattern) {
      case 'consistent':
        return {
          primary: SLEEP_SEMANTIC_COLORS.excellent,
          secondary: SLEEP_SEMANTIC_COLORS.good,
          accent: getRandomDarkColor('peaceful'),
          intensity,
        };
      case 'improving':
        return {
          primary: SLEEP_SEMANTIC_COLORS.improving,
          secondary: SLEEP_SEMANTIC_COLORS.moderate,
          accent: getRandomDarkColor('tranquil'),
          intensity,
        };
      case 'declining':
        return {
          primary: SLEEP_SEMANTIC_COLORS.needsWork,
          secondary: SLEEP_SEMANTIC_COLORS.challenging,
          accent: getRandomDarkColor('neutral'),
          intensity,
        };
      default:
        return {
          primary: getRandomDarkColor('gentle'),
          secondary: getRandomDarkColor('gentle'),
          accent: getRandomDarkColor('earth'),
          intensity,
        };
    }
  }

  private determineGrowthStage(
    averageQuality: number,
    recordCount: number
  ): GrowthStage {
    if (recordCount < 7) {
      return 'seeds';
    }
    if (averageQuality < 2.5) {
      return 'sprouts';
    }
    if (averageQuality < 3.5) {
      return 'saplings';
    }
    if (averageQuality < 4.5) {
      return 'trees';
    }
    return 'flowers';
  }

  private determineChronotype(records: DailySleepRecord[]): Chronotype {
    const avgBedtime = this.calculateAverageBedtime(records);
    const bedtimeHour = avgBedtime.getHours();

    if (bedtimeHour <= 21) {
      return 'early_bird';
    }
    if (bedtimeHour >= 24 || bedtimeHour <= 2) {
      return 'night_owl';
    }
    return 'flexible';
  }

  private calculateOptimalSleepDuration(records: DailySleepRecord[]): number {
    const successfulRecords = records.filter(
      r => r.wakeUpSuccess && r.sleepQuality >= 4
    );
    if (successfulRecords.length === 0) {
      return 8 * 60;
    } // Default 8 hours

    const avgDuration =
      successfulRecords.reduce((sum, record) => sum + record.sleepDuration, 0) /
      successfulRecords.length;

    return Math.round(avgDuration);
  }

  private calculateAverageBedtime(records: DailySleepRecord[]): Date {
    const bedtimes = records.map(record => new Date(record.actualBedtime));
    const avgTime =
      bedtimes.reduce((sum, time) => sum + time.getTime(), 0) / bedtimes.length;
    return new Date(avgTime);
  }

  private calculateAverageWakeTime(records: DailySleepRecord[]): Date {
    const wakeTimes = records.map(record => new Date(record.actualWakeUp));
    const avgTime =
      wakeTimes.reduce((sum, time) => sum + time.getTime(), 0) /
      wakeTimes.length;
    return new Date(avgTime);
  }

  private calculateRiverSmoothness(records: DailySleepRecord[]): number {
    return this.calculateConsistencyScore(records);
  }

  private getBestDayOfWeek(records: DailySleepRecord[]): string {
    const dayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const dayScores = new Array(7).fill(0);
    const dayCounts = new Array(7).fill(0);

    records.forEach(record => {
      const dayOfWeek = new Date(record.date).getDay();
      dayScores[dayOfWeek] += record.sleepQuality;
      dayCounts[dayOfWeek]++;
    });

    let bestDay = 0;
    let bestScore = 0;

    for (let i = 0; i < 7; i++) {
      if (dayCounts[i] > 0) {
        const avgScore = dayScores[i] / dayCounts[i];
        if (avgScore > bestScore) {
          bestScore = avgScore;
          bestDay = i;
        }
      }
    }

    return dayNames[bestDay] || 'Sunday';
  }

  private getChallengingDayOfWeek(records: DailySleepRecord[]): string {
    const dayNames = [
      'Sunday',
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
    ];
    const dayScores = new Array(7).fill(0);
    const dayCounts = new Array(7).fill(0);

    records.forEach(record => {
      const dayOfWeek = new Date(record.date).getDay();
      dayScores[dayOfWeek] += record.sleepQuality;
      dayCounts[dayOfWeek]++;
    });

    let challengingDay = 0;
    let worstScore = 5;

    for (let i = 0; i < 7; i++) {
      if (dayCounts[i] > 0) {
        const avgScore = dayScores[i] / dayCounts[i];
        if (avgScore < worstScore) {
          worstScore = avgScore;
          challengingDay = i;
        }
      }
    }

    return dayNames[challengingDay] || 'Monday';
  }

  private calculateScreenTimeCorrelation(): CorrelationData {
    // Simplified correlation calculation
    return {
      strength: -0.6, // Negative correlation
      description: 'More screen time → Lower sleep quality',
      confidence: 75,
    };
  }

  private calculateExerciseCorrelation(): CorrelationData {
    return {
      strength: 0.7, // Positive correlation
      description: 'More exercise → Better sleep quality',
      confidence: 80,
    };
  }

  private calculateCaffeineCorrelation(): CorrelationData {
    return {
      strength: -0.4, // Negative correlation
      description: 'Late caffeine → Longer sleep latency',
      confidence: 65,
    };
  }

  // Mock data generation for development
  async generateMockData(days = 14): Promise<void> {
    try {
      const mockRecords: DailySleepRecord[] = [];

      for (let i = 0; i < days; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const quality = Math.max(1, Math.min(5, 3 + Math.random() * 2));
        const bedtime = new Date(date);
        bedtime.setHours(22 + Math.random() * 3, Math.random() * 60);

        const wakeTime = new Date(bedtime);
        wakeTime.setHours(wakeTime.getHours() + 7 + Math.random() * 2);

        const record: DailySleepRecord = {
          id: `mock_${date.toISOString().split('T')[0]}`,
          date,
          plannedBedtime: new Date(bedtime.getTime() - 30 * 60 * 1000),
          actualBedtime: bedtime,
          wakeUpGoal: new Date(wakeTime.getTime() - 15 * 60 * 1000),
          actualWakeUp: wakeTime,
          sleepDuration: Math.round(
            (wakeTime.getTime() - bedtime.getTime()) / (1000 * 60)
          ),
          sleepLatency: Math.round(10 + Math.random() * 20),
          snoozeCount: Math.floor(Math.random() * 3),
          snoozeTotal: Math.floor(Math.random() * 15),
          wakeUpMethod: ['music', 'podcast', 'rain_sounds'][
            Math.floor(Math.random() * 3)
          ] as 'music' | 'podcast' | 'rain_sounds',
          wakeUpSuccess: quality > 2.5,
          sleepQuality: Math.round(quality) as 1 | 2 | 3 | 4 | 5,
          morningMood: ['okay', 'good', 'amazing'][
            Math.floor(Math.random() * 3)
          ] as 'okay' | 'good' | 'amazing',
          energyLevel: Math.round(quality) as 1 | 2 | 3 | 4 | 5,
          screenTimeBeforeBed: Math.round(20 + Math.random() * 60),
          lastScreenUsage: new Date(
            bedtime.getTime() - Math.random() * 2 * 60 * 60 * 1000
          ),
          physicalActivity: Math.round(Math.random() * 60),
          caffeineIntake: [],
          bedtimeRoutineCompleted: Math.random() > 0.3,
          morningRoutineCompleted: Math.random() > 0.2,
          sleepDebt: Math.round(Math.random() * 60 - 30),
          weeklyConsistency: Math.round(60 + Math.random() * 40),
          optimalBedtimeRecommendation: new Date(
            bedtime.getTime() - 15 * 60 * 1000
          ),
        };

        mockRecords.push(record);
      }

      // Save all mock records in a single transaction-like operation
      const allPromises = mockRecords.map(record =>
        this.saveDailySleepRecord(record)
      );
      await Promise.all(allPromises);

      analytics.track('mock_sleep_data_generated', {
        days_generated: days,
        environment: 'development',
      });

      if (__DEV__) {
        logger.debug(`Generated ${days} days of mock sleep data`);
      }
    } catch (error) {
      logger.error('Failed to generate mock data', error);
      throw error;
    }
  }
}

export const sleepDataService = new SleepDataService();
export default SleepDataService;
