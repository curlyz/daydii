/**
 * Comprehensive Sleep Intelligence Zod Schemas - Enterprise Grade Type Safety
 *
 * Complete validation schemas for:
 * - Sleep profile management with circadian rhythm optimization
 * - Smart alarm creation and management
 * - Sleep session tracking with quality metrics
 * - Analytics and insights with behavioral psychology
 * - Environmental optimization and quality assessment
 * - Real-time notifications and bedtime reminders
 */

import { z } from 'zod';

// ============================================================================
// CORE ENUMS AND TYPES
// ============================================================================

export const chronotypeSchema = z.enum([
  'extreme_morning',
  'moderate_morning',
  'slight_morning',
  'intermediate',
  'slight_evening',
  'moderate_evening',
  'extreme_evening',
]);

export const alarmTypeSchema = z.enum([
  'smart',
  'standard',
  'gradual_light',
  'sound_therapy',
  'vibration_only',
]);

export const environmentalLevelSchema = z.enum([
  'too_bright',
  'optimal',
  'too_dark',
  'too_hot',
  'too_cold',
  'too_loud',
  'too_quiet',
  'too_dry',
  'too_humid',
]);

export const difficultySchema = z.enum(['easy', 'medium', 'hard']);
export const prioritySchema = z.enum(['low', 'medium', 'high']);
export const timeframeSchema = z.enum(['week', 'month', 'quarter', 'year']);

// ============================================================================
// SLEEP PROFILE SCHEMAS
// ============================================================================

export const sleepPreferencesSchema = z.object({
  soundFile: z.string().max(100).optional(),
  volume: z.number().min(0).max(100).default(50),
  vibrate: z.boolean().default(true),
  gradualWakeup: z.boolean().default(true),
  smartSnooze: z.boolean().default(false),
  communityAccountability: z.boolean().default(false),
  lightTherapy: z.boolean().default(false),
  aromatherapy: z.boolean().default(false),
});

export const environmentalPreferencesSchema = z.object({
  lightExposure: z.enum(['too_bright', 'optimal', 'too_dark']).optional(),
  temperature: z.enum(['too_hot', 'optimal', 'too_cold']).optional(),
  noise: z.enum(['too_loud', 'optimal', 'too_quiet']).optional(),
  humidity: z.enum(['too_dry', 'optimal', 'too_humid']).optional(),
  idealTemperature: z.number().min(60).max(80).optional(), // Fahrenheit
  preferredSounds: z.array(z.string()).optional(),
  lightingPreference: z.enum(['blackout', 'dim', 'natural']).optional(),
});

export const sleepGoalsSchema = z
  .array(
    z.enum([
      'improve_duration',
      'better_quality',
      'consistent_schedule',
      'reduce_sleep_debt',
      'optimize_circadian',
      'reduce_stress',
      'better_energy',
      'weight_management',
      'cognitive_performance',
      'athletic_recovery',
    ]),
  )
  .max(5);

export const createSleepProfileSchema = z.object({
  targetSleepDuration: z.number().min(4).max(12).default(8),
  targetBedtime: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/),
  targetWakeTime: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/),
  smartAlarmWindow: z.number().int().min(5).max(60).default(30),
  isSmartAlarmEnabled: z.boolean().default(true),
  chronotype: chronotypeSchema.optional(),
  preferences: sleepPreferencesSchema.optional(),
  goals: sleepGoalsSchema.optional(),
  environmentalPreferences: environmentalPreferencesSchema.optional(),
  healthConditions: z.array(z.string()).optional(),
  medications: z.array(z.string()).optional(),
});

export const updateSleepProfileSchema = createSleepProfileSchema.partial();

// ============================================================================
// SMART ALARM SCHEMAS
// ============================================================================

export const vibrationPatternSchema = z.enum([
  'gentle',
  'normal',
  'strong',
  'escalating',
]);

export const createSmartAlarmSchema = z.object({
  targetWakeTime: z.string().datetime(),
  bedtimeReminder: z.boolean().default(true),
  allowWeekendMode: z.boolean().default(false),
  prioritizeRecovery: z.boolean().default(false),
  environmentalOptimization: z.boolean().default(true),
  alarmType: alarmTypeSchema.default('smart'),
  alarmSound: z.string().max(100).optional(),
  volume: z.number().min(0).max(100).default(50),
  vibrationPattern: vibrationPatternSchema.default('normal'),
  gradualWakeup: z.boolean().default(true),
  smartSnoozeEnabled: z.boolean().default(false),
  maxSnoozeCount: z.number().int().min(0).max(5).default(3),
  preWakeActivities: z.array(z.string()).optional(),
  notes: z.string().max(500).optional(),
  isRecurring: z.boolean().default(false),
  recurringDays: z.array(z.number().int().min(0).max(6)).optional(), // 0=Sunday
});

