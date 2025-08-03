/**
 * Sleep Quality Value Object
 * Represents comprehensive sleep quality factors and scoring
 */

export class SleepQuality {
  private static readonly FACTOR_WEIGHTS = {
    duration: 0.25,
    consistency: 0.2,
    timing: 0.15,
    efficiency: 0.15,
    recovery: 0.1,
    environmental: 0.1,
    mood: 0.05,
  };

  constructor(
    public readonly duration: number, // 0-100
    public readonly consistency: number, // 0-100
    public readonly timing: number, // 0-100
    public readonly efficiency: number, // 0-100
    public readonly recovery: number, // 0-100
    public readonly environmental: number, // 0-100
    public readonly mood: number, // 0-100
  ) {
    this.validate();
  }

  private validate(): void {
    const factors = [
      this.duration,
      this.consistency,
      this.timing,
      this.efficiency,
      this.recovery,
      this.environmental,
      this.mood,
    ];

    for (const factor of factors) {
      if (factor < 0 || factor > 100) {
        throw new Error(
          `Quality factor must be between 0 and 100, got: ${factor}`,
        );
      }
    }
  }

  static create(params: {
    actualDuration: number;
    targetDuration: number;
    bedtimeConsistency: number;
    circadianAlignment: number;
    sleepEfficiency: number;
    sleepDebtScore: number;
    environmentalScore: number;
    moodScore: number;
  }): SleepQuality {
    const {
      actualDuration,
      targetDuration,
      bedtimeConsistency,
      circadianAlignment,
      sleepEfficiency,
      sleepDebtScore,
      environmentalScore,
      moodScore,
    } = params;

    // Duration factor: optimal 7-9 hours, penalize deviations
    const durationFactor = this.calculateDurationFactor(
      actualDuration,
      targetDuration,
    );

    // Consistency factor: based on bedtime/wake time variation
    const consistencyFactor = Math.max(0, Math.min(100, bedtimeConsistency));

    // Timing factor: based on circadian alignment
    const timingFactor = Math.max(0, Math.min(100, circadianAlignment));

    // Efficiency factor: time asleep vs time in bed
    const efficiencyFactor = Math.max(0, Math.min(100, sleepEfficiency));

    // Recovery factor: based on sleep debt
    const recoveryFactor = Math.max(0, Math.min(100, sleepDebtScore));

    // Environmental factor: room conditions
    const environmentalFactor = Math.max(0, Math.min(100, environmentalScore));

    // Mood factor: subjective sleep quality
    const moodFactor = Math.max(0, Math.min(100, moodScore));

    return new SleepQuality(
      durationFactor,
      consistencyFactor,
      timingFactor,
      efficiencyFactor,
      recoveryFactor,
      environmentalFactor,
      moodFactor,
    );
  }

  private static calculateDurationFactor(
    actual: number,
    target: number,
  ): number {
    const difference = Math.abs(actual - target);

    // Optimal range around target (±30 minutes)
    if (difference <= 0.5) {
      return 100;
    }

    // Good range (±1 hour)
    if (difference <= 1.0) {
      return 85;
    }

    // Acceptable range (±2 hours)
    if (difference <= 2.0) {
      return 70 - (difference - 1.0) * 15;
    }

    // Poor range (>2 hours difference)
    return Math.max(0, 40 - (difference - 2.0) * 10);
  }

  getOverallScore(): number {
    const weights = SleepQuality.FACTOR_WEIGHTS;

    return Math.round(
      this.duration * weights.duration +
        this.consistency * weights.consistency +
        this.timing * weights.timing +
        this.efficiency * weights.efficiency +
        this.recovery * weights.recovery +
        this.environmental * weights.environmental +
        this.mood * weights.mood,
    );
  }

  getGrade(): 'A' | 'B' | 'C' | 'D' | 'F' {
    const score = this.getOverallScore();

    if (score >= 90) return 'A';
    if (score >= 80) return 'B';
    if (score >= 70) return 'C';
    if (score >= 60) return 'D';
    return 'F';
  }

  getWeakestFactors(): Array<{ factor: string; score: number }> {
    const factors = [
      { factor: 'duration', score: this.duration },
      { factor: 'consistency', score: this.consistency },
      { factor: 'timing', score: this.timing },
      { factor: 'efficiency', score: this.efficiency },
      { factor: 'recovery', score: this.recovery },
      { factor: 'environmental', score: this.environmental },
      { factor: 'mood', score: this.mood },
    ];

    return factors
      .filter(f => f.score < 70)
      .sort((a, b) => a.score - b.score)
      .slice(0, 3);
  }

  getImprovementRecommendations(): string[] {
    const recommendations: string[] = [];
    const weakFactors = this.getWeakestFactors();

    for (const { factor } of weakFactors) {
      switch (factor) {
        case 'duration':
          recommendations.push(
            'Aim for 7-9 hours of sleep by adjusting bedtime',
          );
          break;
        case 'consistency':
          recommendations.push(
            'Maintain consistent sleep and wake times daily',
          );
          break;
        case 'timing':
          recommendations.push(
            'Align sleep schedule with your natural circadian rhythm',
          );
          break;
        case 'efficiency':
          recommendations.push(
            'Improve sleep hygiene to reduce time awake in bed',
          );
          break;
        case 'recovery':
          recommendations.push(
            'Address sleep debt with gradual schedule adjustments',
          );
          break;
        case 'environmental':
          recommendations.push(
            'Optimize bedroom temperature, lighting, and noise levels',
          );
          break;
        case 'mood':
          recommendations.push(
            'Focus on stress management and relaxation before bed',
          );
          break;
      }
    }

    return recommendations;
  }

  isHealthy(): boolean {
    return this.getOverallScore() >= 70;
  }

  toJSON() {
    return {
      duration: this.duration,
      consistency: this.consistency,
      timing: this.timing,
      efficiency: this.efficiency,
      recovery: this.recovery,
      environmental: this.environmental,
      mood: this.mood,
      overallScore: this.getOverallScore(),
      grade: this.getGrade(),
    };
  }
}

// Export interface for tRPC compatibility
export interface SleepQualityFactors {
  duration: number;
  consistency: number;
  timing: number;
  efficiency: number;
  recovery: number;
  environmental: number;
  mood: number;
}
