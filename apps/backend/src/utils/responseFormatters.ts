/**
 * Response Formatting Utilities
 *
 * Extracted from massive route handlers to standardize API responses
 * and improve maintainability. Each function handles specific response formatting.
 */

import type { SleepProfile } from '@prisma/client';

// ============================================================================
// RESPONSE METADATA UTILITIES
// ============================================================================

/**
 * Create standard metadata for profile responses
 * @param profile Sleep profile data
 * @returns Standardized metadata object
 */
export function createProfileMetadata(profile: SleepProfile) {
  return {
    profileCompleteness: calculateProfileCompleteness(profile),
    lastAnalysisDate: profile.updatedAt,
    dataQuality: assessDataQuality(profile),
  };
}

/**
 * Create metadata for sleep analytics responses
 * @param timeframe Analysis timeframe
 * @param dataPoints Number of data points analyzed
 * @returns Analytics metadata
 */
export function createAnalyticsMetadata(timeframe: string, dataPoints: number) {
  return {
    timeframe,
    analysisDate: new Date().toISOString(),
    dataPoints,
    confidenceLevel:
      dataPoints >= 7 ? 'high' : dataPoints >= 3 ? 'medium' : 'low',
  };
}

/**
 * Create pagination metadata
 * @param total Total items
 * @param limit Items per page
 * @param offset Current offset
 * @returns Pagination metadata
 */
export function createPaginationMetadata(
  total: number,
  limit: number,
  offset: number,
) {
  return {
    total,
    limit,
    offset,
    hasNext: offset + limit < total,
    hasPrev: offset > 0,
  };
}

// ============================================================================
// ALARM RESPONSE FORMATTERS
// ============================================================================

/**
 * Format alarm response with comprehensive data
 * @param alarmResult Alarm service result
 * @returns Formatted alarm response
 */
export function formatAlarmResponse(alarmResult: {
  alarmId: string;
  targetWakeTime: string | Date;
  optimalBedtime: string | Date;
  earliestWakeTime: string | Date;
  bedtimeReminder: string | Date;
  smartWakeWindow: number;
  alarmType: string;
  confidence: number;
  analysis: {
    targetDuration: number;
    sleepCycles: number;
    sleepOnsetTime: number;
    circadianAlignment: number;
    debtRecovery: number;
  };
  recommendations: string[];
}) {
  return {
    alarm: {
      id: alarmResult.alarmId,
      targetWakeTime: alarmResult.targetWakeTime,
      optimalBedtime: alarmResult.optimalBedtime,
      earliestWakeTime: alarmResult.earliestWakeTime,
      bedtimeReminder: alarmResult.bedtimeReminder,
      smartWakeWindow: alarmResult.smartWakeWindow,
      alarmType: alarmResult.alarmType,
      confidence: alarmResult.confidence,
    },
    sleepWindow: {
      duration: alarmResult.analysis.targetDuration,
      sleepCycles: alarmResult.analysis.sleepCycles,
      sleepOnsetTime: alarmResult.analysis.sleepOnsetTime,
      circadianAlignment: alarmResult.analysis.circadianAlignment,
    },
    recommendations: alarmResult.recommendations,
    insights: generateAlarmInsights({
      analysis: alarmResult.analysis,
      smartWakeWindow: alarmResult.smartWakeWindow,
    }),
  };
}

/**
 * Generate insights for alarm responses
 * @param alarmResult Alarm analysis result
 * @returns Array of insight strings
 */
function generateAlarmInsights(alarmResult: {
  analysis: {
    sleepCycles: number;
    debtRecovery: number;
  };
  smartWakeWindow: number;
}): string[] {
  return [
    `Optimal bedtime calculated based on ${alarmResult.analysis.sleepCycles} sleep cycles`,
    alarmResult.analysis.debtRecovery > 0
      ? `This alarm includes ${alarmResult.analysis.debtRecovery.toFixed(1)} hours of sleep debt recovery`
      : 'Sleep timing optimized for your natural circadian rhythm',
    `Smart wake window allows for natural light sleep awakening within ${alarmResult.smartWakeWindow} minutes`,
  ];
}

