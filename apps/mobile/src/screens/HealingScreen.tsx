import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const HealingScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.title}>Healing</Text>
          <Text style={styles.subtitle}>Gentle care for your wellbeing</Text>

          <View style={styles.card}>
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
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Morning Meditation</Text>
            <Text style={styles.duration}>5 minutes</Text>
            <Text style={styles.cardContent}>
              Start your day with clarity and intention through guided
              meditation
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Gentle Movement</Text>
            <Text style={styles.cardContent}>
              Light stretches and movement to awaken your body mindfully
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Recovery Space</Text>
            <Text style={styles.cardContent}>
              Tools and practices for emotional regulation and stress relief
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Today&apos;s Affirmation</Text>
            <Text style={styles.affirmation}>
              &ldquo;I am worthy of peace, love, and all the good things life
              has to offer&rdquo;
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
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
    color: '#1A1A1A',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 17,
    fontWeight: '400',
    color: '#6C6C70',
    marginBottom: 32,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1A1A1A',
    marginBottom: 12,
  },
  cardContent: {
    fontSize: 16,
    fontWeight: '400',
    color: '#1A1A1A',
    lineHeight: 24,
  },
  duration: {
    fontSize: 24,
    fontWeight: '300',
    color: '#2B5CE6',
    marginBottom: 8,
  },
  breathingIndicator: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    alignItems: 'center',
  },
  breathingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6C6C70',
    fontStyle: 'italic',
  },
  affirmation: {
    fontSize: 18,
    fontWeight: '500',
    color: '#2B5CE6',
    lineHeight: 26,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default HealingScreen;
