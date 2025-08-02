// Database Types Generated from Supabase Schema
// This file contains TypeScript definitions for our database tables

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          clerk_user_id: string;
          revenuecat_user_id: string | null;
          email: string | null;
          first_name: string | null;
          last_name: string | null;
          avatar_url: string | null;
          subscription_status: 'free' | 'trial' | 'premium' | 'pro' | 'cancelled' | 'expired';
          subscription_tier: 'free' | 'premium' | 'pro';
          subscription_expires_at: string | null;
          subscription_will_renew: boolean;
          subscription_original_purchase_date: string | null;
          created_at: string;
          updated_at: string;
          last_seen_at: string;
        };
        Insert: {
          id?: string;
          clerk_user_id: string;
          revenuecat_user_id?: string | null;
          email?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          avatar_url?: string | null;
          subscription_status?: 'free' | 'trial' | 'premium' | 'pro' | 'cancelled' | 'expired';
          subscription_tier?: 'free' | 'premium' | 'pro';
          subscription_expires_at?: string | null;
          subscription_will_renew?: boolean;
          subscription_original_purchase_date?: string | null;
          created_at?: string;
          updated_at?: string;
          last_seen_at?: string;
        };
        Update: {
          id?: string;
          clerk_user_id?: string;
          revenuecat_user_id?: string | null;
          email?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          avatar_url?: string | null;
          subscription_status?: 'free' | 'trial' | 'premium' | 'pro' | 'cancelled' | 'expired';
          subscription_tier?: 'free' | 'premium' | 'pro';
          subscription_expires_at?: string | null;
          subscription_will_renew?: boolean;
          subscription_original_purchase_date?: string | null;
          created_at?: string;
          updated_at?: string;
          last_seen_at?: string;
        };
      };
      user_preferences: {
        Row: {
          id: string;
          user_id: string;
          sleep_goal_hours: number;
          focus_session_duration: number;
          notification_enabled: boolean;
          theme_preference: 'auto' | 'light' | 'dark';
          location_lat: number | null;
          location_lng: number | null;
          location_city: string | null;
          location_country: string | null;
          location_display_name: string | null;
          preferred_sports: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          sleep_goal_hours?: number;
          focus_session_duration?: number;
          notification_enabled?: boolean;
          theme_preference?: 'auto' | 'light' | 'dark';
          location_lat?: number | null;
          location_lng?: number | null;
          location_city?: string | null;
          location_country?: string | null;
          location_display_name?: string | null;
          preferred_sports?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          sleep_goal_hours?: number;
          focus_session_duration?: number;
          notification_enabled?: boolean;
          theme_preference?: 'auto' | 'light' | 'dark';
          location_lat?: number | null;
          location_lng?: number | null;
          location_city?: string | null;
          location_country?: string | null;
          location_display_name?: string | null;
          preferred_sports?: string[];
          created_at?: string;
          updated_at?: string;
        };
      };
      sleep_sessions: {
        Row: {
          id: string;
          user_id: string;
          start_time: string;
          end_time: string | null;
          duration_minutes: number | null;
          quality_score: number | null;
          notes: string | null;
          deep_sleep_minutes: number | null;
          light_sleep_minutes: number | null;
          rem_sleep_minutes: number | null;
          awake_minutes: number | null;
          sleep_efficiency: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          start_time: string;
          end_time?: string | null;
          duration_minutes?: number | null;
          quality_score?: number | null;
          notes?: string | null;
          deep_sleep_minutes?: number | null;
          light_sleep_minutes?: number | null;
          rem_sleep_minutes?: number | null;
          awake_minutes?: number | null;
          sleep_efficiency?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          start_time?: string;
          end_time?: string | null;
          duration_minutes?: number | null;
          quality_score?: number | null;
          notes?: string | null;
          deep_sleep_minutes?: number | null;
          light_sleep_minutes?: number | null;
          rem_sleep_minutes?: number | null;
          awake_minutes?: number | null;
          sleep_efficiency?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      focus_sessions: {
        Row: {
          id: string;
          user_id: string;
          duration_minutes: number;
          task_description: string | null;
          completed: boolean;
          session_type: 'focus' | 'break' | 'long_break';
          interruptions_count: number;
          productivity_score: number | null;
          tags: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          duration_minutes: number;
          task_description?: string | null;
          completed?: boolean;
          session_type?: 'focus' | 'break' | 'long_break';
          interruptions_count?: number;
          productivity_score?: number | null;
          tags?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          duration_minutes?: number;
          task_description?: string | null;
          completed?: boolean;
          session_type?: 'focus' | 'break' | 'long_break';
          interruptions_count?: number;
          productivity_score?: number | null;
          tags?: string[];
          created_at?: string;
        };
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          category: string | null;
          target_frequency: number;
          target_days_per_week: number;
          is_active: boolean;
          reminder_times: string[];
          reward_points: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          description?: string | null;
          category?: string | null;
          target_frequency?: number;
          target_days_per_week?: number;
          is_active?: boolean;
          reminder_times?: string[];
          reward_points?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          description?: string | null;
          category?: string | null;
          target_frequency?: number;
          target_days_per_week?: number;
          is_active?: boolean;
          reminder_times?: string[];
          reward_points?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      habit_completions: {
        Row: {
          id: string;
          habit_id: string;
          user_id: string;
          completed_at: string;
          completion_date: string;
          notes: string | null;
        };
        Insert: {
          id?: string;
          habit_id: string;
          user_id: string;
          completed_at?: string;
          completion_date?: string;
          notes?: string | null;
        };
        Update: {
          id?: string;
          habit_id?: string;
          user_id?: string;
          completed_at?: string;
          completion_date?: string;
          notes?: string | null;
        };
      };
      sport_clubs: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          sport_type: 'running' | 'cycling' | 'tennis' | 'basketball' | 'volleyball' | 'swimming' | 'hiking' | 'yoga' | 'soccer' | 'badminton' | 'table_tennis' | 'other';
          location_lat: number;
          location_lng: number;
          location_description: string | null;
          location_city: string | null;
          location_country: string | null;
          member_count: number;
          max_members: number | null;
          is_public: boolean;
          requires_approval: boolean;
          premium_only: boolean;
          contact_email: string | null;
          contact_phone: string | null;
          website_url: string | null;
          meeting_times: any; // JSONB
          is_verified: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          sport_type: 'running' | 'cycling' | 'tennis' | 'basketball' | 'volleyball' | 'swimming' | 'hiking' | 'yoga' | 'soccer' | 'badminton' | 'table_tennis' | 'other';
          location_lat: number;
          location_lng: number;
          location_description?: string | null;
          location_city?: string | null;
          location_country?: string | null;
          member_count?: number;
          max_members?: number | null;
          is_public?: boolean;
          requires_approval?: boolean;
          premium_only?: boolean;
          contact_email?: string | null;
          contact_phone?: string | null;
          website_url?: string | null;
          meeting_times?: any;
          is_verified?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          sport_type?: 'running' | 'cycling' | 'tennis' | 'basketball' | 'volleyball' | 'swimming' | 'hiking' | 'yoga' | 'soccer' | 'badminton' | 'table_tennis' | 'other';
          location_lat?: number;
          location_lng?: number;
          location_description?: string | null;
          location_city?: string | null;
          location_country?: string | null;
          member_count?: number;
          max_members?: number | null;
          is_public?: boolean;
          requires_approval?: boolean;
          premium_only?: boolean;
          contact_email?: string | null;
          contact_phone?: string | null;
          website_url?: string | null;
          meeting_times?: any;
          is_verified?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      club_memberships: {
        Row: {
          id: string;
          user_id: string;
          club_id: string;
          status: 'pending' | 'member' | 'admin' | 'banned';
          role: 'member' | 'moderator' | 'admin';
          joined_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          club_id: string;
          status?: 'pending' | 'member' | 'admin' | 'banned';
          role?: 'member' | 'moderator' | 'admin';
          joined_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          club_id?: string;
          status?: 'pending' | 'member' | 'admin' | 'banned';
          role?: 'member' | 'moderator' | 'admin';
          joined_at?: string;
        };
      };
      subscription_events: {
        Row: {
          id: string;
          user_id: string;
          event_type: 'purchase' | 'renewal' | 'cancellation' | 'expiration' | 'trial_start' | 'trial_end' | 'refund';
          old_status: string | null;
          new_status: string | null;
          product_id: string | null;
          price_amount: number | null;
          currency: string | null;
          revenuecat_transaction_id: string | null;
          revenuecat_original_transaction_id: string | null;
          event_timestamp: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          event_type: 'purchase' | 'renewal' | 'cancellation' | 'expiration' | 'trial_start' | 'trial_end' | 'refund';
          old_status?: string | null;
          new_status?: string | null;
          product_id?: string | null;
          price_amount?: number | null;
          currency?: string | null;
          revenuecat_transaction_id?: string | null;
          revenuecat_original_transaction_id?: string | null;
          event_timestamp?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          event_type?: 'purchase' | 'renewal' | 'cancellation' | 'expiration' | 'trial_start' | 'trial_end' | 'refund';
          old_status?: string | null;
          new_status?: string | null;
          product_id?: string | null;
          price_amount?: number | null;
          currency?: string | null;
          revenuecat_transaction_id?: string | null;
          revenuecat_original_transaction_id?: string | null;
          event_timestamp?: string;
          created_at?: string;
        };
      };
      feature_usage: {
        Row: {
          id: string;
          user_id: string;
          feature_name: string;
          usage_count: number;
          last_used_at: string;
          metadata: any; // JSONB
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          feature_name: string;
          usage_count?: number;
          last_used_at?: string;
          metadata?: any;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          feature_name?: string;
          usage_count?: number;
          last_used_at?: string;
          metadata?: any;
          created_at?: string;
        };
      };
      app_sessions: {
        Row: {
          id: string;
          user_id: string;
          session_start: string;
          session_end: string | null;
          duration_seconds: number | null;
          screens_visited: string[];
          features_used: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          session_start?: string;
          session_end?: string | null;
          duration_seconds?: number | null;
          screens_visited?: string[];
          features_used?: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          session_start?: string;
          session_end?: string | null;
          duration_seconds?: number | null;
          screens_visited?: string[];
          features_used?: string[];
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

// Helper types for easier usage
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert'];
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export type UserPreferences = Database['public']['Tables']['user_preferences']['Row'];
export type UserPreferencesInsert = Database['public']['Tables']['user_preferences']['Insert'];
export type UserPreferencesUpdate = Database['public']['Tables']['user_preferences']['Update'];

export type SleepSession = Database['public']['Tables']['sleep_sessions']['Row'];
export type SleepSessionInsert = Database['public']['Tables']['sleep_sessions']['Insert'];
export type SleepSessionUpdate = Database['public']['Tables']['sleep_sessions']['Update'];

export type FocusSession = Database['public']['Tables']['focus_sessions']['Row'];
export type FocusSessionInsert = Database['public']['Tables']['focus_sessions']['Insert'];
export type FocusSessionUpdate = Database['public']['Tables']['focus_sessions']['Update'];

export type Habit = Database['public']['Tables']['habits']['Row'];
export type HabitInsert = Database['public']['Tables']['habits']['Insert'];
export type HabitUpdate = Database['public']['Tables']['habits']['Update'];

export type HabitCompletion = Database['public']['Tables']['habit_completions']['Row'];
export type HabitCompletionInsert = Database['public']['Tables']['habit_completions']['Insert'];
export type HabitCompletionUpdate = Database['public']['Tables']['habit_completions']['Update'];

export type SportClub = Database['public']['Tables']['sport_clubs']['Row'];
export type SportClubInsert = Database['public']['Tables']['sport_clubs']['Insert'];
export type SportClubUpdate = Database['public']['Tables']['sport_clubs']['Update'];

export type ClubMembership = Database['public']['Tables']['club_memberships']['Row'];
export type ClubMembershipInsert = Database['public']['Tables']['club_memberships']['Insert'];
export type ClubMembershipUpdate = Database['public']['Tables']['club_memberships']['Update'];

export type SubscriptionEvent = Database['public']['Tables']['subscription_events']['Row'];
export type SubscriptionEventInsert = Database['public']['Tables']['subscription_events']['Insert'];
export type SubscriptionEventUpdate = Database['public']['Tables']['subscription_events']['Update'];

export type FeatureUsage = Database['public']['Tables']['feature_usage']['Row'];
export type FeatureUsageInsert = Database['public']['Tables']['feature_usage']['Insert'];
export type FeatureUsageUpdate = Database['public']['Tables']['feature_usage']['Update'];

export type AppSession = Database['public']['Tables']['app_sessions']['Row'];
export type AppSessionInsert = Database['public']['Tables']['app_sessions']['Insert'];
export type AppSessionUpdate = Database['public']['Tables']['app_sessions']['Update'];