/**
 * Authentication Helper Utilities
 *
 * Extracted from massive user router functions to provide focused
 * authentication-related functionality. Each function handles specific auth concerns.
 */

import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import { TRPCError } from '@trpc/server';
import { BusinessLogicService } from '../services/BusinessLogic.service.js';
import { generateJWTToken, refreshJWTToken } from '../middleware/auth.js';
import { getPrisma } from '../db/prisma.js';

// ============================================================================
// PASSWORD MANAGEMENT
// ============================================================================

/**
 * Hash password with salt
 * @param password Plain text password
 * @returns Hashed password
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Verify password against hash
 * @param password Plain text password
 * @param hash Stored password hash
 * @returns True if password matches
 */
export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ============================================================================
// USER CREATION HELPERS
// ============================================================================

/**
 * Create user with hashed password and profile
 * @param userData User registration data
 * @returns Created user with profile
 */
export async function createUserWithHashedPassword(userData: {
  email: string;
  name: string;
  password: string;
  timezone: string;
  profileData?: {
    age?: number;
    gender?: 'male' | 'female' | 'other';
    fitnessLevel?: 'beginner' | 'intermediate' | 'advanced';
    goals?: string[];
  };
}) {
  // Hash password
  const hashedPassword = await hashPassword(userData.password);

  // Create user with profile using business service
  const user = await BusinessLogicService.createUserWithProfile({
    email: userData.email,
    name: userData.name,
    authProvider: 'jwt',
    timezone: userData.timezone,
    profileData: userData.profileData,
  });

  // Store password in user preferences for JWT auth
  const db = getPrisma();
  await db.user.update({
    where: { id: user.id },
    data: {
      preferences: {
        ...((user.preferences as Record<string, unknown>) ?? {}),
        password: hashedPassword,
      },
    },
  });

  return user;
}

// ============================================================================
// TOKEN GENERATION HELPERS
// ============================================================================

/**
 * Generate authentication tokens for user
 * @param userData User data for token
 * @returns Access and refresh tokens
 */
export function generateAuthTokens(userData: {
  userId: string;
  email?: string;
  name?: string;
}) {
  const accessToken = generateJWTToken({
    userId: userData.userId,
    email: userData.email,
    name: userData.name,
  });

  const refreshToken = generateJWTToken({
    userId: userData.userId,
    email: userData.email,
    name: userData.name,
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: '24h',
  };
}

/**
 * Refresh access token from refresh token
 * @param refreshToken Valid refresh token
 * @returns New access token
 */
export function refreshAccessToken(refreshToken: string) {
  try {
    const newAccessToken = refreshJWTToken(refreshToken);
    return {
      accessToken: newAccessToken,
      expiresIn: '24h',
      metadata: {
        refreshedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Invalid refresh token',
    });
  }
}

// ============================================================================
// USER LOOKUP HELPERS
// ============================================================================

/**
 * Find user by email with authentication data
 * @param email User email
 * @returns User with authentication info or null
 */
export async function findUserByEmailWithAuth(email: string) {
  const db = getPrisma();
  const user = await db.user.findUnique({
    where: { email },
  });

  if (!user) {
    return null;
  }
  const preferences = user.preferences as {
    password?: string;
    [key: string]: unknown;
  } | null;
  const storedPassword = preferences?.password;

  return {
    user,
    storedPassword,
  };
}

/**
 * Update user last active timestamp
 * @param userId User ID
 */
export async function updateUserLastActive(userId: string) {
  const db = getPrisma();
  await db.user.update({
    where: { id: userId },
    data: { lastActiveAt: new Date() },
  });
}

// ============================================================================
// PASSWORD RESET HELPERS
// ============================================================================

/**
 * Generate password reset token
 * @param email User email
 * @returns Reset token and expiry or null if user not found
 */
export async function generatePasswordResetToken(email: string) {
  const db = getPrisma();

  // Check if user exists
  const user = await db.user.findUnique({
    where: { email },
  });

  if (!user) {
    return null; // Don't reveal if email exists
  }

  // Generate reset token
  const resetToken = nanoid(32);
  const resetExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  // Store reset token in user preferences
  await db.user.update({
    where: { id: user.id },
    data: {
      preferences: {
        ...((user.preferences as Record<string, unknown>) ?? {}),
        passwordReset: {
          token: resetToken,
          expiry: resetExpiry.toISOString(),
          requestedAt: new Date().toISOString(),
        },
      },
      updatedAt: new Date(),
    },
  });

  return {
    resetToken,
    resetExpiry,
    user,
  };
}

/**
 * Update user password
 * @param userId User ID
 * @param currentPassword Current password for verification
 * @param newPassword New password to set
 * @throws TRPCError if current password is invalid
 */
export async function updateUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const db = getPrisma();

  // Get current user with password
  const currentUser = await db.user.findUnique({
    where: { id: userId },
  });

  if (!currentUser) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: 'User not found',
    });
  }
  const preferences = currentUser.preferences as {
    password?: string;
    [key: string]: unknown;
  } | null;
  const storedPassword = preferences?.password;

  if (!storedPassword) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Cannot change password for this authentication method',
    });
  }

  // Verify current password
  const isCurrentPasswordValid = await verifyPassword(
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
  const hashedNewPassword = await hashPassword(newPassword);

  // Update password in preferences
  await db.user.update({
    where: { id: userId },
    data: {
      preferences: {
        ...((currentUser.preferences as Record<string, unknown>) ?? {}),
        password: hashedNewPassword,
      },
      updatedAt: new Date(),
    },
  });

  return {
    success: true,
    metadata: {
      changedAt: new Date().toISOString(),
    },
  };
}

