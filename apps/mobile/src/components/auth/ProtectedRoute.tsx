import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useAuth } from '@clerk/clerk-expo';
import { useUser } from '../../contexts/UserContext';
import { SignInScreen } from './SignInScreen';
import LivingGradient from '../LivingGradient';
import { useBackground } from '../../contexts/BackgroundContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isSignedIn, isLoaded: authLoaded } = useAuth();
  const { isInitialized, isLoading, error } = useUser();
  const { currentGradient } = useBackground();

  // Show loading while auth state is being determined
  if (!authLoaded) {
    return (
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  // Show sign-in screen if not authenticated
  if (!isSignedIn) {
    return (
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        <SignInScreen />
      </View>
    );
  }

  // Show loading while user data is being initialized
  if (!isInitialized || isLoading) {
    return (
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FFFFFF" />
          <Text style={styles.loadingText}>Setting up your account...</Text>
        </View>
      </View>
    );
  }

  // Show error state if user initialization failed
  if (error) {
    return (
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorTitle}>Setup Error</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.errorSubtext}>
            Please restart the app to try again.
          </Text>
        </View>
      </View>
    );
  }

  // Show protected content
  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    fontWeight: '500',
    marginTop: 16,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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