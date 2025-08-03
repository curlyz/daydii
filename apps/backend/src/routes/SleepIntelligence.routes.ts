/**
 * Advanced Sleep Intelligence API Routes - Enterprise Grade Sleep Science
 *
 * Features:
 * - Comprehensive sleep profile management with circadian rhythm optimization
 * - Advanced smart alarm creation with AI-powered wake window calculation
 * - Sleep session tracking with quality metrics and environmental factors
 * - Sleep debt calculation and recovery strategies
 * - AI-powered sleep insights and pattern recognition
 * - Personalized recommendations based on sleep science research
 * - Sleep analytics comparable to enterprise fitness devices
 * - Environmental optimization for sleep quality
 * - Chronotype detection and circadian rhythm alignment
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { SleepIntelligenceService } from '../services/SleepIntelligenceService.js';
import { authMiddleware } from '../middleware/auth.js';
import type { SleepProfile, SmartAlarm } from '../db/schema.js';

// Type for partial profile update data
type SleepProfileUpdateData = {
  targetSleepDuration?: number;
  targetBedtime?: string;
  targetWakeTime?: string;
  smartAlarmWindow?: number;
  isSmartAlarmEnabled?: boolean;
  preferences?: {
    soundFile?: string;
    volume?: number;
    vibrate?: boolean;
    gradualWakeup?: boolean;
    smartSnooze?: boolean;
    communityAccountability?: boolean;
  };
  goals?: string[];
  environmentalPreferences?: {
    lightExposure?: 'too_bright' | 'optimal' | 'too_dark';
    temperature?: 'too_hot' | 'optimal' | 'too_cold';
    noise?: 'too_loud' | 'optimal' | 'too_quiet';
    humidity?: 'too_dry' | 'optimal' | 'too_humid';
  };
};

const routes = new Hono();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const chronotypeSchema = z.enum([
  'extreme_morning',
  'moderate_morning',
  'slight_morning',
  'intermediate',
  'slight_evening',
  'moderate_evening',
  'extreme_evening',
]);

const environmentalFactorsSchema = z.object({
  lightExposure: z.enum(['too_bright', 'optimal', 'too_dark']).optional(),
  temperature: z.enum(['too_hot', 'optimal', 'too_cold']).optional(),
  noise: z.enum(['too_loud', 'optimal', 'too_quiet']).optional(),
  humidity: z.enum(['too_dry', 'optimal', 'too_humid']).optional(),
});

const sleepProfileSchema = z.object({
  targetSleepDuration: z.number().min(4).max(12).optional(),
  targetBedtime: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
    .optional(),
  targetWakeTime: z
    .string()
    .regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
    .optional(),
  smartAlarmWindow: z.number().int().min(5).max(60).optional(),
  isSmartAlarmEnabled: z.boolean().optional(),
  preferences: z
    .object({
      soundFile: z.string().max(100).optional(),
      volume: z.number().min(0).max(100).optional(),
      vibrate: z.boolean().optional(),
      gradualWakeup: z.boolean().optional(),
      smartSnooze: z.boolean().optional(),
      communityAccountability: z.boolean().optional(),
    })
    .optional(),
  goals: z.array(z.string().max(50)).max(10).optional(),
  environmentalPreferences: environmentalFactorsSchema.optional(),
});

const smartAlarmSchema = z.object({
  targetWakeTime: z.string().datetime(),
  bedtimeReminder: z.boolean().default(true),
  allowWeekendMode: z.boolean().default(false),
  prioritizeRecovery: z.boolean().default(false),
  environmentalOptimization: z.boolean().default(true),
  alarmSound: z.string().max(100).optional(),
  volume: z.number().min(0).max(100).optional(),
  vibrationPattern: z.enum(['gentle', 'normal', 'strong']).optional(),
  notes: z.string().max(500).optional(),
});

const updateAlarmSchema = z.object({
  targetWakeTime: z.string().datetime().optional(),
  bedtimeReminder: z.string().datetime().optional(),
  isActive: z.boolean().optional(),
  preferences: z
    .object({
      soundFile: z.string().max(100).optional(),
      volume: z.number().min(0).max(100).optional(),
      vibrate: z.boolean().optional(),
      snoozeCount: z.number().int().min(0).max(5).optional(),
    })
    .optional(),
});

const sleepSessionSchema = z.object({
  bedtime: z.string().datetime(),
  wakeTime: z.string().datetime().optional(),
  plannedWakeTime: z.string().datetime().optional(),
  qualityScore: z.number().int().min(1).max(5).optional(),
  moodRating: z.number().int().min(1).max(5).optional(),
  energyLevel: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(1000).optional(),
  smartAlarmId: z.string().uuid().optional(),
  environmentalFactors: environmentalFactorsSchema.optional(),
  interruptionCount: z.number().int().min(0).max(20).optional(),
  stressLevel: z.number().int().min(1).max(5).optional(),
  caffeineIntake: z.number().min(0).max(1000).optional(), // mg
  exerciseHours: z.number().min(0).max(24).optional(),
  screenTimeBeforeBed: z.number().min(0).max(300).optional(), // minutes
  alcoholIntake: z.number().min(0).max(20).optional(), // standard drinks
});

const updateSessionSchema = sleepSessionSchema.partial().extend({
  sessionId: z.string().uuid(),
});

const bedtimeReminderSchema = z.object({
  reminderTime: z.string().datetime(),
  message: z.string().max(200).optional(),
  soundEnabled: z.boolean().default(true),
  vibrationEnabled: z.boolean().default(true),
  recurring: z.boolean().default(true),
  weekdays: z.array(z.number().int().min(0).max(6)).optional(), // 0=Sunday, 6=Saturday
});

const qualityAssessmentSchema = z.object({
  sessionId: z.string().uuid(),
  qualityScore: z.number().int().min(1).max(5),
  moodRating: z.number().int().min(1).max(5),
  energyLevel: z.number().int().min(1).max(5),
  cognitiveFunction: z.number().int().min(1).max(5).optional(),
  physicalFeeling: z.number().int().min(1).max(5).optional(),
  stressLevel: z.number().int().min(1).max(5).optional(),
  notes: z.string().max(500).optional(),
  factors: z
    .object({
      roomTemperature: z.number().optional(),
      roomNoise: z.enum(['silent', 'quiet', 'moderate', 'loud']).optional(),
      roomLight: z.enum(['dark', 'dim', 'bright']).optional(),
      mattressComfort: z.number().int().min(1).max(5).optional(),
      partnerDisturbance: z.boolean().optional(),
      dreamRecall: z.boolean().optional(),
      nightmares: z.boolean().optional(),
    })
    .optional(),
});

// ============================================================================
// SLEEP PROFILE ENDPOINTS
// ============================================================================

/**
 * GET /rise/api/sleep/profile
 * Get user's comprehensive sleep profile
 */
