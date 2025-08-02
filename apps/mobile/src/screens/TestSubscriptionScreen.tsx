import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/clerk-expo';
import { usePurchases } from '../contexts/PurchasesContext';
import { useUser } from '../contexts/UserContext';
import { useFeatureAccess } from '../hooks/useFeatureAccess';
import GlassCard from '../components/GlassCard';
import { PaywallModal } from '../components/PaywallModal';
import { PremiumGate } from '../components/PremiumGate';

const TestSubscriptionScreen: React.FC = () => {
  const { user, signOut } = useAuth();
  const { 
    subscriptionTier, 
    hasActiveSubscription, 
    isLoading: purchasesLoading,
    offerings,
    restorePurchases 
  } = usePurchases();
  const { profile, isLoading: userLoading } = useUser();
  const { hasFeature, isPremium, isPro, isFree } = useFeatureAccess();
  
  const [showPaywall, setShowPaywall] = React.useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      Alert.alert('Error', 'Failed to sign out');
    }
  };

  const handleRestorePurchases = async () => {
    try {
      await restorePurchases();
      Alert.alert('Success', 'Purchases restored successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to restore purchases');
    }
  };

  const testFeatures = [
    'advanced_sleep_analytics',
    'unlimited_focus_sessions', 
    'habit_streak_insights',
    'premium_sports_clubs',
    'export_data',
    'ai_recommendations',
    'priority_support'
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Subscription Test</Text>
        <TouchableOpacity onPress={handleSignOut} style={styles.signOutButton}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>

      {/* User Info */}
      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>User Information</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Clerk User ID:</Text>
          <Text style={styles.value}>{user?.id || 'Not signed in'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Email:</Text>
          <Text style={styles.value}>{user?.emailAddresses[0]?.emailAddress || 'No email'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Profile Loading:</Text>
          <Text style={styles.value}>{userLoading ? 'Yes' : 'No'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Profile Created:</Text>
          <Text style={styles.value}>{profile ? 'Yes' : 'No'}</Text>
        </View>
      </GlassCard>

      {/* Subscription Status */}
      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Subscription Status</Text>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Loading:</Text>
          <Text style={styles.value}>{purchasesLoading ? 'Yes' : 'No'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Tier:</Text>
          <Text style={[styles.value, styles.tierValue]}>{subscriptionTier}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Has Active Subscription:</Text>
          <Text style={styles.value}>{hasActiveSubscription ? 'Yes' : 'No'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Is Free:</Text>
          <Text style={styles.value}>{isFree ? 'Yes' : 'No'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Is Premium:</Text>
          <Text style={styles.value}>{isPremium ? 'Yes' : 'No'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Is Pro:</Text>
          <Text style={styles.value}>{isPro ? 'Yes' : 'No'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Offerings Available:</Text>
          <Text style={styles.value}>{offerings ? 'Yes' : 'No'}</Text>
        </View>
      </GlassCard>

      {/* Feature Access Testing */}
      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Feature Access Test</Text>
        {testFeatures.map((feature) => (
          <View key={feature} style={styles.featureRow}>
            <Text style={styles.featureName}>{feature}</Text>
            <View style={styles.featureStatus}>
              <Ionicons 
                name={hasFeature(feature) ? "checkmark-circle" : "close-circle"} 
                size={16} 
                color={hasFeature(feature) ? "#4ADE80" : "#EF4444"} 
              />
              <Text style={[
                styles.featureStatusText,
                { color: hasFeature(feature) ? "#4ADE80" : "#EF4444" }
              ]}>
                {hasFeature(feature) ? 'Granted' : 'Denied'}
              </Text>
            </View>
          </View>
        ))}
      </GlassCard>

      {/* Actions */}
      <GlassCard style={styles.card}>
        <Text style={styles.cardTitle}>Actions</Text>
        
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => setShowPaywall(true)}
        >
          <Ionicons name="star" size={16} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Show Paywall</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={handleRestorePurchases}
          disabled={purchasesLoading}
        >
          <Ionicons name="refresh" size={16} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Restore Purchases</Text>
        </TouchableOpacity>
      </GlassCard>

      {/* Premium Gate Demo */}
      <PremiumGate
        feature="test premium feature"
        requiredTier="premium"
        fallback={
          <GlassCard style={styles.card}>
            <View style={styles.premiumGateHeader}>
              <Ionicons name="lock-closed" size={20} color="#FFD700" />
              <Text style={styles.cardTitle}>Premium Feature (Locked)</Text>
            </View>
            <Text style={styles.premiumGateText}>
              This is a premium feature that requires a subscription to access.
            </Text>
          </GlassCard>
        }
      >
        <GlassCard style={styles.card}>
          <View style={styles.premiumGateHeader}>
            <Ionicons name="star" size={20} color="#FFD700" />
            <Text style={styles.cardTitle}>Premium Feature (Unlocked)</Text>
          </View>
          <Text style={styles.premiumGateText}>
            🎉 You have access to this premium feature! This content is only visible to premium subscribers.
          </Text>
        </GlassCard>
      </PremiumGate>

      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature="test subscription flow"
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  signOutButton: {
    padding: 8,
  },
  card: {
    padding: 20,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    flex: 1,
  },
  value: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  tierValue: {
    color: '#FFD700',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingVertical: 4,
  },
  featureName: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
  },
  featureStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureStatusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 53, 0.8)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF6B35',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 12,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  premiumGateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  premiumGateText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
  },
});

export default TestSubscriptionScreen;