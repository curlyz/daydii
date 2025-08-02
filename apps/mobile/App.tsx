import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { BackgroundProvider } from './src/contexts/BackgroundContext';
import { ModalNavigationProvider } from './src/contexts/ModalNavigationContext';
import { NavigationPreferencesProvider } from './src/contexts/NavigationPreferencesContext';
import { MusicPlayerProvider } from './src/contexts/MusicPlayerContext';
import SwipeNavigator from './src/navigation/SwipeNavigator';
import ModalNavigator from './src/components/ModalNavigator';
import AuthScreen from './src/components/AuthScreen';
import { db } from './src/db/database';

// Replace with your actual Clerk publishable key
const CLERK_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || 'pk_test_placeholder';

// Main app component that handles authentication state
const MainApp: React.FC = () => {
  const { isSignedIn, isLoaded } = useAuth();
  const [isDbInitialized, setIsDbInitialized] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Initialize database on app start
  useEffect(() => {
    let isMounted = true;

    const initializeDatabase = async () => {
      try {
        if (__DEV__) console.log('App: Starting database initialization...');
        await db.initialize();

        if (isMounted) {
          setIsDbInitialized(true);
          if (__DEV__) console.log('App: Database initialized successfully');
        }
      } catch (error) {
        if (__DEV__)
          console.error('App: Database initialization failed:', error);
        if (isMounted) {
          setDbError(
            error instanceof Error
              ? error.message
              : 'Database initialization failed'
          );
        }
      }
    };

    initializeDatabase();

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

  // Show auth screen if not signed in
  if (!isSignedIn) {
    return <AuthScreen />;
  }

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
    <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY}>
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
