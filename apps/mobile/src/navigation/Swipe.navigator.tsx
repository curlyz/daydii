import React, { useState, useRef } from 'react';
import { View, StyleSheet, Dimensions, Text } from 'react-native';
import PagerView from 'react-native-pager-view';
import { AnimatedScrollView } from '../components/utils/animatedComponents';
import SleepScreen from '../screens/Sleep.screen';
import FocusScreen from '../screens/Focus.screen';
import HabitScreen from '../screens/Habit.screen';
import SportScreen from '../screens/Sport.screen';
import { useBackground } from '../contexts/Background.context';

const { height } = Dimensions.get('window');

// Screen titles for simple header
const SCREEN_TITLES = ['Sleep', 'Focus', 'Habit', 'Sport'];
const SCREEN_SUBTITLES = [
  'Build better sleep habits',
  'Mindful productivity', 
  'Build your morning routine',
  'Join sports clubs near you'
];

const SwipeNavigator: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(2); // Default to Habit
  const { setBackground } = useBackground();
  const pagerRef = useRef<PagerView>(null);

  // Handle page changes - simplified
  const onPageSelected = (event: { nativeEvent: { position: number } }) => {
    const index = event.nativeEvent.position;
    setCurrentIndex(index);
    
    // Set background based on screen
    const backgrounds = ['sleep', 'focus', 'habit', 'sport'] as const;
    setBackground(backgrounds[index]);
  };

  return (
    <View style={styles.container}>
      {/* Simple header */}
      <View style={styles.header}>
        <Text style={styles.title}>{SCREEN_TITLES[currentIndex]}</Text>
        <Text style={styles.subtitle}>{SCREEN_SUBTITLES[currentIndex]}</Text>
      </View>

      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={2}
        onPageSelected={onPageSelected}
        scrollEnabled={true}
        overdrag={true}
        offscreenPageLimit={1}
      >
        <View key="sleep" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <SleepScreen />
            </View>
          </AnimatedScrollView>
        </View>
        <View key="focus" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <FocusScreen />
            </View>
          </AnimatedScrollView>
        </View>
        <View key="habit" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <HabitScreen />
            </View>
          </AnimatedScrollView>
        </View>
        <View key="sport" style={styles.screenContainer}>
          <AnimatedScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
          >
            <View style={styles.scrollContent}>
              <SportScreen />
            </View>
          </AnimatedScrollView>
        </View>
      </PagerView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
  },
  pager: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20, // Reduced since header is separate
    minHeight: height - 120, // Account for header height
  },
});

export default SwipeNavigator;
