/**
 * User Management Routes - Comprehensive Authentication & Profile System
 *
 * Enterprise-grade user management with:
 * - JWT-based authentication with refresh tokens
 * - Complete profile management
 * - Password security with proper hashing
 * - Rate limiting for sensitive operations
 * - Account management (soft delete)
 * - User settings and preferences
 * - Comprehensive validation and error handling
 */

import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { HTTPException } from 'hono/http-exception';
import bcrypt from 'bcryptjs';
import { BusinessLogicService } from '../services/BusinessLogic.service.js';
import {
  authMiddleware,
  optionalAuthMiddleware,
  generateJWTToken,
  refreshJWTToken,
} from '../middleware/auth.js';
import { getPrisma } from '../db/prisma.js';
import { nanoid } from 'nanoid';

const routes = new Hono();

// ============================================================================
// SIMPLE RATE LIMITING (In production, use Redis or proper rate limiter)
// ============================================================================

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function createSimpleRateLimit(maxAttempts: number, windowMs: number) {
  return async (c: any, next: any) => {
    const key =
      c.req.header('x-forwarded-for') ||
      c.req.header('x-real-ip') ||
      'anonymous';
    const now = Date.now();

    const record = rateLimitStore.get(key);
    if (record && now < record.resetTime) {
      if (record.count >= maxAttempts) {
        throw new HTTPException(429, {
          message: 'Too many requests. Please try again later.',
        });
      }
      record.count++;
    } else {
      rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    }

    await next();
  };
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const registerSchema = z.object({
  email: z.string().email('Invalid email format').max(320),
  name: z.string().min(2, 'Name must be at least 2 characters').max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain uppercase, lowercase, and number',
    ),
  timezone: z.string().max(50).default('UTC'),
  profile: z
    .object({
      age: z.number().int().min(13).max(120).optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      goals: z.array(z.string().max(100)).max(10).optional(),
    })
    .optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  avatar: z.string().url().optional(),
  timezone: z.string().max(50).optional(),
  preferences: z.record(z.any()).optional(),
  metadata: z
    .object({
      age: z.number().int().min(13).max(120).optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      goals: z.array(z.string().max(100)).max(10).optional(),
    })
    .optional(),
});

const settingsUpdateSchema = z.object({
  sleep: z
    .object({
      targetDuration: z.number().min(4).max(12).optional(),
      targetBedtime: z
        .string()
        .regex(/^\d{2}:\d{2}:\d{2}$/)
        .optional(),
      targetWakeTime: z
        .string()
        .regex(/^\d{2}:\d{2}:\d{2}$/)
        .optional(),
      smartAlarmEnabled: z.boolean().optional(),
      smartAlarmWindow: z.number().int().min(5).max(60).optional(),
    })
    .optional(),
  habits: z
    .object({
      defaultReminders: z
        .array(z.string().regex(/^\d{2}:\d{2}$/))
        .max(5)
        .optional(),
      streakNotifications: z.boolean().optional(),
      weeklyReport: z.boolean().optional(),
    })
    .optional(),
  notifications: z
    .object({
      pushEnabled: z.boolean().optional(),
      emailEnabled: z.boolean().optional(),
      smartAlarms: z.boolean().optional(),
      habitReminders: z.boolean().optional(),
      clubInvites: z.boolean().optional(),
      weeklyReports: z.boolean().optional(),
    })
    .optional(),
  privacy: z
    .object({
      profileVisibility: z.enum(['public', 'friends', 'private']).optional(),
      shareAnalytics: z.boolean().optional(),
      showOnlineStatus: z.boolean().optional(),
    })
    .optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain uppercase, lowercase, and number',
    ),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email format'),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// ============================================================================
// USER REGISTRATION AND AUTHENTICATION
// ============================================================================

/**
 * POST /rise/api/users/register
 * Complete user registration with profile setup
 */
routes.post(
  '/users/register',
  createSimpleRateLimit(10, 60 * 60 * 1000), // 10 per hour
  zValidator('json', registerSchema),
  async c => {
    try {
      const data = c.req.valid('json');

      // Check if user already exists
      const prisma = getPrisma();
      const existingUser = await prisma.user.findUnique({
        where: { email: data.email },
      });

      if (existingUser) {
        throw new HTTPException(409, {
          message: 'User with this email already exists',
        });
      }

      // Hash password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(data.password, saltRounds);

      // Create user with profile using business service
      const user = await BusinessLogicService.createUserWithProfile({
        email: data.email,
        name: data.name,
        authProvider: 'jwt',
        timezone: data.timezone,
        profileData: data.profile,
      });

      // Store password in user preferences for JWT auth
      await prisma.user.update({
        where: { id: user.id },
        data: {
          preferences: {
            ...((user.preferences as object) || {}),
            password: hashedPassword,
          },
        },
      });

      // Generate JWT tokens
      const accessToken = generateJWTToken({
        userId: user.id,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
      });

      const refreshToken = generateJWTToken({
        userId: user.id,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
      }); // In production, use different secret and longer expiry

      return c.json(
        {
          success: true,
          message: 'Registration successful',
          data: {
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              timezone: user.timezone,
              // isActive: user.isActive, // Field doesn't exist in User type
              createdAt: user.createdAt,
            },
            tokens: {
              accessToken,
              refreshToken,
              expiresIn: '24h',
            },
            onboarding: {
              profileCreated: true,
              defaultHabitsCreated: true,
              sleepProfileCreated: true,
              nextSteps: [
                'Complete your sleep assessment',
                'Set your first habit goals',
                'Explore nearby sports clubs',
                'Customize your notification preferences',
              ],
            },
          },
          metadata: {
            profileCompleteness: 65,
            registrationMethod: 'email',
            createdAt: user.createdAt,
          },
        },
        201,
      );
    } catch (error) {
      if (error instanceof HTTPException) throw error;

      console.error('Registration failed:', error);
      throw new HTTPException(400, {
        message: 'Registration failed',
        // details: error instanceof Error ? error.message : 'Unknown error', // Not supported
      });
    }
  },
);

