import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { BackgroundProvider } from './src/contexts/Background.context';
import { ModalNavigationProvider } from './src/contexts/ModalNavigation.context';
import { NavigationPreferencesProvider } from './src/contexts/NavigationPreferences.context';
import { MusicPlayerProvider } from './src/contexts/MusicPlayer.context';
import SwipeNavigator from './src/navigation/Swipe.navigator';
import ModalNavigator from './src/components/providers/ModalNavigator.provider';
import { db } from './src/db/database';
import { analytics } from './src/services/analytics';
import { SmartAlarmService } from './src/services/database/SmartAlarm.service';

// Replace with your actual Clerk publishable key
const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_placeholder';

// Main app component that handles authentication state
const MainApp: React.FC = () => {
  const { isLoaded } = useAuth();
  const [isDbInitialized, setIsDbInitialized] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Initialize analytics and database on app start
  useEffect(() => {
    let isMounted = true;

    const initializeApp = async () => {
      try {
        // Initialize PostHog analytics first
        await analytics.initialize();
        analytics.track('app_started', {
          platform: 'react-native',
          environment: __DEV__ ? 'development' : 'production',
        });

        // Initialize database
        await db.initialize();

        // Initialize Smart Alarm Service (includes notification setup)
        await SmartAlarmService.initialize();

        if (isMounted) {
          setIsDbInitialized(true);
          analytics.track('app_initialization_completed', {
            db_initialized: true,
            analytics_initialized: true,
            notifications_initialized: true,
          });
        }
      } catch (error) {
        analytics.error(
          error instanceof Error
            ? error
            : new Error('App initialization failed'),
          { stage: 'startup' }
        );

        if (isMounted) {
          setDbError(
            error instanceof Error ? error.message : 'App initialization failed'
          );
        }
      }
    };

    initializeApp();

    return () => {
      isMounted = false;
    };
  }, []);

  // Show loading state while Clerk is loading
  if (!isLoaded) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // No longer block access for unsigned users - they can use app as guest

  // Show error state if database fails to initialize
  if (dbError) {
    return (
      <View style={[styles.container, styles.errorContainer]}>
        <Text style={styles.errorTitle}>Database Error</Text>
        <Text style={styles.errorText}>{dbError}</Text>
        <Text style={styles.errorSubtext}>
          Please restart the app to try again.
        </Text>
      </View>
    );
  }

  // Show loading state while database initializes
  if (!isDbInitialized) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <Text style={styles.loadingText}>Initializing database...</Text>
      </View>
    );
  }

  // Show main app
  return (
    <NavigationPreferencesProvider>
      <BackgroundProvider initialBackground="sleep">
        <MusicPlayerProvider>
          <ModalNavigationProvider>
            <View style={styles.container}>
              <SwipeNavigator />
              <ModalNavigator />
            </View>
          </ModalNavigationProvider>
        </MusicPlayerProvider>
      </BackgroundProvider>
    </NavigationPreferencesProvider>
  );
};

export default function App(): React.JSX.Element {
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      tokenCache={tokenCache}
    >
      <MainApp />
    </ClerkProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
  },
  loadingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  errorContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#EF4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 12,
  },
  errorSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
});
