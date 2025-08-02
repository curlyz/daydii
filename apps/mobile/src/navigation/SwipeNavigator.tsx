import React, {
  useRef,
  useState,
  useCallback,
  useEffect,
  createContext,
  useContext,
} from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import PagerView, {
  PagerViewOnPageSelectedEvent,
} from 'react-native-pager-view';
import * as Haptics from 'expo-haptics';
import { useBackground } from '../contexts/BackgroundContext';
import LivingGradient from '../components/LivingGradient';
import CollapsibleHeader from '../components/CollapsibleHeader';
import SwipeTrailProvider from '../components/SwipeTrailProvider';
import SleepScreen from '../screens/SleepScreen';
import FocusScreen from '../screens/FocusScreen';
import HabitScreen from '../screens/HabitScreen';
import SportScreen from '../screens/SportScreen';
import { SLEEP_GRADIENTS } from '../constants/sleepColors';

const { height } = Dimensions.get('window');

// Navigation context for screen communication
interface NavigationContextType {
  currentScreenIndex: number;
  previousScreenIndex: number;
  navigateToScreen: (index: number) => void;
  canNavigateLeft: boolean;
  canNavigateRight: boolean;
  leftScreenName?: string | undefined;
  rightScreenName?: string | undefined;
}

const NavigationContext = createContext<NavigationContextType>({
  currentScreenIndex: 1,
  previousScreenIndex: 1,
  navigateToScreen: () => {},
  canNavigateLeft: false,
  canNavigateRight: false,
});

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  return context;
};

// Screen configuration for ambient navigation
const SCREEN_CONFIG = [
  {
    name: 'Sleep',
    component: SleepScreen,
    gradient: SLEEP_GRADIENTS.peaceful, // Deep slate blue → Softer slate - Night sky calm
    backgroundType: 'sleep' as const,
    description: 'Train your sleep habits',
    shortName: 'Sleep',
    title: 'Sleep',
    subtitle: 'Build better sleep habits',
  },
  {
    name: 'Focus',
    component: FocusScreen,
    gradient: SLEEP_GRADIENTS.soothing, // Cool gray → Warmer gray - Mental clarity
    backgroundType: 'focus' as const,
    description: 'Pomodoro focus sessions',
    shortName: 'Focus',
    title: 'Focus',
    subtitle: 'Mindful productivity',
  },
  {
    name: 'Habit',
    component: HabitScreen,
    gradient: SLEEP_GRADIENTS.growth, // Perfect for growth and habits
    backgroundType: 'habit' as const,
    description: 'Build momentum',
    shortName: 'Habit',
    title: 'Habit',
    subtitle: 'Build your morning routine',
    isDefault: true,
  },
  {
    name: 'Sport',
    component: SportScreen,
    gradient: SLEEP_GRADIENTS.achievement, // Energetic but calm greens - Growth and vitality
    backgroundType: 'sport' as const,
    description: 'Find your pack',
    shortName: 'Sport',
    title: 'Sport',
    subtitle: 'Join sports clubs near you',
  },
];

// Enhanced navigation dots with particle effects
// const NavigationDots: React.FC<{
//   currentIndex: number;
//   totalScreens: number;
//   opacity: Animated.Value;
// }> = ({ currentIndex, totalScreens, opacity }) => {
//   return (
//     <Animated.View style={[styles.dotsContainer, { opacity }]}>
//       {/* Particle effects behind dots */}
//       <GlassCanvas
//         style={styles.dotsParticleCanvas}
//         particleCount={5}
//         animationType="breathing"
//         enabled={true}
//       />

//       <BlurView intensity={20} tint="light" style={styles.dotsBlur} />
//       <View style={styles.dotsWrapper}>
//         {Array.from({ length: totalScreens }).map((_, index) => (
//           <View
//             key={index}
//             style={[
//               styles.dot,
//               index === currentIndex ? styles.dotActive : styles.dotInactive,
//               {
//                 transform: [
//                   {
//                     scale: index === currentIndex ? 1.2 : 1,
//                   },
//                 ],
//               },
//             ]}
//           />
//         ))}
//       </View>
//     </Animated.View>
//   );
// };