export const updateSmartAlarmSchema = z.object({
  targetWakeTime: z.string().datetime().optional(),
  bedtimeReminder: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
  alarmType: alarmTypeSchema.optional(),
  preferences: z
    .object({
      soundFile: z.string().max(100).optional(),
      volume: z.number().min(0).max(100).optional(),
      vibrate: z.boolean().optional(),
      snoozeCount: z.number().int().min(0).max(5).optional(),
      vibrationPattern: vibrationPatternSchema.optional(),
    })
    .optional(),
});

export const alarmFiltersSchema = z.object({
  includeInactive: z.boolean().default(false),
  alarmType: alarmTypeSchema.optional(),
  dateRange: z
    .object({
      startDate: z.string().datetime().optional(),
      endDate: z.string().datetime().optional(),
    })
    .optional(),
});

// ============================================================================
// SLEEP SESSION SCHEMAS
// ============================================================================

export const environmentalFactorsSchema = z.object({
  lightExposure: z.enum(['too_bright', 'optimal', 'too_dark']).optional(),
  temperature: z.enum(['too_hot', 'optimal', 'too_cold']).optional(),
  noise: z.enum(['too_loud', 'optimal', 'too_quiet']).optional(),
  humidity: z.enum(['too_dry', 'optimal', 'too_humid']).optional(),
  roomTemperature: z.number().optional(),
  mattressComfort: z.number().int().min(1).max(5).optional(),
  partnerDisturbance: z.boolean().optional(),
  petDisturbance: z.boolean().optional(),
  outsideNoise: z.boolean().optional(),
  screenTimeBeforeBed: z.number().min(0).max(300).optional(), // minutes
});

export const lifestyleFactorsSchema = z.object({
  caffeineIntake: z.number().min(0).max(1000).optional(), // mg
  alcoholIntake: z.number().min(0).max(20).optional(), // standard drinks
  exerciseHours: z.number().min(0).max(24).optional(),
  stressLevel: z.number().int().min(1).max(5).optional(),
  mealTiming: z.string().optional(), // hours before bed
  medicationTaken: z.boolean().optional(),
  supplements: z.array(z.string()).optional(),
});

export const createSleepSessionSchema = z.object({
  bedtime: z.string().datetime(),
  wakeTime: z.string().datetime().optional(),
  plannedWakeTime: z.string().datetime().optional(),
  qualityScore: z.number().int().min(1).max(5).optional(),
  moodRating: z.number().int().min(1).max(5).optional(),
  energyLevel: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(1000).optional(),
  smartAlarmId: z.string().uuid().optional(),
  environmentalFactors: environmentalFactorsSchema.optional(),
  lifestyleFactors: lifestyleFactorsSchema.optional(),
  interruptionCount: z.number().int().min(0).max(20).optional(),
  dreamRecall: z.boolean().optional(),
  nightmares: z.boolean().optional(),
  sleepLatency: z.number().min(0).max(240).optional(), // minutes to fall asleep
  // Advanced metrics (would come from wearables)
  deepSleepPercentage: z.number().min(0).max(100).optional(),
  remSleepPercentage: z.number().min(0).max(100).optional(),
  restlessnessScore: z.number().int().min(1).max(5).optional(),
});

export const updateSleepSessionSchema = createSleepSessionSchema
  .partial()
  .extend({
    sessionId: z.string().uuid(),
  });

