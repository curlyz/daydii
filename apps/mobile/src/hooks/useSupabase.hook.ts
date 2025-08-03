/**
 * Stub implementation for Supabase hooks
 * TODO: Implement actual Supabase integration
 */

// Stub implementation to prevent build errors
export const useClubManagement = () => {
  return {
    createClub: async (clubData: Record<string, unknown>) =>
      Promise.resolve({ id: 'stub-club-id', ...clubData }),
    loading: false,
    error: null,
  };
};

export const useLocationHierarchy = () => {
  return {
    data: [],
    loading: false,
    error: null,
  };
};
