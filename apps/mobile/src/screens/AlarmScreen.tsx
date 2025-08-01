import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useBackground } from '../contexts/BackgroundContext';
import GlassCard, { GlassButton } from '../components/GlassCard';
import LivingGradient from '../components/LivingGradient';
import { SmartAlarmDashboard } from '../components/SmartAlarmDashboard';
import { SleepProfileSetup } from '../components/SleepProfileSetup';
import { SmartAlarmService } from '../db/services/SmartAlarmService';

const AlarmScreen: React.FC = () => {
  const { generateRandomGradient, currentGradient } = useBackground();
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  // For demo purposes - in production you'd get this from auth context
  const userId = 'demo-user-1';

  useEffect(() => {
    generateRandomGradient();
  }, [generateRandomGradient]);

  useEffect(() => {
    checkUserProfile();
  }, []);

  const checkUserProfile = async () => {
    try {
      const profile = await SmartAlarmService.getSleepProfile(userId);
      setHasProfile(!!profile);
    } catch (error) {
      console.error('Error checking sleep profile:', error);
      setHasProfile(false);
    }
  };

  const handleProfileCreated = () => {
    setHasProfile(true);
    setShowSetup(false);
  };

  const handleSetupProfile = () => {
    setShowSetup(true);
  };

  // Show loading state while checking profile
  if (hasProfile === null) {
    return (
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="light" />
          <View style={styles.loadingContainer}>
            <GlassCard variant="lighter" style={styles.loadingCard}>
              <Text style={styles.loadingText}>
                Loading your smart alarm...
              </Text>
            </GlassCard>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // Show setup screen if requested
  if (showSetup) {
    return (
      <View style={styles.container}>
        <LivingGradient gradient={currentGradient} style={styles.background} />
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="light" />
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.header}>
              <Text style={styles.title}>Smart Alarm Setup</Text>
              <Text style={styles.subtitle}>
                Personalize your sleep schedule
              </Text>
            </View>
            <SleepProfileSetup
              userId={userId}
              onProfileCreated={handleProfileCreated}
            />
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LivingGradient gradient={currentGradient} style={styles.background} />
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Smart Alarm</Text>
            <Text style={styles.subtitle}>Sleep-focused wake up system</Text>
          </View>

          {hasProfile ? (
            <SmartAlarmDashboard
              userId={userId}
              onSetupProfile={handleSetupProfile}
            />
          ) : (
            <View style={styles.content}>
              <GlassCard variant="primary" style={styles.welcomeCard}>
                <Text style={styles.welcomeTitle}>Smart Alarms</Text>
                <Text style={styles.welcomeText}>
                  Revolutionary sleep-based scheduling that adapts to your
                  lifestyle. Set sleep goals instead of rigid wake times.
                </Text>
                <View style={styles.featuresList}>
                  <Text style={styles.featureItem}>
                    • Adaptive bedtime recommendations
                  </Text>
                  <Text style={styles.featureItem}>• Sleep duration goals</Text>
                  <Text style={styles.featureItem}>
                    • Flexible weekend mode
                  </Text>
                  <Text style={styles.featureItem}>• Sleep debt tracking</Text>
                </View>
                <GlassButton
                  title="Set Up Smart Alarm"
                  variant="primary"
                  size="large"
                  onPress={handleSetupProfile}
                  style={styles.setupButton}
                />
              </GlassCard>

              {/* Legacy community and radio cards for now */}
              <GlassCard variant="default" depth={2} style={styles.card}>
                <Text style={styles.cardTitle}>Community Activities</Text>
                <Text style={styles.cardContent}>
                  Join morning activities in your area and wake up together
                </Text>
              </GlassCard>

              <GlassCard variant="default" depth={2} style={styles.card}>
                <Text style={styles.cardTitle}>Radio Stations</Text>
                <Text style={styles.cardContent}>
                  Customize your wake-up experience with your favorite stations
                </Text>
              </GlassCard>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loadingCard: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 10,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 100,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 32,
  },
  card: {
    padding: 24,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  cardContent: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  timeDisplay: {
    fontSize: 48,
    fontWeight: '300',
    color: '#FFFFFF',
    marginVertical: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  welcomeCard: {
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  featuresList: {
    alignSelf: 'stretch',
    marginBottom: 24,
  },
  featureItem: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    marginBottom: 4,
  },
  setupButton: {
    alignSelf: 'center',
    minWidth: 200,
  },
});

export default AlarmScreen;
