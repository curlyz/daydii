/**
 * Stub types for Supabase integration
 * TODO: Generate actual types from Supabase schema
 */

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
  | 'other';

export interface SportClubInsert extends Record<string, unknown> {
  name: string;
  description?: string;
  sport_type: SportType;
  location_description: string;
  location_country: string;
  location_city: string;
  location_ward?: string;
  is_public: boolean;
  requires_approval: boolean;
  max_members?: number;
  created_by: string;
}
