import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useBackground } from '../contexts/BackgroundContext';
import { useShakeDetection } from '../hooks/useShakeDetection';
import GlassCard from '../components/GlassCard';

const HealingScreen: React.FC = () => {
  // Tab navigator handles gradient changes
  const { setBackground } = useBackground();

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
    <View style={styles.screenContent}>
      <StatusBar style="light" />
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
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingTop: 20,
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
});

export default HealingScreen;
