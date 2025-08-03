/**
 * Unified Business Logic Service - Tight Coupling Architecture
 *
 * This implements tight coupling patterns for better performance and simpler architecture:
 * - Direct database access without abstraction layers
 * - Tightly coupled business rules and data validation
 * - Consolidated transaction management
 * - In-memory state management without external caching
 */

import { Prisma } from '@prisma/client';
import { getPrisma, executePrismaTransaction } from '../db/prisma.js';
import { nanoid } from 'nanoid';
import { format } from 'date-fns';
import { HTTPException } from 'hono/http-exception';
import type {
  User as DatabaseUser,
  SleepProfile as DatabaseSleepProfile,
  Habit as DatabaseHabit,
  SmartAlarm as DatabaseSmartAlarm,
  SleepSession as DatabaseSleepSession,
  SportClub as DatabaseSportClub,
  ClubMembership as DatabaseClubMembership,
  SportClubMember as DatabaseSportClubMember,
  PrismaClient,
} from '@prisma/client';
import type {
  User,
  SleepProfile,
  Habit,
  HabitCompletion,
  SportClub,
  ClubMember,
  SmartAlarm,
  SleepSession,
  UserWithFullProfile,
  HabitStreakData,
  SleepRecommendation,
} from '../types/index.js';
import { defaultLogger } from '../utils/logger.js';

// Type alias for Prisma transaction context
type TransactionContext = Parameters<
  Parameters<PrismaClient['$transaction']>[0]
>[0];

