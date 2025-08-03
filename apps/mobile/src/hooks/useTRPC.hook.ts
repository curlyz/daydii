/**
 * Comprehensive tRPC Hooks for Full Type Safety
 *
 * This file provides fully type-safe React hooks for all backend API calls.
 * Replaces all previous API services with tRPC for end-to-end type safety.
 */

import { trpc } from '@/lib/trpc';
import { analytics } from '@/services/analytics';
import { logger } from '@/services/logger';

// =============================================================================
// USER MANAGEMENT HOOKS
// =============================================================================

export const useUserProfile = () => {
  return trpc.user.profile.useQuery(undefined, {
    staleTime: 5 * 60 * 1000, // 5 minutes
    onSuccess: data => {
      analytics.track('user_profile_loaded', {
        userId: data.user?.id,
      });
    },
    onError: error => {
      logger.error('Failed to load user profile', error as unknown as Error);
      analytics.track('user_profile_error', {
        error: error.message,
      });
    },
  });
};

export const useUpdateUserProfile = () => {
  const utils = trpc.useUtils();

  return trpc.user.updateProfile.useMutation({
    onSuccess: data => {
      // Invalidate profile query to refetch fresh data
      utils.user.profile.invalidate();

      analytics.track('user_profile_updated', {
        userId: data.user?.id,
      });
    },
    onError: error => {
      logger.error('Failed to update user profile', error as unknown as Error);
      analytics.track('user_profile_update_error', {
        error: error.message,
      });
    },
  });
};

export const useUserAuth = () => {
  const loginMutation = trpc.user.login.useMutation({
    onSuccess: data => {
      analytics.track('user_login_success', {
        userId: data.user?.id,
      });
    },
    onError: error => {
      logger.error('Login failed', error as unknown as Error);
      analytics.track('user_login_error', {
        error: error.message,
      });
    },
  });

  const registerMutation = trpc.user.register.useMutation({
    onSuccess: data => {
      analytics.track('user_register_success', {
        userId: data.user?.id,
      });
    },
    onError: error => {
      logger.error('Registration failed', error as unknown as Error);
      analytics.track('user_register_error', {
        error: error.message,
      });
    },
  });

  return {
    login: loginMutation.mutate,
    register: registerMutation.mutate,
    isLoggingIn: loginMutation.isLoading,
    isRegistering: registerMutation.isLoading,
  };
};

// =============================================================================
// HABITS MANAGEMENT HOOKS
// =============================================================================

export const useHabits = (filters?: {
  limit?: number;
  offset?: number;
  search?: string;
  category?: 'custom' | 'health' | 'productivity' | 'mindfulness';
  isActive?: boolean;
  sortBy?: 'name' | 'category' | 'streak' | 'created';
  hasActiveStreak?: boolean;
}) => {
  return trpc.habits.list.useQuery(filters || {}, {
    staleTime: 2 * 60 * 1000, // 2 minutes for fresh habit data
    onSuccess: data => {
      analytics.track('habits_loaded', {
        count: data.data?.habits?.length || 0,
        totalHabits: data.data?.summary?.totalHabits || 0,
        completedToday: data.data?.summary?.completedToday || 0,
        source: 'trpc',
      });
    },
    onError: error => {
      logger.error('Failed to load habits', error as unknown as Error);
      analytics.track('habits_load_error', {
        error: error.message,
      });
    },
  });
};

export const useCreateHabit = () => {
  const utils = trpc.useUtils();

  return trpc.habits.create.useMutation({
    onMutate: async newHabit => {
      // Cancel outgoing refetches
      await utils.habits.list.cancel();

      // Snapshot previous value
      const previousHabits = utils.habits.list.getData();

      // Only track analytics if newHabit is not void
      if (newHabit && typeof newHabit === 'object') {
        analytics.track('habit_create_optimistic', {
          habitName: newHabit.name || 'Unknown Habit',
          category: newHabit.category || 'custom',
        });
      }

      return { previousHabits };
    },
    onError: (error, newHabit, context) => {
      // Rollback optimistic update on error
      if (context?.previousHabits) {
        utils.habits.list.setData(undefined, context.previousHabits);
      }

      logger.error('Failed to create habit', error as unknown as Error);
      analytics.track('habit_create_error', {
        error: error.message,
        habitName:
          newHabit && typeof newHabit === 'object'
            ? newHabit.name || 'Unknown Habit'
            : 'Unknown Habit',
      });
    },
    onSuccess: (data, variables) => {
      analytics.track('habit_created', {
        habitId: data.data?.id,
        habitName:
          variables && typeof variables === 'object'
            ? variables.name || 'Unknown Habit'
            : 'Unknown Habit',
        category:
          variables && typeof variables === 'object'
            ? variables.category || 'custom'
            : 'custom',
      });
    },
    onSettled: () => {
      // Always refetch to ensure consistency
      utils.habits.list.invalidate();
    },
  });
};