const SwipeNavigator: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(0); // Start with Sleep
  const [previousIndex, setPreviousIndex] = useState(0);
  const { setBackground, currentGradient } = useBackground();
  const pagerRef = useRef<PagerView>(null);

  // Scroll tracking for collapsible header and particle physics
  const scrollY = useRef(new Animated.Value(0)).current;
  const [scrollVelocity, setScrollVelocity] = useState(0);
  const lastScrollY = useRef(0);
  const lastScrollTime = useRef(Date.now());

  // Animation values for ambient UI
  const dotsOpacity = useRef(new Animated.Value(0.8)).current;

  // Calculate scroll velocity for particle physics
  const calculateScrollVelocity = (y: number) => {
    const currentTime = Date.now();
    const timeDelta = currentTime - lastScrollTime.current;
    const yDelta = y - lastScrollY.current;

    if (timeDelta > 0) {
      const velocity = yDelta / timeDelta; // pixels per millisecond
      setScrollVelocity(velocity * 60); // Convert to pixels per frame (assuming 60fps)
    }

    lastScrollY.current = y;
    lastScrollTime.current = currentTime;
  };

  // Initialize with Sleep screen (first screen)
  useEffect(() => {
    const defaultScreen = SCREEN_CONFIG[0]; // Sleep screen
    if (defaultScreen) {
      setBackground(defaultScreen.backgroundType);
    }
  }, [setBackground]);

  // Handle screen changes with smooth transitions
  const handleScreenChange = useCallback(
    (index: number) => {
      if (index < 0 || index >= SCREEN_CONFIG.length) return;

      const screen = SCREEN_CONFIG[index];
      if (!screen) return;

      setPreviousIndex(currentIndex);
      setCurrentIndex(index);
      setBackground(screen.backgroundType);

      // Reset scroll position when changing screens
      scrollY.setValue(0);

      // Haptic feedback - lightest possible impact
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // Brief dots highlight
      Animated.sequence([
        Animated.timing(dotsOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(dotsOpacity, {
          toValue: 0.8,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start();
    },
    [setBackground, dotsOpacity, currentIndex, scrollY]
  );

  // Handle pager view page selection
  const onPageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    handleScreenChange(index);

    // Scroll to top when changing screens
    // Use a small delay to ensure the screen is fully rendered
    setTimeout(() => {
      // Trigger scroll to top for the new screen
      // This will be handled by individual screens listening to screen changes
    }, 100);
  };

  // Navigation function for header arrows
  const navigateToScreen = useCallback((index: number) => {
    if (index < 0 || index >= SCREEN_CONFIG.length) return;
    pagerRef.current?.setPage(index);
  }, []);

  // Navigation state for context
  const canNavigateLeft = currentIndex > 0;
  const canNavigateRight = currentIndex < SCREEN_CONFIG.length - 1;
  const leftScreenName: string | undefined = canNavigateLeft
    ? SCREEN_CONFIG[currentIndex - 1]?.shortName
    : undefined;
  const rightScreenName: string | undefined = canNavigateRight
    ? SCREEN_CONFIG[currentIndex + 1]?.shortName
    : undefined;

  const contextValue = {
    currentScreenIndex: currentIndex,
    previousScreenIndex: previousIndex,
    navigateToScreen,
    canNavigateLeft,
    canNavigateRight,
    leftScreenName,
    rightScreenName,
  };

  const currentScreen = SCREEN_CONFIG[currentIndex];

  return (
    <NavigationContext.Provider value={contextValue}>
      <GestureHandlerRootView style={styles.container}>
        <SwipeTrailProvider enabled={true}>
          {/* Full-screen background gradient */}
          <LivingGradient
            gradient={currentGradient}
            style={styles.background}
            scrollVelocity={scrollVelocity}
          />

          {/* Collapsible Header */}
          <CollapsibleHeader
            title={currentScreen?.title || 'Sleep'}
            subtitle={currentScreen?.subtitle || 'Build better sleep habits'}
            scrollY={scrollY}
          />

          {/* Main content pager with unified scrolling */}
          <PagerView
            ref={pagerRef}
            style={styles.pager}
            initialPage={0}
            onPageSelected={onPageSelected}
            scrollEnabled={true}
            overdrag={true}
            offscreenPageLimit={1}
          >
            {SCREEN_CONFIG.map((screen, index) => (
              <View key={screen.name} style={styles.screenContainer}>
                <Animated.ScrollView
                  style={styles.unifiedScrollView}
                  showsVerticalScrollIndicator={false}
                  scrollEventThrottle={16}
                  onScroll={
                    index === currentIndex
                      ? Animated.event(
                          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                          {
                            useNativeDriver: false,
                            listener: event => {
                              calculateScrollVelocity(
                                event.nativeEvent.contentOffset.y
                              );
                            },
                          }
                        )
                      : undefined
                  }
                >
                  <View style={styles.scrollContent}>
                    <screen.component />
                  </View>
                </Animated.ScrollView>
              </View>
            ))}
          </PagerView>

          {/* Ambient navigation UI */}
          {/* <NavigationDots
          currentIndex={currentIndex}
          totalScreens={SCREEN_CONFIG.length}
          opacity={dotsOpacity}
        /> */}
        </SwipeTrailProvider>
      </GestureHandlerRootView>
    </NavigationContext.Provider>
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
  pager: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  unifiedScrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 60, // Minimal space for header
    minHeight: height, // Ensure enough content to scroll
  },
});

export default SwipeNavigator;
