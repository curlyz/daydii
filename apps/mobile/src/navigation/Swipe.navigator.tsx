import React, { useState, useRef, Suspense } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import PagerView from 'react-native-pager-view';
import ScreenHeader from '../components/ui/navigation/ScreenHeader';
import { ScreenSkeleton } from '../components/ui/loading';
import {
  LazySleepScreen,
  LazyFocusScreen,
  LazyHabitScreen,
  LazySportScreen,
} from '../utils/lazyScreens';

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
  const pagerRef = useRef<PagerView>(null);

  // Simple page selection handler - no analytics bullshit
  const onPageSelected = (event: { nativeEvent: { position: number } }) => {
    const index = event.nativeEvent.position;
    setCurrentIndex(index);
  };

  // Render screen with suspense boundary
  const renderScreen = (
    ScreenComponent: React.ComponentType,
    screenIndex: number,
    screenType: 'sleep' | 'focus' | 'habit' | 'sport'
  ) => (
    <View key={screenType} style={styles.screenContainer}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        <Suspense fallback={<ScreenSkeleton screenType={screenType} />}>
          <ScreenComponent />
        </Suspense>
      </ScrollView>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={SCREEN_TITLES[currentIndex]}
        subtitle={SCREEN_SUBTITLES[currentIndex]}
      />

      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={2}
        onPageSelected={onPageSelected}
        scrollEnabled={true}
        overdrag={true}
        offscreenPageLimit={1} // Optimized for smooth swiping
        pageMargin={0} // No gaps between pages
        orientation="horizontal"
      >
        {renderScreen(LazySleepScreen, 0, 'sleep')}
        {renderScreen(LazyFocusScreen, 1, 'focus')}
        {renderScreen(LazyHabitScreen, 2, 'habit')}
        {renderScreen(LazySportScreen, 3, 'sport')}
      </PagerView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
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
});

export default SwipeNavigator;
