import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';

const AlarmScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <Text style={styles.title}>Alarm</Text>
          <Text style={styles.subtitle}>Wake up with purpose</Text>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Next Alarm</Text>
            <Text style={styles.timeDisplay}>7:00 AM</Text>
            <Text style={styles.cardSubtitle}>Tomorrow - Custom Radio</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Community Activities</Text>
            <Text style={styles.cardContent}>
              Join morning activities in your area and wake up together
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Radio Stations</Text>
            <Text style={styles.cardContent}>
              Customize your wake-up experience with your favorite stations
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
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 15,
    fontWeight: '400',
    color: '#6C6C70',
    marginTop: 4,
  },
  cardContent: {
    fontSize: 16,
    fontWeight: '400',
    color: '#1A1A1A',
    lineHeight: 24,
  },
  timeDisplay: {
    fontSize: 48,
    fontWeight: '300',
    color: '#FF6B35',
    marginVertical: 8,
  },
});

export default AlarmScreen;