// ============================================================================
// ACCOUNT MANAGEMENT HELPERS
// ============================================================================

/**
 * Soft delete user account
 * @param userId User ID
 * @returns Deletion result
 */
export async function softDeleteUserAccount(userId: string) {
  const db = getPrisma();

  // Use transaction for data consistency
  await db.$transaction(async tx => {
    // Get current user data for preferences merge
    const currentUser = await tx.user.findUnique({
      where: { id: userId },
      select: { preferences: true },
    });

    // Soft delete by deactivating account
    await tx.user.update({
      where: { id: userId },
      data: {
        email: `deleted_${userId}@daydii.app`,
        name: 'Deleted User',
        avatar: null,
        preferences: {
          ...((currentUser?.preferences as Record<string, unknown>) ?? {}),
          deletedAt: new Date().toISOString(),
        },
        updatedAt: new Date(),
      },
    });

    // Deactivate related records
    await Promise.all([
      // Deactivate habits
      tx.habit.updateMany({
        where: { userId },
        data: { isActive: false },
      }),

      // Deactivate club memberships
      tx.clubMembership.updateMany({
        where: { userId },
        data: { status: 'suspended', leftAt: new Date() },
      }),

      // Deactivate sleep profiles
      tx.sleepProfile.updateMany({
        where: { userId },
        data: { isActive: false },
      }),
    ]);
  });

  // Clear all caches
  BusinessLogicService.clearUserCache(userId);

  return {
    success: true,
    message: 'Account has been deactivated successfully',
    metadata: {
      deletedAt: new Date().toISOString(),
      note: 'Your data has been anonymized and your account deactivated. Contact support within 30 days for recovery.',
    },
  };
}

// ============================================================================
// ONBOARDING HELPERS
// ============================================================================

/**
 * Generate onboarding data for new user
 * @param user Created user
 * @returns Onboarding information
 */
export function generateOnboardingData(_user: {
  id: string;
  name: string;
  email?: string | null;
  [key: string]: unknown;
}) {
  return {
    profileCreated: true,
    defaultHabitsCreated: true,
    sleepProfileCreated: true,
    nextSteps: [
      'Complete your sleep assessment',
      'Set your first habit goals',
      'Explore nearby sports clubs',
      'Customize your notification preferences',
    ],
  };
}

/**
 * Calculate profile completeness for metadata
 * @param user User object
 * @returns Profile completeness percentage
 */
export function calculateUserProfileCompleteness(user: {
  name?: string;
  avatar?: string | null;
  timezone?: string;
  preferences?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
}): number {
  let completeness = 0;

  if (user.name) completeness += 20;
  if (user.avatar) completeness += 15;
  if (user.timezone) completeness += 10;
  if (user.preferences && Object.keys(user.preferences).length > 1)
    completeness += 25; // More than just password
  if (user.metadata) completeness += 30;

  return completeness;
}

// ============================================================================
// AUTHENTICATION VALIDATION
// ============================================================================

/**
 * Validate user credentials for login
 * @param email User email
 * @param password User password
 * @returns User object if valid, throws error if invalid
 */
export async function validateUserCredentials(email: string, password: string) {
  const authData = await findUserByEmailWithAuth(email);

  if (!authData) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  }

  const { user, storedPassword } = authData;

  if (!storedPassword) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Please use your external authentication provider',
    });
  }

  // Verify password
  const isPasswordValid = await verifyPassword(password, storedPassword);
  if (!isPasswordValid) {
    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  }

  return user;
}
