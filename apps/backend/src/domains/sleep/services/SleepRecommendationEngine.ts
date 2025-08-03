/**
 * Sleep Recommendation Engine Service
 * Focused service for generating personalized sleep recommendations
 */

import { SleepCycle } from '../value-objects/SleepCycle.js';
import { SleepDebt } from '../value-objects/SleepDebt.js';
import { CircadianProfile } from '../value-objects/CircadianProfile.js';
import { SleepQuality } from '../value-objects/SleepQuality.js';

export interface SleepRecommendation {
  category:
    | 'duration'
    | 'timing'
    | 'quality'
    | 'consistency'
    | 'environment'
    | 'recovery';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  actions: string[];
  expectedImprovement: string;
  timeToEffect: string;
  scientificBasis?: string;
}

export interface EnvironmentalRecommendations {
  temperature: {
    optimal: string;
    reasoning: string;
    current?: string;
  };
  lighting: {
    optimal: string;
    reasoning: string;
    recommendations: string[];
  };
  noise: {
    optimal: string;
    reasoning: string;
    recommendations: string[];
  };
  humidity: {
    optimal: string;
    reasoning: string;
  };
}

export class SleepRecommendationEngine {
  /**
   * Generate comprehensive sleep recommendations based on multiple factors
   */
  static generateComprehensiveRecommendations(params: {
    sleepQuality: SleepQuality;
    sleepDebt: SleepDebt;
    circadianProfile: CircadianProfile;
    recentSleepCycles: SleepCycle[];
    avgSleepDuration: number;
    targetSleepDuration: number;
    consistencyScore: number;
  }): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];
    const {
      sleepQuality,
      sleepDebt,
      circadianProfile,
      avgSleepDuration,
      targetSleepDuration,
      consistencyScore,
    } = params;

    // Duration recommendations
    recommendations.push(
      ...this.generateDurationRecommendations(
        avgSleepDuration,
        targetSleepDuration,
        sleepDebt,
      ),
    );

    // Quality recommendations
    recommendations.push(...this.generateQualityRecommendations(sleepQuality));

    // Circadian recommendations
    recommendations.push(
      ...this.generateCircadianRecommendations(
        circadianProfile,
        sleepQuality.timing,
      ),
    );

    // Consistency recommendations
    recommendations.push(
      ...this.generateConsistencyRecommendations(consistencyScore),
    );

    // Sleep debt recovery recommendations
    recommendations.push(
      ...this.generateDebtRecoveryRecommendations(sleepDebt),
    );

    // Environmental recommendations
    recommendations.push(
      ...this.generateEnvironmentalRecommendations(sleepQuality.environmental),
    );

    // Sort by priority and return top recommendations
    return this.prioritizeRecommendations(recommendations);
  }

  /**
   * Generate quick wins - recommendations with immediate impact
   */
  static generateQuickWins(params: {
    sleepQuality: SleepQuality;
    circadianProfile: CircadianProfile;
  }): SleepRecommendation[] {
    const { sleepQuality, circadianProfile } = params;
    const quickWins: SleepRecommendation[] = [];

    // Environmental quick fixes
    if (sleepQuality.environmental < 70) {
      quickWins.push({
        category: 'environment',
        priority: 'high',
        title: '3-Minute Bedroom Optimization',
        description: 'Simple environmental changes with immediate impact',
        actions: [
          'Set thermostat to 65-68°F before bedtime',
          'Use blackout curtains or eye mask',
          'Put phone in airplane mode or another room',
          'Use white noise app or earplugs',
        ],
        expectedImprovement: 'Better sleep quality within 1-2 nights',
        timeToEffect: 'Immediate',
        scientificBasis:
          'Environmental factors account for 25% of sleep quality variance',
      });
    }

    // Timing adjustments
    if (sleepQuality.timing < 60) {
      const optimalWindow = circadianProfile.getOptimalBedtimeWindow();
      quickWins.push({
        category: 'timing',
        priority: 'medium',
        title: 'Bedtime Window Optimization',
        description: `Align bedtime with your ${circadianProfile.chronotype} chronotype`,
        actions: [
          `Go to bed between ${optimalWindow.earliest} and ${optimalWindow.latest}`,
          'Set a bedtime alarm 1 hour before target bedtime',
          'Use dim lighting 2 hours before sleep',
        ],
        expectedImprovement: 'Faster sleep onset in 3-5 days',
        timeToEffect: '3-7 days',
        scientificBasis: 'Circadian alignment reduces sleep onset time by 40%',
      });
    }

    // Pre-sleep routine
    if (sleepQuality.efficiency < 80) {
      quickWins.push({
        category: 'quality',
        priority: 'medium',
        title: '15-Minute Wind-Down Routine',
        description: 'Simple routine to improve sleep efficiency',
        actions: [
          'No screens 30 minutes before bed',
          '5 minutes of deep breathing or meditation',
          'Read fiction for 10 minutes',
          'Keep bedroom temperature cool',
        ],
        expectedImprovement: '10-15% improvement in sleep efficiency',
        timeToEffect: '1-2 weeks',
        scientificBasis:
          'Consistent pre-sleep routines improve sleep efficiency by 12-18%',
      });
    }

    return quickWins;
  }

  /**
   * Generate personalized recommendations based on chronotype
   */
  static generateChronotypeRecommendations(
    circadianProfile: CircadianProfile,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];

    if (circadianProfile.isMorningType()) {
      recommendations.push({
        category: 'timing',
        priority: 'medium',
        title: 'Morning Chronotype Optimization',
        description: 'Leverage your natural morning energy peak',
        actions: [
          'Schedule important tasks between 8-11 AM',
          'Get bright light exposure within 30 minutes of waking',
          'Avoid caffeine after 12 PM',
          'Begin wind-down routine 2 hours before bedtime',
          'Exercise in the morning for better evening sleepiness',
        ],
        expectedImprovement: 'Better energy alignment and sleep quality',
        timeToEffect: '1-2 weeks',
        scientificBasis:
          'Morning types show 25% better performance when aligned with circadian rhythm',
      });
    } else if (circadianProfile.isEveningType()) {
      recommendations.push({
        category: 'timing',
        priority: 'medium',
        title: 'Evening Chronotype Optimization',
        description: 'Work with your natural late-night energy',
        actions: [
          'Use light therapy box for 30 minutes in the morning',
          'Schedule demanding tasks for afternoon/evening',
          'Gradually shift bedtime earlier by 15 minutes per week',
          'Consider melatonin supplementation (consult doctor)',
          'Avoid bright screens 2 hours before intended bedtime',
        ],
        expectedImprovement:
          'Easier morning wake-ups and better daytime alertness',
        timeToEffect: '2-4 weeks',
        scientificBasis:
          'Light therapy advances circadian phase by 1-2 hours in evening types',
      });
    }

    return recommendations;
  }

  /**
   * Generate environmental optimization recommendations
   */
  static generateEnvironmentalOptimization(): EnvironmentalRecommendations {
    return {
      temperature: {
        optimal: '65-68°F (18-20°C)',
        reasoning:
          'Core body temperature naturally drops during sleep. A cool environment supports this process.',
        current: undefined,
      },
      lighting: {
        optimal: 'Complete darkness or <0.3 lux',
        reasoning:
          'Light suppresses melatonin production and disrupts circadian rhythm.',
        recommendations: [
          'Use blackout curtains or eye mask',
          'Cover or remove LED lights from electronics',
          'Use red-tinted night lights if needed',
          'Install smart bulbs that dim automatically',
        ],
      },
      noise: {
        optimal: 'Quiet environment (<30 dB) or consistent white noise',
        reasoning:
          'Sudden noise changes can fragment sleep even without full awakening.',
        recommendations: [
          'Use white noise machine or app',
          'Earplugs for urban environments',
          'Sound-absorbing materials (curtains, rugs)',
          'Move bedroom away from street noise if possible',
        ],
      },
      humidity: {
        optimal: '30-50% relative humidity',
        reasoning:
          'Proper humidity prevents airway dryness and maintains comfort throughout the night.',
      },
    };
  }

  private static generateDurationRecommendations(
    avgDuration: number,
    targetDuration: number,
    sleepDebt: SleepDebt,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];
    const difference = targetDuration - avgDuration;

    if (Math.abs(difference) > 0.5) {
      const priority = Math.abs(difference) > 1.5 ? 'high' : 'medium';
      const direction = difference > 0 ? 'increase' : 'decrease';
      const minutes = Math.abs(difference * 60);

      recommendations.push({
        category: 'duration',
        priority,
        title: `${direction === 'increase' ? 'Increase' : 'Reduce'} Sleep Duration`,
        description: `You're averaging ${avgDuration.toFixed(1)} hours vs your ${targetDuration} hour target`,
        actions: [
          `${direction === 'increase' ? 'Move bedtime earlier' : 'Adjust wake time later'} by ${Math.round(minutes)} minutes`,
          direction === 'increase'
            ? 'Establish consistent wind-down routine'
            : 'Optimize sleep efficiency',
          direction === 'increase'
            ? 'Limit evening screen time'
            : 'Ensure bedroom is conducive to quality sleep',
        ],
        expectedImprovement: `${Math.round(minutes)} minutes ${direction === 'increase' ? 'more' : 'better'} sleep`,
        timeToEffect: '1-2 weeks',
        scientificBasis:
          'Gradual schedule adjustments have 80% adherence vs 40% for sudden changes',
      });
    }

    // Add debt-specific duration recommendations
    if (sleepDebt.currentDebt > 1) {
      recommendations.push({
        category: 'recovery',
        priority: sleepDebt.currentDebt > 3 ? 'critical' : 'high',
        title: 'Sleep Debt Recovery Plan',
        description: `Address ${sleepDebt.currentDebt.toFixed(1)} hours of current sleep debt`,
        actions: sleepDebt.getRecoveryRecommendations(),
        expectedImprovement: `Reduce sleep debt by 50% in ${Math.ceil(sleepDebt.recoveryTimeEstimate)} days`,
        timeToEffect: `${Math.ceil(sleepDebt.recoveryTimeEstimate)} days to 2 weeks`,
        scientificBasis:
          'Sleep debt compounds logarithmically - early intervention is most effective',
      });
    }

    return recommendations;
  }

  private static generateQualityRecommendations(
    sleepQuality: SleepQuality,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];
    const weakFactors = sleepQuality.getWeakestFactors();

    for (const { factor, score } of weakFactors) {
      let recommendation: SleepRecommendation;

      switch (factor) {
        case 'efficiency':
          recommendation = {
            category: 'quality',
            priority: score < 50 ? 'high' : 'medium',
            title: 'Improve Sleep Efficiency',
            description: `Current efficiency: ${score}%. Target: 85%+`,
            actions: [
              'Use bed only for sleep and intimacy',
              "Get up if you can't fall asleep within 20 minutes",
              'Practice relaxation techniques before bed',
              'Address anxiety or racing thoughts with journaling',
            ],
            expectedImprovement: '10-15% improvement in sleep efficiency',
            timeToEffect: '2-4 weeks',
            scientificBasis:
              'Sleep restriction therapy improves efficiency in 75% of cases',
          };
          break;

        case 'mood':
          recommendation = {
            category: 'quality',
            priority: 'medium',
            title: 'Address Sleep-Mood Connection',
            description:
              'Poor subjective sleep quality affects next-day mood and performance',
            actions: [
              'Practice gratitude before sleep',
              'Address stressors with evening journaling',
              'Consider meditation or mindfulness practice',
              'Maintain consistent sleep schedule for mood stability',
            ],
            expectedImprovement: 'Better mood and daytime functioning',
            timeToEffect: '1-2 weeks',
            scientificBasis:
              'Sleep quality and mood have bidirectional relationship - improving one helps both',
          };
          break;

        default:
          continue;
      }

      recommendations.push(recommendation);
    }

    return recommendations;
  }

  private static generateCircadianRecommendations(
    circadianProfile: CircadianProfile,
    timingScore: number,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];

    if (timingScore < 70) {
      recommendations.push({
        category: 'timing',
        priority: 'medium',
        title: 'Circadian Rhythm Alignment',
        description: `Optimize for your ${circadianProfile.chronotype} chronotype`,
        actions: circadianProfile.getRecommendations(),
        expectedImprovement:
          'Faster sleep onset and improved morning alertness',
        timeToEffect: '2-3 weeks',
        scientificBasis:
          'Circadian alignment reduces sleep onset time by 30% on average',
      });
    }

    return recommendations;
  }

  private static generateConsistencyRecommendations(
    consistencyScore: number,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];

    if (consistencyScore < 70) {
      recommendations.push({
        category: 'consistency',
        priority: consistencyScore < 50 ? 'high' : 'medium',
        title: 'Improve Sleep Schedule Consistency',
        description:
          'Irregular sleep times disrupt circadian rhythm and reduce sleep quality',
        actions: [
          'Set same bedtime and wake time every day (including weekends)',
          'Use smart alarm to maintain schedule',
          'Limit weekend sleep-ins to 1 hour maximum',
          'Create bedtime routine to cue your body for sleep',
        ],
        expectedImprovement: 'Better sleep quality and daytime alertness',
        timeToEffect: '2-3 weeks',
        scientificBasis:
          'Sleep schedule consistency is more important than duration for many outcomes',
      });
    }

    return recommendations;
  }

  private static generateDebtRecoveryRecommendations(
    sleepDebt: SleepDebt,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];
    const strategy = sleepDebt.getRecoveryStrategy();

    if (sleepDebt.currentDebt > 1) {
      recommendations.push({
        category: 'recovery',
        priority:
          sleepDebt.getSeverityLevel() === 'severe' ? 'critical' : 'high',
        title: `Sleep Debt Recovery: ${strategy.replace('_', ' ').toUpperCase()}`,
        description: `Current debt: ${sleepDebt.currentDebt.toFixed(1)} hours. Severity: ${sleepDebt.getSeverityLevel()}`,
        actions: sleepDebt.getRecoveryRecommendations(),
        expectedImprovement: `Reduce sleep debt by 70% in ${Math.ceil(sleepDebt.recoveryTimeEstimate)} days`,
        timeToEffect: `${Math.ceil(sleepDebt.recoveryTimeEstimate)} days`,
        scientificBasis:
          'Sleep debt affects cognitive function within 24 hours and compounds exponentially',
      });
    }

    return recommendations;
  }

  private static generateEnvironmentalRecommendations(
    environmentalScore: number,
  ): SleepRecommendation[] {
    const recommendations: SleepRecommendation[] = [];

    if (environmentalScore < 70) {
      recommendations.push({
        category: 'environment',
        priority: 'medium',
        title: 'Optimize Sleep Environment',
        description: 'Environmental factors significantly impact sleep quality',
        actions: [
          'Maintain bedroom temperature between 65-68°F',
          'Ensure complete darkness or use blackout curtains',
          'Minimize noise or use consistent white noise',
          'Keep humidity between 30-50%',
          'Remove electronic devices or use night mode',
        ],
        expectedImprovement: 'Up to 20% improvement in sleep quality',
        timeToEffect: 'Immediate to 1 week',
        scientificBasis:
          'Environmental optimization can improve sleep quality by 15-25%',
      });
    }

    return recommendations;
  }

  private static prioritizeRecommendations(
    recommendations: SleepRecommendation[],
  ): SleepRecommendation[] {
    const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };

    return recommendations
      .sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority])
      .slice(0, 8); // Return top 8 recommendations to avoid overwhelming user
  }
}
