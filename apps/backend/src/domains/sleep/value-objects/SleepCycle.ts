/**
 * Sleep Cycle Value Object
 * Represents immutable sleep cycle data with validation
 */

export class SleepCycle {
  private static readonly CYCLE_DURATION_MINUTES = 90;
  private static readonly MIN_CYCLES = 3;
  private static readonly MAX_CYCLES = 8;

  constructor(
    public readonly totalCycles: number,
    public readonly lightSleep: number,
    public readonly deepSleep: number,
    public readonly remSleep: number,
    public readonly awakeTime: number,
    public readonly efficiency: number,
  ) {
    this.validate();
  }

  private validate(): void {
    if (
      this.totalCycles < SleepCycle.MIN_CYCLES ||
      this.totalCycles > SleepCycle.MAX_CYCLES
    ) {
      throw new Error(
        `Invalid cycle count: ${this.totalCycles}. Must be between ${SleepCycle.MIN_CYCLES} and ${SleepCycle.MAX_CYCLES}`,
      );
    }

    if (this.efficiency < 0 || this.efficiency > 100) {
      throw new Error(
        `Invalid efficiency: ${this.efficiency}. Must be between 0 and 100`,
      );
    }

    const totalPercentage =
      this.lightSleep + this.deepSleep + this.remSleep + this.awakeTime;
    if (Math.abs(totalPercentage - 100) > 0.1) {
      throw new Error(`Sleep phases must sum to 100%, got: ${totalPercentage}`);
    }
  }

  static fromDurationAndQuality(
    durationHours: number,
    qualityScore: number,
  ): SleepCycle {
    const totalCycles = Math.round(durationHours / 1.5);

    // Sleep phase distribution based on quality and duration
    let deepSleep: number;
    let remSleep: number;
    let lightSleep: number;
    let awakeTime: number;

    if (qualityScore >= 4) {
      // High quality sleep
      deepSleep = Math.min(25, 15 + (durationHours - 6) * 2);
      remSleep = Math.min(25, 20 + (qualityScore - 3) * 2);
      awakeTime = Math.max(2, 8 - qualityScore);
    } else if (qualityScore >= 3) {
      // Average quality sleep
      deepSleep = Math.min(20, 12 + (durationHours - 6) * 1.5);
      remSleep = Math.min(22, 18 + (qualityScore - 2) * 2);
      awakeTime = Math.max(3, 10 - qualityScore * 2);
    } else {
      // Poor quality sleep
      deepSleep = Math.max(8, 15 - (3 - qualityScore) * 3);
      remSleep = Math.max(12, 20 - (3 - qualityScore) * 4);
      awakeTime = Math.min(15, 5 + (3 - qualityScore) * 3);
    }

    lightSleep = 100 - deepSleep - remSleep - awakeTime;

    const efficiency = Math.min(100, Math.max(50, 100 - awakeTime * 2));

    return new SleepCycle(
      totalCycles,
      lightSleep,
      deepSleep,
      remSleep,
      awakeTime,
      efficiency,
    );
  }

  getDurationMinutes(): number {
    return this.totalCycles * SleepCycle.CYCLE_DURATION_MINUTES;
  }

  getPhaseMinutes(phase: 'light' | 'deep' | 'rem' | 'awake'): number {
    const totalMinutes = this.getDurationMinutes();
    switch (phase) {
      case 'light':
        return (totalMinutes * this.lightSleep) / 100;
      case 'deep':
        return (totalMinutes * this.deepSleep) / 100;
      case 'rem':
        return (totalMinutes * this.remSleep) / 100;
      case 'awake':
        return (totalMinutes * this.awakeTime) / 100;
    }
  }

  isHealthy(): boolean {
    return this.deepSleep >= 13 && this.remSleep >= 15 && this.awakeTime <= 10;
  }

  getQualityScore(): number {
    let score = 0;

    // Deep sleep contribution (25% of score)
    score += Math.min(25, this.deepSleep);

    // REM sleep contribution (25% of score)
    score += Math.min(25, this.remSleep);

    // Efficiency contribution (30% of score)
    score += (this.efficiency * 30) / 100;

    // Awake time penalty (20% of score)
    score += Math.max(0, 20 - this.awakeTime);

    return Math.min(100, Math.max(0, score));
  }
}

// Export interface for tRPC compatibility
export interface SleepCycleData {
  totalCycles: number;
  lightSleep: number;
  deepSleep: number;
  remSleep: number;
  awakeTime: number;
  efficiency: number;
}
