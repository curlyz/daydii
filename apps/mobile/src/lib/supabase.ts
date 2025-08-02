import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Use environment variables for configuration
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://cqezfuuwkomoqqnjsobg.supabase.co';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxZXpmdXV3a29tb3Fxbmpzb2JnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQxMzU2NjEsImV4cCI6MjA2OTcxMTY2MX0.potb4bNL8JIu5EUxxnHVIZH53gY7mGk9QO7J0z6ItAo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export default supabase;