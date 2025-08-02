import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  Vibration,
  Platform,
  Text,
} from 'react-native';
import {
  PanGestureHandler,
  GestureHandlerRootView,
  State,
  HandlerStateChangeEvent,
  PanGestureHandlerEventPayload,
} from 'react-native-gesture-handler';
import PagerView, {
  PagerViewOnPageSelectedEvent,
} from 'react-native-pager-view';
import { BlurView } from 'expo-blur';
import { useBackground } from '../contexts/BackgroundContext';
import AlarmScreen from '../screens/AlarmScreen';
import HabitScreen from '../screens/HabitScreen';
import HealingScreen from '../screens/HealingScreen';

const { height } = Dimensions.get('window');

// Screen configuration for ambient navigation
const SCREEN_CONFIG = [
  {
    name: 'Alarm',
    component: AlarmScreen,
    gradient: ['#FF6B35', '#F16529'],
    backgroundType: 'alarm' as const,
    description: 'Wake up refreshed',
    shortName: 'Alarm',
    hapticPattern: [5],
  },
  {
    name: 'Habit',
    component: HabitScreen,
    gradient: ['#059669', '#10B981'],
    backgroundType: 'habit' as const,
    description: 'Build momentum',
    shortName: 'Habit',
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
    hapticPattern: [15],
  },
];

// Ambient navigation dots - minimal and elegant
const NavigationDots: React.FC<{
  currentIndex: number;
  totalScreens: number;
  opacity: Animated.Value;
}> = ({ currentIndex, totalScreens, opacity }) => {
  return (
    <Animated.View style={[styles.dotsContainer, { opacity }]}>
      <BlurView intensity={20} tint="light" style={styles.dotsBlur} />
      <View style={styles.dotsWrapper}>
        {Array.from({ length: totalScreens }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              index === currentIndex ? styles.dotActive : styles.dotInactive,
              {
                transform: [
                  {
                    scale: index === currentIndex ? 1.2 : 1,
                  },
                ],
              },
            ]}
          />
        ))}
      </View>
    </Animated.View>
  );
};

// Swipe hints that appear contextually
const SwipeHints: React.FC<{
  currentIndex: number;
  totalScreens: number;
  opacity: Animated.Value;
}> = ({ currentIndex, totalScreens, opacity }) => {
  const canSwipeLeft = currentIndex > 0;
  const canSwipeRight = currentIndex < totalScreens - 1;

  const leftScreen = canSwipeLeft ? SCREEN_CONFIG[currentIndex - 1] : null;
  const rightScreen = canSwipeRight ? SCREEN_CONFIG[currentIndex + 1] : null;

  return (
    <Animated.View style={[styles.hintsContainer, { opacity }]}>
      {/* Left hint */}
      {leftScreen && (
        <View style={styles.leftHint}>
          <BlurView intensity={15} tint="light" style={styles.hintBlur} />
          <Text style={styles.hintText}>← {leftScreen.shortName}</Text>
        </View>
      )}

      {/* Right hint */}
      {rightScreen && (
        <View style={styles.rightHint}>
          <BlurView intensity={15} tint="light" style={styles.hintBlur} />
          <Text style={styles.hintText}>{rightScreen.shortName} →</Text>
        </View>
      )}
    </Animated.View>
  );
};

