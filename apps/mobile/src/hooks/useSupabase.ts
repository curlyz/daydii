import { useState, useEffect, useCallback } from 'react';
import { SupabaseService } from '../services/SupabaseService';
import type { 
  SportClub, 
  SportClubInsert,
  ClubMember,
  ClubMemberInsert,
  Location,
  SportType,
  NearbyClubResult 
} from '../types/supabase';

// Hook for fetching nearby clubs
export function useNearbyClubs(
  userCity?: string,
  userWard?: string,
  sportTypes?: SportType[]
) {
  const [clubs, setClubs] = useState<NearbyClubResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchClubs = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await SupabaseService.searchNearbyClubs(
          userCity,
          userWard,
          sportTypes
        );
        setClubs(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch clubs');
      } finally {
        setLoading(false);
      }
    };

    fetchClubs();
  }, [userCity, userWard, sportTypes]);

  const refetchClubs = useCallback(() => {
    fetchClubs();
  }, [userCity, userWard, sportTypes]);
  
  return { clubs, loading, error, refetch: refetchClubs };
}

// Hook for club details with real-time updates
export function useClub(clubId: string) {
  const [club, setClub] = useState<SportClub | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clubId) return;

    const fetchClub = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch club details
        const clubData = await SupabaseService.getClubById(clubId);
        setClub(clubData);
        
        // Fetch club members
        const membersData = await SupabaseService.getClubMembers(clubId);
        setMembers(membersData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch club');
      } finally {
        setLoading(false);
      }
    };

    fetchClub();

    // Set up real-time subscription
    const subscription = SupabaseService.subscribeToClubUpdates(clubId, (payload) => {
      console.log('Club update received:', payload);
      
      // Refetch data when updates occur
      fetchClub();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [clubId]);

  return { club, members, loading, error };
}

// Hook for user's club memberships
export function useUserMemberships(userId: string) {
  const [memberships, setMemberships] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    const fetchMemberships = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await SupabaseService.getUserMemberships(userId);
        setMemberships(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch memberships');
      } finally {
        setLoading(false);
      }
    };

    fetchMemberships();

    // Set up real-time subscription for user's memberships
    const subscription = SupabaseService.subscribeToUserMemberships(userId, (payload) => {
      console.log('Membership update received:', payload);
      fetchMemberships();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  const refetchMemberships = useCallback(() => {
    fetchMemberships();
  }, [userId]);
  
  return { memberships, loading, error, refetch: refetchMemberships };
}

// Hook for creating and managing clubs
export function useClubManagement() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createClub = async (clubData: SportClubInsert): Promise<SportClub | null> => {
    try {
      setLoading(true);
      setError(null);
      const result = await SupabaseService.createClub(clubData);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create club');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const joinClub = async (membership: ClubMemberInsert): Promise<ClubMember | null> => {
    try {
      setLoading(true);
      setError(null);
      const result = await SupabaseService.joinClub(membership);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join club');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const leaveClub = async (clubId: string, userId: string): Promise<boolean> => {
    try {
      setLoading(true);
      setError(null);
      const result = await SupabaseService.leaveClub(clubId, userId);
      return result;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to leave club');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { createClub, joinClub, leaveClub, loading, error };
}

// Hook for location search
export function useLocationSearch(searchTerm: string) {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setLocations([]);
      return;
    }

    const searchLocations = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await SupabaseService.searchLocations(searchTerm);
        setLocations(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to search locations');
      } finally {
        setLoading(false);
      }
    };

    // Debounce search
    const timeoutId = setTimeout(searchLocations, 300);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  return { locations, loading, error };
}

// Hook for getting Vietnam locations hierarchy
export function useLocationHierarchy() {
  const [countries, setCountries] = useState<Location[]>([]);
  const [cities, setCities] = useState<Location[]>([]);
  const [provinces, setProvinces] = useState<Location[]>([]);
  const [wards, setWards] = useState<Location[]>([]);
  const [loading, setLoading] = useState(false);

  const loadCountries = async () => {
    setLoading(true);
    const result = await SupabaseService.getCountries();
    setCountries(result);
    setLoading(false);
  };

  const loadCities = async (countryId: string) => {
    setLoading(true);
    const result = await SupabaseService.getCities(countryId);
    setCities(result);
    setLoading(false);
  };

  const loadProvinces = async (countryId: string) => {
    setLoading(true);
    const result = await SupabaseService.getProvinces(countryId);
    setProvinces(result);
    setLoading(false);
  };

  const loadWards = async (cityId: string) => {
    setLoading(true);
    const result = await SupabaseService.getWards(cityId);
    setWards(result);
    setLoading(false);
  };

  return {
    countries,
    cities,
    provinces,
    wards,
    loading,
    loadCountries,
    loadCities,
    loadProvinces,
    loadWards
  };
}

// Hook for testing database connection
export function useSupabaseTest() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [testData, setTestData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testConnection = async () => {
    try {
      setLoading(true);
      
      // Test basic query
      const clubs = await SupabaseService.getPublicClubs(5);
      const users = await SupabaseService.getUserProfile('11111111-1111-1111-1111-111111111111');
      
      setIsConnected(true);
      setTestData({
        clubs: clubs.length,
        sampleClub: clubs[0]?.name,
        sampleUser: users?.username,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      setIsConnected(false);
      setTestData({ error: error instanceof Error ? error.message : 'Unknown error' });
    } finally {
      setLoading(false);
    }
  };

  return { isConnected, testData, loading, testConnection };
}