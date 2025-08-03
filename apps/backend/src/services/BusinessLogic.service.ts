/**
 * Unified Business Logic Service - Tight Coupling Architecture
 *
 * This implements tight coupling patterns for better performance and simpler architecture:
 * - Direct database access without abstraction layers
 * - Tightly coupled business rules and data validation
 * - Consolidated transaction management
 * - In-memory state management without external caching
 */

import { eq, and, desc, count, sql } from 'drizzle-orm';
import { getDatabase } from '../db/connection.js';
import * as schema from '../db/schema.js';
import { nanoid } from 'nanoid';
import { format } from 'date-fns';
import type { TransactionContext } from '../types/index.js';
import { HTTPException } from 'hono/http-exception';
import type {
  User,
  SleepProfile,
  Habit,
  HabitCompletion,
  SportClub,
  ClubMember,
  SmartAlarm,
  SleepSession,
} from '../types/index.js';
import { defaultLogger } from '../utils/logger.js';

// Tight coupling: Business logic directly embedded with data access
export class BusinessLogicService {
  // In-memory cache for frequently accessed data (no Redis needed)
  private static readonly userCache = new Map<string, UserWithProfile>();
  private static readonly habitStreakCache = new Map<string, number>();
  private static readonly clubMembershipCache = new Map<string, string[]>();

  // ============================================================================
  // USER MANAGEMENT WITH TIGHT COUPLING
  // ============================================================================

  /**
   * Create default sleep profile for new user
   */
  private static async createDefaultSleepProfile(
    tx: TransactionContext,
    userId: string,
  ): Promise<void> {
    await tx.insert(schema.sleepProfiles).values({
      id: nanoid(),
      userId,
      targetBedtime: '22:30:00',
      targetWakeTime: '06:30:00',
      targetSleepDuration: 8.0,
      isSmartAlarmEnabled: true,
      smartAlarmWindow: 30,
      metadata: {
        createdReason: 'default_profile',
        defaultGoals: ['better_sleep', 'consistent_schedule'],
      },
    });
  }

  /**
   * Get default habits for new user
   */
  private static getDefaultHabits() {
    return [
      {
        name: 'Drink Water',
        type: 'daily' as const,
        targetFrequency: 8,
        frequencyUnit: 'times' as const,
        priority: 'high' as const,
      },
      {
        name: 'Exercise',
        type: 'weekly' as const,
        targetFrequency: 3,
        frequencyUnit: 'times' as const,
        priority: 'medium' as const,
      },
      {
        name: 'Meditation',
        type: 'daily' as const,
        targetFrequency: 1,
        frequencyUnit: 'times' as const,
        priority: 'medium' as const,
      },
    ];
  }

  /**
   * Create default habits for new user
   */
  private static async createDefaultHabits(
    tx: TransactionContext,
    userId: string,
  ): Promise<number> {
    const defaultHabits = this.getDefaultHabits();

    for (const habit of defaultHabits) {
      await tx.insert(schema.habits).values({
        id: nanoid(),
        userId,
        ...habit,
        isActive: true,
        metadata: { isDefault: true },
      });
    }

    return defaultHabits.length;
  }

  static async createUserWithProfile(userData: {
    email: string;
    name: string;
    authProvider: 'jwt' | 'clerk';
    externalId?: string;
    timezone?: string;
    profileData?:
      | {
          age?: number | undefined;
          gender?: 'male' | 'female' | 'other' | undefined;
          fitnessLevel?: 'beginner' | 'intermediate' | 'advanced' | undefined;
          goals?: string[] | undefined;
        }
      | undefined;
  }): Promise<User> {
    const db = getDatabase();
    return await db.transaction(async tx => {
      // Create user
      const userId = nanoid();
      const [user] = await tx
        .insert(schema.users)
        .values({
          id: userId,
          email: userData.email,
          name: userData.name,
          clerkUserId: userData.externalId,
          timezone: userData.timezone ?? 'UTC',
          preferences: userData.profileData ?? {},
        })
        .returning();

      // Create default sleep profile
      await this.createDefaultSleepProfile(tx, userId);

      // Create default habits
      const defaultHabitsCount = await this.createDefaultHabits(tx, userId);

      // Update cache immediately (tight coupling with memory management)
      this.userCache.set(userId, {
        ...user,
        habits: [],
        clubMemberships: [],
        analytics: {
          activeHabitsCount: defaultHabitsCount,
          totalClubMemberships: 0,
          sleepGoalAchieved: false,
          profileCompleteness: 50,
        },
        cacheTime: Date.now(),
      });

      return user;
    });
  }

