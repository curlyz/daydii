import React, { useState, useRef } from 'react';
import { View, StyleSheet, Text, ScrollView } from 'react-native';
import PagerView from 'react-native-pager-view';
import SleepScreen from '../screens/Sleep.screen';
import FocusScreen from '../screens/Focus.screen';
import HabitScreen from '../screens/Habit.screen';
import SportScreen from '../screens/Sport.screen';
// import { useBackground } from '../contexts/Background.context';
import { useDebugLogger } from '../hooks/useDebugLogger.hook';


// Screen titles for simple header
const SCREEN_TITLES = ['Sleep', 'Focus', 'Habit', 'Sport'];
const SCREEN_SUBTITLES = [
  'Build better sleep habits',
  'Mindful productivity',
  'Build your morning routine',
  'Join sports clubs near you',
];

const SwipeNavigator: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(2); // Default to Habit
  // const { setBackground } = useBackground();
  const pagerRef = useRef<PagerView>(null);
  
  // Comprehensive debug logging
  const logger = useDebugLogger({ 
    componentName: 'SwipeNavigator',
    enableLifecycleLogging: true 
  });

  // Handle page changes - simplified
  const onPageSelected = (event: { nativeEvent: { position: number } }) => {
    const index = event.nativeEvent.position;
    const oldIndex = currentIndex;
    const screenName = SCREEN_TITLES[index];
    
    // Log navigation event with full context
    logger.logNavigation('page_selected', SCREEN_TITLES[oldIndex], screenName, {
      oldIndex,
      newIndex: index,
      timestamp: Date.now(),
      triggerSource: 'PagerView.onPageSelected',
    });
    
    setCurrentIndex(index);

    // Set background based on screen - DISABLED DUE TO CRASHES
    // This is where the crashes were happening - now we'd catch them immediately!
    // const backgrounds = ['sleep', 'focus', 'habit', 'sport'] as const;
    // logger.info('background', 'background_change_attempt', 
    //   `Would attempt background change to: ${backgrounds[index]}`, {
    //     targetBackground: backgrounds[index],
    //     source: 'SwipeNavigator.onPageSelected',
    //     disabled: true,
    //     reason: 'Disabled due to native crashes'
    //   });
    // setBackground(backgrounds[index]);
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
          <ScrollView 
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            <SleepScreen />
          </ScrollView>
        </View>
        <View key="focus" style={styles.screenContainer}>
          <ScrollView 
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            <FocusScreen />
          </ScrollView>
        </View>
        <View key="habit" style={styles.screenContainer}>
          <ScrollView 
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            <HabitScreen />
          </ScrollView>
        </View>
        <View key="sport" style={styles.screenContainer}>
          <ScrollView 
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
          >
            <SportScreen />
          </ScrollView>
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
  placeholderScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E293B',
  },
  placeholderText: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
  },
});

export default SwipeNavigator;