export const sessionFiltersSchema = z.object({
  limit: z.number().int().min(1).max(100).default(30),
  offset: z.number().int().min(0).default(0),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  includeAnalytics: z.boolean().default(false),
  minQualityScore: z.number().int().min(1).max(5).optional(),
  orderBy: z
    .enum(['bedtime', 'wakeTime', 'duration', 'qualityScore'])
    .default('bedtime'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// ============================================================================
// QUALITY ASSESSMENT SCHEMAS
// ============================================================================

export const qualityFactorsSchema = z.object({
  roomTemperature: z.number().optional(),
  roomNoise: z.enum(['silent', 'quiet', 'moderate', 'loud']).optional(),
  roomLight: z.enum(['dark', 'dim', 'bright']).optional(),
  mattressComfort: z.number().int().min(1).max(5).optional(),
  partnerDisturbance: z.boolean().optional(),
  dreamRecall: z.boolean().optional(),
  nightmares: z.boolean().optional(),
  middleOfNightWakeups: z.number().int().min(0).max(20).optional(),
  timeToFallAsleep: z.number().min(0).max(180).optional(), // minutes
});

export const qualityAssessmentSchema = z.object({
  sessionId: z.string().uuid(),
  qualityScore: z.number().int().min(1).max(5),
  moodRating: z.number().int().min(1).max(5),
  energyLevel: z.number().int().min(1).max(5),
  cognitiveFunction: z.number().int().min(1).max(5).optional(),
  physicalFeeling: z.number().int().min(1).max(5).optional(),
  stressLevel: z.number().int().min(1).max(5).optional(),
  alertnessLevel: z.number().int().min(1).max(5).optional(),
  motivationLevel: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(500).optional(),
  factors: qualityFactorsSchema.optional(),
});

// ============================================================================
// ANALYTICS SCHEMAS
// ============================================================================

export const analyticsFiltersSchema = z.object({
  timeframe: timeframeSchema.default('month'),
  includeComparisons: z.boolean().default(true),
  includePredictions: z.boolean().default(false),
  metricsLevel: z
    .enum(['basic', 'detailed', 'comprehensive'])
    .default('detailed'),
});

export const insightsFiltersSchema = z.object({
  category: z
    .enum([
      'patterns',
      'quality',
      'consistency',
      'circadian',
      'debt',
      'recommendations',
      'predictions',
    ])
    .optional(),
  priority: prioritySchema.optional(),
  timeframe: timeframeSchema.default('month'),
  includeActionable: z.boolean().default(true),
});

// ============================================================================
// BEDTIME REMINDER SCHEMAS
// ============================================================================

export const bedtimeReminderSchema = z.object({
  reminderTime: z.string().datetime(),
  message: z.string().max(200).optional(),
  soundEnabled: z.boolean().default(true),
  vibrationEnabled: z.boolean().default(true),
  recurring: z.boolean().default(true),
  weekdays: z.array(z.number().int().min(0).max(6)).optional(),
  customSounds: z.array(z.string()).optional(),
  escalationPattern: z.boolean().default(false),
  windDownActivities: z.array(z.string()).optional(),
});

// ============================================================================
// RECOMMENDATION SCHEMAS
// ============================================================================

export const recommendationFiltersSchema = z.object({
  category: z
    .enum([
      'duration',
      'quality',
      'consistency',
      'circadian',
      'environment',
      'lifestyle',
      'recovery',
    ])
    .optional(),
  priority: prioritySchema.optional(),
  difficulty: difficultySchema.optional(),
  timeToEffect: z.enum(['immediate', 'days', 'weeks', 'months']).optional(),
  evidenceLevel: z.enum(['strong', 'moderate', 'limited']).optional(),
});

// ============================================================================
// SUBSCRIPTION SCHEMAS
// ============================================================================

export const alarmSubscriptionSchema = z.object({
  alarmId: z.string().uuid().optional(),
  notificationTypes: z
    .array(
      z.enum([
        'wake_window_start',
        'optimal_wake_time',
        'bedtime_reminder',
        'sleep_debt_alert',
        'circadian_adjustment',
      ]),
    )
    .default(['wake_window_start', 'optimal_wake_time']),
});

// ============================================================================
// UTILITY SCHEMAS
// ============================================================================

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export const dateRangeSchema = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
});

export const idSchema = z.object({
  id: z.string().uuid(),
});

export const habitIdSchema = z.object({
  habitId: z.string().uuid(),
});

export const alarmIdSchema = z.object({
  alarmId: z.string().uuid(),
});

export const sessionIdSchema = z.object({
  sessionId: z.string().uuid(),
});

// ============================================================================
// BULK OPERATION SCHEMAS
// ============================================================================

export const bulkSessionUpdateSchema = z.object({
  sessionIds: z.array(z.string().uuid()).min(1).max(50),
  updates: updateSleepSessionSchema.omit({ sessionId: true }),
  reason: z.string().max(200).optional(),
});

export const bulkAlarmUpdateSchema = z.object({
  alarmIds: z.array(z.string().uuid()).min(1).max(20),
  updates: updateSmartAlarmSchema,
  reason: z.string().max(200).optional(),
});

// ============================================================================
// RESPONSE TYPE SCHEMAS (for documentation)
// ============================================================================

export const sleepMetricsSchema = z.object({
  duration: z.number(),
  efficiency: z.number(),
  qualityScore: z.number(),
  sleepCycles: z.number(),
  deepSleepMinutes: z.number(),
  remSleepMinutes: z.number(),
  sleepLatency: z.number(),
  wakeAfterSleepOnset: z.number(),
});

export const streakInfoSchema = z.object({
  currentStreak: z.number(),
  longestStreak: z.number(),
  isNewRecord: z.boolean(),
  streakMilestone: z.number().optional(),
  daysSinceLastMiss: z.number(),
});

export const achievementSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  earnedAt: z.string().datetime(),
  rarity: z.enum(['common', 'rare', 'epic', 'legendary']),
});

// Export all schemas for easy import
export type CreateSleepProfile = z.infer<typeof createSleepProfileSchema>;
export type UpdateSleepProfile = z.infer<typeof updateSleepProfileSchema>;
export type CreateSmartAlarm = z.infer<typeof createSmartAlarmSchema>;
export type UpdateSmartAlarm = z.infer<typeof updateSmartAlarmSchema>;
export type CreateSleepSession = z.infer<typeof createSleepSessionSchema>;
export type UpdateSleepSession = z.infer<typeof updateSleepSessionSchema>;
export type QualityAssessment = z.infer<typeof qualityAssessmentSchema>;
export type BedtimeReminder = z.infer<typeof bedtimeReminderSchema>;
export type AnalyticsFilters = z.infer<typeof analyticsFiltersSchema>;
export type InsightsFilters = z.infer<typeof insightsFiltersSchema>;
export type RecommendationFilters = z.infer<typeof recommendationFiltersSchema>;