  /**
   * Get user data from database
   */
  private static async getUserData(
    tx: TransactionContext,
    userId: string,
  ): Promise<User> {
    const [user] = await tx
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userId));
    if (!user) throw new HTTPException(404, { message: 'User not found' });
    return user;
  }

  /**
   * Get user sleep profile
   */
  private static async getUserSleepProfile(
    tx: TransactionContext,
    userId: string,
  ): Promise<SleepProfile | undefined> {
    const [sleepProfile] = await tx
      .select()
      .from(schema.sleepProfiles)
      .where(eq(schema.sleepProfiles.userId, userId))
      .orderBy(desc(schema.sleepProfiles.createdAt))
      .limit(1);
    return sleepProfile;
  }

  /**
   * Get user active habits
   */
  private static async getUserHabits(
    tx: TransactionContext,
    userId: string,
  ): Promise<Habit[]> {
    return tx
      .select()
      .from(schema.habits)
      .where(
        and(eq(schema.habits.userId, userId), eq(schema.habits.isActive, true)),
      );
  }

  /**
   * Get user club memberships
   */
  private static async getUserClubMemberships(
    tx: TransactionContext,
    userId: string,
  ) {
    return tx
      .select({
        clubId: schema.sportClubMembers.clubId,
        clubName: schema.sportClubs.name,
        role: schema.sportClubMembers.role,
      })
      .from(schema.sportClubMembers)
      .innerJoin(
        schema.sportClubs,
        eq(schema.sportClubMembers.clubId, schema.sportClubs.id),
      )
      .where(
        and(
          eq(schema.sportClubMembers.userId, userId),
          eq(schema.sportClubMembers.isActive, true),
        ),
      );
  }

  static async getUserWithFullProfile(
    userId: string,
  ): Promise<UserWithProfile> {
    // Check cache first (tight coupling with memory)
    const cached = this.userCache.get(userId);
    if (cached && Date.now() - cached.cacheTime < 300000) {
      // 5 min cache
      return cached;
    }

    const db = getDatabase();
    // Tightly coupled query - get everything in one go
    return await db.transaction(async tx => {
      const user = await this.getUserData(tx, userId);
      const sleepProfile = await this.getUserSleepProfile(tx, userId);
      const habits = await this.getUserHabits(tx, userId);
      const clubMemberships = await this.getUserClubMemberships(tx, userId);

      // Tight coupling: Calculate derived data immediately
      const activeHabitsCount = habits.length;
      const totalClubMemberships = clubMemberships.length;
      const sleepGoalAchieved = sleepProfile
        ? this.calculateSleepGoalStatus(sleepProfile)
        : false;

      const fullProfile: UserWithProfile = {
        ...user,
        sleepProfile,
        habits,
        clubMemberships,
        analytics: {
          activeHabitsCount,
          totalClubMemberships,
          sleepGoalAchieved,
          profileCompleteness: this.calculateProfileCompleteness(
            user,
            sleepProfile,
            habits,
          ),
        },
        cacheTime: Date.now(),
      };

      // Update cache (tight coupling)
      this.userCache.set(userId, fullProfile);
      return fullProfile;
    });
  }

  // ============================================================================
  // HABIT TRACKING WITH TIGHT COUPLING
  // ============================================================================

  /**
   * Verify habit belongs to user
   */
  private static async verifyHabitOwnership(
    tx: TransactionContext,
    habitId: string,
    userId: string,
  ): Promise<Habit> {
    const [habit] = await tx
      .select()
      .from(schema.habits)
      .where(
        and(eq(schema.habits.id, habitId), eq(schema.habits.userId, userId)),
      );

    if (!habit) throw new HTTPException(404, { message: 'Habit not found' });
    return habit;
  }

  /**
   * Check if habit already completed today
   */
  private static async checkDailyCompletion(
    tx: TransactionContext,
    habitId: string,
    completionDate: Date,
  ): Promise<void> {
    const today = format(completionDate, 'yyyy-MM-dd');
    const [existingCompletion] = await tx
      .select()
      .from(schema.habitCompletions)
      .where(
        and(
          eq(schema.habitCompletions.habitId, habitId),
          sql`DATE(${schema.habitCompletions.completedAt}) = ${today}`,
        ),
      );

    if (existingCompletion) {
      throw new HTTPException(400, {
        message: 'Habit already completed today',
      });
    }
  }

  /**
   * Create habit completion record
   */
  private static async createCompletionRecord(
    tx: TransactionContext,
    habitId: string,
    userId: string,
    completionDate: Date,
  ): Promise<string> {
    const completionId = nanoid();
    await tx.insert(schema.habitCompletions).values({
      habitId,
      userId,
      completedAt: completionDate,
    });
    return completionId;
  }

  /**
   * Update habit statistics
   */
  private static async updateHabitStats(
    tx: TransactionContext,
    habitId: string,
    habit: Habit,
    streak: HabitStreakData,
    completionDate: Date,
  ): Promise<void> {
    await tx
      .update(schema.habits)
      .set({
        currentStreak: streak.current,
        longestStreak: Math.max(habit.longestStreak ?? 0, streak.current),
        totalCompletions: (habit.totalCompletions ?? 0) + 1,
        // lastCompletedAt: completionDate, // Field doesn't exist in schema
        updatedAt: new Date(),
      })
      .where(eq(schema.habits.id, habitId));
  }

  static async completeHabitWithStreakCalculation(
    userId: string,
    habitId: string,
    completedAt?: Date,
  ) {
    const db = getDatabase();
    return await db.transaction(async tx => {
      // Verify habit belongs to user
      const habit = await this.verifyHabitOwnership(tx, habitId, userId);

      const completionDate = completedAt ?? new Date();

      // Check if already completed today
      await this.checkDailyCompletion(tx, habitId, completionDate);

      // Create completion record
      const completionId = await this.createCompletionRecord(
        tx,
        habitId,
        userId,
        completionDate,
      );

      // Calculate streak immediately
      const streak = await this.calculateAndUpdateHabitStreak(
        tx,
        habitId,
        userId,
      );

      // Update habit stats
      await this.updateHabitStats(tx, habitId, habit, streak, completionDate);

      // Update in-memory cache
      this.habitStreakCache.set(habitId, streak.current);
      this.userCache.delete(userId); // Invalidate user cache

      return {
        completion: {
          id: completionId,
          habitId,
          completedAt: completionDate,
        },
        streak: streak.current,
        totalCompletions: (habit.totalCompletions ?? 0) + 1,
        achievement: this.checkHabitAchievements(
          streak.current,
          habit.targetCount ?? 1,
        ),
      };
    });
  }

  private static async calculateAndUpdateHabitStreak(
    tx: TransactionContext,
    habitId: string,
    userId: string,
  ): Promise<HabitStreakData> {
    // Tight coupling: Embedded streak calculation logic
    const completions = await tx
      .select()
      .from(schema.habitCompletions)
      .where(
        and(
          eq(schema.habitCompletions.habitId, habitId),
          eq(schema.habitCompletions.userId, userId),
        ),
      )
      .orderBy(desc(schema.habitCompletions.completedAt));

    let currentStreak = 0;
    let maxStreak = 0;
    let previousDate: Date | null = null;

    for (const completion of completions) {
      const completionDate = new Date(completion.completedAt);

      if (!previousDate) {
        currentStreak = 1;
        previousDate = completionDate;
        continue;
      }

      const daysDiff = Math.floor(
        (previousDate.getTime() - completionDate.getTime()) /
          (1000 * 60 * 60 * 24),
      );

      if (daysDiff === 1) {
        currentStreak++;
      } else {
        maxStreak = Math.max(maxStreak, currentStreak);
        currentStreak = 1;
      }

      previousDate = completionDate;
    }

    maxStreak = Math.max(maxStreak, currentStreak);

    return { current: currentStreak, max: maxStreak };
  }

  // ============================================================================
  // SLEEP INTELLIGENCE WITH TIGHT COUPLING
  // ============================================================================

  /**
   * Get user sleep profile for alarm creation
   */
  private static async getSleepProfileForAlarm(
    tx: TransactionContext,
    userId: string,
  ): Promise<SleepProfile> {
    const [sleepProfile] = await tx
      .select()
      .from(schema.sleepProfiles)
      .where(eq(schema.sleepProfiles.userId, userId))
      .orderBy(desc(schema.sleepProfiles.createdAt))
      .limit(1);

    if (!sleepProfile) {
      throw new HTTPException(400, {
        message: 'Sleep profile required for smart alarms',
      });
    }

    return sleepProfile;
  }

  /**
   * Calculate optimal sleep window
   */
  private static calculateSleepWindow(
    targetWakeTime: Date,
    sleepProfile: SleepProfile,
  ) {
    const targetBedtime = new Date(
      targetWakeTime.getTime() -
        Number(sleepProfile.targetSleepDuration) * 60 * 60 * 1000,
    );
    const smartAlarmWindow = sleepProfile.smartAlarmWindow ?? 30;
    const earliestWakeTime = new Date(
      targetWakeTime.getTime() - smartAlarmWindow * 60 * 1000,
    );

    return { targetBedtime, smartAlarmWindow, earliestWakeTime };
  }

  /**
   * Get recent sleep data for analysis
   */
  private static async getRecentSleepData(
    tx: TransactionContext,
    userId: string,
  ): Promise<SleepSession[]> {
    return tx
      .select()
      .from(schema.sleepSessions)
      .where(eq(schema.sleepSessions.userId, userId))
      .orderBy(desc(schema.sleepSessions.bedtime))
      .limit(7); // Last 7 nights
  }

  static async createSmartAlarmWithSleepAnalysis(
    userId: string,
    targetWakeTime: Date,
    bedtimeReminder?: Date,
  ) {
    const db = getDatabase();
    return await db.transaction(async tx => {
      // Get user's sleep profile
      const sleepProfile = await this.getSleepProfileForAlarm(tx, userId);

      // Calculate optimal sleep window
      const { targetBedtime, smartAlarmWindow, earliestWakeTime } =
        this.calculateSleepWindow(targetWakeTime, sleepProfile);

      // Get recent sleep data for personalization
      const recentSleepData = await this.getRecentSleepData(tx, userId);

      // Calculate personalized recommendations
      const recommendations = this.calculateSleepRecommendations(
        recentSleepData,
        sleepProfile,
      );

      // Create smart alarm
      const alarmId = nanoid();
      await tx.insert(schema.smartAlarms).values({
        userId,
        sleepProfileId: sleepProfile.id,
        plannedBedtime: targetBedtime,
        plannedWakeTime: targetWakeTime,
        targetWakeTime,
        earliestWakeTime,
        bedtimeReminder: bedtimeReminder ?? targetBedtime,
        isActive: true,
        metadata: {
          sleepAnalysis: recommendations,
          createdFromProfile: sleepProfile.id,
          smartAlarmWindow,
        },
      });

      return {
        alarmId,
        targetWakeTime,
        earliestWakeTime,
        bedtimeReminder: bedtimeReminder ?? targetBedtime,
        recommendations,
        sleepGoal: sleepProfile.targetSleepDuration,
      };
    });
  }

  // ============================================================================
  // SPORTS COMMUNITY WITH TIGHT COUPLING
  // ============================================================================

  /**
   * Verify club exists and is active
   */
  private static async verifyClubExists(
    tx: TransactionContext,
    clubId: string,
  ): Promise<SportClub> {
    const [club] = await tx
      .select()
      .from(schema.sportClubs)
      .where(eq(schema.sportClubs.id, clubId));
    if (!club?.isActive) {
      throw new HTTPException(404, { message: 'Club not found or inactive' });
    }
    return club;
  }

  /**
   * Check if user is already a member
   */
  private static async checkExistingMembership(
    tx: TransactionContext,
    userId: string,
    clubId: string,
  ): Promise<void> {
    const [existingMembership] = await tx
      .select()
      .from(schema.sportClubMembers)
      .where(
        and(
          eq(schema.sportClubMembers.userId, userId),
          eq(schema.sportClubMembers.clubId, clubId),
          eq(schema.sportClubMembers.isActive, true),
        ),
      );

    if (existingMembership) {
      throw new HTTPException(400, {
        message: 'Already a member of this club',
      });
    }
  }

  /**
   * Check club membership limits
   */
  private static async checkMembershipLimits(
    tx: TransactionContext,
    clubId: string,
    maxMembers: number,
  ): Promise<number> {
    const memberCount = await tx
      .select({ count: count() })
      .from(schema.sportClubMembers)
      .where(
        and(
          eq(schema.sportClubMembers.clubId, clubId),
          eq(schema.sportClubMembers.isActive, true),
        ),
      );

    if (memberCount[0] && memberCount[0].count >= maxMembers) {
      throw new HTTPException(400, {
        message: 'Club is at maximum capacity',
      });
    }

    return memberCount[0]?.count ?? 0;
  }

  static async joinSportClubWithValidation(
    userId: string,
    clubId: string,
    role: 'member' | 'moderator' | 'admin' = 'member',
  ) {
    const db = getDatabase();
    return await db.transaction(async tx => {
      // Verify club exists and is active
      const club = await this.verifyClubExists(tx, clubId);

      // Check if user is already a member
      await this.checkExistingMembership(tx, userId, clubId);

      // Check membership limits
      const maxMembers = club.maxMembers ?? 100;
      const currentMemberCount = await this.checkMembershipLimits(
        tx,
        clubId,
        maxMembers,
      );

      // Create membership
      const membershipId = nanoid();
      await tx.insert(schema.sportClubMembers).values({
        id: membershipId,
        userId,
        clubId,
        role,
        joinedAt: new Date(),
        isActive: true,
        metadata: {
          joinMethod: 'direct',
          welcomeMessageSent: false,
        },
      });

      // Update club statistics
      await tx
        .update(schema.sportClubs)
        .set({
          memberCount: currentMemberCount + 1,
          updatedAt: new Date(),
        })
        .where(eq(schema.sportClubs.id, clubId));

      // Update user cache
      const currentMemberships = this.clubMembershipCache.get(userId) ?? [];
      currentMemberships.push(clubId);
      this.clubMembershipCache.set(userId, currentMemberships);
      this.userCache.delete(userId); // Invalidate user cache

      return {
        membershipId,
        club: {
          id: club.id,
          name: club.name,
          sport: club.sportType,
          location: club.locationDescription,
        },
        role,
        joinedAt: new Date(),
        memberCount: currentMemberCount + 1,
      };
    });
  }

  // ============================================================================
  // UTILITY METHODS FOR TIGHT COUPLING
  // ============================================================================

  private static calculateSleepGoalStatus(sleepProfile: SleepProfile): boolean {
    const targetDuration = sleepProfile.targetSleepDuration;
    const recentAverage =
      ((sleepProfile.metadata as Record<string, unknown>)
        ?.recentAverageDuration as number) ?? 0;
    return recentAverage >= targetDuration * 0.9; // Within 10% of goal
  }

  private static calculateProfileCompleteness(
    user: User,
    sleepProfile: SleepProfile | undefined,
    habits: Habit[],
  ): number {
    let completeness = 0;

    // User profile (40%)
    if (user.name) completeness += 10;
    if (user.email) completeness += 10;
    if ((user.preferences as Record<string, unknown>)?.age) completeness += 10;
    if ((user.preferences as Record<string, unknown>)?.fitnessLevel)
      completeness += 10;

    // Sleep profile (30%)
    if (sleepProfile) completeness += 30;

    // Habits (30%)
    if (habits.length >= 1) completeness += 10;
    if (habits.length >= 3) completeness += 10;
    if (habits.length >= 5) completeness += 10;

    return completeness;
  }

  private static checkHabitAchievements(
    streak: number,
    targetFrequency: number,
  ): string | null {
    if (streak === 1) return 'first_completion';
    if (streak === 7) return 'week_streak';
    if (streak === 30) return 'month_streak';
    if (streak === 100) return 'century_club';
    if (streak >= targetFrequency * 30) return 'consistency_master'; // 30x target frequency
    return null;
  }

  private static calculateSleepRecommendations(
    recentSleepData: SleepSession[],
    sleepProfile: SleepProfile,
  ): SleepRecommendation {
    if (recentSleepData.length === 0) {
      return {
        recommendation: 'Start tracking your sleep for personalized insights',
        confidence: 0,
      };
    }

    const averageDuration =
      recentSleepData.reduce((sum, session) => {
        const duration =
          session.wakeTime && session.bedtime
            ? (new Date(session.wakeTime).getTime() -
                new Date(session.bedtime).getTime()) /
              (1000 * 60 * 60)
            : 0;
        return sum + duration;
      }, 0) / recentSleepData.length;

    const targetDuration = sleepProfile.targetSleepDuration;
    const difference = targetDuration - averageDuration;

    if (Math.abs(difference) < 0.5) {
      return {
        recommendation:
          'Your sleep duration is on track! Keep maintaining consistency.',
        confidence: 0.9,
        averageDuration,
        targetDuration,
      };
    } else if (difference > 0) {
      return {
        recommendation: `Try going to bed ${Math.round(difference * 60)} minutes earlier to reach your sleep goal.`,
        confidence: 0.8,
        averageDuration,
        targetDuration,
        adjustment: `+${Math.round(difference * 60)} minutes`,
      };
    } else {
      return {
        recommendation:
          'You might be oversleeping. Consider adjusting your bedtime or wake time.',
        confidence: 0.7,
        averageDuration,
        targetDuration,
        adjustment: `${Math.round(difference * 60)} minutes`,
      };
    }
  }

  // Cache management methods (tight coupling with memory)
  static clearUserCache(userId: string): void {
    this.userCache.delete(userId);

    // Replace forEach with for...of for better performance
    for (const [key] of this.habitStreakCache) {
      if (key.includes(userId)) {
        this.habitStreakCache.delete(key);
      }
    }

    this.clubMembershipCache.delete(userId);
  }

  static getCacheStats() {
    return {
      userCacheSize: this.userCache.size,
      habitStreakCacheSize: this.habitStreakCache.size,
      clubMembershipCacheSize: this.clubMembershipCache.size,
      memoryUsage: process.memoryUsage(),
    };
  }
}
