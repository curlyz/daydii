/**
 * Simple API Service - Clean tRPC Integration
 *
 * No complex sync, no offline queues, no hybrid approaches.
 * Just simple: either local SQLite OR remote tRPC, not both.
 */

// @ts-ignore - Temporary fix for tRPC router naming conflicts
import { trpc } from '@/lib/trpc';
import { analytics } from '@/services/analytics';

// Simple hook for sports clubs (online-only feature)
export function useSportsClubs() {
  // @ts-ignore - Temporary fix for router naming conflicts
  const clubsQuery = trpc.sports.clubs.search.useQuery({
    limit: 20,
    offset: 0,
  });
  // @ts-ignore - Temporary fix for router naming conflicts
  const joinClubMutation = trpc.sports.clubs.join.useMutation();

  return {
    clubs: clubsQuery.data?.data?.clubs || [],
    isLoading: clubsQuery.isLoading,
    error: clubsQuery.error,
    joinClub: (clubId: string, membershipData = {}) => {
      analytics.track('club_join_attempt', { clubId });
      return joinClubMutation.mutate({
        clubId,
        membershipData: {
          introduction: '',
          skillLevel: 'beginner',
          availability: [],
          goals: '',
          experience: '',
          ...membershipData,
        },
      });
    },
  };
}

// Simple hook for creating clubs (online-only)
export function useCreateClub() {
  // @ts-ignore - Temporary fix for router naming conflicts
  return trpc.sports.clubs.create.useMutation({
    onSuccess: data => {
      analytics.track('club_created', { clubId: data.data?.club?.id });
    },
    onError: error => {
      analytics.track('club_create_error', { error: error.message });
    },
  });
}

// That's it. Keep it simple.
