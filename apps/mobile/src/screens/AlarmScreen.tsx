import React, { useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { useBackground } from '../contexts/BackgroundContext';
import GlassCard from '../components/GlassCard';

const AlarmScreen: React.FC = () => {
  const { setBackground, currentGradient } = useBackground();

  useEffect(() => {
    setBackground('alarm');
  }, [setBackground]);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={currentGradient.colors}
        style={styles.background}
        start={currentGradient.start}
        end={currentGradient.end}
      />
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <Text style={styles.title}>Alarm</Text>
            <Text style={styles.subtitle}>Wake up with purpose</Text>

            <GlassCard variant="lighter" depth={3} style={styles.card}>
              <Text style={styles.cardTitle}>Next Alarm</Text>
              <Text style={styles.timeDisplay}>7:00 AM</Text>
              <Text style={styles.cardSubtitle}>Tomorrow - Custom Radio</Text>
            </GlassCard>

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
});

export default AlarmScreen;
