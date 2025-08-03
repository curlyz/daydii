/**
 * tRPC Client Configuration for React Native
 *
 * Integrates tRPC with React Query for type-safe API calls
 * Includes authentication, offline support, and error handling
 */

import { createTRPCReact } from '@trpc/react-query';
import {
  createTRPCProxyClient,
  httpBatchLink,
  loggerLink,
  TRPCClientError,
} from '@trpc/client';
import { QueryClient } from '@tanstack/react-query';
import { Platform } from 'react-native';
import superjson from 'superjson';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@clerk/clerk-expo';
// Import AppRouter type from local type definitions
import type { AppRouter } from '@/types/trpc';

// Remove unused type definitions - keeping only what's actually used

// Create tRPC React hooks with full type safety
export const trpc = createTRPCReact<AppRouter>();

// Backend URL configuration
const getBaseUrl = () => {
  // Development
  if (__DEV__) {
    // For iOS Simulator
    if (Platform.OS === 'ios') {
      return 'http://localhost:8080';
    }
    // For Android Emulator
    return 'http://10.0.2.2:8080';
  }

  // Production - replace with your actual backend URL
  return 'https://your-backend-url.com';
};

// TRPCClientError is imported from @trpc/client above

// Create query client with offline-first configuration
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Enable background refetch
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      // Cache for 5 minutes
      staleTime: 5 * 60 * 1000,
      // Keep in cache for 30 minutes
      cacheTime: 30 * 60 * 1000,
      // Retry failed requests
      retry: (
        failureCount: number,
        error: TRPCClientError<AppRouter> | Error
      ) => {
        // Don't retry on 4xx errors (client errors)
        if (error instanceof TRPCClientError) {
          const httpStatus = error.data?.httpStatus;
          if (httpStatus && httpStatus >= 400 && httpStatus < 500) {
            return false;
          }
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      // Retry delay with exponential backoff
      retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
    mutations: {
      // Retry failed mutations once
      retry: 1,
      // Store failed mutations for offline queue
      onError: (
        error: TRPCClientError<AppRouter> | Error,
        _variables: unknown,
        _context: unknown
      ) => {
        console.error('Mutation failed:', error);
        // TODO: Add to offline queue
      },
    },
  },
});

// Custom hook to get tRPC client with authentication
export const useTRPCClient = () => {
  const { getToken } = useAuth();

  // Create fully type-safe tRPC client
  return trpc.createClient({
    transformer: superjson,
    links: [
      // Logging in development
      loggerLink({
        enabled: opts =>
          __DEV__ && opts.direction === 'down' && opts.result instanceof Error,
      }),
      // HTTP link with authentication
      httpBatchLink({
        url: `${getBaseUrl()}/api/trpc`,
        async headers() {
          try {
            const token = await getToken();
            return {
              authorization: token ? `Bearer ${token}` : '',
              'content-type': 'application/json',
            };
          } catch (error) {
            console.error('Failed to get auth token:', error);
            return {};
          }
        },
        // Handle network errors gracefully
        fetch: async (url, options) => {
          try {
            const response = await fetch(url, {
              ...options,
              // Add timeout for mobile networks
              signal: AbortSignal.timeout(10000), // 10 second timeout
            });
            return response;
          } catch (error) {
            console.error('Network request failed:', error);
            throw error;
          }
        },
      }),
    ],
  });
};

// Create vanilla tRPC client for non-React contexts
export const createVanillaTRPCClient = async () => {
  // Get stored token for non-React contexts
  const token = await AsyncStorage.getItem('clerk-session-token');

  // Create properly typed server-side tRPC client
  return createTRPCProxyClient<AppRouter>({
    transformer: superjson,
    links: [
      httpBatchLink({
        url: `${getBaseUrl()}/api/trpc`,
        headers: {
          authorization: token ? `Bearer ${token}` : '',
          'content-type': 'application/json',
        },
      }),
    ],
  });
};