export const useCompleteHabit = () => {
  const utils = trpc.useUtils();

  return trpc.habits.complete.useMutation({
    onMutate: async variables => {
      // Only access habitId if variables is not void
      if (variables && typeof variables === 'object') {
        const habitId = variables.habitId;
        if (habitId) {
          analytics.track('habit_complete_attempt', { habitId });
        }
      }

      const previousHabits = utils.habits.list.getData();
      return { previousHabits };
    },
    onError: (error, variables, context) => {
      // Rollback on error
      if (context?.previousHabits) {
        utils.habits.list.setData(undefined, context.previousHabits);
      }

      logger.error('Failed to complete habit', error as unknown as Error);
      analytics.track('habit_complete_error', {
        error: error.message,
        habitId:
          variables && typeof variables === 'object'
            ? variables.habitId || 'unknown'
            : 'unknown',
      });
    },
    onSuccess: (data, variables) => {
      analytics.track('habit_completed', {
        habitId:
          variables && typeof variables === 'object'
            ? variables.habitId || 'unknown'
            : 'unknown',
        streakLength: data.data?.streakInfo?.currentStreak,
        isNewRecord: data.data?.streakInfo?.isNewRecord,
      });
    },
    onSettled: () => {
      utils.habits.list.invalidate();
    },
  });
};

export const useHabitAnalytics = (
  habitId: string,
  filters?: {
    period?: 'week' | 'month' | 'quarter' | 'year';
    includePatterns?: boolean;
    includePredictions?: boolean;
  }
) => {
  return trpc.habits.getAnalytics.useQuery(
    { habitId, filters: filters || {} },
    {
      enabled: !!habitId,
      staleTime: 10 * 60 * 1000, // 10 minutes for analytics
      onSuccess: data => {
        analytics.track('habit_analytics_loaded', {
          habitId,
          period: filters?.period || 'month',
          completionRate: data.data?.overview?.completionRate,
        });
      },
    }
  );
};

export const useOverallAnalytics = (filters?: {
  timeRange?: 'week' | 'month' | 'quarter' | 'year';
  includeInactive?: boolean;
  includePredictions?: boolean;
}) => {
  return trpc.habits.getOverallAnalytics.useQuery(filters || {}, {
    staleTime: 15 * 60 * 1000, // 15 minutes for overall analytics
    onSuccess: data => {
      analytics.track('overall_analytics_loaded', {
        totalHabits: data.data?.summary?.totalHabits,
        averageCompletionRate: data.data?.summary?.averageCompletionRate,
        longestActiveStreak: data.data?.summary?.longestActiveStreak,
      });
    },
  });
};

// =============================================================================
// SPORTS COMMUNITY HOOKS
// =============================================================================

export const useSportsClubs = (searchParams?: Record<string, unknown>) => {
  return trpc.sports.clubs.search.useQuery(searchParams, {
    staleTime: 5 * 60 * 1000, // 5 minutes for club listings
    onSuccess: data => {
      analytics.track('sports_clubs_loaded', {
        count: data.data?.clubs?.length || 0,
        searchRadius: searchParams?.radius as
          | string
          | number
          | boolean
          | undefined,
        sportType: searchParams?.sportType as
          | string
          | number
          | boolean
          | undefined,
      });
    },
    onError: error => {
      logger.error('Failed to load sports clubs', error as unknown as Error);
      analytics.track('sports_clubs_error', {
        error: error.message,
      });
    },
  });
};

