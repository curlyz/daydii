# RevenueCat Integration Guide

## Overview

RevenueCat is our subscription management platform that handles in-app purchases, subscriptions, and monetization across iOS and Android platforms. This guide covers the complete setup and integration process for our React Native Expo application.

## Table of Contents

1. [Installation & Setup](#installation--setup)
2. [Product Configuration](#product-configuration)
3. [Implementation](#implementation)
4. [Subscription Management](#subscription-management)
5. [Feature Gating](#feature-gating)
6. [Analytics & Optimization](#analytics--optimization)
7. [Testing](#testing)
8. [Troubleshooting](#troubleshooting)

## Installation & Setup

### Dependencies

```bash
npm install react-native-purchases react-native-purchases-ui
```

### iOS Configuration

1. **Xcode Setup**: Enable In-App Purchase capability in your Xcode project
2. **App Store Connect**: Configure products in the In-App Purchases section
3. **Paid Applications Agreement**: Must be signed with bank/tax info
4. **Bundle ID**: Must match exactly in RevenueCat dashboard

### Android Configuration

1. **Google Play Console**: Create products in the Products section
2. **Service Account**: Generate JSON credentials for RevenueCat API access
3. **Package Name**: Must match exactly
4. **Play Console Developer Account**: Must be active

### RevenueCat Dashboard Setup

```typescript
// Product configuration example
const productConfiguration = {
  ios_product_id: 'com.daydii.premium_monthly',
  android_product_id: 'premium_monthly',
  entitlement: 'premium_access',
  offering: 'default'
};
```

## Product Configuration

### Subscription Tiers

Our app uses a freemium model with the following tiers:

- **Free**: Basic functionality, limited features
- **Premium**: Full access to all features, advanced analytics
- **Pro**: Premium + exclusive content and priority support

### Product Setup

```typescript
interface SubscriptionProducts {
  monthly_premium: {
    ios: 'com.daydii.premium_monthly';
    android: 'premium_monthly';
    price: '$9.99/month';
    trial: '7 days free';
  };
  yearly_premium: {
    ios: 'com.daydii.premium_yearly';
    android: 'premium_yearly';
    price: '$99.99/year';
    savings: '17% off';
  };
  lifetime_pro: {
    ios: 'com.daydii.pro_lifetime';
    android: 'pro_lifetime';
    price: '$199.99';
    type: 'one-time purchase';
  };
}
```

### Entitlements Configuration

```typescript
const entitlements = {
  premium_access: [
    'advanced_sleep_analytics',
    'unlimited_focus_sessions',
    'habit_streak_insights',
    'premium_sports_clubs',
    'export_data',
    'custom_themes'
  ],
  pro_access: [
    ...entitlements.premium_access,
    'ai_recommendations',
    'priority_support',
    'beta_features'
  ]
};
```

## Implementation

### Core Context Setup

```typescript
// contexts/PurchasesContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import Purchases, { CustomerInfo, PurchasesOffering } from 'react-native-purchases';
import { Platform } from 'react-native';

interface PurchasesContextType {
  customerInfo: CustomerInfo | null;
  offerings: PurchasesOffering | null;
  purchasePackage: (packageToPurchase: any) => Promise<boolean>;
  restorePurchases: () => Promise<void>;
  isLoading: boolean;
  hasActiveSubscription: boolean;
  subscriptionTier: 'free' | 'premium' | 'pro';
  features: string[];
}

const PurchasesContext = createContext<PurchasesContextType | null>(null);

export const PurchasesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customerInfo, setCustomerInfo] = useState<CustomerInfo | null>(null);
  const [offerings, setOfferings] = useState<PurchasesOffering | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const initRevenueCat = async () => {
      try {
        // Configure RevenueCat
        await Purchases.configure({
          apiKey: Platform.OS === 'ios' 
            ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY!
            : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY!,
        });

        // Enable debug logs in development
        if (__DEV__) {
          Purchases.setDebugLogsEnabled(true);
        }

        // Get initial customer info
        const customerInfo = await Purchases.getCustomerInfo();
        setCustomerInfo(customerInfo);

        // Fetch available offerings
        const offerings = await Purchases.getOfferings();
        setOfferings(offerings.current);

      } catch (error) {
        console.error('RevenueCat initialization error:', error);
      }
    };

    initRevenueCat();
  }, []);

  const purchasePackage = async (packageToPurchase: any): Promise<boolean> => {
    setIsLoading(true);
    try {
      const { customerInfo } = await Purchases.purchasePackage(packageToPurchase);
      setCustomerInfo(customerInfo);
      return true;
    } catch (error) {
      console.error('Purchase error:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const restorePurchases = async () => {
    try {
      const customerInfo = await Purchases.restoreTransactions();
      setCustomerInfo(customerInfo);
    } catch (error) {
      console.error('Restore error:', error);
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
    switch (subscriptionTier) {
      case 'pro':
        return entitlements.pro_access;
      case 'premium':
        return entitlements.premium_access;
      default:
        return [];
    }
  };

  const value = {
    customerInfo,
    offerings,
    purchasePackage,
    restorePurchases,
    isLoading,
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
```

### User ID Integration

When integrating with Clerk authentication:

```typescript
// Sync RevenueCat with Clerk user ID
const syncUserWithRevenueCat = async (clerkUser: any) => {
  try {
    // Use Clerk user ID as RevenueCat App User ID
    const { customerInfo } = await Purchases.logIn(clerkUser.id);
    
    // Set user attributes for analytics
    await Purchases.setAttributes({
      'clerk_user_id': clerkUser.id,
      'email': clerkUser.emailAddresses[0]?.emailAddress,
      'signup_date': clerkUser.createdAt,
      'user_segment': 'mobile_app'
    });
    
    return customerInfo;
  } catch (error) {
    console.error('Error syncing user with RevenueCat:', error);
  }
};
```

## Subscription Management

### Paywall Implementation

```typescript
// components/PaywallModal.tsx
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { usePurchases } from '../contexts/PurchasesContext';
import { GlassCard } from './GlassCard';

interface PaywallModalProps {
  visible: boolean;
  onClose: () => void;
  feature?: string;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({ 
  visible, 
  onClose, 
  feature 
}) => {
  const { offerings, purchasePackage, isLoading } = usePurchases();

  const handlePurchase = async (packageToPurchase: any) => {
    const success = await purchasePackage(packageToPurchase);
    if (success) {
      onClose();
    }
  };

  if (!offerings) return null;

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <GlassCard style={styles.paywall}>
          <Text style={styles.title}>Upgrade to Premium</Text>
          <Text style={styles.subtitle}>
            Unlock {feature || 'all premium features'} and more
          </Text>

          {offerings.availablePackages.map((pkg) => (
            <TouchableOpacity
              key={pkg.identifier}
              style={styles.packageButton}
              onPress={() => handlePurchase(pkg)}
              disabled={isLoading}
            >
              <View style={styles.packageInfo}>
                <Text style={styles.packageTitle}>{pkg.storeProduct.title}</Text>
                <Text style={styles.packageDescription}>
                  {pkg.storeProduct.description}
                </Text>
              </View>
              <Text style={styles.packagePrice}>
                {pkg.storeProduct.priceString}
              </Text>
            </TouchableOpacity>
          ))}

          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Maybe Later</Text>
          </TouchableOpacity>
        </GlassCard>
      </View>
    </Modal>
  );
};
```

### Restore Purchases

```typescript
// components/RestorePurchasesButton.tsx
import React from 'react';
import { TouchableOpacity, Text, Alert } from 'react-native';
import { usePurchases } from '../contexts/PurchasesContext';

export const RestorePurchasesButton: React.FC = () => {
  const { restorePurchases } = usePurchases();

  const handleRestore = async () => {
    try {
      await restorePurchases();
      Alert.alert('Success', 'Purchases restored successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to restore purchases. Please try again.');
    }
  };

  return (
    <TouchableOpacity onPress={handleRestore}>
      <Text style={{ color: '#007AFF' }}>Restore Purchases</Text>
    </TouchableOpacity>
  );
};
```

## Feature Gating

### Premium Gate Component

```typescript
// components/PremiumGate.tsx
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePurchases } from '../contexts/PurchasesContext';
import { PaywallModal } from './PaywallModal';

interface PremiumGateProps {
  children: React.ReactNode;
  feature: string;
  fallback?: React.ReactNode;
  requiredTier?: 'premium' | 'pro';
}

export const PremiumGate: React.FC<PremiumGateProps> = ({ 
  children, 
  feature, 
  fallback,
  requiredTier = 'premium'
}) => {
  const { subscriptionTier, features } = usePurchases();
  const [showPaywall, setShowPaywall] = useState(false);

  const hasAccess = () => {
    if (requiredTier === 'premium') {
      return subscriptionTier === 'premium' || subscriptionTier === 'pro';
    }
    return subscriptionTier === 'pro';
  };

  if (hasAccess()) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <View style={styles.gateContainer}>
      <View style={styles.lockIcon}>
        <Ionicons name="lock-closed" size={32} color="rgba(255, 255, 255, 0.6)" />
      </View>
      
      <Text style={styles.gateTitle}>Premium Feature</Text>
      <Text style={styles.gateDescription}>
        Unlock {feature} with a {requiredTier} subscription
      </Text>
      
      <TouchableOpacity 
        style={styles.upgradeButton}
        onPress={() => setShowPaywall(true)}
      >
        <Text style={styles.upgradeButtonText}>
          Upgrade to {requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1)}
        </Text>
      </TouchableOpacity>

      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature={feature}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  gateContainer: {
    padding: 24,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    margin: 16,
  },
  lockIcon: {
    marginBottom: 16,
  },
  gateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  gateDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  upgradeButton: {
    backgroundColor: 'rgba(255, 107, 53, 0.8)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#FF6B35',
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
```

### Feature Hook

```typescript
// hooks/useFeatureAccess.ts
import { usePurchases } from '../contexts/PurchasesContext';

export const useFeatureAccess = () => {
  const { subscriptionTier, features } = usePurchases();

  const hasFeature = (featureName: string): boolean => {
    return features.includes(featureName);
  };

  const requiresPremium = (featureName: string): boolean => {
    return entitlements.premium_access.includes(featureName);
  };

  const requiresPro = (featureName: string): boolean => {
    return entitlements.pro_access.includes(featureName) && 
           !entitlements.premium_access.includes(featureName);
  };

  return {
    subscriptionTier,
    hasFeature,
    requiresPremium,
    requiresPro,
    isPremium: subscriptionTier === 'premium' || subscriptionTier === 'pro',
    isPro: subscriptionTier === 'pro',
    isFree: subscriptionTier === 'free',
  };
};
```

## Analytics & Optimization

### User Segmentation

```typescript
// Track user properties for segmentation
const trackUserSegment = async (userId: string, properties: any) => {
  await Purchases.setAttributes({
    'user_segment': properties.segment,
    'signup_date': properties.signupDate,
    'trial_status': properties.trialStatus,
    'feature_usage': JSON.stringify(properties.featureUsage),
    'referral_source': properties.referralSource,
  });
};
```

### A/B Testing Setup

```typescript
// Experiment configuration
const experimentConfig = {
  paywall_variant: {
    control: 'standard_paywall',
    variant_a: 'discount_emphasis',
    variant_b: 'feature_focused',
  }
};

// Track experiment participation
const trackExperiment = async (experimentId: string, variant: string) => {
  await Purchases.setAttributes({
    [`experiment_${experimentId}`]: variant,
  });
};
```

## Testing

### Development Testing

```typescript
// Enable debug mode
if (__DEV__) {
  Purchases.setDebugLogsEnabled(true);
  
  // Use sandbox environment
  const configureSandbox = () => {
    // iOS: Use sandbox test accounts from App Store Connect
    // Android: Use test tracks in Google Play Console
  };
}
```

### Test Accounts

1. **iOS Sandbox Testing**:
   - Create test accounts in App Store Connect
   - Sign out of production App Store on device
   - Test with sandbox accounts

2. **Android Testing**:
   - Use Google Play Console test tracks
   - Add testers to internal testing track
   - Test with license testing accounts

### StoreKit Configuration (iOS)

```swift
// StoreKitTestSession configuration for local testing
// Add to your iOS project for offline testing
```

## Troubleshooting

### Common Issues

1. **Purchase Flow Not Working**
   ```typescript
   // Check if user is logged in
   const customerInfo = await Purchases.getCustomerInfo();
   console.log('User ID:', customerInfo.originalAppUserId);
   
   // Verify offerings are loaded
   const offerings = await Purchases.getOfferings();
   console.log('Available packages:', offerings.current?.availablePackages);
   ```

2. **Entitlements Not Updating**
   ```typescript
   // Force refresh customer info
   const customerInfo = await Purchases.getCustomerInfo();
   
   // Check if entitlement is active
   const hasAccess = customerInfo.entitlements.active['premium_access'] !== undefined;
   ```

3. **Restore Purchases Issues**
   ```typescript
   // Clear cache and restore
   await Purchases.invalidateCustomerInfoCache();
   const customerInfo = await Purchases.restoreTransactions();
   ```

### Debug Commands

```typescript
// Enable comprehensive logging
Purchases.setDebugLogsEnabled(true);

// Check current configuration
const isConfigured = await Purchases.isConfigured();
console.log('RevenueCat configured:', isConfigured);

// Get customer info with error handling
try {
  const customerInfo = await Purchases.getCustomerInfo();
  console.log('Customer Info:', JSON.stringify(customerInfo, null, 2));
} catch (error) {
  console.error('Error getting customer info:', error);
}
```

### Performance Optimization

```typescript
// Cache offerings locally
const cacheOfferings = async () => {
  try {
    const offerings = await Purchases.getOfferings();
    await AsyncStorage.setItem('cached_offerings', JSON.stringify(offerings));
  } catch (error) {
    // Use cached version as fallback
    const cached = await AsyncStorage.getItem('cached_offerings');
    return cached ? JSON.parse(cached) : null;
  }
};
```

## Best Practices

1. **Always handle errors gracefully**
2. **Cache offerings for offline use**
3. **Implement proper loading states**
4. **Use meaningful user attributes for segmentation**
5. **Test thoroughly on both platforms**
6. **Monitor analytics dashboard regularly**
7. **Keep subscription logic simple and clear**
8. **Provide clear value proposition in paywalls**

## Integration with Other Services

See `docs/user_integration.md` for details on how RevenueCat integrates with Clerk (authentication) and Supabase (backend) in our application architecture.