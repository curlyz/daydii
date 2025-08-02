import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useBackground } from '../contexts/BackgroundContext';
import { useShakeDetection } from '../hooks/useShakeDetection';
import GlassCard, { GlassButton } from '../components/GlassCard';
import LivingGradient from '../components/LivingGradient';
import RiseLogo from '../components/RiseLogo';
import { SmartAlarmDashboard } from '../components/SmartAlarmDashboard';
import { SleepProfileSetup } from '../components/SleepProfileSetup';
import { SmartAlarmService } from '../db/services/SmartAlarmService';

const AlarmScreen: React.FC = () => {
  // Tab navigator handles gradient changes
  const { currentGradient, setBackground } = useBackground();
  const [hasProfile, setHasProfile] = useState<boolean | null>(null);
  const [showSetup, setShowSetup] = useState(false);

  // For demo purposes - in production you'd get this from auth context
  const userId = 'demo-user-1';

  // 🔥 SHAKE FOR ALARM-THEMED COLORS!
  useShakeDetection({
    threshold: 1.5, // Slightly stronger shake for screen-level changes
    debounce: 1000,
    onShake: () => {
      console.log('⏰ SHAKE in AlarmScreen! New alarm colors...');
      setBackground('alarm'); // Always generates new random alarm-themed gradient
    },
  });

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
            <View style={styles.brandHeader}>
              <RiseLogo size={48} style={styles.logo} />
              <View style={styles.brandText}>
                <Text style={styles.title}>Rise</Text>
                <Text style={styles.subtitle}>Intelligent Sleep Companion</Text>
              </View>
            </View>
          </View>

          {hasProfile ? (
            <SmartAlarmDashboard
              userId={userId}
              onSetupProfile={handleSetupProfile}
            />
          ) : (
            <View style={styles.content}>
              <GlassCard variant="primary" style={styles.welcomeCard}>
                <Text style={styles.welcomeTitle}>Smart Sleep Alarms</Text>
                <Text style={styles.welcomeText}>
                  Set sleep goals, not rigid wake times. Get perfectly timed
                  alarms that adapt to your schedule.
                </Text>

                <View style={styles.benefitsContainer}>
                  <View style={styles.benefitItem}>
                    <Text style={styles.benefitTitle}>Smart Bedtimes</Text>
                    <Text style={styles.benefitDescription}>
                      We calculate when to sleep so you wake up fresh
                    </Text>
                  </View>

                  <View style={styles.benefitItem}>
                    <Text style={styles.benefitTitle}>Flexible Weekends</Text>
                    <Text style={styles.benefitDescription}>
                      Sleep in when you need to catch up
                    </Text>
                  </View>

                  <View style={styles.benefitItem}>
                    <Text style={styles.benefitTitle}>Adapts to You</Text>
                    <Text style={styles.benefitDescription}>
                      Gets smarter as it learns your patterns
                    </Text>
                  </View>
                </View>

                <GlassButton
                  title="Set Up Smart Alarms"
                  variant="primary"
                  size="large"
                  onPress={handleSetupProfile}
                  style={styles.setupButton}
                />

                <Text style={styles.setupHint}>Takes 30 seconds</Text>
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
    marginTop: 40,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    marginRight: 16,
  },
  brandText: {
    flex: 1,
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
    marginBottom: 4,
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
  benefitsContainer: {
    alignSelf: 'stretch',
    marginBottom: 28,
    gap: 20,
  },
  benefitItem: {
    alignItems: 'flex-start',
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.75)',
    lineHeight: 18,
  },
  setupHint: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
  },
  setupButton: {
    alignSelf: 'center',
    minWidth: 220,
    marginBottom: 8,
  },
});

export default AlarmScreen;
