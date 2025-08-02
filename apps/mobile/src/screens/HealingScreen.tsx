import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useBackground } from '../contexts/BackgroundContext';
import { useShakeDetection } from '../hooks/useShakeDetection';
import { useNavigation } from '../navigation/SwipeNavigator';
import GlassCard from '../components/GlassCard';
import LivingGradient from '../components/LivingGradient';
import ScreenHeader from '../components/ScreenHeader';

const HealingScreen: React.FC = () => {
  // Tab navigator handles gradient changes
  const { currentGradient, setBackground } = useBackground();
  const { currentScreenIndex } = useNavigation();
  const scrollViewRef = useRef<ScrollView>(null);

  // Healing screen index is 2 (last screen)
  const HEALING_SCREEN_INDEX = 2;

  // Scroll to top when this screen becomes active
  useEffect(() => {
    if (currentScreenIndex === HEALING_SCREEN_INDEX) {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    }
  }, [currentScreenIndex]);

  // 🔥 SHAKE FOR HEALING COLORS!
  useShakeDetection({
    threshold: 1.3,
    debounce: 1200, // Slower for peaceful healing vibes
    onShake: () => {
      console.log('🌸 SHAKE in HealingScreen! New healing colors...');
      setBackground('healing');
    },
  });

  return (
    <View style={styles.container}>
      <LivingGradient gradient={currentGradient} style={styles.background} />
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader 
            title="Healing" 
            subtitle="Gentle care for your wellbeing"
          />

          <View style={styles.content}>

            <GlassCard variant="lighter" depth={3} style={styles.card}>
              <Text style={styles.cardTitle}>Mindful Moment</Text>
              <Text style={styles.cardContent}>
                Take a deep breath. You are exactly where you need to be right
                now.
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
          </View>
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
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 100,
    marginTop: 40,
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
});

export default HealingScreen;