// Tight coupling: Business logic directly embedded with data access
export class BusinessLogicService {
  // In-memory cache for frequently accessed data (no Redis needed)
  private static readonly userCache = new Map<string, UserWithFullProfile>();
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
    await tx.sleepProfile.create({
      data: {
        userId,
        targetBedtime: '22:30:00',
        targetWakeTime: '06:30:00',
        targetSleepDuration: new Prisma.Decimal('8.0'),
        isSmartAlarmEnabled: true,
        smartAlarmWindow: 30,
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
      await tx.habit.create({
        data: {
          id: nanoid(),
          userId,
          name: habit.name,
          category: 'health', // Map to Prisma enum
          targetFrequency: habit.type === 'daily' ? 'daily' : 'weekly',
          targetCount: habit.targetFrequency,
          isActive: true,
          // Note: metadata field doesn't exist in Prisma schema, removing it
        },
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
    return executePrismaTransaction(async tx => {
      // Create user
      const userId = nanoid();
      const user = await tx.user.create({
        data: {
          id: userId,
          email: userData.email,
          name: userData.name,
          clerkUserId: userData.externalId,
          timezone: userData.timezone ?? 'UTC',
          preferences: userData.profileData ?? {},
        },
      });

      // Create default sleep profile
      await this.createDefaultSleepProfile(tx, userId);

      // Create default habits
      const defaultHabitsCount = await this.createDefaultHabits(tx, userId);

      // Update cache immediately (tight coupling with memory management)
      this.userCache.set(userId, {
        ...(user as User),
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

      return user as User;
    });
  }

  /**
   * Get user data from database
   */
  private static async getUserData(
    tx: TransactionContext,
    userId: string,
  ): Promise<User> {
    const user = await tx.user.findUnique({
      where: { id: userId },
    });
    if (!user) throw new HTTPException(404, { message: 'User not found' });
    return user as User;
  }

  /**
   * Get user sleep profile
   */
  private static async getUserSleepProfile(
    tx: TransactionContext,
    userId: string,
  ): Promise<DatabaseSleepProfile | null> {
    return await tx.sleepProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get user active habits
   */
  private static async getUserHabits(
    tx: TransactionContext,
    userId: string,
  ): Promise<DatabaseHabit[]> {
    return tx.habit.findMany({
      where: {
        userId,
        isActive: true,
      },
    });
  }

  /**
   * Get user club memberships
   */
  private static async getUserClubMemberships(
    tx: TransactionContext,
    userId: string,
  ) {
    return tx.sportClubMember
      .findMany({
        where: {
          userId,
          isActive: true,
        },
        select: {
          clubId: true,
          role: true,
          joinedAt: true,
          club: {
            select: {
              name: true,
            },
          },
        },
      })
      .then(memberships =>
        memberships.map(membership => ({
          clubId: membership.clubId,
          clubName: membership.club.name,
          role: membership.role,
          joinedAt: membership.joinedAt,
        })),
      );
  }

  static async getUserWithFullProfile(
    userId: string,
  ): Promise<UserWithFullProfile> {
    // Check cache first (tight coupling with memory)
    const cached = this.userCache.get(userId);
    if (cached && Date.now() - cached.cacheTime < 300000) {
      // 5 min cache
      return cached;
    }

    // Tightly coupled query - get everything in one go
    return executePrismaTransaction(async tx => {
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

      const fullProfile: UserWithFullProfile = {
        ...(user as User),
        sleepProfile: sleepProfile as unknown as SleepProfile | undefined,
        habits: habits as Habit[],
        clubMemberships,
        analytics: {
          activeHabitsCount,
          totalClubMemberships,
          sleepGoalAchieved,
          profileCompleteness: this.calculateProfileCompleteness(
            user as User,
            sleepProfile as unknown as SleepProfile | undefined,
            habits as Habit[],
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
    const habit = await tx.habit.findFirst({
      where: {
        id: habitId,
        userId,
      },
    });

    if (!habit) throw new HTTPException(404, { message: 'Habit not found' });
    return habit as Habit;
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
    const startOfDay = new Date(`${today}T00:00:00.000Z`);
    const endOfDay = new Date(`${today}T23:59:59.999Z`);

    const existingCompletion = await tx.habitCompletion.findFirst({
      where: {
        habitId,
        completedAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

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
    const completion = await tx.habitCompletion.create({
      data: {
        habitId,
        userId,
        completedAt: completionDate,
      },
    });
    return completion.id;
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
    await tx.habit.update({
      where: { id: habitId },
      data: {
        currentStreak: streak.current,
        longestStreak: Math.max(habit.longestStreak ?? 0, streak.current),
        totalCompletions: (habit.totalCompletions ?? 0) + 1,
        updatedAt: new Date(),
      },
    });
  }

  static async completeHabitWithStreakCalculation(
    userId: string,
    habitId: string,
    completedAt?: Date,
  ) {
    return executePrismaTransaction(async tx => {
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
    const completions = await tx.habitCompletion.findMany({
      where: {
        habitId,
        userId,
      },
      orderBy: {
        completedAt: 'desc',
      },
    });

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
  ): Promise<DatabaseSleepProfile> {
    const sleepProfile = await tx.sleepProfile.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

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
    sleepProfile: DatabaseSleepProfile,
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
  ): Promise<DatabaseSleepSession[]> {
    return tx.sleepSession.findMany({
      where: { userId },
      orderBy: { bedtime: 'desc' },
      take: 7, // Last 7 nights
    });
  }

  static async createSmartAlarmWithSleepAnalysis(
    userId: string,
    targetWakeTime: Date,
    bedtimeReminder?: Date,
  ) {
    return executePrismaTransaction(async tx => {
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
      const alarm = await tx.smartAlarm.create({
        data: {
          userId,
          sleepProfileId: sleepProfile.id,
          plannedBedtime: targetBedtime,
          plannedWakeTime: targetWakeTime,
          targetWakeTime,
          earliestWakeTime,
          bedtimeReminder: bedtimeReminder ?? targetBedtime,
          isActive: true,
          metadata: JSON.stringify({
            sleepAnalysis: recommendations,
            createdFromProfile: sleepProfile.id,
            smartAlarmWindow,
          }),
        },
      });

      return {
        alarmId: alarm.id,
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
    const club = await tx.sportClub.findUnique({
      where: { id: clubId },
    });
    if (!club?.isActive) {
      throw new HTTPException(404, { message: 'Club not found or inactive' });
    }
    return club as SportClub;
  }

  /**
   * Check if user is already a member
   */
  private static async checkExistingMembership(
    tx: TransactionContext,
    userId: string,
    clubId: string,
  ): Promise<void> {
    const existingMembership = await tx.sportClubMember.findFirst({
      where: {
        userId,
        clubId,
        isActive: true,
      },
    });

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
    const memberCount = await tx.sportClubMember.count({
      where: {
        clubId,
        isActive: true,
      },
    });

    if (memberCount >= maxMembers) {
      throw new HTTPException(400, {
        message: 'Club is at maximum capacity',
      });
    }

    return memberCount;
  }

  static async joinSportClubWithValidation(
    userId: string,
    clubId: string,
    role: 'member' | 'moderator' | 'admin' = 'member',
  ) {
    return executePrismaTransaction(async tx => {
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
      const membership = await tx.sportClubMember.create({
        data: {
          id: nanoid(),
          userId,
          clubId,
          role,
          joinedAt: new Date(),
          isActive: true,
          metadata: JSON.stringify({
            joinMethod: 'direct',
            welcomeMessageSent: false,
          }),
        },
      });

      // Update club statistics
      await tx.sportClub.update({
        where: { id: clubId },
        data: {
          memberCount: currentMemberCount + 1,
          updatedAt: new Date(),
        },
      });

      // Update user cache
      const currentMemberships = this.clubMembershipCache.get(userId) ?? [];
      currentMemberships.push(clubId);
      this.clubMembershipCache.set(userId, currentMemberships);
      this.userCache.delete(userId); // Invalidate user cache

      return {
        membership: {
          id: membership.id,
          clubId: club.id,
          userId,
          role,
          joinedAt: new Date(),
        },
        club: {
          id: club.id,
          name: club.name,
          sportType: club.sportType,
          sport: club.sportType, // Backward compatibility
          locationDescription: club.locationDescription,
          location: club.locationDescription, // Backward compatibility
        },
        memberCount: currentMemberCount + 1,
      };
    });
  }

  // ============================================================================
  // UTILITY METHODS FOR TIGHT COUPLING
  // ============================================================================

  private static calculateSleepGoalStatus(
    sleepProfile: DatabaseSleepProfile,
  ): boolean {
    const targetDuration = Number(sleepProfile.targetSleepDuration);
    // Since metadata might not exist, use learning data instead or set a default
    const learningData = sleepProfile.learningData as Record<
      string,
      unknown
    > | null;
    const recentAverage =
      (learningData?.recentAverageDuration as number) ?? targetDuration;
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
    if (
      user.preferences &&
      typeof user.preferences === 'object' &&
      user.preferences !== null
    ) {
      const prefs = user.preferences as Record<string, unknown>;
      if (prefs.age) completeness += 10;
      if (prefs.fitnessLevel) completeness += 10;
    }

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
    recentSleepData: DatabaseSleepSession[],
    sleepProfile: DatabaseSleepProfile,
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

    const targetDuration = Number(sleepProfile.targetSleepDuration);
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
    const keysToDelete = Array.from(this.habitStreakCache.keys()).filter(key => key.includes(userId));
    keysToDelete.forEach(key => this.habitStreakCache.delete(key));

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
