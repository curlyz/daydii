/**
 * User Management tRPC Router - Clean Version
 *
 * Type-safe conversion of REST routes to tRPC procedures
 * Maintains exact same functionality with improved type safety
 */

import { z } from 'zod';
import * as bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import { router, publicProcedure, protectedProcedure } from '../index.js';
import { TRPCError } from '@trpc/server';
import type { Prisma } from '@prisma/client';
import { BusinessLogicService } from '../../services/BusinessLogic.service.js';
import { generateJWTToken, refreshJWTToken } from '../../middleware/auth.js';
import {
  createUserWithHashedPassword,
  generateAuthTokens,
  refreshAccessToken,
  findUserByEmailWithAuth,
  updateUserLastActive,
  generatePasswordResetToken,
  updateUserPassword,
  softDeleteUserAccount,
  generateOnboardingData,
  calculateUserProfileCompleteness,
  validateUserCredentials,
} from '../../utils/authHelpers.js';
import {
  handleTRPCAuthError,
  handleTRPCValidationError,
  handleTRPCDatabaseError,
  handleTRPCServiceError,
  handleTRPCRateLimitError,
  handleGenericTRPCError,
} from '../../utils/errorHandling.js';
import { defaultLogger } from '../../utils/logger.js';

// ============================================================================
// INPUT SCHEMAS
// ============================================================================

const registerInput = z.object({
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

const loginInput = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateInput = z.object({
  name: z.string().min(2).max(255).optional(),
  avatar: z.string().url().optional(),
  timezone: z.string().max(50).optional(),
  preferences: z.record(z.unknown()).optional(),
  metadata: z
    .object({
      age: z.number().int().min(13).max(120).optional(),
      gender: z.enum(['male', 'female', 'other']).optional(),
      fitnessLevel: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
      goals: z.array(z.string().max(100)).max(10).optional(),
    })
    .optional(),
});

const changePasswordInput = z.object({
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

const forgotPasswordInput = z.object({
  email: z.string().email('Invalid email format'),
});

const refreshTokenInput = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// ============================================================================
// RATE LIMITING HELPER
// ============================================================================

const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): void {
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (record && now < record.resetTime) {
    if (record.count >= maxAttempts) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Too many requests. Please try again later.',
      });
    }
    record.count++;
  } else {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
  }
}

// ============================================================================
// USER ROUTER
// ============================================================================