// ============================================================================
// SESSION RESPONSE FORMATTERS
// ============================================================================

/**
 * Format sleep session response with analysis
 * @param sessionResult Session service result
 * @param sessionData Original session data
 * @returns Formatted session response
 */
export function formatSessionResponse(
  sessionResult: {
    sessionId: string;
    duration: number;
    sleepCycles: number;
    sleepEfficiency: number;
    qualityFactors: string[];
    insights: string[];
  },
  sessionData: {
    qualityScore: number;
    moodRating: number;
    energyLevel: number;
  },
) {
  return {
    session: {
      id: sessionResult.sessionId,
      duration: sessionResult.duration,
      quality: sessionData.qualityScore,
      mood: sessionData.moodRating,
      energy: sessionData.energyLevel,
    },
    sleepMetrics: {
      sleepCycles: sessionResult.sleepCycles,
      sleepEfficiency: sessionResult.sleepEfficiency,
      qualityFactors: sessionResult.qualityFactors,
    },
    insights: sessionResult.insights,
    recommendations: generateSessionRecommendations(sessionResult, sessionData),
  };
}

/**
 * Generate recommendations for sleep sessions
 * @param sessionResult Session analysis result
 * @param sessionData Original session data
 * @returns Array of recommendation strings
 */
function generateSessionRecommendations(
  sessionResult: { duration?: number },
  sessionData: { qualityScore?: number },
): string[] {
  return [
    sessionResult.duration && sessionResult.duration < 7
      ? 'Consider going to bed earlier to reach 7-9 hours of sleep'
      : 'Good sleep duration achieved',
    sessionData.qualityScore && sessionData.qualityScore >= 4
      ? 'Excellent sleep quality! Keep up the good habits.'
      : 'Focus on sleep environment and pre-bedtime routine improvements',
  ];
}

// ============================================================================
// TREND CALCULATION UTILITIES
// ============================================================================

/**
 * Calculate trend from values array
 * @param values Array of numeric values
 * @returns Trend object with direction and magnitude
 */
export function calculateTrend(values: number[]): {
  direction: 'improving' | 'declining' | 'stable';
  magnitude: number;
} {
  if (values.length < 2) return { direction: 'stable', magnitude: 0 };

  const recent = values.slice(0, Math.ceil(values.length / 2));
  const older = values.slice(Math.ceil(values.length / 2));

  const recentAvg = recent.reduce((sum, val) => sum + val, 0) / recent.length;
  const olderAvg = older.reduce((sum, val) => sum + val, 0) / older.length;

  const diff = recentAvg - olderAvg;
  const magnitude = (Math.abs(diff) / olderAvg) * 100;

  if (Math.abs(diff) < 0.1) return { direction: 'stable', magnitude };
  return { direction: diff > 0 ? 'improving' : 'declining', magnitude };
}

/**
 * Calculate overall sleep score from analytics
 * @param analytics Analytics data object
 * @returns Overall sleep score (0-100)
 */
export function calculateOverallSleepScore(
  analytics: Record<string, unknown>,
): number {
  const overview = analytics.overview as Record<string, unknown> | undefined;
  const consistency = analytics.consistency as
    | Record<string, unknown>
    | undefined;
  const sleepDebt = analytics.sleepDebt as Record<string, unknown> | undefined;

  const factors = [
    ((typeof overview?.avgDuration === 'number' ? overview.avgDuration : 0) /
      8) *
      25, // Duration factor (25%)
    ((typeof overview?.avgQuality === 'number' ? overview.avgQuality : 0) / 5) *
      25, // Quality factor (25%)
    ((typeof overview?.avgEfficiency === 'number'
      ? overview.avgEfficiency
      : 0) /
      85) *
      20, // Efficiency factor (20%)
    ((typeof consistency?.consistency === 'number'
      ? consistency.consistency
      : 0) /
      100) *
      15, // Consistency factor (15%)
    (Math.max(
      0,
      100 -
        (typeof sleepDebt?.currentDebt === 'number'
          ? sleepDebt.currentDebt
          : 0) *
          10,
    ) /
      100) *
      15, // Sleep debt factor (15%)
  ];

  return Math.min(
    100,
    factors.reduce((sum, score) => sum + score, 0),
  );
}

