/**
 * Tightly Coupled API Routes - Direct Business Logic Integration
 *
 * This implements tight coupling patterns for better performance:
 * - Direct service integration without interface layers
 * - Embedded validation and business rules
 * - Unified error handling and response formatting
 * - In-line authentication and authorization
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import { BusinessLogicService } from '../services/BusinessLogic.service.js';
import { authMiddleware, optionalAuthMiddleware } from '../middleware/auth.js';

const routes = new Hono();

// ============================================================================
// USER MANAGEMENT ROUTES - TIGHTLY COUPLED
// ============================================================================

// Create user with complete profile setup (tight coupling)
routes.post(
  '/users/register',
  zValidator(
    'json',
    z.object({
      email: z.string().email(),
      name: z.string().min(2).max(50),
      password: z.string().min(8).optional(), // For JWT auth
      authProvider: z.enum(['jwt', 'clerk']).default('jwt'),
      timezone: z.string().default('UTC'),
      profile: z
        .object({
          age: z.number().min(13).max(120).optional(),
          gender: z.enum(['male', 'female', 'other']).optional(),
          fitnessLevel: z
            .enum(['beginner', 'intermediate', 'advanced'])
            .optional(),
          goals: z.array(z.string()).optional(),
        })
        .optional(),
    }),
  ),
  async c => {
    try {
      const data = c.req.valid('json');

      // Tight coupling: Direct service call with embedded business logic
      const user = await BusinessLogicService.createUserWithProfile({
        email: data.email,
        name: data.name,
        authProvider: data.authProvider,
        timezone: data.timezone,
        profileData: data.profile,
      });

      // Tight coupling: Direct response formatting with business context
      return c.json(
        {
          success: true,
          data: {
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              timezone: user.timezone,
              createdAt: user.createdAt,
            },
            onboarding: {
              defaultProfileCreated: true,
              defaultHabitsCreated: true,
              nextSteps: [
                'Complete sleep assessment',
                'Set your first habit goals',
                'Explore nearby sports clubs',
              ],
            },
            recommendations: [
              'Start with 3 simple daily habits',
              'Set a consistent sleep schedule',
              'Join a local sports community',
            ],
          },
          metadata: {
            profileCompleteness: 60, // Initial profile completeness
            suggestedActions: 3,
            createdAt: user.createdAt,
          },
        },
        201,
      );
    } catch (error) {
      if (error instanceof HTTPException) throw error;

      // Tight coupling: Embedded error handling with business context
      console.error('User registration failed:', error);
      throw new HTTPException(400, {
        message: 'Failed to create user profile',
        // details: error instanceof Error ? error.message : 'Unknown error', // Not supported
      });
    }
  },
);

// Get user profile with all related data (tight coupling)
routes.get('/users/profile', authMiddleware, async c => {
  try {
    const user = c.get('user');

    // Tight coupling: Single service call gets everything
    const fullProfile = await BusinessLogicService.getUserWithFullProfile(
      user!.id,
    );

    // Tight coupling: Direct response with computed analytics
    return c.json({
      success: true,
      data: {
        user: {
          id: fullProfile.id,
          email: fullProfile.email,
          name: fullProfile.name,
          timezone: fullProfile.timezone,
          isActive: fullProfile.isActive,
          metadata: fullProfile.metadata,
        },
        sleepProfile: fullProfile.sleepProfile
          ? {
              targetBedtime: fullProfile.sleepProfile.targetBedtime,
              targetWakeTime: fullProfile.sleepProfile.targetWakeTime,
              targetSleepDuration: Number(fullProfile.sleepProfile.targetSleepDuration) || Number(fullProfile.sleepProfile.sleepDurationGoal) || 8,
              isSmartAlarmEnabled: fullProfile.sleepProfile.isSmartAlarmEnabled,
              smartAlarmWindow: fullProfile.sleepProfile.smartAlarmWindow,
            }
          : null,
        habits: fullProfile.habits.map((habit) => ({
          id: habit.id,
          name: habit.name,
          // Note: type field not available in Habit schema
          currentStreak: habit.currentStreak ?? 0,
          longestStreak: habit.longestStreak ?? 0,
          totalCompletions: habit.totalCompletions ?? 0,
          // Note: lastCompletedAt and priority fields not available in Habit schema
          isActive: habit.isActive,
        })),
        clubs: fullProfile.clubMemberships.map((membership) => ({
          clubId: membership.clubId,
          clubName: membership.clubName,
          role: membership.role,
        })),
        analytics: fullProfile.analytics,
      },
      metadata: {
        cacheAge: Date.now() - fullProfile.cacheTime,
        dataFreshness:
          fullProfile.cacheTime > Date.now() - 60000 ? 'fresh' : 'cached',
      },
    });
  } catch (error) {
    console.error('Profile fetch failed:', error);
    throw new HTTPException(500, { message: 'Failed to fetch user profile' });
  }
});

// ============================================================================
// HABIT TRACKING ROUTES - TIGHTLY COUPLED
// ============================================================================

// Complete habit with streak calculation (tight coupling)
routes.post(
  '/habits/:habitId/complete',
  authMiddleware,
  zValidator(
    'param',
    z.object({
      habitId: z.string().min(1),
    }),
  ),
  zValidator(
    'json',
    z.object({
      completedAt: z.string().datetime().optional(),
      notes: z.string().max(500).optional(),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      const { habitId } = c.req.valid('param');
      const { completedAt, notes } = c.req.valid('json');

      // Tight coupling: Single service call handles everything
      const result =
        await BusinessLogicService.completeHabitWithStreakCalculation(
          user!.id,
          habitId,
          completedAt ? new Date(completedAt) : undefined,
        );

      // Tight coupling: Response includes all computed data
      return c.json({
        success: true,
        data: {
          completion: result.completion,
          streak: {
            current: result.streak,
            achievement: result.achievement,
            message: result.achievement
              ? `Congratulations! You earned the "${result.achievement}" achievement!`
              : `Great job! You're on a ${result.streak} day streak!`,
          },
          stats: {
            totalCompletions: result.totalCompletions,
            streakMilestone: result.streak % 7 === 0 && result.streak > 0,
          },
          motivation: getMotivationalMessage(result.streak, result.achievement),
        },
        metadata: {
          completedAt: result.completion.completedAt,
          nextMilestone: getNextMilestone(result.streak),
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Habit completion failed:', error);
      throw new HTTPException(400, { message: 'Failed to complete habit' });
    }
  },
);

// ============================================================================
// SLEEP INTELLIGENCE ROUTES - TIGHTLY COUPLED
// ============================================================================

// Create smart alarm with sleep analysis (tight coupling)
routes.post(
  '/sleep/smart-alarm',
  authMiddleware,
  zValidator(
    'json',
    z.object({
      targetWakeTime: z.string().datetime(),
      bedtimeReminder: z.string().datetime().optional(),
      preferences: z
        .object({
          alarmSound: z.string().optional(),
          gradualWake: z.boolean().default(true),
          vibrationPattern: z
            .enum(['gentle', 'standard', 'strong'])
            .default('standard'),
        })
        .optional(),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      const { targetWakeTime, bedtimeReminder, preferences } =
        c.req.valid('json');

      // Tight coupling: Service handles complex sleep analysis
      const alarmResult =
        await BusinessLogicService.createSmartAlarmWithSleepAnalysis(
          user!.id,
          new Date(targetWakeTime),
          bedtimeReminder ? new Date(bedtimeReminder) : undefined,
        );

      // Tight coupling: Response includes sleep insights and recommendations
      return c.json({
        success: true,
        data: {
          alarm: {
            id: alarmResult.alarmId,
            targetWakeTime: alarmResult.targetWakeTime,
            earliestWakeTime: alarmResult.earliestWakeTime,
            bedtimeReminder: alarmResult.bedtimeReminder,
            preferences: preferences || {},
          },
          sleepAnalysis: {
            recommendedSleepDuration: alarmResult.sleepGoal,
            personalizedInsights: alarmResult.recommendations,
            optimizationTips: [
              'Avoid screens 1 hour before bedtime',
              'Keep your bedroom cool (65-68°F)',
              'Maintain consistent sleep schedule',
            ],
          },
          schedule: {
            bedtimeRecommendation: alarmResult.bedtimeReminder,
            wakeTimeRange: {
              earliest: alarmResult.earliestWakeTime,
              target: alarmResult.targetWakeTime,
            },
            totalSleepOpportunity: alarmResult.sleepGoal,
          },
        },
        metadata: {
          createdAt: new Date().toISOString(),
          nextOptimization:
            "Tomorrow we'll analyze your sleep quality to improve recommendations",
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Smart alarm creation failed:', error);
      throw new HTTPException(400, { message: 'Failed to create smart alarm' });
    }
  },
);

// ============================================================================
// SPORTS COMMUNITY ROUTES - TIGHTLY COUPLED
// ============================================================================

// Join sports club with validation (tight coupling)
routes.post(
  '/sports/clubs/:clubId/join',
  authMiddleware,
  zValidator(
    'param',
    z.object({
      clubId: z.string().min(1),
    }),
  ),
  zValidator(
    'json',
    z.object({
      introduction: z.string().max(500).optional(),
      skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      availability: z
        .array(
          z.enum([
            'monday',
            'tuesday',
            'wednesday',
            'thursday',
            'friday',
            'saturday',
            'sunday',
          ]),
        )
        .optional(),
    }),
  ),
  async c => {
    try {
      const user = c.get('user');
      const { clubId } = c.req.valid('param');
      const { introduction, skillLevel, availability } = c.req.valid('json');

      // Tight coupling: Service handles membership logic and validations
      const membershipResult =
        await BusinessLogicService.joinSportClubWithValidation(
          user!.id,
          clubId,
          'member',
        );

      // Tight coupling: Response includes community context and next steps
      return c.json({
        success: true,
        data: {
          membership: {
            id: membershipResult.membership.id,
            role: membershipResult.membership.role,
            joinedAt: membershipResult.membership.joinedAt,
          },
          club: membershipResult.club,
          community: {
            totalMembers: membershipResult.memberCount,
            welcomeMessage: `Welcome to ${membershipResult.club.name}! You're now part of a community of ${membershipResult.memberCount} ${membershipResult.club.sportType} enthusiasts.`,
            nextSteps: [
              'Complete your club profile',
              'Introduce yourself to other members',
              'Check upcoming events and activities',
              'Join club discussions',
            ],
          },
          recommendations: [
            'Attend your first event within 7 days',
            'Connect with 3 club members',
            'Share your skill level and goals',
          ],
        },
        metadata: {
          userProfile: {
            introduction,
            skillLevel,
            availability,
          },
          engagementSuggestions: [
            'Most active time: Weekends',
            'Popular activities: Group training, social events',
            'Next event: Check club calendar',
          ],
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;
      console.error('Club join failed:', error);
      throw new HTTPException(400, { message: 'Failed to join sports club' });
    }
  },
);

// ============================================================================
// ANALYTICS AND INSIGHTS - TIGHTLY COUPLED
// ============================================================================

// Get comprehensive user analytics (tight coupling)
routes.get('/analytics/dashboard', authMiddleware, async c => {
  try {
    const user = c.get('user');

    // Tight coupling: Get all user data in one call
    const fullProfile = await BusinessLogicService.getUserWithFullProfile(
      user!.id,
    );

    // Tight coupling: Calculate comprehensive analytics inline
    const analytics = {
      overview: {
        profileCompleteness: fullProfile.analytics.profileCompleteness,
        activeHabits: fullProfile.analytics.activeHabitsCount,
        clubMemberships: fullProfile.analytics.totalClubMemberships,
        sleepGoalStatus: fullProfile.analytics.sleepGoalAchieved,
      },
      habits: {
        totalHabits: fullProfile.habits.length,
        completedToday: 0, // Would calculate from completions
        longestStreak: Math.max(
          ...fullProfile.habits.map((h) => h.longestStreak ?? 0),
        ),
        averageStreak:
          fullProfile.habits.reduce(
            (sum: number, h) => sum + (h.currentStreak ?? 0),
            0,
          ) / (fullProfile.habits.length || 1),
      },
      sleep: fullProfile.sleepProfile
        ? {
            targetDuration: Number(fullProfile.sleepProfile.targetSleepDuration) || Number(fullProfile.sleepProfile.sleepDurationGoal) || 8,
            consistency: 85, // Would calculate from sleep sessions
            smartAlarmsActive: fullProfile.sleepProfile.isSmartAlarmEnabled,
          }
        : null,
      social: {
        clubsJoined: fullProfile.clubMemberships.length,
        totalConnections: 0, // Would calculate from friendships
        eventsAttended: 0, // Would calculate from events
      },
      insights: [
        'Your habit consistency is improving!',
        'Consider joining one more sports club',
        'Your sleep schedule is well-optimized',
      ],
      goals: [
        { type: 'habit', target: 'Complete 30-day streak', progress: 60 },
        { type: 'sleep', target: 'Maintain 8h sleep', progress: 85 },
        { type: 'social', target: 'Join 2 clubs', progress: 50 },
      ],
    };

    return c.json({
      success: true,
      data: analytics,
      metadata: {
        generatedAt: new Date().toISOString(),
        dataFreshness: 'real-time',
        cacheStatus: BusinessLogicService.getCacheStats(),
      },
    });
  } catch (error) {
    console.error('Analytics fetch failed:', error);
    throw new HTTPException(500, { message: 'Failed to fetch analytics' });
  }
});

// ============================================================================
// UTILITY METHODS FOR TIGHT COUPLING
// ============================================================================

// Tight coupling: Embedded utility methods
function getMotivationalMessage(
  streak: number,
  achievement: string | null,
): string {
  if (achievement) {
    return `🎉 Amazing! You've unlocked the "${achievement}" achievement!`;
  }

  if (streak === 1)
    return '🌟 Great start! Every journey begins with a single step.';
  if (streak < 7)
    return `🔥 Keep it up! You're building momentum with ${streak} days in a row!`;
  if (streak < 30)
    return `💪 Incredible! ${streak} days strong - you're developing a real habit!`;
  return `🏆 Outstanding! ${streak} days - you're a habit master!`;
}

function getNextMilestone(currentStreak: number): {
  days: number;
  message: string;
} {
  const milestones = [7, 14, 30, 60, 100, 365];
  const nextMilestone =
    milestones.find(m => m > currentStreak) || currentStreak + 100;

  return {
    days: nextMilestone - currentStreak,
    message: `${nextMilestone - currentStreak} days until your ${nextMilestone}-day milestone!`,
  };
}

export default routes;
