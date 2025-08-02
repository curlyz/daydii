import React from 'react';
import { ClerkProvider } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { SupabaseProvider } from './SupabaseContext';
import { PurchasesProvider } from './PurchasesContext';
import { UserProvider } from './UserContext';

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    throw new Error(
      'Missing Publishable Key. Please set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your .env'
    );
  }

  return (
    <ClerkProvider 
      publishableKey={publishableKey}
      tokenCache={tokenCache}
    >
      <SupabaseProvider>
        <PurchasesProvider>
          <UserProvider>
            {children}
          </UserProvider>
        </PurchasesProvider>
      </SupabaseProvider>
    </ClerkProvider>
  );
};