import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useBackground } from '../contexts/Background.context';
import { useShakeDetection } from '../hooks/useShakeDetection.hook';
import GlassCard, { GlassProgressBar } from '../components/ui/layout/Card';

const HabitScreen: React.FC = () => {
  // Tab navigator handles gradient changes
  const { setBackground } = useBackground();

  // 🔥 SHAKE FOR HABIT PROGRESS COLORS! - DISABLED DUE TO BACKGROUND CRASHES
  // useShakeDetection({
  //   threshold: 1.4,
  //   debounce: 900,
  //   onShake: () => {
  //     if (__DEV__)
  //       console.log('📈 SHAKE in HabitScreen! New progress colors...');
  //     setBackground('habit');
  //   },
  // });

  return (
    <View style={styles.screenContent}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <GlassCard variant="lighter" depth={3} style={styles.card}>
          <Text style={styles.cardTitle}>Today&apos;s Progress</Text>
          <View style={styles.progressContainer}>
            <Text style={styles.progressText}>3 of 5 habits completed</Text>
            <GlassProgressBar progress={0.6} style={styles.progressBar} />
          </View>
        </GlassCard>

        <GlassCard variant="default" depth={2} style={styles.card}>
          <Text style={styles.cardTitle}>Morning Routine</Text>
          <View style={styles.habitList}>
            <View style={styles.habitItem}>
              <View style={[styles.habitDot, styles.completed]} />
              <Text style={styles.habitText}>Drink water</Text>
            </View>
            <View style={styles.habitItem}>
              <View style={[styles.habitDot, styles.completed]} />
              <Text style={styles.habitText}>Stretch for 5 minutes</Text>
            </View>
            <View style={styles.habitItem}>
              <View style={[styles.habitDot, styles.completed]} />
              <Text style={styles.habitText}>Morning meditation</Text>
            </View>
            <View style={styles.habitItem}>
              <View style={styles.habitDot} />
              <Text style={styles.habitText}>Write in journal</Text>
            </View>
            <View style={styles.habitItem}>
              <View style={styles.habitDot} />
              <Text style={styles.habitText}>Plan the day</Text>
            </View>
          </View>
        </GlassCard>

        <GlassCard variant="default" depth={2} style={styles.card}>
          <Text style={styles.cardTitle}>Streak</Text>
          <Text style={styles.streakNumber}>7 days</Text>
          <Text style={styles.cardSubtitle}>Keep up the great work!</Text>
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
  cardSubtitle: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  progressContainer: {
    marginTop: 8,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  progressBar: {
    marginTop: 8,
  },
  habitList: {
    gap: 16,
  },
  habitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  habitDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  completed: {
    backgroundColor: '#30D158',
  },
  habitText: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    flex: 1,
  },
  streakNumber: {
    fontSize: 48,
    fontWeight: '300',
    color: '#FFFFFF',
    marginVertical: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
});

export default HabitScreen;
