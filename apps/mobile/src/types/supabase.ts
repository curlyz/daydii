export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      activity_feed: {
        Row: {
          activity_type: string
          created_at: string | null
          data: Json | null
          entity_id: string | null
          id: string
          is_public: boolean | null
          user_id: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string | null
          data?: Json | null
          entity_id?: string | null
          id?: string
          is_public?: boolean | null
          user_id?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string | null
          data?: Json | null
          entity_id?: string | null
          id?: string
          is_public?: boolean | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activity_feed_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      club_meeting_times: {
        Row: {
          club_id: string | null
          created_at: string | null
          day_of_week: number | null
          description: string | null
          duration_minutes: number
          id: string
          is_regular: boolean | null
          start_time: string
        }
        Insert: {
          club_id?: string | null
          created_at?: string | null
          day_of_week?: number | null
          description?: string | null
          duration_minutes: number
          id?: string
          is_regular?: boolean | null
          start_time: string
        }
        Update: {
          club_id?: string | null
          created_at?: string | null
          day_of_week?: number | null
          description?: string | null
          duration_minutes?: number
          id?: string
          is_regular?: boolean | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_meeting_times_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "sport_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      club_members: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          club_id: string | null
          id: string
          join_message: string | null
          joined_at: string | null
          last_seen: string | null
          role: string | null
          status: string | null
          user_id: string | null
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          club_id?: string | null
          id?: string
          join_message?: string | null
          joined_at?: string | null
          last_seen?: string | null
          role?: string | null
          status?: string | null
          user_id?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          club_id?: string | null
          id?: string
          join_message?: string | null
          joined_at?: string | null
          last_seen?: string | null
          role?: string | null
          status?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "club_members_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_members_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "sport_clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          name: string
          parent_id: string | null
          search_terms: string[] | null
          type: string
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id: string
          is_active?: boolean | null
          name: string
          parent_id?: string | null
          search_terms?: string[] | null
          type: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          parent_id?: string | null
          search_terms?: string[] | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "locations_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      sport_clubs: {
        Row: {
          created_at: string | null
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          is_public: boolean | null
          last_active: string | null
          location_city: string | null
          location_country: string | null
          location_description: string
          location_ward: string | null
          max_members: number | null
          member_count: number | null
          name: string
          requires_approval: boolean | null
          sport_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_public?: boolean | null
          last_active?: string | null
          location_city?: string | null
          location_country?: string | null
          location_description: string
          location_ward?: string | null
          max_members?: number | null
          member_count?: number | null
          name: string
          requires_approval?: boolean | null
          sport_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_public?: boolean | null
          last_active?: string | null
          location_city?: string | null
          location_country?: string | null
          location_description?: string
          location_ward?: string | null
          max_members?: number | null
          member_count?: number | null
          name?: string
          requires_approval?: boolean | null
          sport_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sport_clubs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          last_active: string | null
          location_city: string | null
          location_country: string | null
          location_ward: string | null
          privacy_settings: Json | null
          sport_preferences: Json | null
          updated_at: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          last_active?: string | null
          location_city?: string | null
          location_country?: string | null
          location_ward?: string | null
          privacy_settings?: Json | null
          sport_preferences?: Json | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          last_active?: string | null
          location_city?: string | null
          location_country?: string | null
          location_ward?: string | null
          privacy_settings?: Json | null
          sport_preferences?: Json | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_activity_entry: {
        Args: {
          p_user_id: string
          p_activity_type: string
          p_entity_id: string
          p_data?: Json
          p_is_public?: boolean
        }
        Returns: string
      }
      search_nearby_clubs: {
        Args: {
          user_city?: string
          user_ward?: string
          sport_types?: string[]
          max_distance?: number
        }
        Returns: {
          id: string
          name: string
          description: string
          sport_type: string
          location_description: string
          location_city: string
          location_ward: string
          member_count: number
          is_public: boolean
          requires_approval: boolean
          image_url: string
          created_at: string
          distance_score: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

// Convenient type aliases for common operations
export type User = Tables<'users'>
export type UserInsert = TablesInsert<'users'>
export type UserUpdate = TablesUpdate<'users'>

export type SportClub = Tables<'sport_clubs'>
export type SportClubInsert = TablesInsert<'sport_clubs'>
export type SportClubUpdate = TablesUpdate<'sport_clubs'>

export type ClubMember = Tables<'club_members'>
export type ClubMemberInsert = TablesInsert<'club_members'>
export type ClubMemberUpdate = TablesUpdate<'club_members'>

export type ClubMeetingTime = Tables<'club_meeting_times'>
export type ClubMeetingTimeInsert = TablesInsert<'club_meeting_times'>

export type Location = Tables<'locations'>
export type ActivityFeed = Tables<'activity_feed'>

// Sport types enum (matching database constraint)
export type SportType = 
  | 'running' 
  | 'cycling' 
  | 'tennis' 
  | 'basketball' 
  | 'volleyball'
  | 'swimming' 
  | 'hiking' 
  | 'yoga' 
  | 'soccer' 
  | 'badminton'
  | 'table_tennis' 
  | 'other'

// Member roles and status enums
export type MemberRole = 'creator' | 'admin' | 'member'
export type MemberStatus = 'active' | 'pending' | 'inactive'

// Activity types enum
export type ActivityType = 
  | 'club_created' 
  | 'club_joined' 
  | 'new_member_joined' 
  | 'club_updated'

// Location types enum
export type LocationType = 'country' | 'city' | 'province' | 'ward'

// Privacy settings interface
export interface PrivacySettings {
  profile_visible: boolean
  location_visible: boolean
  activity_visible: boolean
  stats_visible: boolean
}

// Sport preferences interface
export interface SportPreferences {
  max_distance: number
  preferred_sports: SportType[]
  preferred_times: {
    earliest: string // HH:MM format
    latest: string   // HH:MM format
  }
  notifications_enabled: boolean
}

// Club with additional data (for API responses)
export interface SportClubWithDetails extends SportClub {
  meeting_times?: ClubMeetingTime[]
  members?: ClubMember[]
  distance_score?: number
  next_meeting?: {
    date: Date
    time_slot: ClubMeetingTime
  }
}

// User with location details
export interface UserWithLocation extends User {
  location_display?: string // "Ward Name, City Name"
}

// Search result for nearby clubs function
export type NearbyClubResult = {
  id: string
  name: string
  description: string
  sport_type: string
  location_description: string
  location_city: string
  location_ward: string
  member_count: number
  is_public: boolean
  requires_approval: boolean
  image_url: string
  created_at: string
  distance_score: number
}