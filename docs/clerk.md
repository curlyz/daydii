# Clerk Authentication Integration Guide

## Overview

Clerk provides secure, scalable authentication for our React Native Expo application. This guide covers the complete setup and integration process, including OAuth providers, session management, and security best practices.

## Table of Contents

1. [Installation & Setup](#installation--setup)
2. [OAuth Configuration](#oauth-configuration)
3. [Authentication Flows](#authentication-flows)
4. [Session Management](#session-management)
5. [User Management](#user-management)
6. [Security Implementation](#security-implementation)
7. [Integration Patterns](#integration-patterns)
8. [Testing & Debugging](#testing--debugging)
9. [Best Practices](#best-practices)

## Installation & Setup

### Dependencies

```bash
npm install @clerk/clerk-expo
npx expo install expo-linking expo-secure-store
```

### Environment Configuration

Create environment variables:

```bash
# .env.local
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
CLERK_SECRET_KEY=sk_test_your_secret_key_here  # Server-side only
```

### App Configuration

Update your `app.config.ts`:

```typescript
export default {
  expo: {
    name: "Daydii",
    slug: "daydii",
    scheme: "daydii",
    // ... other config
  }
};
```

### Root Layout Setup

```typescript
// app/_layout.tsx
import { ClerkProvider, ClerkLoaded } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { Slot } from 'expo-router';

export default function RootLayout() {
  return (
    <ClerkProvider 
      publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      tokenCache={tokenCache}
    >
      <ClerkLoaded>
        <Slot />
      </ClerkLoaded>
    </ClerkProvider>
  );
}
```

## OAuth Configuration

### Supported Providers

Our app supports the following OAuth providers:
- **Google** (Primary)
- **Apple** (iOS Required)
- **Discord** (Gaming Community)
- **GitHub** (Developer Users)

### Dashboard Configuration

1. **Clerk Dashboard**: Navigate to User & Authentication → Social Providers
2. **Enable Providers**: Toggle on desired OAuth providers
3. **Configure Credentials**: Add OAuth app credentials from each provider
4. **Set Redirect URLs**: Add your app's OAuth callback URL

### OAuth Redirect URL

```
daydii://oauth-callback
```

### Google OAuth Setup

1. **Google Cloud Console**: Create OAuth 2.0 credentials
2. **Bundle ID**: Add your iOS bundle identifier
3. **Package Name**: Add your Android package name
4. **Authorized Redirect URIs**: Add Clerk's redirect URL

### Apple Sign-In Setup

1. **Apple Developer Portal**: Enable Sign in with Apple capability
2. **Services ID**: Create and configure Services ID
3. **Return URLs**: Add Clerk's Apple redirect URL
4. **Xcode**: Enable Sign in with Apple capability

## Authentication Flows

### OAuth Sign-In Implementation

```typescript
// components/auth/OAuthButtons.tsx
import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { useOAuth } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import * as Haptics from 'expo-haptics';

export const OAuthButtons: React.FC = () => {
  const { startOAuthFlow: startGoogleFlow } = useOAuth({ strategy: 'oauth_google' });
  const { startOAuthFlow: startAppleFlow } = useOAuth({ strategy: 'oauth_apple' });
  const { startOAuthFlow: startDiscordFlow } = useOAuth({ strategy: 'oauth_discord' });

  const handleOAuthSignIn = async (
    startOAuthFlow: any, 
    provider: string
  ) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      const { createdSessionId, signIn, signUp, setActive } = await startOAuthFlow({
        redirectUrl: Linking.createURL('/dashboard', { scheme: 'daydii' })
      });

      if (createdSessionId) {
        setActive({ session: createdSessionId });
      } else {
        // Handle additional sign-in/sign-up steps if needed
        console.log('Additional steps required for', provider);
      }
    } catch (err: any) {
      console.error(`${provider} OAuth error:`, err);
      
      // Handle specific error cases
      if (err.code === 'session_exists') {
        // User is already signed in
        return;
      }
      
      // Show user-friendly error message
      Alert.alert(
        'Sign In Error', 
        `Failed to sign in with ${provider}. Please try again.`
      );
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.oauthButton, styles.googleButton]}
        onPress={() => handleOAuthSignIn(startGoogleFlow, 'Google')}
        activeOpacity={0.8}
      >
        <Ionicons name="logo-google" size={20} color="#4285F4" />
        <Text style={styles.oauthButtonText}>Continue with Google</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.oauthButton, styles.appleButton]}
        onPress={() => handleOAuthSignIn(startAppleFlow, 'Apple')}
        activeOpacity={0.8}
      >
        <Ionicons name="logo-apple" size={20} color="#000000" />
        <Text style={[styles.oauthButtonText, styles.appleButtonText]}>
          Continue with Apple
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.oauthButton, styles.discordButton]}
        onPress={() => handleOAuthSignIn(startDiscordFlow, 'Discord')}
        activeOpacity={0.8}
      >
        <Ionicons name="logo-discord" size={20} color="#5865F2" />
        <Text style={styles.oauthButtonText}>Continue with Discord</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  oauthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DADCE0',
  },
  appleButton: {
    backgroundColor: '#FFFFFF',
    borderColor: '#DADCE0',
  },
  discordButton: {
    backgroundColor: '#5865F2',
    borderColor: '#5865F2',
  },
  oauthButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  appleButtonText: {
    color: '#000000',
  },
});
```

### Email/Password Sign-In

```typescript
// components/auth/EmailSignIn.tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, Alert } from 'react-native';
import { useSignIn } from '@clerk/clerk-expo';
import { router } from 'expo-router';

export const EmailSignIn: React.FC = () => {
  const { signIn, setActive, isLoaded } = useSignIn();
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const onSignInPress = async () => {
    if (!isLoaded || isLoading) return;

    setIsLoading(true);
    try {
      const completeSignIn = await signIn.create({
        identifier: emailAddress,
        password,
      });

      await setActive({ session: completeSignIn.createdSessionId });
      router.replace('/dashboard');
    } catch (err: any) {
      console.error('Sign in error:', err);
      Alert.alert('Error', err.errors?.[0]?.message || 'Sign in failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        value={emailAddress}
        onChangeText={setEmailAddress}
        placeholder="Email address"
        placeholderTextColor="rgba(255, 255, 255, 0.6)"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        placeholderTextColor="rgba(255, 255, 255, 0.6)"
        secureTextEntry
        autoComplete="password"
      />
      
      <TouchableOpacity 
        style={[styles.signInButton, isLoading && styles.disabledButton]}
        onPress={onSignInPress}
        disabled={isLoading}
      >
        <Text style={styles.signInButtonText}>
          {isLoading ? 'Signing In...' : 'Sign In'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
```

### Email/Password Sign-Up

```typescript
// components/auth/EmailSignUp.tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, Alert } from 'react-native';
import { useSignUp } from '@clerk/clerk-expo';
import { router } from 'expo-router';

export const EmailSignUp: React.FC = () => {
  const { signUp, setActive, isLoaded } = useSignUp();
  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const onSignUpPress = async () => {
    if (!isLoaded || isLoading) return;

    setIsLoading(true);
    try {
      await signUp.create({
        emailAddress,
        password,
        firstName,
        lastName,
      });

      // Send email verification
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      
      // Navigate to verification screen
      router.push('/verify-email');
    } catch (err: any) {
      console.error('Sign up error:', err);
      Alert.alert('Error', err.errors?.[0]?.message || 'Sign up failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.nameRow}>
        <TextInput
          style={[styles.input, styles.nameInput]}
          value={firstName}
          onChangeText={setFirstName}
          placeholder="First name"
          placeholderTextColor="rgba(255, 255, 255, 0.6)"
          autoComplete="given-name"
        />
        <TextInput
          style={[styles.input, styles.nameInput]}
          value={lastName}
          onChangeText={setLastName}
          placeholder="Last name"
          placeholderTextColor="rgba(255, 255, 255, 0.6)"
          autoComplete="family-name"
        />
      </View>
      
      <TextInput
        style={styles.input}
        value={emailAddress}
        onChangeText={setEmailAddress}
        placeholder="Email address"
        placeholderTextColor="rgba(255, 255, 255, 0.6)"
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password (min 8 characters)"
        placeholderTextColor="rgba(255, 255, 255, 0.6)"
        secureTextEntry
        autoComplete="new-password"
      />
      
      <TouchableOpacity 
        style={[styles.signUpButton, isLoading && styles.disabledButton]}
        onPress={onSignUpPress}
        disabled={isLoading}
      >
        <Text style={styles.signUpButtonText}>
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
```

### Email Verification

```typescript
// components/auth/EmailVerification.tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Text, Alert } from 'react-native';
import { useSignUp } from '@clerk/clerk-expo';
import { router } from 'expo-router';

export const EmailVerification: React.FC = () => {
  const { signUp, setActive, isLoaded } = useSignUp();
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const onVerifyPress = async () => {
    if (!isLoaded || isLoading) return;

    setIsLoading(true);
    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code,
      });

      await setActive({ session: completeSignUp.createdSessionId });
      router.replace('/onboarding');
    } catch (err: any) {
      console.error('Verification error:', err);
      Alert.alert('Error', err.errors?.[0]?.message || 'Verification failed');
    } finally {
      setIsLoading(false);
    }
  };

  const onResendPress = async () => {
    try {
      await signUp?.prepareEmailAddressVerification({ strategy: 'email_code' });
      Alert.alert('Success', 'Verification code sent!');
    } catch (err: any) {
      Alert.alert('Error', 'Failed to resend code');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify Your Email</Text>
      <Text style={styles.subtitle}>
        We sent a verification code to {signUp?.emailAddress}
      </Text>
      
      <TextInput
        style={styles.codeInput}
        value={code}
        onChangeText={setCode}
        placeholder="Enter verification code"
        placeholderTextColor="rgba(255, 255, 255, 0.6)"
        keyboardType="number-pad"
        maxLength={6}
        textAlign="center"
      />
      
      <TouchableOpacity 
        style={[styles.verifyButton, isLoading && styles.disabledButton]}
        onPress={onVerifyPress}
        disabled={isLoading}
      >
        <Text style={styles.verifyButtonText}>
          {isLoading ? 'Verifying...' : 'Verify Email'}
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity onPress={onResendPress}>
        <Text style={styles.resendText}>Didn't receive the code? Resend</Text>
      </TouchableOpacity>
    </View>
  );
};
```

## Session Management

### Authentication State Management

```typescript
// hooks/useClerkAuth.ts
import { useAuth, useUser } from '@clerk/clerk-expo';
import { useEffect, useState } from 'react';

export function useClerkAuth() {
  const { isSignedIn, userId, signOut, getToken, isLoaded } = useAuth();
  const { user } = useUser();
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    if (isLoaded) {
      setIsInitialized(true);
    }
  }, [isLoaded]);

  const getAuthToken = async (template?: string) => {
    try {
      return await getToken({ template });
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return {
    // Auth state
    isAuthenticated: isSignedIn,
    isLoading: !isInitialized,
    user,
    userId,
    
    // Auth methods
    signOut: handleSignOut,
    getAuthToken,
    
    // User data
    userEmail: user?.emailAddresses[0]?.emailAddress,
    userName: user?.firstName ? `${user.firstName} ${user.lastName}`.trim() : null,
    userAvatar: user?.imageUrl,
    
    // Metadata
    createdAt: user?.createdAt,
    lastSignInAt: user?.lastSignInAt,
  };
}
```

### Protected Route Component

```typescript
// components/auth/ProtectedRoute.tsx
import React from 'react';
import { SignedIn, SignedOut } from '@clerk/clerk-expo';
import { LoadingScreen } from '../LoadingScreen';
import { AuthScreen } from '../../screens/AuthScreen';

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  fallback 
}) => {
  return (
    <>
      <SignedIn>
        {children}
      </SignedIn>
      <SignedOut>
        {fallback || <AuthScreen />}
      </SignedOut>
    </>
  );
};
```

### Navigation Integration

```typescript
// app/(auth)/_layout.tsx
import { Stack } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { Redirect } from 'expo-router';

export default function AuthLayout() {
  const { isSignedIn } = useAuth();

  if (isSignedIn) {
    return <Redirect href="/dashboard" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="verify-email" />
    </Stack>
  );
}
```

## User Management

### User Profile Component

```typescript
// components/UserProfile.tsx
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, Image } from 'react-native';
import { useUser } from '@clerk/clerk-expo';
import * as ImagePicker from 'expo-image-picker';

export const UserProfile: React.FC = () => {
  const { user } = useUser();
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [isLoading, setIsLoading] = useState(false);

  const updateProfile = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      await user.update({
        firstName,
        lastName,
      });
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error: any) {
      Alert.alert('Error', error.errors?.[0]?.message || 'Failed to update profile');
    } finally {
      setIsLoading(false);
    }
  };

  const updateAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled && user) {
      try {
        setIsLoading(true);
        await user.setProfileImage({ file: result.assets[0].uri });
        Alert.alert('Success', 'Profile photo updated!');
      } catch (error: any) {
        Alert.alert('Error', 'Failed to update profile photo');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={updateAvatar} style={styles.avatarContainer}>
        <Image 
          source={{ uri: user?.imageUrl }} 
          style={styles.avatar}
        />
        <Text style={styles.avatarHint}>Tap to change photo</Text>
      </TouchableOpacity>

      <TextInput
        style={styles.input}
        value={firstName}
        onChangeText={setFirstName}
        placeholder="First name"
      />

      <TextInput
        style={styles.input}
        value={lastName}
        onChangeText={setLastName}
        placeholder="Last name"
      />

      <TouchableOpacity 
        style={[styles.updateButton, isLoading && styles.disabledButton]}
        onPress={updateProfile}
        disabled={isLoading}
      >
        <Text style={styles.updateButtonText}>
          {isLoading ? 'Updating...' : 'Update Profile'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
```

### Account Management

```typescript
// components/AccountSettings.tsx
import React from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useUser, useAuth } from '@clerk/clerk-expo';
import { router } from 'expo-router';

export const AccountSettings: React.FC = () => {
  const { user } = useUser();
  const { signOut } = useAuth();

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await user?.delete();
              router.replace('/');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete account');
            }
          },
        },
      ]
    );
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/');
    } catch (error) {
      Alert.alert('Error', 'Failed to sign out');
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.deleteButton} onPress={handleDeleteAccount}>
        <Text style={styles.deleteText}>Delete Account</Text>
      </TouchableOpacity>
    </View>
  );
};
```

## Security Implementation

### Token Management

```typescript
// utils/tokenManager.ts
import { useAuth } from '@clerk/clerk-expo';
import AsyncStorage from '@react-native-async-storage/async-storage';

class TokenManager {
  private static instance: TokenManager;
  
  public static getInstance(): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager();
    }
    return TokenManager.instance;
  }

  async getTokenWithFallback(template?: string): Promise<string | null> {
    try {
      const { getToken } = useAuth();
      return await getToken({ template });
    } catch (error) {
      console.error('Error getting token:', error);
      // Try to get cached token as fallback
      return await AsyncStorage.getItem('cached_token');
    }
  }

  async refreshToken(): Promise<void> {
    try {
      const { getToken } = useAuth();
      const token = await getToken();
      if (token) {
        await AsyncStorage.setItem('cached_token', token);
      }
    } catch (error) {
      console.error('Error refreshing token:', error);
    }
  }

  async clearTokens(): Promise<void> {
    await AsyncStorage.removeItem('cached_token');
  }
}

export const tokenManager = TokenManager.getInstance();
```

### Rate Limiting Protection

```typescript
// utils/rateLimiter.ts
class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private readonly maxRequests: number = 10;
  private readonly timeWindow: number = 60000; // 1 minute

  canMakeRequest(userId: string): boolean {
    const now = Date.now();
    const userRequests = this.requests.get(userId) || [];
    
    // Remove old requests outside time window
    const validRequests = userRequests.filter(
      time => now - time < this.timeWindow
    );
    
    if (validRequests.length >= this.maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(userId, validRequests);
    return true;
  }
}

export const rateLimiter = new RateLimiter();
```

## Integration Patterns

### Supabase Integration

```typescript
// contexts/AuthenticatedSupabaseContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { useAuth } from '@clerk/clerk-expo';

interface AuthenticatedSupabaseContextType {
  supabase: SupabaseClient;
  isReady: boolean;
}

const AuthenticatedSupabaseContext = createContext<AuthenticatedSupabaseContextType | null>(null);

export const AuthenticatedSupabaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { getToken, isSignedIn } = useAuth();
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const createAuthenticatedClient = () => {
      const client = createClient(
        process.env.EXPO_PUBLIC_SUPABASE_URL!,
        process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
        {
          global: {
            fetch: async (url, options = {}) => {
              if (isSignedIn) {
                const token = await getToken({ template: 'supabase' });
                if (token) {
                  const headers = new Headers(options?.headers);
                  headers.set('Authorization', `Bearer ${token}`);
                  return fetch(url, { ...options, headers });
                }
              }
              return fetch(url, options);
            },
          },
        }
      );

      setSupabase(client);
      setIsReady(true);
    };

    createAuthenticatedClient();
  }, [getToken, isSignedIn]);

  if (!supabase) return null;

  return (
    <AuthenticatedSupabaseContext.Provider value={{ supabase, isReady }}>
      {children}
    </AuthenticatedSupabaseContext.Provider>
  );
};

export const useAuthenticatedSupabase = () => {
  const context = useContext(AuthenticatedSupabaseContext);
  if (!context) {
    throw new Error('useAuthenticatedSupabase must be used within AuthenticatedSupabaseProvider');
  }
  return context;
};
```

### RevenueCat User Sync

```typescript
// utils/userSync.ts
import Purchases from 'react-native-purchases';
import { useUser } from '@clerk/clerk-expo';

export const syncUserWithRevenueCat = async (user: any) => {
  try {
    // Login with Clerk user ID
    const { customerInfo } = await Purchases.logIn(user.id);
    
    // Set user attributes
    await Purchases.setAttributes({
      'clerk_user_id': user.id,
      'email': user.emailAddresses[0]?.emailAddress,
      'signup_date': user.createdAt,
      'first_name': user.firstName,
      'last_name': user.lastName,
    });
    
    return customerInfo;
  } catch (error) {
    console.error('Error syncing user with RevenueCat:', error);
    throw error;
  }
};
```

## Testing & Debugging

### Debug Configuration

```typescript
// utils/clerkDebug.ts
import { ClerkAPIError } from '@clerk/types';

export const enableClerkDebug = () => {
  if (__DEV__) {
    // Enable debug logging
    console.log('Clerk Debug Mode Enabled');
    
    // Override console methods to catch Clerk errors
    const originalError = console.error;
    console.error = (...args) => {
      if (args[0] instanceof ClerkAPIError) {
        console.log('Clerk API Error Details:', {
          code: args[0].code,
          message: args[0].message,
          errors: args[0].errors,
        });
      }
      originalError.apply(console, args);
    };
  }
};
```

### Test Utilities

```typescript
// utils/testHelpers.ts
import { useAuth } from '@clerk/clerk-expo';

export const createTestUser = async () => {
  if (!__DEV__) {
    throw new Error('Test user creation only available in development');
  }
  
  // Create test user logic
  const testEmail = `test+${Date.now()}@example.com`;
  // Implementation depends on your test setup
};

export const clearAuthState = async () => {
  const { signOut } = useAuth();
  await signOut();
};
```

## Best Practices

### 1. Error Handling

```typescript
// Always handle Clerk errors gracefully
try {
  await signIn.create({ identifier: email, password });
} catch (error: any) {
  if (error.errors) {
    // Handle Clerk validation errors
    const firstError = error.errors[0];
    Alert.alert('Error', firstError.message);
  } else {
    // Handle network or other errors
    Alert.alert('Error', 'Something went wrong. Please try again.');
  }
}
```

### 2. Loading States

```typescript
// Always show loading states during auth operations
const [isLoading, setIsLoading] = useState(false);

const handleSignIn = async () => {
  setIsLoading(true);
  try {
    // Auth operation
  } finally {
    setIsLoading(false);
  }
};
```

### 3. Session Validation

```typescript
// Check authentication state before sensitive operations
const { isSignedIn, isLoaded } = useAuth();

if (!isLoaded) {
  return <LoadingScreen />;
}

if (!isSignedIn) {
  return <SignInPrompt />;
}
```

### 4. Secure Token Storage

```typescript
// Clerk automatically handles secure token storage
// Never store tokens manually in AsyncStorage
// Use Clerk's built-in token cache
```

### 5. User Experience

- **Progressive disclosure**: Start with OAuth, offer email as alternative
- **Clear error messages**: Explain what went wrong and how to fix it
- **Immediate feedback**: Show loading states and success confirmations
- **Consistent branding**: Match auth screens to your app's design

### 6. Performance

- **Lazy loading**: Only load auth components when needed
- **Token caching**: Leverage Clerk's automatic token caching
- **Minimal re-renders**: Use proper dependency arrays in useEffect

## Troubleshooting

### Common Issues

1. **OAuth Redirect Not Working**
   ```typescript
   // Ensure correct redirect URL configuration
   const redirectUrl = Linking.createURL('/dashboard', { scheme: 'daydii' });
   ```

2. **Token Not Available**
   ```typescript
   // Check if user is properly authenticated
   const { isSignedIn, isLoaded } = useAuth();
   
   if (isSignedIn && isLoaded) {
     const token = await getToken();
   }
   ```

3. **Session Not Persisting**
   ```typescript
   // Ensure ClerkProvider is at the root level
   // Check if tokenCache is properly configured
   ```

### Debug Commands

```typescript
// Check authentication state
console.log('Auth State:', { isSignedIn, isLoaded, userId });

// Check user data
console.log('User Data:', user);

// Check available tokens
const token = await getToken();
console.log('Current Token:', token);
```

For integration with other services, see `docs/user_integration.md` for complete setup instructions.