import React, { useState, useRef, useEffect, Suspense } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import PagerView from 'react-native-pager-view';
import ScreenHeader from '../components/ui/navigation/ScreenHeader';
import { ScreenSkeleton } from '../components/ui/loading';
// import { useBackground } from '../contexts/Background.context';
import { useDebugLogger } from '../hooks/useDebugLogger.hook';
import {
  LazySleepScreen,
  LazyFocusScreen,
  LazyHabitScreen,
  LazySportScreen,
  preloadAdjacentScreens,
  preloadInitialScreens,
} from '../utils/lazyScreens';
import { usePerformanceMonitor } from '../utils/performanceMonitor';
import {
  learnNavigationPattern,
  getPredictedScreens,
} from '../utils/intelligentPreloading';
import { logNavigationPerformanceReport } from '../utils/navigationPerformanceDashboard';
import { logger } from '@/services/logger';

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
  const [loadedScreens, setLoadedScreens] = useState<Set<number>>(new Set([2])); // Track loaded screens
  // const { setBackground } = useBackground();
  const pagerRef = useRef<PagerView>(null);
  const previousIndexRef = useRef(2); // Track previous index for pattern learning

  // Minimal debug logging for performance
  const logger = useDebugLogger({
    componentName: 'SwipeNavigator',
    enableLifecycleLogging: false, // Disabled for performance
  });

  // Lightweight performance monitoring
  const { trackNavigation, trackNavigationLightweight, logPerformanceReport } =
    usePerformanceMonitor();

  // Optimized initialization with minimal logging
  useEffect(() => {
    // Fast preloading without heavy logging
    preloadInitialScreens();
    preloadAdjacentScreens(currentIndex);

    // Performance report only in dev, less frequent
    if (__DEV__) {
      const reportInterval = setInterval(() => {
        logPerformanceReport();
        // Also log comprehensive dashboard every 10 minutes
        if (Date.now() % 600000 < 300000) {
          // Roughly every other interval
          logNavigationPerformanceReport();
        }
      }, 300000); // 5 minutes

      return () => clearInterval(reportInterval);
    }
  }, [logPerformanceReport, currentIndex]);

  // Lightweight performance tracking
  const trackScreenLoadTime = (
    screenIndex: number,
    startTime: number,
    wasPreloaded: boolean
  ) => {
    const loadTime = Date.now() - startTime;
    const screenName = SCREEN_TITLES[screenIndex];

    // Use lightweight tracking to avoid blocking UI
    trackNavigationLightweight(screenName, loadTime, wasPreloaded);
  };

  // Optimized page selection handler with intelligent preloading
  const onPageSelected = (event: { nativeEvent: { position: number } }) => {
    const index = event.nativeEvent.position;
    const startTime = Date.now();
    const wasPreloaded = loadedScreens.has(index);
    const previousIndex = previousIndexRef.current;

    // Learn navigation pattern for intelligent preloading
    if (previousIndex !== index) {
      learnNavigationPattern(previousIndex, index);
    }

    // Update state immediately for smooth transitions
    setCurrentIndex(index);
    setLoadedScreens(prev => new Set(prev).add(index));
    previousIndexRef.current = index;

    // Async operations to avoid blocking UI
    requestAnimationFrame(() => {
      // Use intelligent preloading based on user patterns
      preloadAdjacentScreens(index);

      // Track performance only if screen wasn't preloaded
      if (!wasPreloaded) {
        trackScreenLoadTime(index, startTime, wasPreloaded);
      }

      // Debug: Log predictions in development
      if (__DEV__) {
        const predictions = getPredictedScreens(index);
        if (predictions.length > 0) {
          logger.debug(`🔮 Predictions from screen ${index}`, {
            predictions: predictions.map(p => ({
              screen: SCREEN_TITLES[p.index],
              confidence: Math.round(p.confidence * 100),
            })),
          });
        }
      }
    });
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
