/**
 * Habits API Service - Example tRPC Integration
 *
 * Demonstrates how to integrate tRPC calls alongside existing offline-first services
 * Provides cloud sync capabilities while maintaining local-first approach
 */

// @ts-ignore - Temporary fix for tRPC router naming conflicts
import { trpc } from '@/lib/trpc';
import { syncService } from '@/services/sync/SyncService';
import { analytics } from '@/services/analytics';
import { logger } from '@/services/logger';
import { useConnectionState } from '@/providers/TRPCProvider';

// Type-safe hook for habits with offline support
export function useHabitsWithSync() {
  const { isConnected } = useConnectionState();

  // Get habits from server with offline caching
  // @ts-ignore - Temporary fix for router naming conflicts
  const habitsQuery = trpc.habits.list.useQuery(undefined, {
    enabled: isConnected, // Only query when online
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 3,
    onError: error => {
      logger.error('Failed to fetch habits from server', error);
      analytics.track('habits_fetch_error', {
        error: error.message,
        code: error.data?.code,
      });
    },
    onSuccess: data => {
      logger.debug('Habits fetched from server', { count: data?.length });
      analytics.track('habits_fetched', {
        count: data?.length,
        source: 'server',
      });
    },
  });

  // Get tRPC utils for optimistic updates
  // @ts-ignore - Temporary fix for router naming conflicts
  const utils = trpc.useUtils();

  // Create habit with optimistic updates
  // @ts-ignore - Temporary fix for router naming conflicts
  const createHabitMutation = trpc.habits.create.useMutation({
    onMutate: async newHabit => {
      // Cancel outgoing refetches
      await utils.habits.list.cancel();

      // Snapshot previous value
      const previousHabits = utils.habits.list.getData();

      // Optimistically update
      utils.habits.list.setData(undefined, old =>
        old
          ? [...old, { ...newHabit, id: `temp-${Date.now()}` }]
          : [{ ...newHabit, id: `temp-${Date.now()}` }]
      );

      analytics.track('habit_create_optimistic', {
        habitName: newHabit.name,
        category: newHabit.category,
      });

      return { previousHabits };
    },
    onError: (error, newHabit, context) => {
      // Rollback on error
      if (context?.previousHabits) {
        utils.habits.list.setData(undefined, context.previousHabits);
      }

      logger.error('Failed to create habit', error);
      analytics.track('habit_create_error', {
        error: error.message,
        habitName: newHabit.name,
      });

      // Queue for offline sync
      syncService.queueForSync(
        'create',
        'habits',
        `temp-${Date.now()}`,
        newHabit
      );
    },
    onSuccess: (data, variables) => {
      logger.info('Habit created successfully', { id: data.id });
      analytics.track('habit_created', {
        habitId: data.id,
        habitName: variables.name,
        source: 'server',
      });
    },
    onSettled: () => {
      // Always refetch after mutation
      utils.habits.list.invalidate();
    },
  });

  // Complete habit with offline queue
  // @ts-ignore - Temporary fix for router naming conflicts
  const completeHabitMutation = trpc.habits.complete.useMutation({
    onMutate: async ({ habitId }) => {
      analytics.track('habit_complete_attempt', { habitId });
    },
    onError: (error, variables) => {
      logger.error('Failed to complete habit', error);
      analytics.track('habit_complete_error', {
        error: error.message,
        habitId: variables.habitId,
      });

      // Queue for offline sync
      syncService.queueForSync(
        'update',
        'habitCompletions',
        variables.habitId,
        {
          habitId: variables.habitId,
          completedAt: new Date(),
          value: 1,
        }
      );
    },
    onSuccess: (data, variables) => {
      logger.info('Habit completed', { habitId: variables.habitId });
      analytics.track('habit_completed', {
        habitId: variables.habitId,
        source: 'server',
      });
    },
  });

  return {
    // Data
    habits: habitsQuery.data || [],
    isLoading: habitsQuery.isLoading,
    error: habitsQuery.error,
    isConnected,

    // Mutations
    createHabit: createHabitMutation.mutate,
    completeHabit: completeHabitMutation.mutate,

    // States
    isCreating: createHabitMutation.isLoading,
    isCompleting: completeHabitMutation.isLoading,

    // Utilities
    refetch: habitsQuery.refetch,
    invalidate: () => utils.habits.list.invalidate(),
  };
}

// Vanilla service for non-React contexts
export class HabitsAPIService {
  static async createHabit(habitData: {
    name: string;
    description?: string;
    category: string;
    color?: string;
    targetFrequency?: string;
    targetCount?: number;
  }) {
    try {
      const client = await import('@/lib/trpc').then(m =>
        m.createVanillaTRPCClient()
      );
      // @ts-ignore - Temporary fix for router naming conflicts
      const result = await (await client).habits.create.mutate(habitData);

      analytics.track('habit_created', {
        habitId: result.id,
        habitName: habitData.name,
        source: 'api_service',
      });

      return result;
    } catch (error) {
      // Queue for offline sync on failure
      await syncService.queueForSync(
        'create',
        'habits',
        `temp-${Date.now()}`,
        habitData
      );

      logger.error('Failed to create habit via API service', error);
      analytics.track('habit_create_queued', {
        habitName: habitData.name,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  static async completeHabit(habitId: string) {
    try {
      const client = await import('@/lib/trpc').then(m =>
        m.createVanillaTRPCClient()
      );
      // @ts-ignore - Temporary fix for router naming conflicts
      const result = await (await client).habits.complete.mutate({ habitId });

      analytics.track('habit_completed', {
        habitId,
        source: 'api_service',
      });

      return result;
    } catch (error) {
      // Queue for offline sync on failure
      await syncService.queueForSync('update', 'habitCompletions', habitId, {
        habitId,
        completedAt: new Date(),
        value: 1,
      });

      logger.error('Failed to complete habit via API service', error);
      analytics.track('habit_complete_queued', {
        habitId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  }

  static async getHabits() {
    try {
      const client = await import('@/lib/trpc').then(m =>
        m.createVanillaTRPCClient()
      );
      // @ts-ignore - Temporary fix for router naming conflicts
      const habits = await (await client).habits.list.query();

      analytics.track('habits_fetched', {
        count: habits.length,
        source: 'api_service',
      });

      return habits;
    } catch (error) {
      logger.error('Failed to fetch habits via API service', error);
      analytics.track('habits_fetch_error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        source: 'api_service',
      });

      throw error;
    }
  }
}
