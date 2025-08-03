/**
 * tRPC Provider for React Native App
 *
 * Provides tRPC client and React Query context to the entire app
 * Includes offline support, error handling, and authentication integration
 */

import React, { useState, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { TRPCClientError } from '@trpc/client';
import NetInfo from '@react-native-community/netinfo';
// @ts-ignore - Temporary fix for tRPC router naming conflicts
import { trpc, queryClient, useTRPCClient } from '@/lib/trpc';
import { analytics } from '@/services/analytics';
import type { AppRouter } from '@daydii/shared-types/trpc';

interface TRPCProviderProps {
  children: React.ReactNode;
}

interface ConnectionState {
  isOnline: boolean;
  isConnected: boolean;
  connectionType: string | null;
  lastDisconnected?: number;
}

// Use proper React Query error handler types
// @ts-ignore - Temporary fix for tRPC router naming conflicts
type QueryCacheErrorHandler = (error: unknown) => void;

export function TRPCProvider({ children }: TRPCProviderProps) {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();
  const [connectionState, setConnectionState] = useState<ConnectionState>({
    isOnline: true,
    isConnected: true,
    connectionType: null,
  });

  // Initialize tRPC client with authentication
  const trpcClient = useTRPCClient();

  // Monitor network connectivity
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const newConnectionState = {
        isOnline: state.isConnected ?? false,
        isConnected: state.isInternetReachable ?? false,
        connectionType: state.type,
      };

      setConnectionState(newConnectionState);

      // Track connectivity changes for analytics
      if (isSignedIn) {
        analytics.track('network_state_changed', {
          isOnline: newConnectionState.isOnline,
          isConnected: newConnectionState.isConnected,
          connectionType: newConnectionState.connectionType,
          userId: user?.id,
        });
      }

      // Handle reconnection - refetch critical data
      if (newConnectionState.isConnected && !connectionState.isConnected) {
        console.log('🔄 Network reconnected - triggering data sync');
        queryClient.invalidateQueries();

        analytics.track('network_reconnected', {
          userId: user?.id,
          wasOfflineFor:
            Date.now() - (connectionState.lastDisconnected || Date.now()),
        });
      }

      // Handle disconnection - prepare for offline mode
      if (!newConnectionState.isConnected && connectionState.isConnected) {
        console.log('📱 Network disconnected - entering offline mode');
        (newConnectionState as ConnectionState).lastDisconnected = Date.now();

        analytics.track('network_disconnected', {
          userId: user?.id,
          connectionType: state.type,
        });
      }
    });

    return unsubscribe;
  }, [
    isSignedIn,
    user?.id,
    connectionState.isConnected,
    connectionState.lastDisconnected,
  ]);

  // Handle authentication state changes
  useEffect(() => {
    if (isLoaded) {
      if (isSignedIn) {
        console.log('🔐 User signed in - initializing tRPC client');
        analytics.track('trpc_client_initialized', {
          userId: user?.id,
          isOnline: connectionState.isOnline,
        });
      } else {
        console.log('🚪 User signed out - clearing query cache');
        queryClient.clear();
        analytics.track('trpc_client_cleared', {
          reason: 'user_signed_out',
        });
      }
    }
  }, [isSignedIn, isLoaded, user?.id, connectionState.isOnline]);

  // Global error handler for tRPC
  useEffect(() => {
    const handleQueryError: QueryCacheErrorHandler = (error: unknown) => {
      console.error('🚨 Global tRPC error:', error);

      // Type guard for tRPC errors
      const trpcError = error as TRPCClientError<AppRouter>;

      if (trpcError?.data) {
        analytics.track('trpc_error', {
          error: trpcError.message || 'Unknown error',
          code: trpcError.data.code,
          httpStatus: trpcError.data.httpStatus,
          userId: user?.id,
          isOnline: connectionState.isOnline,
        });

        // Handle specific error types
        if (trpcError.data.code === 'UNAUTHORIZED') {
          console.log(
            '🔐 Unauthorized error - user may need to re-authenticate'
          );
          // Could trigger re-authentication flow here
        }

        if (trpcError.data.code === 'INTERNAL_SERVER_ERROR') {
          console.log('🔧 Server error - may need to retry later');
          // Could show user-friendly error message
        }
      }
    };

    // Set up global error boundary for React Query
    queryClient.getQueryCache().config.onError = handleQueryError;
    queryClient.getMutationCache().config.onError = handleQueryError;

    return () => {
      queryClient.getQueryCache().config.onError = undefined;
      queryClient.getMutationCache().config.onError = undefined;
    };
  }, [user?.id, connectionState.isOnline]);

  // Don't render tRPC provider until auth is loaded
  if (!isLoaded) {
    return null; // Or loading spinner
  }

  // Temporary cast to bypass tRPC router naming conflicts
  const TRPCProvider = (trpc as { Provider: React.ComponentType<{ client: unknown; queryClient: unknown; children: React.ReactNode }> }).Provider;

  return (
    <TRPCProvider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </TRPCProvider>
  );
}

// Export connection state hook for use in components
export function useConnectionState() {
  const [connectionState, setConnectionState] = useState({
    isOnline: true,
    isConnected: true,
    connectionType: null,
  });

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setConnectionState({
        isOnline: state.isConnected ?? false,
        isConnected: state.isInternetReachable ?? false,
        connectionType: state.type,
      });
    });

    return unsubscribe;
  }, []);

  return connectionState;
}
