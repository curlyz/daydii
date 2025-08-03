import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useBackground } from '../contexts/Background.context';
import GlassCard from '../components/ui/layout/Card';
import LivingGradient from '../components/animations/LivingGradient.animation';
import MorningLogo from '../components/brand/MorningLogo';

const HomeScreen: React.FC = () => {
  // This will generate a new random gradient every time the screen is navigated to
  const { currentGradient } = useBackground();

  return (
    <View style={styles.container}>
      <LivingGradient gradient={currentGradient} style={styles.background} />
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="light" />
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <MorningLogo size={80} style={styles.logo} />
              <Text style={styles.title}>Good Morning!</Text>
              <Text style={styles.subtitle}>Ready to rise with purpose?</Text>
            </View>

            <GlassCard variant="lighter" depth={3} style={styles.card}>
              <Text style={styles.cardTitle}>Welcome to Rise</Text>
              <Text style={styles.cardContent}>
                Your intelligent sleep companion is here to optimize your
                circadian rhythm and transform your mornings.
              </Text>
            </GlassCard>

            <GlassCard variant="default" depth={2} style={styles.card}>
              <Text style={styles.cardTitle}>Quick Actions</Text>
              <View style={styles.actionList}>
                <View style={styles.actionItem}>
                  <Text style={styles.actionIcon}>⏰</Text>
                  <Text style={styles.actionText}>Set morning alarm</Text>
                </View>
                <View style={styles.actionItem}>
                  <Text style={styles.actionIcon}>🌱</Text>
                  <Text style={styles.actionText}>Check habit progress</Text>
                </View>
                <View style={styles.actionItem}>
                  <Text style={styles.actionIcon}>💜</Text>
                  <Text style={styles.actionText}>Start healing session</Text>
                </View>
              </View>
            </GlassCard>

            <GlassCard variant="default" depth={2} style={styles.card}>
              <Text style={styles.cardTitle}>Daily Inspiration</Text>
              <Text style={styles.cardContent}>
                {'"'}Every sunrise is an invitation to brighten someone{'"'}s
                day.{'"'}
              </Text>
              <Text style={styles.cardSubtitle}>
                Start with kindness to yourself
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
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    marginBottom: 20,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginBottom: 8,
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
  cardSubtitle: {
    fontSize: 15,
    fontWeight: '400',
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 8,
  },
  actionList: {
    gap: 16,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIcon: {
    fontSize: 18,
    width: 24,
    textAlign: 'center',
  },
  actionText: {
    fontSize: 16,
    fontWeight: '400',
    color: '#FFFFFF',
    flex: 1,
  },
});

export default HomeScreen;