// Gesture detection overlay for top area
const GestureOverlay: React.FC<{
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
  onShowHints: () => void;
  onHideHints: () => void;
}> = ({ onSwipeLeft, onSwipeRight, onShowHints, onHideHints }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const gestureStartTime = useRef<number>(0);

  const onGestureEvent = Animated.event(
    [{ nativeEvent: { translationX: translateX } }],
    { useNativeDriver: true }
  );

  const onHandlerStateChange = (
    event: HandlerStateChangeEvent<PanGestureHandlerEventPayload>
  ) => {
    const { state, translationX, velocityX } = event.nativeEvent;

    switch (state) {
      case State.BEGAN:
        gestureStartTime.current = Date.now();
        onShowHints();
        break;

      case State.ACTIVE:
        // Visual feedback during gesture
        if (Math.abs(translationX) > 30) {
          if (Platform.OS === 'ios') {
            Vibration.vibrate([2]); // Subtle feedback
          }
        }
        break;

      case State.END: {
        const gestureTime = Date.now() - gestureStartTime.current;
        const threshold = 50;
        const velocityThreshold = 500;

        if (
          (Math.abs(translationX) > threshold ||
            Math.abs(velocityX) > velocityThreshold) &&
          gestureTime > 100 // Prevent accidental swipes
        ) {
          if (translationX > 0) {
            onSwipeRight();
          } else {
            onSwipeLeft();
          }
        }

        // Reset and hide hints
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          tension: 300,
          friction: 30,
        }).start();

        setTimeout(onHideHints, 1500);
        break;
      }

      case State.CANCELLED:
      case State.FAILED:
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
        onHideHints();
        break;
    }
  };

  return (
    <PanGestureHandler
      onGestureEvent={onGestureEvent}
      onHandlerStateChange={onHandlerStateChange}
      activeOffsetX={[-15, 15]} // Horizontal detection for hints
      failOffsetY={[-30, 30]} // Less interference with vertical scrolls
    >
      <View style={styles.gestureOverlay} />
    </PanGestureHandler>
  );
};

const SwipeNavigator: React.FC = () => {
  const [currentIndex, setCurrentIndex] = useState(1); // Start with Habit
  const { setBackground } = useBackground();
  const pagerRef = useRef<PagerView>(null);

  // Animation values for ambient UI
  const dotsOpacity = useRef(new Animated.Value(0.8)).current;
  const hintsOpacity = useRef(new Animated.Value(0)).current;

  // Initialize with default screen
  useEffect(() => {
    const defaultScreen =
      SCREEN_CONFIG.find(screen => screen.isDefault) ||
      SCREEN_CONFIG[1] ||
      SCREEN_CONFIG[0];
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

      setCurrentIndex(index);
      setBackground(screen.backgroundType);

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
    [setBackground, dotsOpacity]
  );


  // Show/hide hints
  const showHints = useCallback(() => {
    Animated.timing(hintsOpacity, {
      toValue: 0.9,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [hintsOpacity]);

  const hideHints = useCallback(() => {
    Animated.timing(hintsOpacity, {
      toValue: 0,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [hintsOpacity]);

  // Handle pager view page selection
  const onPageSelected = (event: PagerViewOnPageSelectedEvent) => {
    const index = event.nativeEvent.position;
    handleScreenChange(index);
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      {/* Main content pager */}
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={1}
        onPageSelected={onPageSelected}
        scrollEnabled={true}
        overdrag={true} // Better swipe sensitivity
        offscreenPageLimit={1} // Preload adjacent screens for smoother swipes
      >
        {SCREEN_CONFIG.map(screen => (
          <View key={screen.name} style={styles.screenContainer}>
            <screen.component />
          </View>
        ))}
      </PagerView>

      {/* Ambient navigation UI */}
      <NavigationDots
        currentIndex={currentIndex}
        totalScreens={SCREEN_CONFIG.length}
        opacity={dotsOpacity}
      />

      {/* Contextual swipe hints */}
      <SwipeHints
        currentIndex={currentIndex}
        totalScreens={SCREEN_CONFIG.length}
        opacity={hintsOpacity}
      />

      {/* Gesture detection overlay - only for hints */}
      <GestureOverlay
        onSwipeLeft={() => {}} // Disable custom swipe handling
        onSwipeRight={() => {}} // Let PagerView handle swipes natively
        onShowHints={showHints}
        onHideHints={hideHints}
      />
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pager: {
    flex: 1,
  },
  screenContainer: {
    flex: 1,
  },
  // Ambient navigation dots
  dotsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 100,
  },
  dotsBlur: {
    position: 'absolute',
    left: -10,
    right: -10,
    top: -8,
    bottom: -8,
    borderRadius: 20,
  },
  dotsWrapper: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 40,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  dotActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  dotInactive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  // Swipe hints
  hintsContainer: {
    position: 'absolute',
    top: height * 0.45,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    zIndex: 100,
  },
  leftHint: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  rightHint: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  hintBlur: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  hintText: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // Gesture detection - smaller area for hints only
  gestureOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.15, // Smaller area just for showing hints
    zIndex: 99,
  },
});

export default SwipeNavigator;
