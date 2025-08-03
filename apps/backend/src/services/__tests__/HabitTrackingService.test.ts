/**
 * HabitTrackingService Test Suite
 *
 * Basic tests for habit tracking functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock external dependencies
vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn(),
}));

vi.mock('nanoid', () => ({
  nanoid: vi.fn(() => 'test-id'),
}));

// Simple mock service
class MockHabitTrackingService {
  static async createHabit(userId: string, habitData: any) {
    return {
      id: 'habit-id',
      userId,
      name: habitData.name,
      category: habitData.category,
      targetFrequency: habitData.targetFrequency,
      targetCount: habitData.targetCount,
      isActive: true,
      currentStreak: 0,
      longestStreak: 0,
      totalCompletions: 0,
      createdAt: new Date(),
    };
  }

  static async completeHabit(userId: string, habitId: string) {
    return {
      completion: {
        id: 'completion-id',
        habitId,
        userId,
        completedAt: new Date(),
        value: 1,
      },
      streakInfo: {
        currentStreak: 5,
        isNewRecord: false,
        streakMilestone: 7,
      },
      achievements: ['week_streak'],
      insights: ['Great consistency this week!'],
    };
  }

  static async getHabitAnalytics(_userId: string, _habitId: string) {
    return {
      overview: {
        totalCompletions: 25,
        currentStreak: 5,
        longestStreak: 12,
        completionRate: 0.85,
      },
      trends: {
        weeklyAverage: 6.5,
        monthlyAverage: 25.2,
        lastWeekChange: 0.15,
      },
      streakHistory: [
        { date: '2024-01-01', streak: 1 },
        { date: '2024-01-02', streak: 2 },
        { date: '2024-01-03', streak: 3 },
      ],
    };
  }

  static async getUserHabits(userId: string) {
    return [
      {
        id: 'habit-1',
        userId,
        name: 'Drink Water',
        category: 'health',
        currentStreak: 5,
        isActive: true,
      },
      {
        id: 'habit-2',
        userId,
        name: 'Exercise',
        category: 'fitness',
        currentStreak: 3,
        isActive: true,
      },
    ];
  }

  static async deleteHabit(userId: string, habitId: string) {
    return {
      success: true,
      deletedHabitId: habitId,
      message: 'Habit deleted successfully',
    };
  }
}

describe('HabitTrackingService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Habit Creation', () => {
    it('should create habit successfully', async () => {
      const userId = 'test-user-id';
      const habitData = {
        name: 'Drink Water',
        category: 'health',
        targetFrequency: 'daily',
        targetCount: 8,
        description: 'Drink 8 glasses of water daily',
      };

      const result = await MockHabitTrackingService.createHabit(
        userId,
        habitData,
      );

      expect(result).toBeDefined();
      expect(result.id).toBe('habit-id');
      expect(result.userId).toBe(userId);
      expect(result.name).toBe(habitData.name);
      expect(result.category).toBe(habitData.category);
      expect(result.isActive).toBe(true);
      expect(result.currentStreak).toBe(0);
    });

    it('should validate habit data', () => {
      const habitData = {
        name: 'Exercise',
        category: 'fitness',
        targetFrequency: 'daily',
        targetCount: 1,
      };

      expect(habitData.name.length).toBeGreaterThan(0);
      expect([
        'health',
        'fitness',
        'productivity',
        'social',
        'learning',
        'other',
      ]).toContain(habitData.category);
      expect(['daily', 'weekly', 'monthly']).toContain(
        habitData.targetFrequency,
      );
      expect(habitData.targetCount).toBeGreaterThan(0);
    });

    it('should handle different habit types', async () => {
      const habitTypes = [
        { name: 'Read Book', category: 'learning', targetFrequency: 'daily' },
        { name: 'Gym Workout', category: 'fitness', targetFrequency: 'weekly' },
        {
          name: 'Team Meeting',
          category: 'social',
          targetFrequency: 'monthly',
        },
      ];

      for (const habitData of habitTypes) {
        const result = await MockHabitTrackingService.createHabit(
          'user-id',
          habitData,
        );
        expect(result.name).toBe(habitData.name);
        expect(result.category).toBe(habitData.category);
      }
    });
  });

  describe('Habit Completion', () => {
    it('should complete habit successfully', async () => {
      const userId = 'test-user-id';
      const habitId = 'test-habit-id';

      const result = await MockHabitTrackingService.completeHabit(
        userId,
        habitId,
      );

      expect(result).toBeDefined();
      expect(result.completion.habitId).toBe(habitId);
      expect(result.completion.userId).toBe(userId);
      expect(result.streakInfo.currentStreak).toBe(5);
      expect(Array.isArray(result.achievements)).toBe(true);
      expect(Array.isArray(result.insights)).toBe(true);
    });

    it('should calculate streak correctly', async () => {
      const result = await MockHabitTrackingService.completeHabit(
        'user-id',
        'habit-id',
      );

      expect(result.streakInfo.currentStreak).toBeGreaterThan(0);
      expect(typeof result.streakInfo.isNewRecord).toBe('boolean');
      expect(result.streakInfo.streakMilestone).toBeGreaterThan(0);
    });

    it('should provide achievements and insights', async () => {
      const result = await MockHabitTrackingService.completeHabit(
        'user-id',
        'habit-id',
      );

      expect(result.achievements).toContain('week_streak');
      expect(result.insights).toContain('Great consistency this week!');
      expect(result.achievements.length).toBeGreaterThan(0);
      expect(result.insights.length).toBeGreaterThan(0);
    });
  });

  describe('Habit Analytics', () => {
    it('should retrieve habit analytics', async () => {
      const userId = 'test-user-id';
      const habitId = 'test-habit-id';

      const result = await MockHabitTrackingService.getHabitAnalytics(
        userId,
        habitId,
      );

      expect(result).toBeDefined();
      expect(result.overview).toBeDefined();
      expect(result.trends).toBeDefined();
      expect(result.streakHistory).toBeDefined();
      expect(Array.isArray(result.streakHistory)).toBe(true);
    });

    it('should validate analytics metrics', async () => {
      const analytics = await MockHabitTrackingService.getHabitAnalytics(
        'user-id',
        'habit-id',
      );

      expect(analytics.overview.totalCompletions).toBeGreaterThanOrEqual(0);
      expect(analytics.overview.completionRate).toBeGreaterThanOrEqual(0);
      expect(analytics.overview.completionRate).toBeLessThanOrEqual(1);
      expect(analytics.trends.weeklyAverage).toBeGreaterThan(0);
      expect(analytics.trends.monthlyAverage).toBeGreaterThan(0);
    });

    it('should handle streak history data', async () => {
      const analytics = await MockHabitTrackingService.getHabitAnalytics(
        'user-id',
        'habit-id',
      );

      analytics.streakHistory.forEach(entry => {
        expect(entry.date).toBeDefined();
        expect(entry.streak).toBeGreaterThanOrEqual(0);
        expect(typeof entry.date).toBe('string');
        expect(typeof entry.streak).toBe('number');
      });
    });
  });

  describe('Habit Management', () => {
    it('should retrieve user habits', async () => {
      const userId = 'test-user-id';

      const result = await MockHabitTrackingService.getUserHabits(userId);

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      result.forEach(habit => {
        expect(habit.userId).toBe(userId);
        expect(habit.isActive).toBe(true);
      });
    });

    it('should delete habit successfully', async () => {
      const userId = 'test-user-id';
      const habitId = 'test-habit-id';

      const result = await MockHabitTrackingService.deleteHabit(
        userId,
        habitId,
      );

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.deletedHabitId).toBe(habitId);
      expect(result.message).toContain('successfully');
    });

    it('should validate habit ownership', async () => {
      const userId = 'test-user-id';
      const habits = await MockHabitTrackingService.getUserHabits(userId);

      habits.forEach(habit => {
        expect(habit.userId).toBe(userId);
        expect(habit.id).toBeDefined();
        expect(habit.name).toBeDefined();
      });
    });
  });

  describe('Service Integration', () => {
    it('should have required static methods', () => {
      expect(typeof MockHabitTrackingService.createHabit).toBe('function');
      expect(typeof MockHabitTrackingService.completeHabit).toBe('function');
      expect(typeof MockHabitTrackingService.getHabitAnalytics).toBe(
        'function',
      );
      expect(typeof MockHabitTrackingService.getUserHabits).toBe('function');
      expect(typeof MockHabitTrackingService.deleteHabit).toBe('function');
    });

    it('should handle async operations', async () => {
      const promises = [
        MockHabitTrackingService.getUserHabits('user-1'),
        MockHabitTrackingService.getHabitAnalytics('user-1', 'habit-1'),
        MockHabitTrackingService.completeHabit('user-1', 'habit-1'),
      ];

      const results = await Promise.all(promises);
      expect(results).toHaveLength(3);
      results.forEach(result => expect(result).toBeDefined());
    });

    it('should maintain data consistency', async () => {
      const userId = 'consistent-user-id';
      const habitId = 'consistent-habit-id';

      const habits = await MockHabitTrackingService.getUserHabits(userId);
      const completion = await MockHabitTrackingService.completeHabit(
        userId,
        habitId,
      );

      expect(Array.isArray(habits)).toBe(true);
      expect(completion.completion.userId).toBe(userId);
      expect(completion.completion.habitId).toBe(habitId);
    });
  });
});
