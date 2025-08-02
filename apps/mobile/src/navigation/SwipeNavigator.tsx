import React, {
  useRef,
  useState,
  useCallback,
  useEffect,
  createContext,
  useContext,
} from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  Vibration,
  Platform,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import PagerView, {
  PagerViewOnPageSelectedEvent,
} from 'react-native-pager-view';
import { useBackground } from '../contexts/BackgroundContext';
import LivingGradient from '../components/LivingGradient';
import CollapsibleHeader from '../components/CollapsibleHeader';
import SleepScreen from '../screens/SleepScreen';
import HabitScreen from '../screens/HabitScreen';
import HealingScreen from '../screens/HealingScreen';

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
    gradient: ['#FF6B35', '#F16529'],
    backgroundType: 'sleep' as const,
    description: 'Train your sleep habits',
    shortName: 'Sleep',
    title: 'Sleep',
    subtitle: 'Build better sleep habits',
    hapticPattern: [5],
  },
  {
    name: 'Habit',
    component: HabitScreen,
    gradient: ['#059669', '#10B981'],
    backgroundType: 'habit' as const,
    description: 'Build momentum',
    shortName: 'Habit',
    title: 'Habit',
    subtitle: 'Build your morning routine',
    hapticPattern: [10],
    isDefault: true,
  },
  {
    name: 'Healing',
    component: HealingScreen,
    gradient: ['#7c3aed', '#8b5cf6'],
    backgroundType: 'healing' as const,
    description: 'Find peace',
    shortName: 'Healing',
    title: 'Healing',
    subtitle: 'Gentle care for your wellbeing',
    hapticPattern: [15],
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

  // Scroll tracking for collapsible header
  const scrollY = useRef(new Animated.Value(0)).current;

  // Animation values for ambient UI
  const dotsOpacity = useRef(new Animated.Value(0.8)).current;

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

      // Haptic feedback
      if (Platform.OS === 'ios') {
        Vibration.vibrate(screen.hapticPattern);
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
        {/* Full-screen background gradient */}
        <LivingGradient gradient={currentGradient} style={styles.background} />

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
                        { useNativeDriver: false }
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
