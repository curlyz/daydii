/**
 * Validation Utilities for Sleep Intelligence
 *
 * Extracted from massive route handlers to improve maintainability
 * and reusability. Each function handles a specific validation concern.
 */

import type { SleepProfile, SmartAlarm } from '@prisma/client';

// ============================================================================
// PROFILE VALIDATION UTILITIES
// ============================================================================

/**
 * Calculate profile completeness score
 * @param profile Sleep profile to analyze
 * @returns Completeness percentage (0-100)
 */
export function calculateProfileCompleteness(profile: SleepProfile): number {
  const factors = [
    profile.targetSleepDuration ? 20 : 0,
    profile.targetBedtime ? 15 : 0,
    profile.targetWakeTime ? 15 : 0,
    profile.smartAlarmWindow ? 10 : 0,
    profile.preferences ? 15 : 0,
    profile.learningData ? 25 : 0,
  ];
  return factors.reduce((sum, score) => sum + score, 0);
}

/**
 * Assess overall data quality based on completeness
 * @param profile Sleep profile to assess
 * @returns Quality rating
 */
export function assessDataQuality(
  profile: SleepProfile,
): 'excellent' | 'good' | 'fair' | 'poor' {
  const completeness = calculateProfileCompleteness(profile);
  if (completeness >= 90) return 'excellent';
  if (completeness >= 70) return 'good';
  if (completeness >= 50) return 'fair';
  return 'poor';
}

/**
 * Calculate bedtime adjustment impact
 * @param profileData Updated profile data
 * @returns Human-readable bedtime adjustment description
 */
export function calculateBedtimeAdjustment(profileData: SleepProfile): string {
  if (!profileData.targetBedtime) return 'No change';
  // This would compare with current bedtime in a real implementation
  return 'Bedtime optimized for better sleep cycles';
}

/**
 * Assess goal achievability based on sleep duration target
 * @param profileData Profile data to assess
 * @returns Goal achievability rating
 */
export function assessGoalAchievability(
  profileData: SleepProfile,
): 'realistic' | 'challenging' | 'ambitious' {
  if (!profileData.targetSleepDuration) return 'realistic';
  const duration =
    typeof profileData.targetSleepDuration === 'string'
      ? parseFloat(profileData.targetSleepDuration)
      : Number(profileData.targetSleepDuration);
  if (duration >= 7 && duration <= 9) return 'realistic';
  if (duration >= 6 && duration <= 10) return 'challenging';
  return 'ambitious';
}

/**
 * Calculate circadian rhythm alignment score
 * @param profileData Profile data to analyze
 * @returns Alignment score (0-1)
 */
export function calculateCircadianAlignment(profileData: SleepProfile): number {
  // Simplified calculation - would be more sophisticated in production
  const bedtime = profileData.targetBedtime;
  if (!bedtime) return 0.7;
  const bedtimeHour = parseInt(bedtime.split(':')[0] ?? '22');
  if (bedtimeHour >= 21 && bedtimeHour <= 23) return 0.9;
  if (bedtimeHour >= 20 && bedtimeHour <= 24) return 0.7;
  return 0.5;
}

// ============================================================================
// ALARM VALIDATION UTILITIES
// ============================================================================

/**
 * Calculate alarm consistency score based on wake time variance
 * @param alarms Array of smart alarms
 * @returns Consistency score (0-100)
 */
export function calculateAlarmConsistency(alarms: SmartAlarm[]): number {
  if (alarms.length === 0) return 0;

  // Calculate variance in wake times
  const wakeTimes = alarms.map(
    a =>
      new Date(a.targetWakeTime).getHours() * 60 +
      new Date(a.targetWakeTime).getMinutes(),
  );
  const mean =
    wakeTimes.reduce((sum, time) => sum + time, 0) / wakeTimes.length;
  const variance =
    wakeTimes.reduce((sum, time) => sum + Math.pow(time - mean, 2), 0) /
    wakeTimes.length;
  const stdDev = Math.sqrt(variance);

  // Convert to consistency score (lower variance = higher consistency)
  return Math.max(0, 100 - stdDev);
}

/**
 * Generate alarm recommendations based on patterns
 * @param alarms Array of user's alarms
 * @returns Array of recommendation strings
 */
