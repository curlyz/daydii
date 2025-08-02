import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePurchases } from '../contexts/PurchasesContext';
import { useUser } from '../contexts/UserContext';
import { PaywallModal } from './PaywallModal';
import { GlassCard } from './GlassCard';

interface PremiumGateProps {
  children: React.ReactNode;
  feature: string;
  fallback?: React.ReactNode;
  requiredTier?: 'premium' | 'pro';
  showUpgrade?: boolean;
}

export const PremiumGate: React.FC<PremiumGateProps> = ({ 
  children, 
  feature, 
  fallback,
  requiredTier = 'premium',
  showUpgrade = true
}) => {
  const { hasActiveSubscription, subscriptionTier } = usePurchases();
  const { hasFeature, trackFeatureUsage } = useUser();
  const [showPaywall, setShowPaywall] = useState(false);

  // Track feature gate interaction
  React.useEffect(() => {
    const hasAccess = hasFeature(feature);
    trackFeatureUsage(`feature_gate_${feature}`, {
      hasAccess,
      requiredTier,
      currentTier: subscriptionTier,
    });
  }, [feature, hasFeature, requiredTier, subscriptionTier, trackFeatureUsage]);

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

  if (!showUpgrade) {
    return null;
  }

  return (
    <GlassCard style={styles.gateContainer}>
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
        activeOpacity={0.8}
      >
        <Ionicons name="star" size={16} color="#FFFFFF" />
        <Text style={styles.upgradeButtonText}>
          Upgrade to {requiredTier.charAt(0).toUpperCase() + requiredTier.slice(1)}
        </Text>
      </TouchableOpacity>

      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature={feature}
        highlightTier={requiredTier}
      />
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  gateContainer: {
    padding: 24,
    alignItems: 'center',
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
    textAlign: 'center',
  },
  gateDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 107, 53, 0.8)',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: '#FF6B35',
    gap: 8,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});