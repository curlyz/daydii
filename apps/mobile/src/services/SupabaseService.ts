import { supabase } from '../lib/supabase';
import type { 
  SportClub, 
  SportClubInsert, 
  SportClubUpdate,
  ClubMember,
  ClubMemberInsert,
  ClubMemberUpdate,
  ClubMeetingTime,
  ClubMeetingTimeInsert,
  User,
  UserInsert,
  UserUpdate,
  Location,
  ActivityFeed,
  SportType,
  NearbyClubResult
} from '../types/supabase';

export class SupabaseService {
  
  // ===============================
  // USER OPERATIONS
  // ===============================
  
  /**
   * Get user profile by ID
   */
  static async getUserProfile(userId: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Create or update user profile
   */
  static async upsertUserProfile(user: UserInsert): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .upsert(user)
      .select()
      .single();
    
    if (error) {
      console.error('Error upserting user profile:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Update user profile
   */
  static async updateUserProfile(userId: string, updates: UserUpdate): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating user profile:', error);
      return null;
    }
    
    return data;
  }

  // ===============================
  // LOCATION OPERATIONS
  // ===============================

  /**
   * Get all countries
   */
  static async getCountries(): Promise<Location[]> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('type', 'country')
      .eq('is_active', true)
      .order('display_order');
    
    if (error) {
      console.error('Error fetching countries:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Get cities by country
   */
  static async getCities(countryId: string): Promise<Location[]> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('type', 'city')
      .eq('parent_id', countryId)
      .eq('is_active', true)
      .order('display_order');
    
    if (error) {
      console.error('Error fetching cities:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Get provinces by country
   */
  static async getProvinces(countryId: string): Promise<Location[]> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('type', 'province')
      .eq('parent_id', countryId)
      .eq('is_active', true)
      .order('display_order');
    
    if (error) {
      console.error('Error fetching provinces:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Get wards by city
   */
  static async getWards(cityId: string): Promise<Location[]> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .eq('type', 'ward')
      .eq('parent_id', cityId)
      .eq('is_active', true)
      .order('display_order');
    
    if (error) {
      console.error('Error fetching wards:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Search locations by term
   */
  static async searchLocations(searchTerm: string): Promise<Location[]> {
    const { data, error } = await supabase
      .from('locations')
      .select('*')
      .or(`name.ilike.%${searchTerm}%,search_terms.cs.{${searchTerm.toLowerCase()}}`)
      .eq('is_active', true)
      .order('display_order')
      .limit(20);
    
    if (error) {
      console.error('Error searching locations:', error);
      return [];
    }
    
    return data || [];
  }

  // ===============================
  // SPORT CLUB OPERATIONS
  // ===============================

  /**
   * Search nearby clubs using database function
   */
  static async searchNearbyClubs(
    userCity?: string,
    userWard?: string,
    sportTypes?: SportType[],
    maxDistance?: number
  ): Promise<NearbyClubResult[]> {
    const { data, error } = await supabase.rpc('search_nearby_clubs', {
      user_city: userCity,
      user_ward: userWard,
      sport_types: sportTypes,
      max_distance: maxDistance
    });
    
    if (error) {
      console.error('Error searching nearby clubs:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Get all public sport clubs
   */
  static async getPublicClubs(limit: number = 50): Promise<SportClub[]> {
    const { data, error } = await supabase
      .from('sport_clubs')
      .select('*')
      .eq('is_public', true)
      .order('member_count', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) {
      console.error('Error fetching public clubs:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Get club by ID with related data
   */
  static async getClubById(clubId: string): Promise<SportClub | null> {
    const { data, error } = await supabase
      .from('sport_clubs')
      .select(`
        *,
        club_meeting_times(*),
        club_members(
          *,
          users(id, username, avatar_url, full_name)
        )
      `)
      .eq('id', clubId)
      .single();
    
    if (error) {
      console.error('Error fetching club:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Create a new sport club
   */
  static async createClub(clubData: SportClubInsert): Promise<SportClub | null> {
    const { data, error } = await supabase
      .from('sport_clubs')
      .insert(clubData)
      .select()
      .single();
    
    if (error) {
      console.error('Error creating club:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Update sport club
   */
  static async updateClub(clubId: string, updates: SportClubUpdate): Promise<SportClub | null> {
    const { data, error } = await supabase
      .from('sport_clubs')
      .update(updates)
      .eq('id', clubId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating club:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Delete sport club
   */
  static async deleteClub(clubId: string): Promise<boolean> {
    const { error } = await supabase
      .from('sport_clubs')
      .delete()
      .eq('id', clubId);
    
    if (error) {
      console.error('Error deleting club:', error);
      return false;
    }
    
    return true;
  }

  /**
   * Get clubs by sport type
   */
  static async getClubsBySportType(sportType: SportType, limit: number = 20): Promise<SportClub[]> {
    const { data, error } = await supabase
      .from('sport_clubs')
      .select('*')
      .eq('sport_type', sportType)
      .eq('is_public', true)
      .order('member_count', { ascending: false })
      .limit(limit);
    
    if (error) {
      console.error('Error fetching clubs by sport type:', error);
      return [];
    }
    
    return data || [];
  }

  // ===============================
  // CLUB MEMBERSHIP OPERATIONS
  // ===============================

  /**
   * Join a club
   */
  static async joinClub(membership: ClubMemberInsert): Promise<ClubMember | null> {
    const { data, error } = await supabase
      .from('club_members')
      .insert(membership)
      .select()
      .single();
    
    if (error) {
      console.error('Error joining club:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Leave a club
   */
  static async leaveClub(clubId: string, userId: string): Promise<boolean> {
    const { error } = await supabase
      .from('club_members')
      .delete()
      .eq('club_id', clubId)
      .eq('user_id', userId);
    
    if (error) {
      console.error('Error leaving club:', error);
      return false;
    }
    
    return true;
  }

  /**
   * Get user's club memberships
   */
  static async getUserMemberships(userId: string): Promise<ClubMember[]> {
    const { data, error } = await supabase
      .from('club_members')
      .select(`
        *,
        sport_clubs(*)
      `)
      .eq('user_id', userId)
      .eq('status', 'active');
    
    if (error) {
      console.error('Error fetching user memberships:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Get club members
   */
  static async getClubMembers(clubId: string): Promise<ClubMember[]> {
    const { data, error } = await supabase
      .from('club_members')
      .select(`
        *,
        users(id, username, avatar_url, full_name, location_city)
      `)
      .eq('club_id', clubId)
      .order('joined_at', { ascending: true });
    
    if (error) {
      console.error('Error fetching club members:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Update membership status
   */
  static async updateMembershipStatus(
    clubId: string, 
    userId: string, 
    updates: ClubMemberUpdate
  ): Promise<ClubMember | null> {
    const { data, error } = await supabase
      .from('club_members')
      .update(updates)
      .eq('club_id', clubId)
      .eq('user_id', userId)
      .select()
      .single();
    
    if (error) {
      console.error('Error updating membership status:', error);
      return null;
    }
    
    return data;
  }

  // ===============================
  // CLUB MEETING TIMES
  // ===============================

  /**
   * Add meeting time to club
   */
  static async addMeetingTime(meetingTime: ClubMeetingTimeInsert): Promise<ClubMeetingTime | null> {
    const { data, error } = await supabase
      .from('club_meeting_times')
      .insert(meetingTime)
      .select()
      .single();
    
    if (error) {
      console.error('Error adding meeting time:', error);
      return null;
    }
    
    return data;
  }

  /**
   * Get club meeting times
   */
  static async getClubMeetingTimes(clubId: string): Promise<ClubMeetingTime[]> {
    const { data, error } = await supabase
      .from('club_meeting_times')
      .select('*')
      .eq('club_id', clubId)
      .order('day_of_week')
      .order('start_time');
    
    if (error) {
      console.error('Error fetching meeting times:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Delete meeting time
   */
  static async deleteMeetingTime(meetingTimeId: string): Promise<boolean> {
    const { error } = await supabase
      .from('club_meeting_times')
      .delete()
      .eq('id', meetingTimeId);
    
    if (error) {
      console.error('Error deleting meeting time:', error);
      return false;
    }
    
    return true;
  }

  // ===============================
  // REAL-TIME SUBSCRIPTIONS
  // ===============================

  /**
   * Subscribe to club updates
   */
  static subscribeToClubUpdates(
    clubId: string, 
    callback: (payload: any) => void
  ) {
    return supabase
      .channel(`club_${clubId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'sport_clubs',
        filter: `id=eq.${clubId}`
      }, callback)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'club_members',
        filter: `club_id=eq.${clubId}`
      }, callback)
      .subscribe();
  }

  /**
   * Subscribe to nearby clubs updates
   */
  static subscribeToNearbyClubs(
    userCity: string,
    callback: (payload: any) => void
  ) {
    return supabase
      .channel(`nearby_clubs_${userCity}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'sport_clubs',
        filter: `location_city=eq.${userCity}`
      }, callback)
      .subscribe();
  }

  /**
   * Subscribe to user's club memberships
   */
  static subscribeToUserMemberships(
    userId: string,
    callback: (payload: any) => void
  ) {
    return supabase
      .channel(`user_memberships_${userId}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'club_members',
        filter: `user_id=eq.${userId}`
      }, callback)
      .subscribe();
  }

  // ===============================
  // ACTIVITY FEED
  // ===============================

  /**
   * Get public activity feed
   */
  static async getPublicActivityFeed(limit: number = 20): Promise<ActivityFeed[]> {
    const { data, error } = await supabase
      .from('activity_feed')
      .select(`
        *,
        users(username, avatar_url)
      `)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) {
      console.error('Error fetching activity feed:', error);
      return [];
    }
    
    return data || [];
  }

  /**
   * Create activity entry
   */
  static async createActivity(
    userId: string,
    activityType: string,
    entityId: string,
    data?: any,
    isPublic: boolean = false
  ): Promise<string | null> {
    const { data: result, error } = await supabase.rpc('create_activity_entry', {
      p_user_id: userId,
      p_activity_type: activityType,
      p_entity_id: entityId,
      p_data: data,
      p_is_public: isPublic
    });
    
    if (error) {
      console.error('Error creating activity:', error);
      return null;
    }
    
    return result;
  }

  // ===============================
  // UTILITY FUNCTIONS
  // ===============================

  /**
   * Check if user is member of club
   */
  static async isUserMemberOfClub(userId: string, clubId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('club_members')
      .select('id')
      .eq('user_id', userId)
      .eq('club_id', clubId)
      .eq('status', 'active')
      .single();
    
    return !error && !!data;
  }

  /**
   * Get user's role in club
   */
  static async getUserRoleInClub(userId: string, clubId: string): Promise<string | null> {
    const { data, error } = await supabase
      .from('club_members')
      .select('role')
      .eq('user_id', userId)
      .eq('club_id', clubId)
      .eq('status', 'active')
      .single();
    
    if (error || !data) return null;
    
    return data.role;
  }

  /**
   * Get club statistics
   */
  static async getClubStats(clubId: string) {
    const { data, error } = await supabase
      .from('club_members')
      .select('status, role')
      .eq('club_id', clubId);
    
    if (error) return null;
    
    const stats = {
      totalMembers: data.length,
      activeMembers: data.filter(m => m.status === 'active').length,
      pendingMembers: data.filter(m => m.status === 'pending').length,
      admins: data.filter(m => m.role === 'admin' || m.role === 'creator').length
    };
    
    return stats;
  }
}