routes.get('/sleep/profile', authMiddleware, async c => {
  try {
    const user = c.get('user')!;

    const profile = await SleepIntelligenceService.getSleepProfile(user.id);

    return c.json({
      success: true,
      data: {
        profile,
        recommendations:
          await SleepIntelligenceService.generatePersonalizedRecommendations(
            null as any, // We'll get this from the service
            user.id,
            [], // Recent sessions will be fetched in service
            [], // Insights will be generated
          ),
      },
      metadata: {
        profileCompleteness: calculateProfileCompleteness(profile),
        lastAnalysisDate: profile.updatedAt,
        dataQuality: assessDataQuality(profile),
      },
    });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.error('Failed to fetch sleep profile:', error);
    throw new HTTPException(500, { message: 'Failed to fetch sleep profile' });
  }
});

/**
 * PUT /rise/api/sleep/profile
 * Update or create sleep profile with advanced preferences
 */
routes.put(
  '/sleep/profile',
  authMiddleware,
  zValidator('json', sleepProfileSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const profileData = c.req.valid('json');

      const updatedProfile =
        await SleepIntelligenceService.createOrUpdateSleepProfile(
          user.id,
          profileData,
        );

      return c.json({
        success: true,
        data: {
          profile: updatedProfile,
          changes: Object.keys(profileData),
          impact: {
            bedtimeAdjustment: calculateBedtimeAdjustment(updatedProfile),
            sleepGoalAchievability: assessGoalAchievability(updatedProfile),
            circadianAlignment: calculateCircadianAlignment(updatedProfile),
          },
        },
        metadata: {
          updatedAt: updatedProfile.updatedAt,
          profileVersion: '2.0',
          analysisTriggered: true,
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to update sleep profile:', error);
      throw new HTTPException(400, {
        message: 'Failed to update sleep profile',
      });
    }
  },
);

// ============================================================================
// SMART ALARM MANAGEMENT
// ============================================================================

/**
 * POST /rise/api/sleep/smart-alarm
 * Create advanced smart alarm with AI optimization
 */
routes.post(
  '/sleep/smart-alarm',
  authMiddleware,
  zValidator('json', smartAlarmSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const alarmData = c.req.valid('json');

      const targetWakeTime = new Date(alarmData.targetWakeTime);

      const alarmResult =
        await SleepIntelligenceService.createAdvancedSmartAlarm(
          user.id,
          targetWakeTime,
          {
            bedtimeReminder: alarmData.bedtimeReminder,
            allowWeekendMode: alarmData.allowWeekendMode,
            prioritizeRecovery: alarmData.prioritizeRecovery,
            environmentalOptimization: alarmData.environmentalOptimization,
          },
        );

      return c.json(
        {
          success: true,
          data: {
            alarm: {
              id: alarmResult.alarmId,
              targetWakeTime,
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
            insights: [
              `Optimal bedtime calculated based on ${alarmResult.analysis.sleepCycles} sleep cycles`,
              alarmResult.analysis.debtRecovery > 0
                ? `This alarm includes ${alarmResult.analysis.debtRecovery.toFixed(1)} hours of sleep debt recovery`
                : 'Sleep timing optimized for your natural circadian rhythm',
              `Smart wake window allows for natural light sleep awakening within ${alarmResult.smartWakeWindow} minutes`,
            ],
          },
          metadata: {
            createdAt: new Date().toISOString(),
            algorithmVersion: '3.0',
            confidenceScore: alarmResult.confidence,
            optimizationFactors: [
              'circadian_rhythm',
              'sleep_debt',
              'sleep_cycles',
              'historical_patterns',
            ],
          },
        },
        201,
      );
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to create smart alarm:', error);
      throw new HTTPException(400, { message: 'Failed to create smart alarm' });
    }
  },
);

/**
 * GET /rise/api/sleep/alarms
 * Get all user's alarms with analytics
 */
routes.get('/sleep/alarms', authMiddleware, async c => {
  try {
    const user = c.get('user')!;
    const { includeInactive } = c.req.query();

    const alarmsData = await SleepIntelligenceService.getAllUserAlarms(
      user.id,
      {
        includeInactive: includeInactive === 'true',
      },
    );

    return c.json({
      success: true,
      data: {
        alarms: alarmsData.alarms.map(alarm => ({
          id: alarm.id,
          targetWakeTime: alarm.targetWakeTime,
          plannedBedtime: alarm.plannedBedtime,
          earliestWakeTime: alarm.earliestWakeTime,
          alarmType: alarm.alarmType,
          status: alarm.status,
          isActive: alarm.isActive,
          metadata: alarm.metadata,
          createdAt: alarm.createdAt,
        })),
        analytics: {
          totalAlarms: alarmsData.total,
          upcomingAlarms: alarmsData.upcoming.length,
          patterns: alarmsData.analysis,
          consistency: calculateAlarmConsistency(alarmsData.alarms),
          recommendations: generateAlarmRecommendations(alarmsData.alarms),
        },
      },
      metadata: {
        total: alarmsData.total,
        activeCount: alarmsData.alarms.filter(a => a.isActive).length,
        lastUpdated: new Date().toISOString(),
      },
    });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.error('Failed to fetch alarms:', error);
    throw new HTTPException(500, { message: 'Failed to fetch alarms' });
  }
});

/**
 * PUT /rise/api/sleep/alarms/:alarmId
 * Update specific alarm with recalculation
 */
routes.put(
  '/sleep/alarms/:alarmId',
  authMiddleware,
  zValidator('param', z.object({ alarmId: z.string().uuid() })),
  zValidator('json', updateAlarmSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const { alarmId } = c.req.valid('param');
      const updates = c.req.valid('json');

      const processedUpdates: {
        targetWakeTime?: Date;
        bedtimeReminder?: Date;
        isActive?: boolean;
        preferences?: Record<string, any>;
      } = {
        ...(updates.isActive !== undefined && { isActive: updates.isActive }),
        ...(updates.preferences && { preferences: updates.preferences }),
        ...(updates.targetWakeTime && {
          targetWakeTime: new Date(updates.targetWakeTime),
        }),
        ...(updates.bedtimeReminder && {
          bedtimeReminder: new Date(updates.bedtimeReminder),
        }),
      };

      const updatedAlarms = await SleepIntelligenceService.updateAlarm(
        user.id,
        alarmId,
        processedUpdates,
      );

      if (!updatedAlarms || updatedAlarms.length === 0) {
        throw new HTTPException(404, { message: 'Alarm not found' });
      }

      const updatedAlarm = updatedAlarms[0]!; // Safe because we checked length above

      return c.json({
        success: true,
        data: {
          alarm: {
            id: updatedAlarm.id,
            targetWakeTime: updatedAlarm.targetWakeTime,
            plannedBedtime: updatedAlarm.plannedBedtime,
            earliestWakeTime: updatedAlarm.earliestWakeTime,
            alarmType: updatedAlarm.alarmType,
            status: updatedAlarm.status,
            isActive: updatedAlarm.isActive,
            metadata: updatedAlarm.metadata,
          },
          changes: Object.keys(updates),
          recalculated: !!updates.targetWakeTime,
          impact: updates.targetWakeTime
            ? 'Sleep window recalculated based on new wake time'
            : 'Alarm preferences updated',
        },
        metadata: {
          updatedAt: updatedAlarm.updatedAt,
          version: 'v2.0',
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to update alarm:', error);
      throw new HTTPException(400, { message: 'Failed to update alarm' });
    }
  },
);

/**
 * DELETE /rise/api/sleep/alarms/:alarmId
 * Delete specific alarm
 */
routes.delete(
  '/sleep/alarms/:alarmId',
  authMiddleware,
  zValidator('param', z.object({ alarmId: z.string().uuid() })),
  async c => {
    try {
      const user = c.get('user')!;
      const { alarmId } = c.req.valid('param');

      const result = await SleepIntelligenceService.deleteAlarm(
        user.id,
        alarmId,
      );

      return c.json({
        success: true,
        data: {
          deleted: result.deleted,
          alarm: {
            id: result.alarm!.id,
            targetWakeTime: result.alarm!.targetWakeTime,
            alarmType: result.alarm!.alarmType,
          },
        },
        metadata: {
          deletedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to delete alarm:', error);
      throw new HTTPException(400, { message: 'Failed to delete alarm' });
    }
  },
);

// ============================================================================
// SLEEP SESSION TRACKING
// ============================================================================

/**
 * POST /rise/api/sleep/sessions
 * Log comprehensive sleep session
 */
routes.post(
  '/sleep/sessions',
  authMiddleware,
  zValidator('json', sleepSessionSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const sessionData = c.req.valid('json');

      const sessionResult = await SleepIntelligenceService.createSleepSession(
        user.id,
        {
          bedtime: new Date(sessionData.bedtime),
          wakeTime: sessionData.wakeTime
            ? new Date(sessionData.wakeTime)
            : undefined,
          plannedWakeTime: sessionData.plannedWakeTime
            ? new Date(sessionData.plannedWakeTime)
            : undefined,
          qualityScore: sessionData.qualityScore,
          moodRating: sessionData.moodRating,
          energyLevel: sessionData.energyLevel,
          notes: sessionData.notes,
          smartAlarmId: sessionData.smartAlarmId,
          environmentalFactors: sessionData.environmentalFactors,
        },
      );

      return c.json(
        {
          success: true,
          data: {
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
            recommendations: [
              sessionResult.duration && sessionResult.duration < 7
                ? 'Consider going to bed earlier to reach 7-9 hours of sleep'
                : 'Good sleep duration achieved',
              sessionData.qualityScore && sessionData.qualityScore >= 4
                ? 'Excellent sleep quality! Keep up the good habits.'
                : 'Focus on sleep environment and pre-bedtime routine improvements',
            ],
          },
          metadata: {
            loggedAt: new Date().toISOString(),
            analysisVersion: '2.1',
            dataCompleteness: calculateSessionDataCompleteness(sessionData),
          },
        },
        201,
      );
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to create sleep session:', error);
      throw new HTTPException(400, { message: 'Failed to log sleep session' });
    }
  },
);

/**
 * GET /rise/api/sleep/sessions
 * Get sleep history with advanced filtering
 */
routes.get('/sleep/sessions', authMiddleware, async c => {
  try {
    const user = c.get('user')!;
    const { limit, offset, startDate, endDate, includeAnalytics } =
      c.req.query();

    const options = {
      limit: limit ? parseInt(limit) : 30,
      offset: offset ? parseInt(offset) : 0,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      includeAnalytics: includeAnalytics === 'true',
    };

    const sessionsData = await SleepIntelligenceService.getSleepSessions(
      user.id,
      options,
    );

    return c.json({
      success: true,
      data: {
        sessions: sessionsData.sessions.map(session => ({
          id: session.id,
          bedtime: session.bedtime,
          wakeTime: session.wakeTime,
          duration: session.duration,
          qualityScore: session.qualityScore,
          moodRating: session.moodRating,
          energyLevel: session.energyLevel,
          notes: session.notes,
          deepSleepPercentage: session.deepSleepPercentage,
          remSleepPercentage: session.remSleepPercentage,
          createdAt: session.createdAt,
        })),
        patterns: sessionsData.patterns,
        analytics: sessionsData.analytics,
        trends: {
          sleepDuration: calculateTrend(
            sessionsData.sessions.map(s => Number(s.duration) || 0),
          ),
          sleepQuality: calculateTrend(
            sessionsData.sessions.map(s => s.qualityScore || 0),
          ),
          mood: calculateTrend(
            sessionsData.sessions.map(s => s.moodRating || 0),
          ),
          energy: calculateTrend(
            sessionsData.sessions.map(s => s.energyLevel || 0),
          ),
        },
      },
      metadata: {
        total: sessionsData.total,
        period:
          options.startDate && options.endDate
            ? `${options.startDate.toISOString().split('T')[0]} to ${options.endDate.toISOString().split('T')[0]}`
            : 'Last 30 sessions',
        dataQuality: assessSessionDataQuality(sessionsData.sessions),
      },
    });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.error('Failed to fetch sleep sessions:', error);
    throw new HTTPException(500, { message: 'Failed to fetch sleep sessions' });
  }
});

/**
 * GET /rise/api/sleep/sessions/:sessionId
 * Get detailed sleep session analysis
 */
routes.get(
  '/sleep/sessions/:sessionId',
  authMiddleware,
  zValidator('param', z.object({ sessionId: z.string().uuid() })),
  async c => {
    try {
      const user = c.get('user')!;
      const { sessionId } = c.req.valid('param');

      const sessionsData = await SleepIntelligenceService.getSleepSessions(
        user.id,
        {
          limit: 1,
          offset: 0,
        },
      );

      const session = sessionsData.sessions.find(s => s.id === sessionId);

      if (!session) {
        throw new HTTPException(404, { message: 'Sleep session not found' });
      }

      // Calculate additional metrics for detailed view
      const detailedMetrics = {
        sleepEfficiency:
          session.duration && session.bedtime && session.wakeTime
            ? calculateSleepEfficiency(session.bedtime, session.wakeTime)
            : null,
        sleepLatency: 15, // Would be calculated from actual data
        wakeAfterSleepOnset: 5, // Would be calculated from actual data
        sleepStages: {
          light: session.deepSleepPercentage
            ? 100 -
              Number(session.deepSleepPercentage) -
              Number(session.remSleepPercentage || 20)
            : null,
          deep: Number(session.deepSleepPercentage) || null,
          rem: Number(session.remSleepPercentage) || null,
          awake: 5, // Estimated
        },
      };

      return c.json({
        success: true,
        data: {
          session: {
            id: session.id,
            bedtime: session.bedtime,
            wakeTime: session.wakeTime,
            duration: session.duration,
            qualityScore: session.qualityScore,
            moodRating: session.moodRating,
            energyLevel: session.energyLevel,
            notes: session.notes,
            smartAlarmId: session.smartAlarmId,
            createdAt: session.createdAt,
          },
          detailedMetrics,
          insights: [
            session.duration && Number(session.duration) >= 7 && Number(session.duration) <= 9
              ? 'Optimal sleep duration achieved'
              : 'Sleep duration outside optimal 7-9 hour range',
            session.qualityScore && session.qualityScore >= 4
              ? 'High quality sleep detected'
              : 'Sleep quality has room for improvement',
            detailedMetrics.sleepEfficiency &&
            detailedMetrics.sleepEfficiency >= 85
              ? 'Excellent sleep efficiency'
              : 'Sleep efficiency could be improved',
          ],
          recommendations: generateSessionRecommendations(
            session,
            detailedMetrics,
          ),
        },
        metadata: {
          analysisDate: new Date().toISOString(),
          metricsVersion: '2.0',
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to fetch sleep session:', error);
      throw new HTTPException(500, {
        message: 'Failed to fetch sleep session',
      });
    }
  },
);

/**
 * PUT /rise/api/sleep/sessions/:sessionId
 * Update sleep session with recalculated metrics
 */
routes.put(
  '/sleep/sessions/:sessionId',
  authMiddleware,
  zValidator('param', z.object({ sessionId: z.string().uuid() })),
  zValidator('json', updateSessionSchema.omit({ sessionId: true })),
  async c => {
    try {
      const user = c.get('user')!;
      const { sessionId } = c.req.valid('param');
      const updates = c.req.valid('json');

      const processedUpdates = {
        ...updates,
        ...(updates.wakeTime && { wakeTime: new Date(updates.wakeTime) }),
        ...(updates.bedtime && { bedtime: new Date(updates.bedtime) }),
        ...(updates.plannedWakeTime && {
          plannedWakeTime: new Date(updates.plannedWakeTime),
        }),
      };

      const updatedSessions = await SleepIntelligenceService.updateSleepSession(
        user.id,
        sessionId,
        processedUpdates,
      );

      if (!updatedSessions || updatedSessions.length === 0) {
        throw new HTTPException(404, { message: 'Sleep session not found' });
      }

      const updatedSession = updatedSessions[0];

      return c.json({
        success: true,
        data: {
          session: {
            id: updatedSession.id,
            bedtime: updatedSession.bedtime,
            wakeTime: updatedSession.wakeTime,
            duration: updatedSession.duration,
            qualityScore: updatedSession.qualityScore,
            moodRating: updatedSession.moodRating,
            energyLevel: updatedSession.energyLevel,
            notes: updatedSession.notes,
            deepSleepPercentage: updatedSession.deepSleepPercentage,
            remSleepPercentage: updatedSession.remSleepPercentage,
          },
          changes: Object.keys(updates),
          recalculated: !!(updates.wakeTime || updates.bedtime),
          impact: updates.wakeTime
            ? 'Sleep metrics recalculated based on updated wake time'
            : 'Session data updated',
        },
        metadata: {
          updatedAt: new Date().toISOString(),
          version: 'v2.0',
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to update sleep session:', error);
      throw new HTTPException(400, {
        message: 'Failed to update sleep session',
      });
    }
  },
);

// ============================================================================
// COMPREHENSIVE ANALYTICS
// ============================================================================

/**
 * GET /rise/api/sleep/analytics
 * Get comprehensive sleep analytics and trends
 */
routes.get('/sleep/analytics', authMiddleware, async c => {
  try {
    const user = c.get('user')!;
    const { timeframe } = c.req.query();

    const validTimeframes = ['week', 'month', 'quarter', 'year'];
    const selectedTimeframe = validTimeframes.includes(timeframe || '')
      ? (timeframe as 'week' | 'month' | 'quarter' | 'year')
      : 'month';

    const analytics = await SleepIntelligenceService.calculateSleepAnalytics(
      user.id,
      {
        timeframe: selectedTimeframe,
      },
    );

    return c.json({
      success: true,
      data: {
        overview: {
          ...analytics.overview,
          sleepGoalAchievement:
            analytics.overview.avgDuration >= 7 &&
            analytics.overview.avgDuration <= 9,
          consistencyRating: analytics.consistency?.consistency || 0,
          overallScore: calculateOverallSleepScore(analytics),
        },
        trends: analytics.trends,
        consistency: analytics.consistency,
        qualityFactors: analytics.qualityFactors,
        sleepDebt: analytics.sleepDebt,
        circadianAlignment: analytics.circadianAlignment,
        benchmarks: {
          durationVsOptimal: (analytics.overview.avgDuration / 8) * 100, // Percent of optimal 8 hours
          qualityVsOptimal: (analytics.overview.avgQuality / 5) * 100, // Percent of perfect quality
          efficiencyVsOptimal: (analytics.overview.avgEfficiency / 85) * 100, // Percent of optimal efficiency
          consistencyVsOptimal:
            ((analytics.consistency?.consistency || 0) / 100) * 100,
        },
        recommendations: analytics.recommendations,
      },
      metadata: {
        timeframe: selectedTimeframe,
        analysisDate: new Date().toISOString(),
        dataPoints: analytics.overview.totalSessions || 0,
        confidenceLevel:
          analytics.overview.totalSessions >= 7
            ? 'high'
            : analytics.overview.totalSessions >= 3
              ? 'medium'
              : 'low',
      },
    });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.error('Failed to fetch sleep analytics:', error);
    throw new HTTPException(500, {
      message: 'Failed to fetch sleep analytics',
    });
  }
});

// ============================================================================
// AI-POWERED INSIGHTS
// ============================================================================

/**
 * GET /rise/api/sleep/insights
 * Get AI-powered sleep insights and predictions
 */
routes.get('/sleep/insights', authMiddleware, async c => {
  try {
    const user = c.get('user')!;

    const insights = await SleepIntelligenceService.generateSleepInsights(
      user.id,
    );

    return c.json({
      success: true,
      data: {
        insights: insights.insights.map(insight => ({
          ...insight,
          category: categorizeInsight(insight.type),
          urgency: calculateInsightUrgency(insight),
          implementationDifficulty: assessImplementationDifficulty(insight),
        })),
        predictions: insights.predictions.map(prediction => ({
          ...prediction,
          reliability: assessPredictionReliability(prediction),
          timeframe: prediction.timeframe || '30 days',
        })),
        recommendations: insights.recommendations.map(rec => ({
          ...rec,
          priority: rec.priority || 'medium',
          estimatedImpact: assessRecommendationImpact(rec),
          timeToEffect: rec.timeToEffect || '1-2 weeks',
        })),
        personalizedTips: generatePersonalizedTips(insights.insights),
        actionPlan: createActionPlan(insights.recommendations),
      },
      metadata: {
        insightsVersion: '3.0',
        analysisDate:
          insights.metadata?.analysisDate || new Date().toISOString(),
        dataPoints: insights.metadata?.dataPoints || 0,
        confidenceScore: insights.metadata?.confidenceScore || 0,
        nextAnalysis: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000,
        ).toISOString(), // 7 days
      },
    });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.error('Failed to generate sleep insights:', error);
    throw new HTTPException(500, {
      message: 'Failed to generate sleep insights',
    });
  }
});

// ============================================================================
// BEDTIME REMINDERS
// ============================================================================

/**
 * POST /rise/api/sleep/bedtime-reminder
 * Set intelligent bedtime reminder
 */
routes.post(
  '/sleep/bedtime-reminder',
  authMiddleware,
  zValidator('json', bedtimeReminderSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const reminderData = c.req.valid('json');

      // This would integrate with a notification service
      // For now, we'll simulate the creation
      const reminderId = `reminder_${Date.now()}`;

      return c.json(
        {
          success: true,
          data: {
            reminder: {
              id: reminderId,
              reminderTime: reminderData.reminderTime,
              message:
                reminderData.message || 'Time to start your bedtime routine!',
              soundEnabled: reminderData.soundEnabled,
              vibrationEnabled: reminderData.vibrationEnabled,
              recurring: reminderData.recurring,
              weekdays: reminderData.weekdays || [1, 2, 3, 4, 5], // Mon-Fri default
              isActive: true,
            },
            suggestions: [
              'Start dimming lights 1 hour before bedtime',
              'Put devices away 30 minutes before bed',
              'Consider a relaxing activity like reading or stretching',
              'Avoid caffeine and large meals 3 hours before bed',
            ],
          },
          metadata: {
            createdAt: new Date().toISOString(),
            nextReminder: reminderData.reminderTime,
            reminderType: 'smart_bedtime',
          },
        },
        201,
      );
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to set bedtime reminder:', error);
      throw new HTTPException(400, {
        message: 'Failed to set bedtime reminder',
      });
    }
  },
);

// ============================================================================
// PERSONALIZED RECOMMENDATIONS
// ============================================================================

/**
 * GET /rise/api/sleep/recommendations
 * Get personalized sleep recommendations
 */
routes.get('/sleep/recommendations', authMiddleware, async c => {
  try {
    const user = c.get('user')!;
    const { category, priority } = c.req.query();

    // Get recent insights to base recommendations on
    const insights = await SleepIntelligenceService.generateSleepInsights(
      user.id,
    );

    let recommendations = insights.recommendations;

    // Filter by category if specified
    if (category) {
      recommendations = recommendations.filter(
        rec => (rec as any).category === category,
      );
    }

    // Filter by priority if specified
    if (priority) {
      recommendations = recommendations.filter(
        rec => (rec as any).priority === priority,
      );
    }

    // Add additional metadata and scoring
    const enhancedRecommendations = recommendations.map(rec => ({
      ...rec,
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      evidenceLevel: assessEvidenceLevel(rec),
      personalizationScore: calculatePersonalizationScore(rec, user.id),
      implementationSteps: generateImplementationSteps(rec),
      expectedOutcomes: generateExpectedOutcomes(rec),
    }));

    return c.json({
      success: true,
      data: {
        recommendations: enhancedRecommendations,
        categories: [
          'duration',
          'quality',
          'consistency',
          'circadian',
          'environment',
        ],
        priorities: ['high', 'medium', 'low'],
        quickWins: enhancedRecommendations
          .filter(rec => (rec as any).timeToEffect?.includes('Immediate'))
          .slice(0, 3),
        longTermGoals: enhancedRecommendations
          .filter(rec => (rec as any).timeToEffect?.includes('week'))
          .slice(0, 3),
      },
      metadata: {
        totalRecommendations: enhancedRecommendations.length,
        filteredBy: { category, priority },
        lastUpdated: new Date().toISOString(),
        recommendationEngine: 'v3.0',
      },
    });
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    console.error('Failed to get recommendations:', error);
    throw new HTTPException(500, { message: 'Failed to get recommendations' });
  }
});

// ============================================================================
// SLEEP QUALITY ASSESSMENT
// ============================================================================

/**
 * POST /rise/api/sleep/quality-assessment
 * Log detailed sleep quality assessment
 */
routes.post(
  '/sleep/quality-assessment',
  authMiddleware,
  zValidator('json', qualityAssessmentSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const assessmentData = c.req.valid('json');

      // Update the sleep session with detailed quality data
      const updatedSession = await SleepIntelligenceService.updateSleepSession(
        user.id,
        assessmentData.sessionId,
        {
          qualityScore: assessmentData.qualityScore,
          moodRating: assessmentData.moodRating,
          energyLevel: assessmentData.energyLevel,
          notes: [
            assessmentData.notes,
            `Cognitive: ${assessmentData.cognitiveFunction || 'N/A'}`,
            `Physical: ${assessmentData.physicalFeeling || 'N/A'}`,
            `Stress: ${assessmentData.stressLevel || 'N/A'}`,
          ]
            .filter(Boolean)
            .join(' | '),
        },
      );

      // Calculate quality factors from assessment
      const qualityFactors = {
        sleep: assessmentData.qualityScore,
        mood: assessmentData.moodRating,
        energy: assessmentData.energyLevel,
        cognitive: assessmentData.cognitiveFunction || 3,
        physical: assessmentData.physicalFeeling || 3,
        stress: 6 - (assessmentData.stressLevel || 3), // Invert stress (lower stress = higher score)
        environment: calculateEnvironmentScore(assessmentData.factors),
      };

      const overallScore =
        Object.values(qualityFactors).reduce((sum, score) => sum + score, 0) /
        Object.keys(qualityFactors).length;

      return c.json(
        {
          success: true,
          data: {
            assessment: {
              sessionId: assessmentData.sessionId,
              overallScore: Number(overallScore.toFixed(1)),
              qualityFactors,
              environmentalFactors: assessmentData.factors,
            },
            insights: [
              overallScore >= 4
                ? 'Excellent sleep quality across all factors!'
                : overallScore >= 3
                  ? 'Good sleep quality with room for improvement'
                  : 'Sleep quality needs attention - consider our recommendations',
              assessmentData.factors?.partnerDisturbance
                ? 'Partner disturbance detected - consider sleep scheduling coordination'
                : null,
              assessmentData.factors?.dreamRecall
                ? 'Good dream recall often indicates healthy REM sleep'
                : null,
              assessmentData.factors?.nightmares
                ? 'Nightmares may indicate stress or sleep disruption - consider relaxation techniques'
                : null,
            ].filter(Boolean),
            recommendations: generateQualityRecommendations(
              qualityFactors,
              assessmentData.factors,
            ),
            trends: {
              improving: overallScore > 3.5,
              areas_for_focus: Object.entries(qualityFactors)
                .filter(([_, score]) => score < 3)
                .map(([factor, _]) => factor),
            },
          },
          metadata: {
            assessmentDate: new Date().toISOString(),
            version: '2.0',
            dataCompleteness: calculateAssessmentCompleteness(assessmentData),
          },
        },
        201,
      );
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Failed to log quality assessment:', error);
      throw new HTTPException(400, {
        message: 'Failed to log quality assessment',
      });
    }
  },
);

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function calculateProfileCompleteness(profile: SleepProfile): number {
  const completeness = 0;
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

function calculateBedtimeAdjustment(profileData: SleepProfile): string {
  if (!profileData.targetBedtime) return 'No change';
  // This would compare with current bedtime
  return 'Bedtime optimized for better sleep cycles';
}

function assessGoalAchievability(
  profileData: SleepProfile,
): 'realistic' | 'challenging' | 'ambitious' {
  if (!profileData.targetSleepDuration) return 'realistic';
  const duration = profileData.targetSleepDuration;
  if (duration >= 7 && duration <= 9) return 'realistic';
  if (duration >= 6 && duration <= 10) return 'challenging';
  return 'ambitious';
}

function calculateCircadianAlignment(profileData: SleepProfile): number {
  // Simplified calculation - would be more sophisticated in production
  if (!profileData.targetBedtime) return 0.7;
  const bedtimeHour = parseInt(profileData.targetBedtime.split(':')[0]);
  if (bedtimeHour >= 21 && bedtimeHour <= 23) return 0.9;
  if (bedtimeHour >= 20 && bedtimeHour <= 24) return 0.7;
  return 0.5;
}

function calculateAlarmConsistency(alarms: SmartAlarm[]): number {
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

function generateAlarmRecommendations(alarms: SmartAlarm[]): string[] {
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

function calculateTrend(values: number[]): {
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

function calculateSleepEfficiency(bedtime: Date, wakeTime: Date): number {
  const timeInBed = (wakeTime.getTime() - bedtime.getTime()) / (1000 * 60 * 60);
  const assumedSleepTime = timeInBed * 0.9; // 90% efficiency baseline
  return Math.min((assumedSleepTime / timeInBed) * 100, 100);
}

function assessSessionDataQuality(
  sessions: any[],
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

function calculateSessionDataCompleteness(sessionData: any): number {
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

function generateSessionRecommendations(session: any, metrics: any): string[] {
  const recommendations = [];

  if (session.duration && session.duration < 7) {
    recommendations.push('Aim for 7-9 hours of sleep by going to bed earlier');
  }

  if (session.qualityScore && session.qualityScore < 3) {
    recommendations.push('Focus on sleep hygiene and environment optimization');
  }

  if (metrics.sleepEfficiency && metrics.sleepEfficiency < 85) {
    recommendations.push(
      'Improve sleep efficiency by reducing time awake in bed',
    );
  }

  if (session.moodRating && session.moodRating < 3) {
    recommendations.push(
      'Poor mood may be related to sleep quality - consider stress reduction techniques',
    );
  }

  return recommendations;
}

function calculateOverallSleepScore(analytics: any): number {
  const factors = [
    (analytics.overview.avgDuration / 8) * 25, // Duration factor (25%)
    (analytics.overview.avgQuality / 5) * 25, // Quality factor (25%)
    (analytics.overview.avgEfficiency / 85) * 20, // Efficiency factor (20%)
    ((analytics.consistency?.consistency || 0) / 100) * 15, // Consistency factor (15%)
    (Math.max(0, 100 - (analytics.sleepDebt?.currentDebt || 0) * 10) / 100) *
      15, // Sleep debt factor (15%)
  ];

  return Math.min(
    100,
    factors.reduce((sum, score) => sum + score, 0),
  );
}

function categorizeInsight(type: string): string {
  const categoryMap: Record<string, string> = {
    pattern: 'Sleep Patterns',
    debt: 'Sleep Debt',
    improvement: 'Progress',
    concern: 'Health Alert',
    circadian: 'Circadian Rhythm',
    efficiency: 'Sleep Quality',
  };
  return categoryMap[type] || 'General';
}

function calculateInsightUrgency(insight: any): 'low' | 'medium' | 'high' {
  if (insight.type === 'concern' || insight.type === 'debt') return 'high';
  if (insight.type === 'circadian' || insight.type === 'efficiency')
    return 'medium';
  return 'low';
}

function assessImplementationDifficulty(
  insight: any,
): 'easy' | 'moderate' | 'challenging' {
  if (insight.actionable === false) return 'challenging';
  if (insight.type === 'improvement') return 'easy';
  return 'moderate';
}

function assessPredictionReliability(
  prediction: any,
): 'high' | 'medium' | 'low' {
  return prediction.confidence > 0.8
    ? 'high'
    : prediction.confidence > 0.6
      ? 'medium'
      : 'low';
}

function assessRecommendationImpact(rec: any): 'high' | 'medium' | 'low' {
  if (rec.category === 'duration' || rec.category === 'quality') return 'high';
  if (rec.category === 'consistency' || rec.category === 'circadian')
    return 'medium';
  return 'low';
}

function generatePersonalizedTips(insights: any[]): string[] {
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

function createActionPlan(recommendations: any[]): any {
  const highPriority = recommendations
    .filter(r => r.priority === 'high')
    .slice(0, 2);
  const mediumPriority = recommendations
    .filter(r => r.priority === 'medium')
    .slice(0, 3);

  return {
    immediate: highPriority.map(r => r.title || r.description),
    thisWeek: mediumPriority.map(r => r.title || r.description),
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

function assessEvidenceLevel(rec: any): 'strong' | 'moderate' | 'limited' {
  // This would be based on scientific literature
  if (rec.category === 'duration' || rec.category === 'consistency')
    return 'strong';
  if (rec.category === 'environment' || rec.category === 'circadian')
    return 'moderate';
  return 'limited';
}

function calculatePersonalizationScore(rec: any, userId: string): number {
  // This would analyze how well the recommendation fits the user's specific patterns
  return Math.random() * 40 + 60; // Simulated 60-100% personalization score
}

function generateImplementationSteps(rec: any): string[] {
  return [
    'Assess current situation',
    'Set specific, measurable goals',
    'Create implementation timeline',
    'Track progress daily',
    'Adjust approach based on results',
  ];
}

function generateExpectedOutcomes(rec: any): string[] {
  return [
    'Improved sleep quality within 1-2 weeks',
    'Better daytime energy and mood',
    'Enhanced cognitive performance',
    'Reduced sleep-related health risks',
  ];
}

function calculateEnvironmentScore(factors: any): number {
  if (!factors) return 3;

  let score = 0;
  let count = 0;

  if (factors.roomTemperature) {
    // Optimal range 65-68°F
    score +=
      factors.roomTemperature >= 65 && factors.roomTemperature <= 68 ? 5 : 3;
    count++;
  }

  if (factors.roomNoise) {
    const noiseScores = { silent: 5, quiet: 4, moderate: 2, loud: 1 };
    score += noiseScores[factors.roomNoise as keyof typeof noiseScores] || 3;
    count++;
  }

  if (factors.roomLight) {
    const lightScores = { dark: 5, dim: 3, bright: 1 };
    score += lightScores[factors.roomLight as keyof typeof lightScores] || 3;
    count++;
  }

  if (factors.mattressComfort) {
    score += factors.mattressComfort;
    count++;
  }

  return count > 0 ? score / count : 3;
}

function generateQualityRecommendations(
  qualityFactors: any,
  environmentalFactors: any,
): string[] {
  const recommendations = [];

  if (qualityFactors.sleep < 3) {
    recommendations.push(
      'Focus on sleep hygiene improvements and consistent schedule',
    );
  }

  if (qualityFactors.environment < 3) {
    recommendations.push(
      'Optimize bedroom environment for temperature, light, and noise',
    );
  }

  if (qualityFactors.stress > 3) {
    recommendations.push(
      'Consider stress reduction techniques like meditation or yoga',
    );
  }

  if (environmentalFactors?.partnerDisturbance) {
    recommendations.push(
      'Discuss sleep schedules with your partner or consider separate sleep spaces',
    );
  }

  if (environmentalFactors?.nightmares) {
    recommendations.push(
      'Practice relaxation techniques before bed and consider speaking with a sleep specialist',
    );
  }

  return recommendations;
}

function calculateAssessmentCompleteness(assessmentData: any): number {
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

export default routes;