// ============================================================================
// INSIGHT FORMATTING UTILITIES
// ============================================================================

/**
 * Categorize insight by type
 * @param type Insight type string
 * @returns Human-readable category
 */
export function categorizeInsight(type: string): string {
  const categoryMap: Record<string, string> = {
    pattern: 'Sleep Patterns',
    debt: 'Sleep Debt',
    improvement: 'Progress',
    concern: 'Health Alert',
    circadian: 'Circadian Rhythm',
    efficiency: 'Sleep Quality',
  };
  return categoryMap[type] ?? 'General';
}

/**
 * Calculate insight urgency level
 * @param insight Insight object
 * @returns Urgency level
 */
export function calculateInsightUrgency(
  insight: Record<string, unknown>,
): 'low' | 'medium' | 'high' {
  if (insight.type === 'concern' || insight.type === 'debt') return 'high';
  if (insight.type === 'circadian' || insight.type === 'efficiency')
    return 'medium';
  return 'low';
}

/**
 * Assess implementation difficulty for insights
 * @param insight Insight object
 * @returns Difficulty level
 */
export function assessImplementationDifficulty(
  insight: Record<string, unknown>,
): 'easy' | 'moderate' | 'challenging' {
  if (insight.actionable === false) return 'challenging';
  if (insight.type === 'improvement') return 'easy';
  return 'moderate';
}

// ============================================================================
// RECOMMENDATION UTILITIES
// ============================================================================

/**
 * Generate personalized tips based on insights
 * @param insights Array of insight objects
 * @returns Array of personalized tip strings
 */
export function generatePersonalizedTips(
  insights: Record<string, unknown>[],
): string[] {
  const tips = [
    'Keep your bedroom cool (65-68°F) for optimal sleep',
    'Use blackout curtains or an eye mask to block light',
    'Avoid caffeine 6 hours before bedtime',
    'Create a consistent bedtime routine',
    'Get morning sunlight exposure to regulate circadian rhythm',
  ];

  // Customize based on insights
  if (insights.some(i => i.type === 'circadian')) {
    tips.push(
      'Try light therapy in the morning to improve circadian alignment',
    );
  }

  if (insights.some(i => i.type === 'debt')) {
    tips.push(
      'Gradually extend your sleep by 15 minutes each night to recover sleep debt',
    );
  }

  return tips.slice(0, 5); // Return top 5 tips
}

/**
 * Create action plan from recommendations
 * @param recommendations Array of recommendation objects
 * @returns Structured action plan
 */
export function createActionPlan(
  recommendations: Record<string, unknown>[],
): Record<string, unknown> {
  const highPriority = recommendations
    .filter(r => r.priority === 'high')
    .slice(0, 2);
  const mediumPriority = recommendations
    .filter(r => r.priority === 'medium')
    .slice(0, 3);

  return {
    immediate: highPriority.map(r => r.title ?? r.description),
    thisWeek: mediumPriority.map(r => r.title ?? r.description),
    thisMonth: [
      'Track sleep consistently for better insights',
      'Establish optimal sleep environment',
    ],
    timeline: {
      week1: 'Focus on sleep schedule consistency',
      week2: 'Optimize sleep environment',
      week3: 'Implement advanced sleep hygiene',
      week4: 'Review and adjust based on results',
    },
  };
}

// ============================================================================
// HELPER FUNCTIONS (imported from validation for consistency)
// ============================================================================

function calculateProfileCompleteness(profile: SleepProfile): number {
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

function assessDataQuality(
  profile: SleepProfile,
): 'excellent' | 'good' | 'fair' | 'poor' {
  const completeness = calculateProfileCompleteness(profile);
  if (completeness >= 90) return 'excellent';
  if (completeness >= 70) return 'good';
  if (completeness >= 50) return 'fair';
  return 'poor';
}