/**
 * POST /rise/api/users/login
 * JWT-based authentication
 */
routes.post(
  '/users/login',
  createSimpleRateLimit(5, 15 * 60 * 1000), // 5 per 15 minutes
  zValidator('json', loginSchema),
  async c => {
    try {
      const { email, password } = c.req.valid('json');

      // Find user by email
      const prisma = getPrisma();
      const user = await prisma.user.findUnique({
        where: { email },
      });

      if (!user) {
        throw new HTTPException(401, {
          message: 'Invalid email or password',
        });
      }

      // For now, we'll implement password storage later
      // This is a placeholder for JWT auth - password will be stored in metadata
      const storedPassword = (
        user.preferences as {
          password?: string;
          [key: string]: unknown;
        } | null
      )?.password;
      if (!storedPassword) {
        throw new HTTPException(401, {
          message: 'Please use your external authentication provider',
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, storedPassword);
      if (!isPasswordValid) {
        throw new HTTPException(401, {
          message: 'Invalid email or password',
        });
      }

      // Update last active timestamp
      await prisma.user.update({
        where: { id: user.id },
        data: { lastActiveAt: new Date() },
      });

      // Generate tokens
      const accessToken = generateJWTToken({
        userId: user.id,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
      });

      const refreshToken = generateJWTToken({
        userId: user.id,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
      });

      return c.json({
        success: true,
        message: 'Login successful',
        data: {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            timezone: user.timezone,
            lastActiveAt: user.lastActiveAt,
          },
          tokens: {
            accessToken,
            refreshToken,
            expiresIn: '24h',
          },
        },
        metadata: {
          loginMethod: 'email',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;

      console.error('Login failed:', error);
      throw new HTTPException(401, {
        message: 'Authentication failed',
      });
    }
  },
);

/**
 * POST /rise/api/users/refresh
 * Refresh JWT tokens
 */
routes.post(
  '/users/refresh',
  zValidator('json', refreshTokenSchema),
  async c => {
    try {
      const { refreshToken } = c.req.valid('json');

      // Generate new access token
      const newAccessToken = refreshJWTToken(refreshToken);

      return c.json({
        success: true,
        data: {
          accessToken: newAccessToken,
          expiresIn: '24h',
        },
        metadata: {
          refreshedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('Token refresh failed:', error);
      throw new HTTPException(401, {
        message: 'Invalid refresh token',
      });
    }
  },
);

// ============================================================================
// USER PROFILE MANAGEMENT
// ============================================================================

/**
 * GET /rise/api/users/profile
 * Get full user profile with related data
 */
routes.get('/users/profile', authMiddleware, async c => {
  try {
    const user = c.get('user')!;

    // Get comprehensive user profile
    const fullProfile = await BusinessLogicService.getUserWithFullProfile(
      user.id,
    );

    if (!fullProfile) {
      throw new HTTPException(404, { message: 'User profile not found' });
    }

    return c.json({
      success: true,
      data: {
        user: {
          id: fullProfile.id,
          email: fullProfile.email,
          name: fullProfile.name,
          avatar: fullProfile.avatar || null,
          timezone: fullProfile.timezone,
          preferences: fullProfile.preferences ?? {},
          // Note: metadata and isActive fields not available in User schema
          createdAt: fullProfile.createdAt || new Date(),
          updatedAt: fullProfile.updatedAt || new Date(),
          lastActiveAt: fullProfile.lastActiveAt || null,
        },
        sleepProfile: fullProfile.sleepProfile
          ? {
              targetBedtime: fullProfile.sleepProfile.targetBedtime,
              targetWakeTime: fullProfile.sleepProfile.targetWakeTime,
              targetSleepDuration:
                Number(fullProfile.sleepProfile.targetSleepDuration) || 8,
              isSmartAlarmEnabled:
                fullProfile.sleepProfile.isSmartAlarmEnabled || false,
              smartAlarmWindow: fullProfile.sleepProfile.smartAlarmWindow || 30,
              avgSleepOnset:
                Number(fullProfile.sleepProfile.avgSleepOnset) || 0,
              sleepDebt: Number(fullProfile.sleepProfile.sleepDebt) || 0,
            }
          : null,
        habits: fullProfile.habits.map(habit => ({
          id: habit.id,
          name: habit.name,
          description: habit.description,
          category: habit.category,
          icon: habit.icon,
          color: habit.color,
          targetFrequency: habit.targetFrequency,
          targetCount: habit.targetCount,
          currentStreak: habit.currentStreak ?? 0,
          longestStreak: habit.longestStreak || 0,
          totalCompletions: habit.totalCompletions || 0,
          isActive: habit.isActive,
          reminders: habit.reminders,
        })),
        clubs: fullProfile.clubMemberships.map(membership => ({
          clubId: membership.clubId,
          clubName: membership.clubName,
          role: membership.role,
          joinedAt: membership.joinedAt,
        })),
        analytics: fullProfile.analytics,
      },
      metadata: {
        cacheAge: Date.now() - (fullProfile.cacheTime || Date.now()),
        dataFreshness:
          (fullProfile.cacheTime || 0) > Date.now() - 60000
            ? 'fresh'
            : 'cached',
        lastUpdated: fullProfile.updatedAt || new Date(),
      },
    });
  } catch (error) {
    console.error('Profile fetch failed:', error);
    throw new HTTPException(500, {
      message: 'Failed to fetch user profile',
    });
  }
});

/**
 * PUT /rise/api/users/profile
 * Update user profile
 */
routes.put(
  '/users/profile',
  authMiddleware,
  zValidator('json', profileUpdateSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const updates = c.req.valid('json');

      // Update user record
      const prisma = getPrisma();
      const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
          ...updates,
          updatedAt: new Date(),
        },
      });

      if (!updatedUser) {
        throw new HTTPException(404, { message: 'User not found' });
      }

      // Clear user cache
      BusinessLogicService.clearUserCache(user.id);

      return c.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            name: updatedUser.name,
            avatar: updatedUser.avatar,
            timezone: updatedUser.timezone,
            preferences: updatedUser.preferences ?? {},
            // Note: metadata field not available in User schema
            updatedAt: updatedUser.updatedAt,
          },
        },
        metadata: {
          updatedFields: Object.keys(updates),
          updatedAt: updatedUser.updatedAt,
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;

      console.error('Profile update failed:', error);
      throw new HTTPException(400, {
        message: 'Failed to update profile',
      });
    }
  },
);

// ============================================================================
// USER SETTINGS MANAGEMENT
// ============================================================================

/**
 * GET /rise/api/users/settings
 * Get user preferences and settings
 */
routes.get('/users/settings', authMiddleware, async c => {
  try {
    const user = c.get('user')!;

    // Get all user settings
    const prisma = getPrisma();
    const userSettings = await prisma.userSetting.findMany({
      where: { userId: user.id },
    });

    // Organize settings by category
    const settings: Record<string, Record<string, any>> = {};
    for (const setting of userSettings) {
      if (setting && setting.category) {
        if (!settings[setting.category]) {
          settings[setting.category] = {};
        }
        if (setting.key && settings[setting.category]) {
          settings[setting.category][setting.key] = setting.value;
        }
      }
    }

    // Add default settings if not found
    const defaultSettings = {
      sleep: {
        targetDuration: 8.0,
        smartAlarmEnabled: true,
        smartAlarmWindow: 30,
      },
      habits: {
        streakNotifications: true,
        weeklyReport: true,
        defaultReminders: ['09:00', '18:00'],
      },
      notifications: {
        pushEnabled: true,
        emailEnabled: true,
        smartAlarms: true,
        habitReminders: true,
        clubInvites: true,
        weeklyReports: true,
      },
      privacy: {
        profileVisibility: 'public',
        shareAnalytics: true,
        showOnlineStatus: true,
      },
    };

    // Merge with defaults
    for (const [category, defaults] of Object.entries(defaultSettings)) {
      settings[category] = { ...defaults, ...settings[category] };
    }

    return c.json({
      success: true,
      data: { settings },
      metadata: {
        totalSettings: userSettings.length,
        lastUpdated:
          userSettings.length > 0
            ? Math.max(
                ...userSettings.map(s => new Date(s.updatedAt).getTime()),
              )
            : null,
      },
    });
  } catch (error) {
    console.error('Settings fetch failed:', error);
    throw new HTTPException(500, {
      message: 'Failed to fetch user settings',
    });
  }
});

/**
 * PUT /rise/api/users/settings
 * Update user settings
 */
routes.put(
  '/users/settings',
  authMiddleware,
  zValidator('json', settingsUpdateSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const updates = c.req.valid('json');

      const prisma = getPrisma();
      const updatedSettings: Array<{
        category: string;
        key: string;
        value: any;
      }> = [];

      // Process each category
      for (const [category, categorySettings] of Object.entries(updates)) {
        if (categorySettings && typeof categorySettings === 'object') {
          for (const [key, value] of Object.entries(categorySettings)) {
            // Upsert setting
            await prisma.userSetting.upsert({
              where: {
                userId: user.id,
                key,
              },
              update: {
                value,
                updatedAt: new Date(),
              },
              create: {
                id: nanoid(),
                userId: user.id,
                category,
                key,
                value,
                createdAt: new Date(),
                updatedAt: new Date(),
              },
            });

            updatedSettings.push({ category, key, value });
          }
        }
      }

      // If sleep settings were updated, update sleep profile
      if (updates.sleep) {
        const sleepUpdates: any = {};
        if (updates.sleep.targetDuration)
          sleepUpdates.targetSleepDuration = updates.sleep.targetDuration;
        if (updates.sleep.targetBedtime)
          sleepUpdates.targetBedtime = updates.sleep.targetBedtime;
        if (updates.sleep.targetWakeTime)
          sleepUpdates.targetWakeTime = updates.sleep.targetWakeTime;
        if (updates.sleep.smartAlarmEnabled !== undefined)
          sleepUpdates.isSmartAlarmEnabled = updates.sleep.smartAlarmEnabled;
        if (updates.sleep.smartAlarmWindow)
          sleepUpdates.smartAlarmWindow = updates.sleep.smartAlarmWindow;

        if (Object.keys(sleepUpdates).length > 0) {
          await prisma.sleepProfile.updateMany({
            where: { userId: user.id },
            data: {
              ...sleepUpdates,
              updatedAt: new Date(),
            },
          });
        }
      }

      // Clear user cache
      BusinessLogicService.clearUserCache(user.id);

      return c.json({
        success: true,
        message: 'Settings updated successfully',
        data: {
          updatedSettings,
        },
        metadata: {
          totalUpdated: updatedSettings.length,
          categories: Object.keys(updates),
          updatedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;

      console.error('Settings update failed:', error);
      throw new HTTPException(400, {
        message: 'Failed to update settings',
      });
    }
  },
);

// ============================================================================
// PASSWORD MANAGEMENT
// ============================================================================

/**
 * POST /rise/api/users/change-password
 * Change user password
 */
routes.post(
  '/users/change-password',
  createSimpleRateLimit(3, 60 * 60 * 1000), // 3 per hour
  authMiddleware,
  zValidator('json', changePasswordSchema),
  async c => {
    try {
      const user = c.get('user')!;
      const { currentPassword, newPassword } = c.req.valid('json');

      // Get current user with password
      const prisma = getPrisma();
      const currentUser = await prisma.user.findUnique({
        where: { id: user.id },
      });

      if (!currentUser) {
        throw new HTTPException(404, { message: 'User not found' });
      }

      // Get stored password from preferences
      const storedPassword = (
        currentUser.preferences as {
          password?: string;
          [key: string]: unknown;
        } | null
      )?.password;
      if (!storedPassword) {
        throw new HTTPException(400, {
          message: 'Cannot change password for this authentication method',
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        storedPassword,
      );

      if (!isCurrentPasswordValid) {
        throw new HTTPException(401, {
          message: 'Current password is incorrect',
        });
      }

      // Hash new password
      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update password in preferences
      await prisma.user.update({
        where: { id: user.id },
        data: {
          preferences: {
            ...((currentUser.preferences as object) || {}),
            password: hashedNewPassword,
          },
          updatedAt: new Date(),
        },
      });

      return c.json({
        success: true,
        message: 'Password changed successfully',
        metadata: {
          changedAt: new Date().toISOString(),
        },
      });
    } catch (error) {
      if (error instanceof HTTPException) throw error;

      console.error('Password change failed:', error);
      throw new HTTPException(400, {
        message: 'Failed to change password',
      });
    }
  },
);

/**
 * POST /rise/api/users/forgot-password
 * Password reset flow initialization
 */
routes.post(
  '/users/forgot-password',
  createSimpleRateLimit(5, 15 * 60 * 1000), // 5 per 15 minutes
  zValidator('json', forgotPasswordSchema),
  async c => {
    try {
      const { email } = c.req.valid('json');

      // Check if user exists
      const prisma = getPrisma();
      const user = await prisma.user.findUnique({
        where: { email },
      });

      // Always return success for security (don't reveal if email exists)
      if (!user) {
        return c.json({
          success: true,
          message:
            'If an account with this email exists, you will receive a password reset link.',
        });
      }

      // Generate reset token (in production, store this securely with expiration)
      const resetToken = nanoid(32);
      const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      // Store reset token in user preferences (in production, use separate table)
      await prisma.user.update({
        where: { id: user.id },
        data: {
          preferences: {
            ...((user.preferences as object) || {}),
            passwordReset: {
              token: resetToken,
              expiry: resetExpiry.toISOString(),
              requestedAt: new Date().toISOString(),
            },
          },
          updatedAt: new Date(),
        },
      });

      // TODO: Send email with reset link
      // In production, implement email service integration
      console.log(
        `Password reset requested for ${email}, token: ${resetToken}`,
      );

      return c.json({
        success: true,
        message:
          'If an account with this email exists, you will receive a password reset link.',
        metadata: {
          // Only include in development
          ...(process.env.NODE_ENV === 'development' && {
            resetToken,
            resetLink: `/reset-password?token=${resetToken}`,
          }),
        },
      });
    } catch (error) {
      console.error('Password reset request failed:', error);
      throw new HTTPException(500, {
        message: 'Failed to process password reset request',
      });
    }
  },
);

// ============================================================================
// ACCOUNT MANAGEMENT
// ============================================================================

/**
 * DELETE /rise/api/users/account
 * Soft delete user account
 */
routes.delete('/users/account', authMiddleware, async c => {
  try {
    const user = c.get('user')!;

    // Soft delete by deactivating account
    const prisma = getPrisma();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        email: `deleted_${user.id}@daydii.app`, // Anonymize email
        name: 'Deleted User',
        avatar: null,
        preferences: {
          // Note: user.preferences not available in AuthenticatedUser type
          deletedAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      },
    });

    // Deactivate related records
    await Promise.all([
      // Deactivate habits
      prisma.habit.updateMany({
        where: { userId: user.id },
        data: { isActive: false },
      }),

      // Deactivate club memberships
      prisma.sportClubMember.updateMany({
        where: { userId: user.id },
        data: { isActive: false },
      }),

      // Deactivate sleep profiles
      prisma.sleepProfile.updateMany({
        where: { userId: user.id },
        data: { isActive: false },
      }),
    ]);

    // Clear all caches
    BusinessLogicService.clearUserCache(user.id);

    return c.json({
      success: true,
      message: 'Account has been deactivated successfully',
      metadata: {
        deletedAt: new Date().toISOString(),
        note: 'Your data has been anonymized and your account deactivated. Contact support within 30 days for recovery.',
      },
    });
  } catch (error) {
    console.error('Account deletion failed:', error);
    throw new HTTPException(500, {
      message: 'Failed to delete account',
    });
  }
});

export default routes;
