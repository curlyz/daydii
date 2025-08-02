import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePurchases } from '../contexts/PurchasesContext';
import { useUser } from '../contexts/UserContext';
import { useAuth } from '@clerk/clerk-expo';
import { PaywallModal } from './PaywallModal';
import { GlassCard } from './GlassCard';

export const SubscriptionStatus: React.FC = () => {
  const { signOut } = useAuth();
  const { subscriptionTier, hasActiveSubscription, restorePurchases, isLoading } = usePurchases();
  const { profile, subscriptionDaysRemaining } = useUser();
  const [showPaywall, setShowPaywall] = useState(false);

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out');
            }
          }
        },
      ]
    );
  };

  const handleRestorePurchases = async () => {
    try {
      await restorePurchases();
      Alert.alert('Success', 'Purchases restored successfully!');
    } catch (error) {
      Alert.alert('Error', 'Failed to restore purchases');
    }
  };

  const getTierIcon = () => {
    switch (subscriptionTier) {
      case 'pro':
        return { name: 'diamond' as const, color: '#8B5CF6' };
      case 'premium':
        return { name: 'star' as const, color: '#FFD700' };
      default:
        return { name: 'person' as const, color: 'rgba(255, 255, 255, 0.6)' };
    }
  };

  const getTierDisplayName = () => {
    switch (subscriptionTier) {
      case 'pro':
        return 'Pro Member';
      case 'premium':
        return 'Premium Member';
      default:
        return 'Free Account';
    }
  };

  const icon = getTierIcon();

  return (
    <View style={styles.container}>
      {/* User Profile Section */}
      <GlassCard style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            {profile?.avatar_url ? (
              <View style={styles.avatar}>
                {/* Avatar image would go here */}
                <Ionicons name="person" size={24} color="#FFFFFF" />
              </View>
            ) : (
              <View style={styles.avatar}>
                <Ionicons name="person" size={24} color="#FFFFFF" />
              </View>
            )}
            <View style={[styles.tierBadge, { backgroundColor: icon.color }]}>
              <Ionicons name={icon.name} size={12} color="#FFFFFF" />
            </View>
          </View>
          
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>
              {profile?.first_name && profile?.last_name 
                ? `${profile.first_name} ${profile.last_name}`
                : profile?.email || 'User'
              }
            </Text>
            <Text style={styles.userTier}>{getTierDisplayName()}</Text>
            {hasActiveSubscription && subscriptionDaysRemaining && (
              <Text style={styles.expiryText}>
                {subscriptionDaysRemaining > 0 
                  ? `${subscriptionDaysRemaining} days remaining`
                  : 'Expires soon'
                }
              </Text>
            )}
          </View>
        </View>
      </GlassCard>

      {/* Subscription Actions */}
      <GlassCard style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Subscription</Text>
        
        {hasActiveSubscription ? (
          <View style={styles.activeSubscription}>
            <View style={styles.subscriptionInfo}>
              <Ionicons name={icon.name} size={20} color={icon.color} />
              <Text style={styles.subscriptionText}>
                You have access to all {subscriptionTier} features
              </Text>
            </View>
            
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleRestorePurchases}
              disabled={isLoading}
            >
              <Ionicons name="refresh" size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Restore Purchases</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.freeAccount}>
            <Text style={styles.upgradeText}>
              Unlock premium features and enhance your daily routine
            </Text>
            
            <TouchableOpacity 
              style={styles.upgradeButton}
              onPress={() => setShowPaywall(true)}
            >
              <Ionicons name="star" size={16} color="#FFFFFF" />
              <Text style={styles.upgradeButtonText}>Upgrade to Premium</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.restoreButton}
              onPress={handleRestorePurchases}
              disabled={isLoading}
            >
              <Text style={styles.restoreButtonText}>Restore Purchases</Text>
            </TouchableOpacity>
          </View>
        )}
      </GlassCard>

      {/* Account Actions */}
      <GlassCard style={styles.actionsCard}>
        <Text style={styles.sectionTitle}>Account</Text>
        
        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={16} color="#EF4444" />
          <Text style={styles.signOutButtonText}>Sign Out</Text>
        </TouchableOpacity>
      </GlassCard>

      <PaywallModal
        visible={showPaywall}
        onClose={() => setShowPaywall(false)}
        feature="all premium features"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  profileCard: {
    padding: 20,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  userTier: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 2,
  },
  expiryText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  actionsCard: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  activeSubscription: {
    gap: 12,
  },
  subscriptionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subscriptionText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
  },
  freeAccount: {
    gap: 12,
  },
  upgradeText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
    marginBottom: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  upgradeButton: {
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
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  restoreButton: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  restoreButtonText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
  },
  signOutButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '500',
  },
});