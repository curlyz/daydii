/**
 * Sleep Debt Value Object
 * Represents immutable sleep debt calculation with recovery strategies
 */

export type RecoveryStrategy =
  | 'weekend_catchup'
  | 'gradual_adjustment'
  | 'power_naps'
  | 'full_reset';

export class SleepDebt {
  private static readonly CHRONIC_DEBT_THRESHOLD = 10; // hours over 2 weeks
  private static readonly MAX_DAILY_DEBT = 3; // hours per day
  private static readonly WEEKEND_CATCHUP_LIMIT = 2; // hours
  private static readonly GRADUAL_ADJUSTMENT_MINUTES = 15; // minutes per day

  constructor(
    public readonly currentDebt: number,
    public readonly chronicDebt: number,
    public readonly weeklyTrend: number,
    public readonly recoveryTimeEstimate: number,
    public readonly recoveryNeeded: number,
  ) {
    this.validate();
  }

  private validate(): void {
    if (this.currentDebt < 0) {
      throw new Error('Sleep debt cannot be negative');
    }

    if (this.chronicDebt < 0) {
      throw new Error('Chronic debt cannot be negative');
    }

    if (this.recoveryTimeEstimate < 0) {
      throw new Error('Recovery time estimate cannot be negative');
    }
  }

  static create(
    sleepDeficit: number,
    historicalDeficit: number[],
    weeklyTrend: number,
  ): SleepDebt {
    const currentDebt = Math.max(0, sleepDeficit);
    const chronicDebt = historicalDeficit.reduce(
      (sum, deficit) => sum + Math.max(0, deficit),
      0,
    );
    const recoveryNeeded = currentDebt + chronicDebt * 0.3; // Chronic debt is harder to recover

    // Estimate recovery time based on debt amount
    let recoveryTimeEstimate: number;
    if (currentDebt <= 2) {
      recoveryTimeEstimate = currentDebt * 1.2; // days
    } else if (currentDebt <= 5) {
      recoveryTimeEstimate = currentDebt * 1.5;
    } else {
      recoveryTimeEstimate = currentDebt * 2;
    }

    return new SleepDebt(
      currentDebt,
      chronicDebt,
      weeklyTrend,
      recoveryTimeEstimate,
      recoveryNeeded,
    );
  }

  getRecoveryStrategy(): RecoveryStrategy {
    if (this.currentDebt >= 8 || this.isChronic()) {
      return 'full_reset';
    }

    if (this.currentDebt >= 4) {
      return this.weeklyTrend <= 0 ? 'weekend_catchup' : 'gradual_adjustment';
    }

    if (this.currentDebt >= 2) {
      return 'gradual_adjustment';
    }

    return 'power_naps';
  }

  isChronic(): boolean {
    return this.chronicDebt >= SleepDebt.CHRONIC_DEBT_THRESHOLD;
  }

  isManageable(): boolean {
    return this.currentDebt <= SleepDebt.MAX_DAILY_DEBT && !this.isChronic();
  }

  getCatchupHours(): number {
    switch (this.getRecoveryStrategy()) {
      case 'weekend_catchup':
        return Math.min(SleepDebt.WEEKEND_CATCHUP_LIMIT, this.currentDebt / 2);
      case 'full_reset':
        return Math.min(3, this.currentDebt);
      default:
        return 0;
    }
  }

  getGradualAdjustmentMinutes(): number {
    if (this.getRecoveryStrategy() === 'gradual_adjustment') {
      return SleepDebt.GRADUAL_ADJUSTMENT_MINUTES;
    }
    return 0;
  }

  getRecommendedNapDuration(): number {
    if (this.getRecoveryStrategy() === 'power_naps') {
      return this.currentDebt > 1 ? 20 : 10; // minutes
    }
    return 0;
  }

  getSeverityLevel(): 'low' | 'moderate' | 'high' | 'severe' {
    if (this.currentDebt >= 8 || this.isChronic()) return 'severe';
    if (this.currentDebt >= 4) return 'high';
    if (this.currentDebt >= 2) return 'moderate';
    return 'low';
  }

  getRecoveryRecommendations(): string[] {
    const recommendations: string[] = [];
    const strategy = this.getRecoveryStrategy();

    switch (strategy) {
      case 'weekend_catchup':
        recommendations.push(
          `Sleep an extra ${this.getCatchupHours()} hours on weekends`,
        );
        recommendations.push('Maintain consistent weekday schedule');
        break;

      case 'gradual_adjustment':
        recommendations.push(
          `Go to bed ${this.getGradualAdjustmentMinutes()} minutes earlier each night`,
        );
        recommendations.push('Avoid weekend sleep-ins to maintain rhythm');
        break;

      case 'power_naps':
        recommendations.push(
          `Take ${this.getRecommendedNapDuration()}-minute naps in early afternoon`,
        );
        recommendations.push('Limit naps to avoid disrupting nighttime sleep');
        break;

      case 'full_reset':
        recommendations.push('Consider a sleep reset with 8+ hour nights');
        recommendations.push('Avoid caffeine after 12 PM');
        recommendations.push('Establish strict bedtime routine');
        break;
    }

    return recommendations;
  }
}

// Export interface for tRPC compatibility
export interface SleepDebtData {
  currentDebt: number;
  recoveryStrategy: RecoveryStrategy;
  weeklyTrend: number;
  recoveryTimeEstimate: number;
  chronicDebt: number;
  recoveryNeeded: number;
}
