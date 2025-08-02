import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { useSignIn, useSignUp } from '@clerk/clerk-expo';
import { useUIColors } from '../hooks/useUIColors';

const AuthScreen: React.FC = () => {
  const { signIn, setActive, isLoaded } = useSignIn();
  const { signUp, setActive: setActiveSignUp, isLoaded: signUpLoaded } = useSignUp();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const colors = useUIColors();

  const handleAuth = async () => {
    if (!isLoaded || (!signUpLoaded && isSignUp)) return;
    
    setLoading(true);
    try {
      if (isSignUp) {
        // For demo purposes, we'll use a simple OAuth redirect
        // In production, you'd implement proper email/password signup
        console.log('Sign up not implemented yet - redirecting to OAuth');
      } else {
        // For demo purposes, we'll use a simple OAuth redirect  
        // In production, you'd implement proper email/password signin
        console.log('Sign in not implemented yet - redirecting to OAuth');
      }
    } catch (error) {
      console.error('Auth error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: '#0F172A' }]}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Welcome to Rise</Text>
          <Text style={styles.subtitle}>
            Your personal wellness companion for better sleep and habits
          </Text>
        </View>

        <View style={styles.authContainer}>
          <Text style={styles.formTitle}>
            {isSignUp ? 'Create Account' : 'Sign In'}
          </Text>
          <Text style={styles.description}>
            Authentication will be configured with your OAuth providers.
            {'\n'}For now, this is a placeholder screen.
          </Text>
        </View>

        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.backgroundColor }]}
            onPress={() => setIsSignUp(!isSignUp)}
          >
            <Text style={[styles.buttonText, { color: colors.textColor }]}>
              {isSignUp
                ? 'Already have an account? Sign In'
                : "Don't have an account? Sign Up"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
  },
  authContainer: {
    marginBottom: 32,
    alignItems: 'center',
  },
  formTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    lineHeight: 24,
  },
  toggleContainer: {
    alignItems: 'center',
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default AuthScreen;
