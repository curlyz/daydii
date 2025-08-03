/**
 * Sleep Profile Service
 * Handles user sleep profile management, preferences, and personalization
 */

import { prisma } from '../../lib/prisma.js';
import type {
  SleepProfile,
  User,
  Prisma,
} from '@prisma/client';
import { nanoid } from 'nanoid';
import { HTTPException } from 'hono/http-exception';
import { BusinessLogicService } from '../BusinessLogic.service.js';
import { CircadianService } from './CircadianService.js';
import type { TransactionContext } from '../../lib/prisma.js';
import type {
  SleepProfileData,
  EnvironmentalFactors,
  SleepDebtData,
} from './types.js';

export type SleepProfileInsert = Prisma.SleepProfileCreateInput;
export type SleepProfileUpdate = Prisma.SleepProfileUpdateInput;

export class SleepProfileService extends BusinessLogicService {
  // In-memory cache for performance
  private static readonly profileCache = new Map<string, SleepProfile>();

  /**
   * Create or update a user's sleep profile
   */
  static async createOrUpdateSleepProfile(
    userId: string,
    profileData: SleepProfileData,
  ) {
    return prisma.$transaction(async tx => {
      // Check if profile exists
      const existingProfile = await tx.sleepProfile.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      const profileId = existingProfile?.id || nanoid();
      const now = new Date();

      // Calculate chronotype if we have historical data
      const chronotype = await CircadianService.detectChronotype(tx, userId);

      // Get current sleep debt
      const sleepDebt = await CircadianService.calculateSleepDebt(tx, userId);

      const profileValues = {
        id: profileId,
        userId,
        targetSleepDuration:
          profileData.targetSleepDuration ||
          existingProfile?.targetSleepDuration ||
          8.0,
        targetBedtime:
          profileData.targetBedtime ||
          existingProfile?.targetBedtime ||
          '22:30:00',
        targetWakeTime:
          profileData.targetWakeTime ||
          existingProfile?.targetWakeTime ||
          '06:30:00',
        smartAlarmWindow:
          profileData.smartAlarmWindow ||
          existingProfile?.smartAlarmWindow ||
          30,
        isSmartAlarmEnabled:
          profileData.isSmartAlarmEnabled ??
          existingProfile?.isSmartAlarmEnabled ??
          true,
        sleepDebt: sleepDebt.currentDebt,
        learningData: {
          chronotype,
          sleepDebt,
          environmentalPreferences: profileData.environmentalPreferences,
          goals: profileData.goals || ['better_sleep', 'consistent_schedule'],
          lastAnalysis: now.toISOString(),
        },
        preferences: {
          ...(existingProfile?.preferences || {}),
          ...(profileData.preferences || {}),
        },
        updatedAt: now,
      };

      if (existingProfile) {
        await tx.sleepProfile.update({
          where: { id: profileId },
          data: profileValues satisfies Partial<SleepProfileUpdate>,
        });
      } else {
        await tx.sleepProfile.create({
          data: {
            ...profileValues,
            createdAt: now,
          } satisfies SleepProfileInsert,
        });
      }

      // Clear cache
      this.profileCache.delete(userId);

      return this.getSleepProfile(userId);
    });
  }

  /**
   * Get user's sleep profile
   */
  static async getSleepProfile(userId: string): Promise<SleepProfile> {
    // Check cache first
    const cached = this.profileCache.get(userId);
    if (cached) return cached;

    const profile = await prisma.sleepProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    if (!profile) {
      throw new HTTPException(404, {
        message: 'Sleep profile not found. Please create one first.',
      });
    }

    // Cache the result
    this.profileCache.set(userId, profile);
    return profile;
  }

  /**
   * Update profile preferences
   */
  static async updatePreferences(
    userId: string,
    preferences: Record<string, any>,
  ) {
    const profile = await this.getSleepProfile(userId);

    const updatedPreferences = {
      ...profile.preferences,
      ...preferences,
    };

    await prisma.sleepProfile.update({
      where: { id: profile.id },
      data: {
        preferences: updatedPreferences,
        updatedAt: new Date(),
      },
    });

    // Clear cache
    this.profileCache.delete(userId);

    return this.getSleepProfile(userId);
  }

  /**
   * Update environmental preferences
   */
  static async updateEnvironmentalPreferences(
    userId: string,
    environmentalPreferences: EnvironmentalFactors,
  ) {
    const db = getDatabase();
    const profile = await this.getSleepProfile(userId);

    const updatedLearningData = {
      ...profile.learningData,
      environmentalPreferences,
      lastAnalysis: new Date().toISOString(),
    };

    await db
      .update(schema.sleepProfiles)
      .set({
        learningData: updatedLearningData,
        updatedAt: new Date(),
      })
      .where(eq(schema.sleepProfiles.id, profile.id));

    // Clear cache
    this.profileCache.delete(userId);

    return this.getSleepProfile(userId);
  }

  /**
   * Update sleep goals
   */
  static async updateSleepGoals(userId: string, goals: string[]) {
    const db = getDatabase();
    const profile = await this.getSleepProfile(userId);

    const updatedLearningData = {
      ...profile.learningData,
      goals,
      lastAnalysis: new Date().toISOString(),
    };

    await db
      .update(schema.sleepProfiles)
      .set({
        learningData: updatedLearningData,
        updatedAt: new Date(),
      })
      .where(eq(schema.sleepProfiles.id, profile.id));

    // Clear cache
    this.profileCache.delete(userId);

    return this.getSleepProfile(userId);
  }