export const useCreateSportsClub = () => {
  const utils = trpc.useUtils();

  return trpc.sports.clubs.create.useMutation({
    onSuccess: data => {
      // Invalidate clubs search to show new club
      utils.sports.clubs.search.invalidate();

      analytics.track('sports_club_created', {
        clubId: data.data?.club?.id,
        sportType: data.data?.club?.sportType,
        location: data.data?.club?.location?.description,
      });
    },
    onError: error => {
      logger.error('Failed to create sports club', error as unknown as Error);
      analytics.track('sports_club_create_error', {
        error: error.message,
      });
    },
  });
};

export const useJoinSportsClub = () => {
  const utils = trpc.useUtils();

  return trpc.sports.clubs.join.useMutation({
    onSuccess: (data, variables) => {
      // Invalidate relevant queries
      utils.sports.clubs.search.invalidate();
      if (
        variables &&
        typeof variables === 'object' &&
        'clubId' in variables &&
        variables.clubId
      ) {
        utils.sports.clubs.getById.invalidate({ clubId: variables.clubId });
      }

      analytics.track('sports_club_joined', {
        clubId:
          variables && typeof variables === 'object' && 'clubId' in variables
            ? variables.clubId
            : 'unknown',
        membershipType: data.data?.membership?.role,
      });
    },
    onError: (error, variables) => {
      logger.error('Failed to join sports club', error as unknown as Error);
      analytics.track('sports_club_join_error', {
        error: error.message,
        clubId:
          variables && typeof variables === 'object' && 'clubId' in variables
            ? variables.clubId
            : 'unknown',
      });
    },
  });
};

export const useSportsClubDetails = (clubId: string) => {
  return trpc.sports.clubs.getById.useQuery(
    { clubId },
    {
      enabled: !!clubId,
      staleTime: 3 * 60 * 1000, // 3 minutes for club details
      onSuccess: data => {
        analytics.track('sports_club_details_loaded', {
          clubId,
          memberCount: data.data?.club?.memberCount,
        });
      },
    }
  );
};

// =============================================================================
// SLEEP TRACKING HOOKS
// =============================================================================

export const useSleepProfile = () => {
  return trpc.sleep.getProfile.useQuery(undefined, {
    staleTime: 10 * 60 * 1000, // 10 minutes for sleep profile
    onSuccess: data => {
      analytics.track('sleep_profile_loaded', {
        hasProfile: !!data.data?.profile,
        sleepGoal: data.data?.profile?.targetSleepDuration?.toString(),
      });
    },
  });
};

export const useSleepSessions = (dateRange?: {
  startDate?: string;
  endDate?: string;
}) => {
  return trpc.sleep.getSessions.useQuery(dateRange, {
    staleTime: 5 * 60 * 1000, // 5 minutes for sleep sessions
    onSuccess: data => {
      analytics.track('sleep_sessions_loaded', {
        sessionCount: data.data?.sessions?.length || 0,
        averageQuality: data.data?.summary?.averageQuality,
      });
    },
  });
};

export const useCreateSleepSession = () => {
  const utils = trpc.useUtils();

  return trpc.sleep.createSession.useMutation({
    onSuccess: data => {
      // Invalidate sleep-related queries
      utils.sleep.getSessions.invalidate();
      // utils.sleep.getStats.invalidate(); // Commenting out if this method doesn't exist

      analytics.track('sleep_session_created', {
        sessionId: data.data?.session?.id,
        duration: data.data?.session?.duration,
        quality: data.data?.session?.quality,
      });
    },
    onError: error => {
      logger.error('Failed to create sleep session', error as unknown as Error);
      analytics.track('sleep_session_create_error', {
        error: error.message,
      });
    },
  });
};

export const useSleepInsights = () => {
  return trpc.sleep.getInsights.useQuery(undefined, {
    staleTime: 30 * 60 * 1000, // 30 minutes for insights
    onSuccess: data => {
      analytics.track('sleep_insights_loaded', {
        insightCount: data.data?.insights?.length || 0,
        sleepScore: data.data?.insights?.[0]?.score || null,
      });
    },
  });
};

// =============================================================================
// HEALTH CHECK HOOK
// =============================================================================

export const useHealthCheck = () => {
  return trpc.health.useQuery(undefined, {
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // Check every 5 minutes
    onSuccess: data => {
      if (data.status === 'healthy') {
        logger.debug('Backend health check passed', data);
      }
    },
    onError: error => {
      logger.error('Backend health check failed', error as unknown as Error);
      analytics.track('backend_health_error', {
        error: error.message,
      });
    },
  });
};
