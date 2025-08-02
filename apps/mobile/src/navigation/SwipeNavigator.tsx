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
import navigationPersistence, { NavigationPreferences } from '../services/NavigationPersistenceService';
import { useNavigationPreferences } from '../contexts/NavigationPreferencesContext';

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
  const [currentIndex, setCurrentIndex] = useState(2); // Default to Habit, will be overridden by persistence
  const [previousIndex, setPreviousIndex] = useState(2);
  const [isInitialized, setIsInitialized] = useState(false); // Track initialization state
  const { preferences: navigationPreferences } = useNavigationPreferences();
  const { setBackground, currentGradient } = useBackground();
  const pagerRef = useRef<PagerView>(null);
  const screenTimeTracker = useRef<{ [screenIndex: number]: number }>({});
  const screenStartTime = useRef<number>(Date.now());

  // Scroll tracking for collapsible header and particle physics
  const scrollY = useRef(new Animated.Value(0)).current;
  const [scrollVelocity, setScrollVelocity] = useState(0);
  const lastScrollY = useRef(0);
  const lastScrollTime = useRef(Date.now());

  // Scroll position persistence
  const scrollViewRefs = useRef<{ [screenIndex: number]: any }>({});
  const scrollPositions = useRef<{ [screenIndex: number]: number }>({});
  const saveScrollPositionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Animation values for ambient UI
  const dotsOpacity = useRef(new Animated.Value(0.8)).current;

  // Calculate scroll velocity for particle physics
  const calculateScrollVelocity = useCallback((y: number) => {
    const currentTime = Date.now();
    const timeDelta = currentTime - lastScrollTime.current;
    const yDelta = y - lastScrollY.current;

    // Throttle updates to prevent infinite loops with Skia particles
    if (timeDelta > 16) { // Only update if at least 16ms has passed (60fps throttling)
      const velocity = yDelta / timeDelta; // pixels per millisecond
      const frameVelocity = Math.min(Math.abs(velocity * 60), 1000); // Cap velocity and convert to pixels per frame
      
      // Only update if velocity has changed significantly to prevent infinite updates
      const velocityDiff = Math.abs(frameVelocity - scrollVelocity);
      if (velocityDiff > 5) { // Only update if change is > 5 pixels/frame
        setScrollVelocity(frameVelocity);
      }
      
      lastScrollTime.current = currentTime;
    }

    lastScrollY.current = y;
  }, [scrollVelocity]);

  // Save scroll position with debouncing
  const saveScrollPositionDebounced = useCallback((screenIndex: number, scrollY: number) => {
    if (!navigationPreferences?.autoSaveScrollPosition) return;

    // Update local tracking
    scrollPositions.current[screenIndex] = scrollY;

    // Clear existing timeout
    if (saveScrollPositionTimeoutRef.current) {
      clearTimeout(saveScrollPositionTimeoutRef.current);
    }

    // Set new timeout to save after 1 second of no scrolling
    saveScrollPositionTimeoutRef.current = setTimeout(() => {
      navigationPersistence.saveScrollPosition(screenIndex, scrollY).catch(error => {
        console.warn('Failed to save scroll position:', error);
      });
    }, 1000);
  }, [navigationPreferences]);

  // Handle scroll events for current screen
  const handleScrollEvent = useCallback((screenIndex: number, event: any) => {
    if (screenIndex !== currentIndex) return;

    const scrollY = event.nativeEvent.contentOffset.y;
    
    // Update animation value
    calculateScrollVelocity(scrollY);
    
    // Save scroll position
    saveScrollPositionDebounced(screenIndex, scrollY);
  }, [currentIndex, calculateScrollVelocity, saveScrollPositionDebounced]);

  // Initialize navigation from persistence
  useEffect(() => {
    const initializeNavigation = async () => {
      if (!navigationPreferences) return; // Wait for preferences to load

      try {
        // Determine initial screen
        let initialScreen = navigationPreferences.startScreen; // Default from preferences
        
        if (navigationPreferences.rememberLastScreen) {
          // Try to restore last visited screen
          initialScreen = await navigationPersistence.getLastScreen();
        }

        // Validate screen index
        if (initialScreen < 0 || initialScreen >= SCREEN_CONFIG.length) {
          initialScreen = navigationPreferences.startScreen;
        }

        // Set initial screen and background
        const screen = SCREEN_CONFIG[initialScreen];
        if (screen) {
          setCurrentIndex(initialScreen);
          setPreviousIndex(initialScreen);
          setBackground(screen.backgroundType);
          
          // Set pager to initial screen
          pagerRef.current?.setPageWithoutAnimation(initialScreen);
          
          // Track session start
          await navigationPersistence.trackScreenVisit(initialScreen);
          screenStartTime.current = Date.now();
        }

        setIsInitialized(true);
        console.log(`Navigation initialized to screen ${initialScreen} (${screen?.name})`);
      } catch (error) {
        console.warn('Failed to initialize navigation from persistence:', error);
        // Fallback to default
        const defaultScreen = SCREEN_CONFIG[2]; // Habit screen
        setCurrentIndex(2);
        setPreviousIndex(2);
        setBackground(defaultScreen.backgroundType);
        setIsInitialized(true);
      }
    };

    initializeNavigation();
  }, [setBackground, navigationPreferences]);

  // Load saved scroll positions on initialization
  useEffect(() => {
    const loadScrollPositions = async () => {
      if (!isInitialized || !navigationPreferences?.autoSaveScrollPosition) return;

      try {
        for (let i = 0; i < SCREEN_CONFIG.length; i++) {
          const savedPosition = await navigationPersistence.getScrollPosition(i);
          scrollPositions.current[i] = savedPosition;
        }
      } catch (error) {
        console.warn('Failed to load scroll positions:', error);
      }
    };

    loadScrollPositions();
  }, [isInitialized, navigationPreferences]);

  // Cleanup: Track final session time and save scroll position when component unmounts
  useEffect(() => {
    return () => {
      if (isInitialized) {
        const timeSpent = Math.round((Date.now() - screenStartTime.current) / 1000);
        if (timeSpent > 0) {
          // Use async but don't await since component is unmounting
          navigationPersistence.trackTimeSpent(currentIndex, timeSpent).catch(error => {
            console.warn('Failed to save final session time:', error);
          });
        }

        // Save final scroll position
        if (navigationPreferences?.autoSaveScrollPosition) {
          const currentScrollY = scrollPositions.current[currentIndex] || 0;
          if (currentScrollY > 0) {
            navigationPersistence.saveScrollPosition(currentIndex, currentScrollY).catch(error => {
              console.warn('Failed to save final scroll position:', error);
            });
          }
        }

        // Cleanup timeout
        if (saveScrollPositionTimeoutRef.current) {
          clearTimeout(saveScrollPositionTimeoutRef.current);
        }
      }
    };
  }, [currentIndex, isInitialized, navigationPreferences]);

  // Handle screen changes with smooth transitions and persistence
  const handleScreenChange = useCallback(
    async (index: number) => {
      if (index < 0 || index >= SCREEN_CONFIG.length) return;
      if (!isInitialized) return; // Don't track during initialization

      const screen = SCREEN_CONFIG[index];
      if (!screen) return;

      // Track time spent on previous screen
      const timeSpent = Math.round((Date.now() - screenStartTime.current) / 1000);
      if (timeSpent > 0) {
        await navigationPersistence.trackTimeSpent(currentIndex, timeSpent);
      }

      setPreviousIndex(currentIndex);
      setCurrentIndex(index);
      setBackground(screen.backgroundType);

      // Save last screen and track analytics (async, non-blocking)
      Promise.all([
        navigationPersistence.saveLastScreen(index),
        navigationPersistence.trackScreenVisit(index),
        navigationPersistence.trackSwipe(),
      ]).catch(error => {
        console.warn('Failed to save navigation state:', error);
      });

      // Handle scroll position restoration/reset
      if (navigationPreferences?.autoSaveScrollPosition && scrollPositions.current[index] > 0) {
        // Restore saved scroll position for the new screen
        const savedPosition = scrollPositions.current[index];
        setTimeout(() => {
          const scrollView = scrollViewRefs.current[index];
          if (scrollView && scrollView.scrollTo) {
            scrollView.scrollTo({ y: savedPosition, animated: false });
            scrollY.setValue(savedPosition);
          }
        }, 100); // Small delay to ensure screen is rendered
      } else {
        // Reset scroll position to top
        scrollY.setValue(0);
        setTimeout(() => {
          const scrollView = scrollViewRefs.current[index];
          if (scrollView && scrollView.scrollTo) {
            scrollView.scrollTo({ y: 0, animated: false });
          }
        }, 100);
      }
      
      screenStartTime.current = Date.now();

      // Haptic feedback - only if enabled in preferences
      if (navigationPreferences?.hapticEnabled !== false) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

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

      console.log(`Navigated to screen ${index} (${screen.name})`);
    },
    [setBackground, dotsOpacity, currentIndex, scrollY, isInitialized, navigationPreferences]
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
            initialPage={currentIndex}
            onPageSelected={onPageSelected}
            scrollEnabled={true}
            overdrag={true}
            offscreenPageLimit={1}
          >
            {SCREEN_CONFIG.map((screen, index) => (
              <View key={screen.name} style={styles.screenContainer}>
                <Animated.ScrollView
                  ref={(ref) => {
                    if (ref) {
                      scrollViewRefs.current[index] = ref;
                    }
                  }}
                  style={styles.unifiedScrollView}
                  showsVerticalScrollIndicator={false}
                  scrollEventThrottle={16}
                  onScroll={
                    index === currentIndex
                      ? Animated.event(
                          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                          {
                            useNativeDriver: false,
                            listener: (event) => handleScrollEvent(index, event),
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
