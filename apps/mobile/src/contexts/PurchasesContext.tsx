import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { CustomerInfo, PurchasesOffering } from 'react-native-purchases';
import { useAuth, useUser } from '@clerk/clerk-expo';

interface PurchasesContextType {
  customerInfo: CustomerInfo | null;
  offerings: PurchasesOffering | null;
  purchasePackage: (packageToPurchase: any) => Promise<boolean>;
  restorePurchases: () => Promise<void>;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  hasActiveSubscription: boolean;
  subscriptionTier: 'free' | 'premium' | 'pro';
  features: string[];
}

// Feature entitlements configuration
const FEATURE_ENTITLEMENTS = {
  premium: [
    'advanced_sleep_analytics',
    'unlimited_focus_sessions',
    'habit_streak_insights',
    'premium_sports_clubs',
    'export_data',
    'custom_themes',
    'detailed_statistics',
    'goal_tracking'
  ],
  pro: [
    'ai_recommendations',
    'priority_support',
    'beta_features',
    'advanced_coaching',
    'team_features',
    'api_access'
  ]
};

const PurchasesContext = createContext<PurchasesContextType | null>(null);

export const PurchasesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useUser();
  const { isSignedIn } = useAuth();
  
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offerings, setOfferings] = useState<PurchasesOffering | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize RevenueCat when user signs in
  useEffect(() => {
    const initRevenueCat = async () => {
      if (!isSignedIn || !user) {
        setIsInitialized(false);
        return;
      }

      try {
        // Get API keys from environment
        const iosKey = process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;
        const androidKey = process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;

        if (!iosKey || !androidKey) {
          throw new Error('Missing RevenueCat API keys in environment variables');
        }

        // Configure RevenueCat
        await Purchases.configure({
          apiKey: Platform.OS === 'ios' ? iosKey : androidKey,
        });

        // Enable debug logs in development
        if (__DEV__) {
          Purchases.setDebugLogsEnabled(true);
        }

        // Login with Clerk user ID
        const { customerInfo } = await Purchases.logIn(user.id);
        setCustomerInfo(customerInfo);

        // Set user attributes for analytics and segmentation
        await Purchases.setAttributes({
          'clerk_user_id': user.id,
          'email': user.emailAddresses[0]?.emailAddress || '',
          'signup_date': user.createdAt || new Date().toISOString(),
          'first_name': user.firstName || '',
          'last_name': user.lastName || '',
          'user_segment': 'mobile_app'
        });

        // Fetch available offerings
        const offerings = await Purchases.getOfferings();
        setOfferings(offerings.current);

        setIsInitialized(true);
        setError(null);
      } catch (err) {
        console.error('RevenueCat initialization error:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        setIsInitialized(false);
      }
    };

    initRevenueCat();
  }, [isSignedIn, user]);

  const purchasePackage = async (packageToPurchase: any): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
      setCustomerInfo(customerInfo);
      
      // Track successful purchase
      console.log('Purchase successful:', packageToPurchase.identifier);
      return true;
    } catch (err: any) {
      console.error('Purchase error:', err);
      
      // Handle user cancellation gracefully
      if (err.userCancelled) {
        console.log('User cancelled purchase');
        return false;
      }
      
      // Set error for other failures
      setError(err.message || 'Purchase failed');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const restorePurchases = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const customerInfo = await Purchases.restoreTransactions();
      setCustomerInfo(customerInfo);
      console.log('Purchases restored successfully');
    } catch (err: any) {
      console.error('Restore error:', err);
      setError(err.message || 'Failed to restore purchases');
    } finally {
      setIsLoading(false);
    }
  };

  // Determine subscription tier
  const getSubscriptionTier = (): 'free' | 'premium' | 'pro' => {
    if (!customerInfo) return 'free';
    
    const activeEntitlements = customerInfo.entitlements.active;
    if (activeEntitlements['pro_access']) return 'pro';
    if (activeEntitlements['premium_access']) return 'premium';
    return 'free';
  };

  const subscriptionTier = getSubscriptionTier();
  const hasActiveSubscription = subscriptionTier !== 'free';
  
  // Get available features based on subscription
  const getAvailableFeatures = (): string[] => {
    const features: string[] = [];
    
    switch (subscriptionTier) {
      case 'pro':
        features.push(...FEATURE_ENTITLEMENTS.premium, ...FEATURE_ENTITLEMENTS.pro);
        break;
      case 'premium':
        features.push(...FEATURE_ENTITLEMENTS.premium);
        break;
      default:
        // Free tier has no premium features
        break;
    }
    
    return features;
  };

  const value = {
    customerInfo,
    offerings,
    purchasePackage,
    restorePurchases,
    isLoading,
    isInitialized,
    error,
    hasActiveSubscription,
    subscriptionTier,
    features: getAvailableFeatures(),
  };

  return (
    <PurchasesContext.Provider value={value}>
      {children}
    </PurchasesContext.Provider>
  );
};

export const usePurchases = () => {
  const context = useContext(PurchasesContext);
  if (!context) {
    throw new Error('usePurchases must be used within PurchasesProvider');
  }
  return context;
};