  /**
   * Update target sleep parameters
   */
  static async updateSleepTargets(
    userId: string,
    targets: {
      targetSleepDuration?: number;
      targetBedtime?: string;
      targetWakeTime?: string;
      smartAlarmWindow?: number;
    },
  ) {
    const db = getDatabase();
    const profile = await this.getSleepProfile(userId);

    await db
      .update(schema.sleepProfiles)
      .set({
        ...targets,
        updatedAt: new Date(),
      })
      .where(eq(schema.sleepProfiles.id, profile.id));

    // Clear cache
    this.profileCache.delete(userId);

    return this.getSleepProfile(userId);
  }

  /**
   * Update sleep debt in profile
   */
  static async updateSleepDebtInProfile(
    tx: TransactionContext,
    userId: string,
    actualDuration: number,
  ) {
    const profile = await this.getSleepProfile(userId);
    const targetDuration = Number(profile.targetSleepDuration);
    const currentDebt = Number(profile.sleepDebt) || 0;

    const nightResult = targetDuration - actualDuration;
    const newDebt = Math.max(0, currentDebt + nightResult);

    await tx
      .update(schema.sleepProfiles)
      .set({
        sleepDebt: newDebt,
        updatedAt: new Date(),
      })
      .where(eq(schema.sleepProfiles.userId, userId));

    // Clear cache
    this.profileCache.delete(userId);
  }

  /**
   * Get profile statistics and insights
   */
  static async getProfileStats(userId: string) {
    const profile = await this.getSleepProfile(userId);
    const chronotype = profile.learningData?.chronotype || 'intermediate';
    const sleepDebt = profile.learningData?.sleepDebt;
    const goals = profile.learningData?.goals || [];

    return {
      profile: {
        targetDuration: profile.targetSleepDuration,
        targetBedtime: profile.targetBedtime,
        targetWakeTime: profile.targetWakeTime,
        smartAlarmEnabled: profile.isSmartAlarmEnabled,
        smartAlarmWindow: profile.smartAlarmWindow,
      },
      insights: {
        chronotype,
        sleepDebt: sleepDebt?.currentDebt || 0,
        recoveryStrategy: sleepDebt?.recoveryStrategy,
        goals,
        profileAge: profile.createdAt
          ? Math.floor(
              (Date.now() - new Date(profile.createdAt).getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : 0,
      },
      recommendations: this.generateProfileRecommendations(profile),
    };
  }

  /**
   * Generate profile-specific recommendations
   */
  private static generateProfileRecommendations(
    profile: SleepProfile,
  ): string[] {
    const recommendations: string[] = [];
    const sleepDebt = profile.learningData?.sleepDebt;
    const chronotype = profile.learningData?.chronotype;

    // Sleep debt recommendations
    if (sleepDebt && sleepDebt.currentDebt > 2) {
      recommendations.push(
        `You have ${sleepDebt.currentDebt.toFixed(1)} hours of sleep debt. Consider following a ${sleepDebt.recoveryStrategy.replace('_', ' ')} strategy.`,
      );
    }

    // Target duration recommendations
    const targetDuration = Number(profile.targetSleepDuration);
    if (targetDuration < 7) {
      recommendations.push(
        'Your target sleep duration is below the recommended 7-9 hours. Consider increasing it for better health outcomes.',
      );
    } else if (targetDuration > 9) {
      recommendations.push(
        'Your target sleep duration is above the typical 7-9 hour range. Ensure this aligns with your personal needs.',
      );
    }

    // Chronotype-specific recommendations
    if (chronotype) {
      switch (chronotype) {
        case 'extreme_morning':
        case 'moderate_morning':
          recommendations.push(
            'As a morning person, avoid caffeine after noon and maximize morning sunlight exposure.',
          );
          break;
        case 'extreme_evening':
        case 'moderate_evening':
          recommendations.push(
            'As an evening person, consider light therapy in the morning and maintain consistent sleep times.',
          );
          break;
        case 'intermediate':
          recommendations.push(
            'You have a balanced chronotype. Focus on consistency and good sleep hygiene.',
          );
          break;
      }
    }

    // Smart alarm recommendations
    if (!profile.isSmartAlarmEnabled) {
      recommendations.push(
        'Enable smart alarms to wake during lighter sleep phases for better morning alertness.',
      );
    }

    return recommendations;
  }

  /**
   * Delete user profile
   */
  static async deleteProfile(userId: string) {
    const db = getDatabase();
    const profile = await this.getSleepProfile(userId);

    const result = await db
      .delete(schema.sleepProfiles)
      .where(eq(schema.sleepProfiles.id, profile.id))
      .returning();

    // Clear cache
    this.profileCache.delete(userId);

    if (result.length === 0) {
      throw new HTTPException(404, { message: 'Profile not found' });
    }

    return { deleted: true, profile: result[0] };
  }

  /**
   * Clear profile cache for user
   */
  static clearCache(userId: string) {
    this.profileCache.delete(userId);
  }

  /**
   * Clear all caches
   */
  static clearAllCaches() {
    this.profileCache.clear();
  }
}
