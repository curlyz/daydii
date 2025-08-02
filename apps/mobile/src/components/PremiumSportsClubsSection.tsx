import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PremiumGate } from './PremiumGate';
import { useFeatureAccess } from '../hooks/useFeatureAccess';
import { GlassCard } from './GlassCard';

interface PremiumSportsClubsSectionProps {
  children: React.ReactNode;
  clubCount?: number;
}

export const PremiumSportsClubsSection: React.FC<PremiumSportsClubsSectionProps> = ({ 
  children, 
  clubCount = 0 
}) => {
  const { hasFeature, trackFeatureUsage } = useFeatureAccess();

  React.useEffect(() => {
    trackFeatureUsage('premium_sports_clubs_view');
  }, [trackFeatureUsage]);

  const PremiumClubsFallback = () => (
    <GlassCard style={styles.fallbackCard}>
      <View style={styles.fallbackHeader}>
        <Ionicons name="star" size={24} color="#FFD700" />
        <Text style={styles.fallbackTitle}>Premium Sports Clubs</Text>
      </View>
      
      <Text style={styles.fallbackDescription}>
        Discover {clubCount > 0 ? `${clubCount} exclusive` : 'exclusive'} premium sports clubs in your area with:
      </Text>
      
      <View style={styles.featuresList}>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
          <Text style={styles.featureText}>Verified professional coaches</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
          <Text style={styles.featureText}>Premium facilities and equipment</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
          <Text style={styles.featureText}>Smaller group sizes</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
          <Text style={styles.featureText}>Advanced skill development programs</Text>
        </View>
        <View style={styles.featureItem}>
          <Ionicons name="checkmark-circle" size={16} color="#4ADE80" />
          <Text style={styles.featureText}>Priority booking and scheduling</Text>
        </View>
      </View>
    </GlassCard>
  );

  return (
    <PremiumGate
      feature="premium sports clubs"
      requiredTier="premium"
      fallback={<PremiumClubsFallback />}
    >
      {children}
    </PremiumGate>
  );
};

const styles = StyleSheet.create({
  fallbackCard: {
    margin: 16,
    padding: 20,
  },
  fallbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  fallbackTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  fallbackDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    lineHeight: 20,
    marginBottom: 16,
  },
  featuresList: {
    gap: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    flex: 1,
  },
});