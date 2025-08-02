import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '@clerk/clerk-expo';
import { Database } from '../types/database';

interface SupabaseContextType {
  supabase: SupabaseClient<Database>;
  isReady: boolean;
  error: string | null;
}

const SupabaseContext = createContext<SupabaseContextType | null>(null);

export const SupabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { getToken, isSignedIn } = useAuth();
  const [supabase, setSupabase] = useState<SupabaseClient<Database> | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initSupabase = () => {
      try {
        const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
        const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseAnonKey) {
          throw new Error('Missing Supabase environment variables');
        }

        const client = createClient<Database>(
          supabaseUrl,
          supabaseAnonKey,
          {
            global: {
              fetch: async (url, options = {}) => {
                // Add Clerk JWT token for authenticated requests
                if (isSignedIn) {
                  try {
                    const token = await getToken({ template: 'supabase' });
                    if (token) {
                      const headers = new Headers(options?.headers);
                      headers.set('Authorization', `Bearer ${token}`);
                      return fetch(url, { ...options, headers });
                    }
                  } catch (tokenError) {
                    console.warn('Failed to get Clerk token:', tokenError);
                  }
                }
                return fetch(url, options);
              },
            },
            auth: {
              persistSession: false, // We use Clerk for session management
            },
          }
        );

        setSupabase(client);
        setIsReady(true);
        setError(null);
      } catch (err) {
        console.error('Supabase initialization error:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        setIsReady(false);
      }
    };

    // Only initialize once
    if (!supabase) {
      initSupabase();
    }
  }, []); // Empty dependency array - only run once

  if (!supabase) {
    return null;
  }

  return (
    <SupabaseContext.Provider value={{ supabase, isReady, error }}>
      {children}
    </SupabaseContext.Provider>
  );
};

export const useSupabase = () => {
  const context = useContext(SupabaseContext);
  if (!context) {
    throw new Error('useSupabase must be used within SupabaseProvider');
  }
  return context;
};