export const userRouter = router({
  // Register new user
  register: publicProcedure
    .input(registerInput)
    .mutation(async ({ input, ctx }) => {
      // Rate limiting: 10 per hour
      const key = `register:${ctx.requestId || 'anonymous'}`;
      checkRateLimit(key, 10, 60 * 60 * 1000);

      try {
        // Check if user already exists
        const existingUser = await ctx.db.user.findUnique({
          where: { email: input.email },
        });

        if (existingUser) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'User with this email already exists',
          });
        }

        // Create user with hashed password and profile
        const user = await createUserWithHashedPassword({
          email: input.email,
          name: input.name,
          password: input.password,
          timezone: input.timezone,
          profileData: input.profile,
        });

        // Generate authentication tokens
        const tokens = generateAuthTokens({
          userId: user.id,
          email: user.email ?? undefined,
          name: user.name ?? undefined,
        });

        return {
          user: {
            id: user.id,
            email: user.email,
            name: user.name,
            avatar: user.avatar,
            timezone: user.timezone,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          },
          tokens,
          onboarding: generateOnboardingData(
            user as unknown as {
              [key: string]: unknown;
              id: string;
              name: string;
              email?: string | null;
            },
          ),
          metadata: {
            profileCompleteness: calculateUserProfileCompleteness(user),
            registrationMethod: 'email',
            createdAt: user.createdAt,
          },
        };
      } catch (error) {
        handleGenericTRPCError(
          error,
          'user registration',
          'Registration failed',
        );
      }
    }),

  // Login user
  login: publicProcedure.input(loginInput).mutation(async ({ input, ctx }) => {
    // Rate limiting: 5 per 15 minutes
    const key = `login:${ctx.requestId || 'anonymous'}`;
    checkRateLimit(key, 5, 15 * 60 * 1000);

    try {
      const { email, password } = input;

      // Validate user credentials
      const user = await validateUserCredentials(email, password);

      // Update last active timestamp
      await updateUserLastActive(user.id);

      // Generate authentication tokens
      const tokens = generateAuthTokens({
        userId: user.id,
        email: user.email ?? undefined,
        name: user.name ?? undefined,
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          timezone: user.timezone,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          lastActiveAt: user.lastActiveAt,
        },
        tokens,
        metadata: {
          loginMethod: 'email',
          timestamp: new Date().toISOString(),
        },
      };
    } catch (error) {
      handleTRPCAuthError(error, 'user login');
    }
  }),

  // Refresh JWT token
  refresh: publicProcedure
    .input(refreshTokenInput)
    .mutation(async ({ input }) => {
      try {
        return refreshAccessToken(input.refreshToken);
      } catch (error) {
        handleTRPCAuthError(error, 'token refresh');
      }
    }),

  // Get user profile
  profile: protectedProcedure.query(async ({ ctx }) => {
    try {
      const user = ctx.user;

      // Get comprehensive user profile
      const fullProfile = await BusinessLogicService.getUserWithFullProfile(
        user.id,
      );

      return {
        user: {
          id: fullProfile.id,
          email: fullProfile.email,
          name: fullProfile.name,
          avatar: fullProfile.avatar,
          timezone: fullProfile.timezone,
          preferences: fullProfile.preferences,
          metadata: fullProfile.metadata,
          isActive: fullProfile.isActive,
          createdAt: fullProfile.createdAt,
          updatedAt: fullProfile.updatedAt,
          lastActiveAt: fullProfile.lastActiveAt,
        },
        sleepProfile: fullProfile.sleepProfile
          ? {
              targetBedtime: fullProfile.sleepProfile.targetBedtime,
              targetWakeTime: fullProfile.sleepProfile.targetWakeTime,
              sleepDurationGoal: Number(
                fullProfile.sleepProfile.sleepDurationGoal,
              ),
              targetSleepDuration: Number(
                fullProfile.sleepProfile.targetSleepDuration,
              ),
              isSmartAlarmEnabled: fullProfile.sleepProfile.isSmartAlarmEnabled,
              smartAlarmWindow: fullProfile.sleepProfile.smartAlarmWindow,
              avgSleepOnset: fullProfile.sleepProfile.avgSleepOnset,
              sleepDebt: fullProfile.sleepProfile.sleepDebt,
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
          currentStreak: habit.currentStreak,
          longestStreak: habit.longestStreak,
          totalCompletions: habit.totalCompletions,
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
        metadata: {
          cacheAge: Date.now() - fullProfile.cacheTime,
          dataFreshness:
            fullProfile.cacheTime > Date.now() - 60000 ? 'fresh' : 'cached',
          lastUpdated: fullProfile.updatedAt,
        },
      };
    } catch (error) {
      defaultLogger.error('Profile fetch failed:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch user profile',
      });
    }
  }),

  // Update user profile
  updateProfile: protectedProcedure
    .input(profileUpdateInput)
    .mutation(async ({ input, ctx }) => {
      try {
        const user = ctx.user;

        const updatedUser = await ctx.db.user.update({
          where: { id: user.id },
          data: {
            avatar: input.avatar,
            name: input.name,
            timezone: input.timezone,
            preferences: input.preferences as Prisma.InputJsonValue,
            metadata: input.metadata as Prisma.InputJsonValue,
            updatedAt: new Date(),
          },
        });

        if (!updatedUser) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'User not found',
          });
        }

        // Clear user cache
        BusinessLogicService.clearUserCache(user.id);

        return {
          user: {
            id: updatedUser.id,
            email: updatedUser.email,
            name: updatedUser.name,
            avatar: updatedUser.avatar,
            timezone: updatedUser.timezone,
            createdAt: updatedUser.createdAt,
            updatedAt: updatedUser.updatedAt,
          },
          metadata: {
            updatedFields: Object.keys(input),
            updatedAt: updatedUser.updatedAt,
          },
        };
      } catch (error) {
        defaultLogger.error('Profile update failed:', error);
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Failed to update profile',
        });
      }
    }),

  // Change password
  changePassword: protectedProcedure
    .input(changePasswordInput)
    .mutation(async ({ input, ctx }) => {
      // Rate limiting: 3 per hour
      const key = `changePassword:${ctx.user.id}`;
      checkRateLimit(key, 3, 60 * 60 * 1000);

      try {
        const user = ctx.user;
        const { currentPassword, newPassword } = input;

        // Get current user with password
        const currentUser = await ctx.db.user.findUnique({
          where: { id: user.id },
        });

        if (!currentUser) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'User not found',
          });
        }
        const preferences = currentUser.preferences as Prisma.JsonObject;
        const storedPassword = preferences?.password as string;

        if (!storedPassword) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Cannot change password for this authentication method',
          });
        }

        // Verify current password
        const isCurrentPasswordValid = await bcrypt.compare(
          currentPassword,
          storedPassword,
        );
        if (!isCurrentPasswordValid) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Current password is incorrect',
          });
        }

        // Hash new password
        const saltRounds = 12;
        const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

        // Update password in preferences
        await ctx.db.user.update({
          where: { id: user.id },
          data: {
            preferences: {
              ...((currentUser.preferences as Prisma.JsonObject) || {}),
              password: hashedNewPassword,
            } as Prisma.InputJsonValue,
            updatedAt: new Date(),
          },
        });

        return {
          success: true,
          metadata: {
            changedAt: new Date().toISOString(),
          },
        };
      } catch (error) {
        defaultLogger.error('Password change failed:', error);
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Failed to change password',
        });
      }
    }),

  // Forgot password
  forgotPassword: publicProcedure
    .input(forgotPasswordInput)
    .mutation(async ({ input, ctx }) => {
      // Rate limiting: 5 per 15 minutes
      const key = `forgotPassword:${ctx.requestId || 'anonymous'}`;
      checkRateLimit(key, 5, 15 * 60 * 1000);

      try {
        const { email } = input;

        // Check if user exists
        const user = await ctx.db.user.findUnique({
          where: { email },
        });

        const message =
          'If an account with this email exists, you will receive a password reset link.';

        // Always return success for security (don't reveal if email exists)
        if (!user) {
          return {
            success: true,
            message,
          };
        }

        // Generate reset token
        const resetToken = nanoid(32);
        const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

        // Store reset token in user preferences
        await ctx.db.user.update({
          where: { id: user.id },
          data: {
            preferences: {
              ...((user.preferences as Prisma.JsonObject) || {}),
              passwordReset: {
                token: resetToken,
                expiry: resetExpiry.toISOString(),
                requestedAt: new Date().toISOString(),
              },
            } as Prisma.InputJsonValue,
            updatedAt: new Date(),
          },
        });

        // TODO: Send email with reset link
        defaultLogger.info(`Password reset requested for ${email}`);

        return {
          success: true,
          message,
          ...(process.env.NODE_ENV === 'development' && {
            metadata: {
              resetToken,
              resetLink: `/reset-password?token=${resetToken}`,
            },
          }),
        };
      } catch (error) {
        defaultLogger.error('Password reset request failed:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to process password reset request',
        });
      }
    }),

  // Delete account
  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const user = ctx.user;

      // Use transaction for data consistency
      await ctx.db.$transaction(async tx => {
        // Soft delete by deactivating account
        await tx.user.update({
          where: { id: user.id },
          data: {
            email: `deleted_${user.id}@daydii.app`,
            name: 'Deleted User',
            avatar: null,
            preferences: {
              deletedAt: new Date().toISOString(),
            } as Prisma.InputJsonValue,
            updatedAt: new Date(),
          },
        });

        // Deactivate related records
        await Promise.all([
          // Deactivate habits
          tx.habit.updateMany({
            where: { userId: user.id },
            data: { isActive: false },
          }),

          // Deactivate club memberships
          tx.sportClubMember.updateMany({
            where: { userId: user.id },
            data: { isActive: false },
          }),

          // Deactivate sleep profiles
          tx.sleepProfile.updateMany({
            where: { userId: user.id },
            data: { isActive: false },
          }),
        ]);
      });

      // Clear all caches
      BusinessLogicService.clearUserCache(user.id);

      return {
        success: true,
        message: 'Account has been deactivated successfully',
        metadata: {
          deletedAt: new Date().toISOString(),
          note: 'Your data has been anonymized and your account deactivated. Contact support within 30 days for recovery.',
        },
      };
    } catch (error) {
      defaultLogger.error('Account deletion failed:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to delete account',
      });
    }
  }),
});
