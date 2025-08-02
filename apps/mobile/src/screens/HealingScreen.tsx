import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import GlassCard from '../components/GlassCard';
import { PremiumGate } from '../components/PremiumGate';
import { SubscriptionStatus } from '../components/SubscriptionStatus';
import { useModalNavigation } from '../contexts/ModalNavigationContext';
import TestSubscriptionScreen from './TestSubscriptionScreen';

const HealingScreen: React.FC = () => {
  const { presentModal } = useModalNavigation();

  const showAccountSettings = () => {
    presentModal(
      <SubscriptionStatus />,
      'subscription-status'
    );
  };

  const showSubscriptionTest = () => {
    presentModal(
      <TestSubscriptionScreen />,
      'subscription-test'
    );
  };

  return (
    <View style={styles.screenContent}>
      <StatusBar style="light" />
      
      {/* Header with Account Button */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Healing</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity style={styles.debugButton} onPress={showSubscriptionTest}>
            <Ionicons name="bug-outline" size={20} color="rgba(255, 255, 255, 0.6)" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.accountButton} onPress={showAccountSettings}>
            <Ionicons name="person-circle-outline" size={24} color="rgba(255, 255, 255, 0.8)" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        <GlassCard variant="lighter" depth={3} style={styles.card}>
          <Text style={styles.cardTitle}>Mindful Moment</Text>
          <Text style={styles.cardContent}>
            Take a deep breath. You are exactly where you need to be right now.
          </Text>
          <View style={styles.breathingIndicator}>
            <Text style={styles.breathingText}>
              Breathe in... Breathe out...
            </Text>
          </View>
        </GlassCard>

        <GlassCard variant="default" depth={2} style={styles.card}>
          <Text style={styles.cardTitle}>Wellness Check</Text>
          <Text style={styles.cardContent}>
            How are you feeling today? Remember to be kind to yourself.
          </Text>
        </GlassCard>

        <GlassCard variant="default" depth={2} style={styles.card}>
          <Text style={styles.cardTitle}>Today&apos;s Intention</Text>
          <Text style={styles.cardContent}>
            &ldquo;I choose peace and allow healing into my life.&rdquo;
          </Text>
        </GlassCard>

        {/* Premium Meditation Library */}
        <PremiumGate
          feature="advanced meditation library"
          requiredTier="premium"
          fallback={
            <GlassCard variant="default" depth={2} style={styles.card}>
              <View style={styles.premiumFeatureHeader}>
                <Ionicons name="star" size={20} color="#FFD700" />
                <Text style={styles.cardTitle}>Premium Meditation Library</Text>
              </View>
              <Text style={styles.cardContent}>
                Access hundreds of guided meditations, soundscapes, and healing sessions designed by experts.
              </Text>
              <View style={styles.premiumFeatures}>
                <View style={styles.premiumFeature}>
                  <Ionicons name="checkmark-circle" size={14} color="#4ADE80" />
                  <Text style={styles.premiumFeatureText}>Guided healing sessions</Text>
                </View>
                <View style={styles.premiumFeature}>
                  <Ionicons name="checkmark-circle" size={14} color="#4ADE80" />
                  <Text style={styles.premiumFeatureText}>Nature soundscapes</Text>
                </View>
                <View style={styles.premiumFeature}>
                  <Ionicons name="checkmark-circle" size={14} color="#4ADE80" />
                  <Text style={styles.premiumFeatureText}>Personalized recommendations</Text>
                </View>
              </View>
            </GlassCard>
          }
        >
          <GlassCard variant="default" depth={2} style={styles.card}>
            <View style={styles.premiumFeatureHeader}>
              <Ionicons name="star" size={20} color="#FFD700" />
              <Text style={styles.cardTitle}>Premium Meditation Library</Text>
            </View>
            <Text style={styles.cardContent}>
              Welcome to your premium meditation library! Choose from hundreds of sessions.
            </Text>
            <View style={styles.meditationOptions}>
              <TouchableOpacity style={styles.meditationOption}>
                <Ionicons name="leaf-outline" size={16} color="#FFFFFF" />
                <Text style={styles.meditationOptionText}>5-min Stress Relief</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.meditationOption}>
                <Ionicons name="water-outline" size={16} color="#FFFFFF" />
                <Text style={styles.meditationOptionText}>Ocean Waves</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.meditationOption}>
                <Ionicons name="moon-outline" size={16} color="#FFFFFF" />
                <Text style={styles.meditationOptionText}>Sleep Stories</Text>
              </TouchableOpacity>
            </View>
          </GlassCard>
        </PremiumGate>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  debugButton: {
    padding: 8,
  },
  accountButton: {
    padding: 8,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  card: {
    padding: 24,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  cardContent: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  breathingIndicator: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  breathingText: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  premiumFeatureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  premiumFeatures: {
    marginTop: 16,
    gap: 8,
  },
  premiumFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  premiumFeatureText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    flex: 1,
  },
  meditationOptions: {
    marginTop: 16,
    gap: 8,
  },
  meditationOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  meditationOptionText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
});

export default HealingScreen;
