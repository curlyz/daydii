import { eq, and, desc } from 'drizzle-orm';
import { getDb } from '../../db/database';
import {
  withSyncTransaction,
  withTransaction,
  type DatabaseTransaction,
} from '../../db/utils/TransactionManager';
import {
  habits,
  habitCompletions,
  type Habit,
  type NewHabit,
  type HabitCompletion,
  type NewHabitCompletion,
} from '../../db/schema';
import { generateId } from '../../utils/idGenerator';

export class HabitService {
  /**
   * Create a new habit with initial completion tracking setup
   */
  static async createHabit(
    habitData: Omit<NewHabit, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Habit> {
    return withSyncTransaction(
      async tx => {
        const newHabit: NewHabit = {
          id: generateId('habit'),
          ...habitData,
          reminders: habitData.reminders || {
            enabled: false,
            times: [],
          },
        };

        await tx.insert(habits).values(newHabit);

        const createdHabit = await tx
          .select()
          .from(habits)
          .where(eq(habits.id, newHabit.id!))
          .get();

        if (!createdHabit) {
          throw new Error('Failed to create habit');
        }

        // Initialize completion tracking for today if it's a daily habit
        if (habitData.targetFrequency === 'daily') {
          const today = new Date();
          const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD

          const initialCompletion: NewHabitCompletion = {
            id: generateId('habitCompletion'),
            habitId: createdHabit.id,
            userId: habitData.userId!,
            completedAt: today.toISOString(),
            date: todayStr,
            count: 0, // Start with 0, user will increment
            notes: 'Initial tracking setup',
          };

          await tx.insert(habitCompletions).values(initialCompletion);
        }

        return createdHabit;
      },
      {
        tableName: 'habits',
        recordId: habitData.userId!,
        action: 'create',
        data: habitData,
      },
      'create_habit_with_initial_tracking'
    );
  }

  /**
   * Complete a habit (increment completion count for today)
   */
  static async completeHabit(
    habitId: string,
    userId: string,
    notes?: string,
    mood?: number
  ): Promise<{ habit: Habit; completion: HabitCompletion }> {
    return withSyncTransaction(
      async tx => {
        // Get the habit
        const habit = await tx
          .select()
          .from(habits)
          .where(eq(habits.id, habitId))
          .get();

        if (!habit || habit.userId !== userId) {
          throw new Error('Habit not found or access denied');
        }

        const today = new Date();
        const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD

        // Check if there's already a completion record for today
        const existingCompletion = await tx
          .select()
          .from(habitCompletions)
          .where(
            and(
              eq(habitCompletions.habitId, habitId),
              eq(habitCompletions.date, todayStr)
            )
          )
          .get();

        let completion: HabitCompletion;

        if (existingCompletion) {
          // Increment existing completion
          const updatedCount = existingCompletion.count + 1;

          await tx
            .update(habitCompletions)
            .set({
              count: updatedCount,
              completedAt: today.toISOString(),
              notes: notes || existingCompletion.notes,
              mood: mood || existingCompletion.mood,
            })
            .where(eq(habitCompletions.id, existingCompletion.id));

          const updatedCompletion = await tx
            .select()
            .from(habitCompletions)
            .where(eq(habitCompletions.id, existingCompletion.id))
            .get();

          if (!updatedCompletion) {
            throw new Error('Failed to update habit completion');
          }

          completion = updatedCompletion;
        } else {
          // Create new completion record
          const newCompletion: NewHabitCompletion = {
            id: generateId('habitCompletion'),
            habitId,
            userId,
            completedAt: today.toISOString(),
            date: todayStr,
            count: 1,
            notes,
            mood,
          };

          await tx.insert(habitCompletions).values(newCompletion);

          const createdCompletion = await tx
            .select()
            .from(habitCompletions)
            .where(eq(habitCompletions.id, newCompletion.id!))
            .get();

          if (!createdCompletion) {
            throw new Error('Failed to create habit completion');
          }

          completion = createdCompletion;
        }

        // Update habit statistics
        const currentStreak = await this.calculateCurrentStreakInTransaction(
          tx,
          habitId
        );
        const totalCompletions = habit.totalCompletions + 1;
        const longestStreak = Math.max(habit.longestStreak, currentStreak);

        await tx
          .update(habits)
          .set({
            streak: currentStreak,
            longestStreak,
            totalCompletions,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(habits.id, habitId));

        const updatedHabit = await tx
          .select()
          .from(habits)
          .where(eq(habits.id, habitId))
          .get();

        if (!updatedHabit) {
          throw new Error('Failed to update habit statistics');
        }

        return { habit: updatedHabit, completion };
      },
      {
        tableName: 'habit_completions',
        recordId: habitId,
        action: 'create',
        data: { notes, mood },
      },
      'complete_habit_and_update_stats'
    );
  }

  /**
   * Get all habits for a user
   */
  static async getUserHabits(userId: string): Promise<Habit[]> {
    const db = getDb();
    return await db
      .select()
      .from(habits)
      .where(and(eq(habits.userId, userId), eq(habits.isActive, true)))
      .orderBy(desc(habits.createdAt))
      .all();
  }

  /**
   * Get habit by ID
   */
  static async getHabitById(habitId: string): Promise<Habit | null> {
    const db = getDb();
    const habit = await db
      .select()
      .from(habits)
      .where(eq(habits.id, habitId))
      .get();

    return habit || null;
  }

  /**
   * Update habit
   */
  static async updateHabit(
    habitId: string,
    updates: Partial<Omit<Habit, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<Habit> {
    return withSyncTransaction(
      async tx => {
        const updatedData = {
          ...updates,
          updatedAt: new Date().toISOString(),
        };

        await tx.update(habits).set(updatedData).where(eq(habits.id, habitId));

        const updatedHabit = await tx
          .select()
          .from(habits)
          .where(eq(habits.id, habitId))
          .get();

        if (!updatedHabit) {
          throw new Error('Failed to update habit');
        }

        return updatedHabit;
      },
      {
        tableName: 'habits',
        recordId: habitId,
        action: 'update',
        data: updates,
      },
      'update_habit'
    );
  }

  /**
   * Delete habit (soft delete by setting isActive to false)
   */
  static async deleteHabit(habitId: string): Promise<void> {
    await withSyncTransaction(
      async tx => {
        await tx
          .update(habits)
          .set({
            isActive: false,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(habits.id, habitId));
      },
      {
        tableName: 'habits',
        recordId: habitId,
        action: 'update',
      },
      'delete_habit'
    );
  }

  /**
   * Get habit completions for a specific date range
   */
  static async getHabitCompletions(
    habitId: string,
    _startDate: string,
    _endDate: string
  ): Promise<HabitCompletion[]> {
    const db = getDb();

    return await db
      .select()
      .from(habitCompletions)
      .where(
        and(
          eq(habitCompletions.habitId, habitId)
          // Note: For proper date range queries, you'd want to use SQL date functions
          // This is a simplified version
        )
      )
      .orderBy(desc(habitCompletions.date))
      .all();
  }

  /**
   * Get today's completion status for all user habits
   */
  static async getTodayCompletionStatus(userId: string): Promise<
    Array<{
      habit: Habit;
      completion?: HabitCompletion;
      isCompleted: boolean;
      completionProgress: number; // 0-1 based on target
    }>
  > {
    const today = new Date().toISOString().split('T')[0];

    return withTransaction(async tx => {
      const userHabits = await tx
        .select()
        .from(habits)
        .where(and(eq(habits.userId, userId), eq(habits.isActive, true)))
        .all();

      const results = [];

      for (const habit of userHabits) {
        const completion = await tx
          .select()
          .from(habitCompletions)
          .where(
            and(
              eq(habitCompletions.habitId, habit.id),
              eq(habitCompletions.date, today)
            )
          )
          .get();

        const completionCount = completion?.count || 0;
        const isCompleted = completionCount >= habit.targetCount;
        const completionProgress = Math.min(
          1,
          completionCount / habit.targetCount
        );

        results.push({
          habit,
          completion: completion || undefined,
          isCompleted,
          completionProgress,
        });
      }

      return results;
    }, 'get_today_completion_status');
  }

  /**
   * Calculate current streak for a habit (transaction-aware)
   */
  private static async calculateCurrentStreakInTransaction(
    tx: DatabaseTransaction,
    habitId: string
  ): Promise<number> {
    // Get the habit to check target frequency and count
    const habit = await tx
      .select()
      .from(habits)
      .where(eq(habits.id, habitId))
      .get();

    if (!habit) {
      return 0;
    }

    // For daily habits, calculate consecutive days with target met
    if (habit.targetFrequency === 'daily') {
      const completions = await tx
        .select()
        .from(habitCompletions)
        .where(eq(habitCompletions.habitId, habitId))
        .orderBy(desc(habitCompletions.date))
        .limit(30) // Check last 30 days for streak
        .all();

      let streak = 0;
      const today = new Date();

      for (let i = 0; i < 30; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(checkDate.getDate() - i);
        const checkDateStr = checkDate.toISOString().split('T')[0];

        const dayCompletion = completions.find(c => c.date === checkDateStr);

        if (dayCompletion && dayCompletion.count >= habit.targetCount) {
          streak++;
        } else if (i === 0) {
          // If today is not completed, streak is 0
          streak = 0;
          break;
        } else {
          // Streak broken
          break;
        }
      }

      return streak;
    }

    // For weekly habits, implement similar logic
    // For now, return simple count-based streak
    return habit.streak;
  }

  /**
   * Get habit statistics
   */
  static async getHabitStats(habitId: string): Promise<{
    totalCompletions: number;
    currentStreak: number;
    longestStreak: number;
    averageCompletionsPerWeek: number;
    lastCompletedDate: string | null;
  }> {
    return withTransaction(async tx => {
      const habit = await tx
        .select()
        .from(habits)
        .where(eq(habits.id, habitId))
        .get();

      if (!habit) {
        throw new Error('Habit not found');
      }

      const completions = await tx
        .select()
        .from(habitCompletions)
        .where(eq(habitCompletions.habitId, habitId))
        .orderBy(desc(habitCompletions.date))
        .all();

      const lastCompletion = completions.find(c => c.count > 0);
      const totalCompletions = completions.reduce((sum, c) => sum + c.count, 0);

      // Calculate average completions per week (simplified)
      const weeksActive = Math.max(
        1,
        Math.ceil(
          (Date.now() - new Date(habit.createdAt!).getTime()) /
            (7 * 24 * 60 * 60 * 1000)
        )
      );
      const averageCompletionsPerWeek = totalCompletions / weeksActive;

      return {
        totalCompletions,
        currentStreak: habit.streak,
        longestStreak: habit.longestStreak,
        averageCompletionsPerWeek:
          Math.round(averageCompletionsPerWeek * 10) / 10,
        lastCompletedDate: lastCompletion?.date || null,
      };
    }, 'get_habit_stats');
  }
}
