import React, { createContext, useContext, useEffect, useState } from 'react';
import { useAuth, useUser as useClerkUser } from '@clerk/clerk-expo';
import { usePurchases } from './PurchasesContext';
import { useSupabase } from './SupabaseContext';
import { Profile, UserPreferences, ProfileInsert, UserPreferencesInsert } from '../types/database';

interface UserProfile extends Omit<Profile, 'created_at' | 'updated_at' | 'last_seen_at' | 'subscription_expires_at' | 'subscription_original_purchase_date'> {
  createdAt: Date;
  updatedAt: Date;
  lastSeenAt: Date;
  subscriptionExpiresAt?: Date;
  subscriptionOriginalPurchaseDate?: Date;
}

interface UserPrefs extends Omit<UserPreferences, 'created_at' | 'updated_at'> {
  createdAt: Date;
  updatedAt: Date;
}

interface UserContextType {
  profile: UserProfile | null;
  preferences: UserPrefs | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  refreshProfile: () => Promise<void>;
  updateProfile: (updates: Partial<ProfileInsert>) => Promise<void>;
  updatePreferences: (updates: Partial<UserPreferencesInsert>) => Promise<void>;
  
  // Feature access helpers
  hasFeature: (feature: string) => boolean;
  isPremium: boolean;
  isPro: boolean;
  isFree: boolean;
  subscriptionDaysRemaining: number | null;
  
  // Usage tracking
  trackFeatureUsage: (featureName: string, metadata?: any) => Promise<void>;
}

const UserContext = createContext<UserContextType | null>(null);

export const UserProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: clerkUser, isLoaded: clerkLoaded } = useClerkUser();
  const { isSignedIn } = useAuth();
  const { customerInfo, subscriptionTier: rcTier, features } = usePurchases();
  const { supabase, isReady: supabaseReady } = useSupabase();
  
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPrefs | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize user data when all services are ready
  useEffect(() => {
    const initializeUser = async () => {
      if (!isSignedIn || !clerkLoaded || !supabaseReady || !clerkUser) {
        setIsInitialized(false);
        return;
      }

      setIsLoading(true);
      setError(null);
      
      try {
        await syncUserData();
        await loadUserProfile();
        await loadUserPreferences();
        setIsInitialized(true);
      } catch (err) {
        console.error('Error initializing user:', err);
        setError(err instanceof Error ? err.message : 'Failed to initialize user');
      } finally {
        setIsLoading(false);
      }
    };

    initializeUser();
  }, [isSignedIn, clerkLoaded, supabaseReady, clerkUser]);

  // Sync user data across all services
  const syncUserData = async () => {
    if (!clerkUser || !supabase) return;

    const userData: ProfileInsert = {
      clerk_user_id: clerkUser.id,
      email: clerkUser.emailAddresses[0]?.emailAddress,
      first_name: clerkUser.firstName,
      last_name: clerkUser.lastName,
      avatar_url: clerkUser.imageUrl,
      revenuecat_user_id: customerInfo?.originalAppUserId,
      subscription_status: rcTier === 'free' ? 'free' : rcTier,
      subscription_tier: rcTier,
      last_seen_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from('profiles')
      .upsert(userData, {
        onConflict: 'clerk_user_id',
        ignoreDuplicates: false,
      });

    if (error) {
      console.error('Error syncing user data:', error);
      throw new Error(`Failed to sync user data: ${error.message}`);
    }
  };

  const loadUserProfile = async () => {
    if (!clerkUser || !supabase) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('clerk_user_id', clerkUser.id)
      .single();

    if (error) {
      console.error('Error loading user profile:', error);
      throw new Error(`Failed to load profile: ${error.message}`);
    }

    if (data) {
      setProfile({
        ...data,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
        lastSeenAt: new Date(data.last_seen_at),
        subscriptionExpiresAt: data.subscription_expires_at ? new Date(data.subscription_expires_at) : undefined,
        subscriptionOriginalPurchaseDate: data.subscription_original_purchase_date ? new Date(data.subscription_original_purchase_date) : undefined,
      });
    }
  };

  const loadUserPreferences = async () => {
    if (!profile || !supabase) return;

    const { data, error } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', profile.id)
      .single();

    if (error && error.code !== 'PGRST116') { // Not found is OK
      console.error('Error loading user preferences:', error);
      return; // Don't throw, preferences are optional
    }

    if (data) {
      setPreferences({
        ...data,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
      });
    }
  };

  const refreshProfile = async () => {
    if (!isInitialized) return;
    
    setIsLoading(true);
    try {
      await syncUserData();
      await loadUserProfile();
      await loadUserPreferences();
    } catch (err) {
      console.error('Error refreshing profile:', err);
      setError(err instanceof Error ? err.message : 'Failed to refresh profile');
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<ProfileInsert>) => {
    if (!profile || !supabase) return;

    const { error } = await supabase
      .from('profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', profile.id);

    if (error) {
      console.error('Error updating profile:', error);
      throw new Error(`Failed to update profile: ${error.message}`);
    }

    await loadUserProfile();
  };

  const updatePreferences = async (updates: Partial<UserPreferencesInsert>) => {
    if (!profile || !supabase) return;

    const { error } = await supabase
      .from('user_preferences')
      .upsert({
        user_id: profile.id,
        ...updates,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id',
      });

    if (error) {
      console.error('Error updating preferences:', error);
      throw new Error(`Failed to update preferences: ${error.message}`);
    }

    await loadUserPreferences();
  };

  const trackFeatureUsage = async (featureName: string, metadata?: any) => {
    if (!profile || !supabase) return;

    try {
      const { error } = await supabase
        .from('feature_usage')
        .upsert({
          user_id: profile.id,
          feature_name: featureName,
          usage_count: 1, // Will be incremented by database
          last_used_at: new Date().toISOString(),
          metadata: metadata || {},
        }, {
          onConflict: 'user_id,feature_name',
        });

      if (error) {
        console.warn('Failed to track feature usage:', error);
      }
    } catch (err) {
      console.warn('Error tracking feature usage:', err);
    }
  };

  // Feature access helpers
  const hasFeature = (feature: string): boolean => {
    return features.includes(feature);
  };

  const isPremium = profile?.subscription_tier === 'premium' || profile?.subscription_tier === 'pro';
  const isPro = profile?.subscription_tier === 'pro';
  const isFree = profile?.subscription_tier === 'free' || !profile?.subscription_tier;
  
  const subscriptionDaysRemaining = profile?.subscriptionExpiresAt 
    ? Math.ceil((profile.subscriptionExpiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  const value = {
    profile,
    preferences,
    isLoading,
    isInitialized,
    error,
    refreshProfile,
    updateProfile,
    updatePreferences,
    hasFeature,
    isPremium,
    isPro,
    isFree,
    subscriptionDaysRemaining,
    trackFeatureUsage,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within UserProvider');
  }
  return context;
};