export function generateAlarmRecommendations(alarms: SmartAlarm[]): string[] {
  const recommendations = [];

  if (alarms.length === 0) {
    recommendations.push(
      'Set your first smart alarm to optimize your sleep schedule',
    );
  } else {
    const consistency = calculateAlarmConsistency(alarms);
    if (consistency < 70) {
      recommendations.push(
        'Try to maintain more consistent wake times for better circadian rhythm',
      );
    }

    const weekendAlarms = alarms.filter(a => {
      const day = new Date(a.targetWakeTime).getDay();
      return day === 0 || day === 6;
    });

    if (weekendAlarms.length === 0) {
      recommendations.push(
        'Consider setting weekend alarms to maintain sleep consistency',
      );
    }
  }

  return recommendations;
}

// ============================================================================
// SESSION VALIDATION UTILITIES
// ============================================================================

/**
 * Calculate sleep efficiency from bedtime and wake time
 * @param bedtime Bedtime as Date
 * @param wakeTime Wake time as Date
 * @returns Sleep efficiency percentage
 */
export function calculateSleepEfficiency(
  bedtime: Date,
  wakeTime: Date,
): number {
  const timeInBed = (wakeTime.getTime() - bedtime.getTime()) / (1000 * 60 * 60);
  const assumedSleepTime = timeInBed * 0.9; // 90% efficiency baseline
  return Math.min((assumedSleepTime / timeInBed) * 100, 100);
}

/**
 * Calculate data completeness for a sleep session
 * @param sessionData Session data to analyze
 * @returns Completeness percentage
 */
export function calculateSessionDataCompleteness(
  sessionData: Record<string, unknown>,
): number {
  const fields = [
    'bedtime',
    'wakeTime',
    'qualityScore',
    'moodRating',
    'energyLevel',
    'notes',
    'environmentalFactors',
  ];

  const completedFields = fields.filter(
    field => sessionData[field] !== undefined && sessionData[field] !== null,
  );
  return (completedFields.length / fields.length) * 100;
}

/**
 * Assess data quality for multiple sessions
 * @param sessions Array of session data
 * @returns Quality rating
 */
export function assessSessionDataQuality(
  sessions: Record<string, unknown>[],
): 'excellent' | 'good' | 'fair' | 'poor' {
  if (sessions.length === 0) return 'poor';

  const completeSessions = sessions.filter(
    s => s.bedtime && s.wakeTime && s.qualityScore,
  );
  const completenessRatio = completeSessions.length / sessions.length;

  if (completenessRatio >= 0.9) return 'excellent';
  if (completenessRatio >= 0.7) return 'good';
  if (completenessRatio >= 0.5) return 'fair';
  return 'poor';
}

// ============================================================================
// ENVIRONMENTAL VALIDATION UTILITIES
// ============================================================================

/**
 * Calculate environment score from multiple factors
 * @param factors Environmental factors object
 * @returns Environment score (1-5)
 */
export function calculateEnvironmentScore(
  factors: Record<string, unknown>,
): number {
  if (!factors) return 3;

  let score = 0;
  let count = 0;

  if (factors.roomTemperature && typeof factors.roomTemperature === 'number') {
    // Optimal range 65-68°F
    score +=
      factors.roomTemperature >= 65 && factors.roomTemperature <= 68 ? 5 : 3;
    count++;
  }

  if (factors.roomNoise) {
    const noiseScores = { silent: 5, quiet: 4, moderate: 2, loud: 1 };
    score += noiseScores[factors.roomNoise as keyof typeof noiseScores] ?? 3;
    count++;
  }

  if (factors.roomLight) {
    const lightScores = { dark: 5, dim: 3, bright: 1 };
    score += lightScores[factors.roomLight as keyof typeof lightScores] ?? 3;
    count++;
  }

  if (factors.mattressComfort && typeof factors.mattressComfort === 'number') {
    score += factors.mattressComfort;
    count++;
  }

  return count > 0 ? score / count : 3;
}

/**
 * Calculate assessment completeness for quality assessments
 * @param assessmentData Assessment data to analyze
 * @returns Completeness percentage
 */
export function calculateAssessmentCompleteness(
  assessmentData: Record<string, unknown>,
): number {
  const requiredFields = ['qualityScore', 'moodRating', 'energyLevel'];
  const optionalFields = [
    'cognitiveFunction',
    'physicalFeeling',
    'stressLevel',
    'notes',
    'factors',
  ];

  const completedRequired = requiredFields.filter(
    field => assessmentData[field] !== undefined,
  ).length;
  const completedOptional = optionalFields.filter(
    field => assessmentData[field] !== undefined,
  ).length;

  const requiredScore = (completedRequired / requiredFields.length) * 70;
  const optionalScore = (completedOptional / optionalFields.length) * 30;

  return requiredScore + optionalScore;
}
