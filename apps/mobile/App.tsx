import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { BackgroundProvider } from './src/contexts/BackgroundContext';
import LandingScreen from './src/components/LandingScreen';
import TabNavigator from './src/navigation/TabNavigator';
import { db } from './src/db/database';

export default function App(): React.JSX.Element {
  const [showLanding, setShowLanding] = useState(true);
  const [isDbInitialized, setIsDbInitialized] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);

  // Initialize database on app start
  useEffect(() => {
    let isMounted = true;

    const initializeDatabase = async () => {
      try {
        console.log('App: Starting database initialization...');
        await db.initialize();

        if (isMounted) {
          setIsDbInitialized(true);
          console.log('App: Database initialized successfully');
        }
      } catch (error) {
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

  const handleAnimationComplete = () => {
    setShowLanding(false);
  };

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

  return (
    <BackgroundProvider initialBackground="morning">
      <View style={styles.container}>
        {showLanding ? (
          <LandingScreen onAnimationComplete={handleAnimationComplete} />
        ) : (
          <NavigationContainer>
            <TabNavigator />
          </NavigationContainer>
        )}
      </View>
    </BackgroundProvider>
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
