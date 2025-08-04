import React, { useEffect } from 'react';
import {
  StyleSheet,
  ViewStyle,
  StatusBar,
  Platform,
  Dimensions,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useBackground,
  AnimatedBackgroundGradient,
} from '../../../contexts/Background.context';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface GlassSafeAreaViewProps {
  children: React.ReactNode;
  style?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  statusBarStyle?: 'light-content' | 'dark-content';
  statusBarBackgroundColor?: string;
  statusBarTranslucent?: boolean;
  extendBackground?: boolean;
  animated?: boolean;
  testID?: string;
}

const GlassSafeAreaView: React.FC<GlassSafeAreaViewProps> = ({
  children,
  style,
  edges = ['top', 'bottom', 'left', 'right'],
  statusBarStyle = 'light-content',
  statusBarBackgroundColor = 'transparent',
  statusBarTranslucent = true,
  extendBackground = true,
  animated = true,
  testID,
}) => {
  const { currentGradient, isTransitioning } = useBackground();
  const fadeAnim = useSharedValue(1);

  // Move animated style to component level
  const fadeStyle = useAnimatedStyle(
    () => ({
      opacity: animated ? fadeAnim.value : 1,
    }),
    [animated, fadeAnim]
  );

  // Animated styles for gradient transitions
  const previousGradientStyle = useAnimatedStyle(() => {
    'worklet';
    const animatedGradient = currentGradient as AnimatedBackgroundGradient;
    if (animatedGradient.animationProgress) {
      return {
        opacity: interpolate(
          animatedGradient.animationProgress.value,
          [0, 1],
          [1, 0]
        ),
      };
    }
    return { opacity: 1 };
  }, [currentGradient]);

  const newGradientStyle = useAnimatedStyle(() => {
    'worklet';
    const animatedGradient = currentGradient as AnimatedBackgroundGradient;
    if (animatedGradient.animationProgress) {
      return {
        opacity: interpolate(
          animatedGradient.animationProgress.value,
          [0, 1],
          [0, 1]
        ),
      };
    }
    return { opacity: 1 };
  }, [currentGradient]);

  // Handle animated gradient transitions
  useEffect(() => {
    if (animated && isTransitioning) {
      fadeAnim.value = withTiming(0.9, { duration: 150 }, () => {
        'worklet';
        fadeAnim.value = withTiming(1, { duration: 150 });
      });
    }
  }, [isTransitioning, fadeAnim, animated]);

  const renderBackground = () => {
    if (!extendBackground) {
      return null;
    }

    const animatedGradient = currentGradient as AnimatedBackgroundGradient;

    // If we have animation data, render animated gradient
    if (
      animated &&
      animatedGradient.animationProgress &&
      animatedGradient.previousColors
    ) {
      return (
        <Animated.View style={styles.backgroundContainer}>
          {/* Previous gradient (fading out) */}
          <Animated.View style={[styles.background, previousGradientStyle]}>
            <LinearGradient
              colors={animatedGradient.previousColors}
              start={currentGradient.start}
              end={currentGradient.end}
              style={styles.background}
            />
          </Animated.View>
          {/* New gradient (fading in) */}
          <Animated.View style={[styles.background, newGradientStyle]}>
            <LinearGradient
              colors={currentGradient.colors}
              start={currentGradient.start}
              end={currentGradient.end}
              style={styles.background}
            />
          </Animated.View>
        </Animated.View>
      );
    }

    // Static gradient
    return (
      <Animated.View style={[styles.backgroundContainer, fadeStyle]}>
        <LinearGradient
          colors={currentGradient.colors}
          start={currentGradient.start}
          end={currentGradient.end}
          style={styles.background}
        />
      </Animated.View>
    );
  };

  // Glass overlay for safe area insets
  const renderSafeAreaOverlays = () => {
    if (!extendBackground) {
      return null;
    }

    const overlays = [];

    // Top safe area (for status bar area)
    if (edges.includes('top')) {
      overlays.push(
        <Animated.View
          key="top-overlay"
          style={[
            styles.topOverlay,
            animated ? { opacity: fadeAnim } : styles.fullOpacity,
          ]}
        >
          <LinearGradient
            colors={[
              'rgba(255, 255, 255, 0.1)',
              'rgba(255, 255, 255, 0.05)',
              'rgba(255, 255, 255, 0.0)',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.overlayGradient}
          />
        </Animated.View>
      );
    }

    // Bottom safe area (for home indicator area)
    if (edges.includes('bottom')) {
      overlays.push(
        <Animated.View
          key="bottom-overlay"
          style={[
            styles.bottomOverlay,
            animated ? { opacity: fadeAnim } : styles.fullOpacity,
          ]}
        >
          <LinearGradient
            colors={[
              'rgba(255, 255, 255, 0.0)',
              'rgba(255, 255, 255, 0.05)',
              'rgba(255, 255, 255, 0.1)',
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.overlayGradient}
          />
        </Animated.View>
      );
    }

    return overlays;
  };

  return (
    <SafeAreaView
      style={[styles.container, style]}
      edges={edges}
      testID={testID}
    >
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor={statusBarBackgroundColor}
        translucent={statusBarTranslucent}
      />

      {/* Background gradient */}
      {renderBackground()}

      {/* Safe area glass overlays */}
      {renderSafeAreaOverlays()}

      {/* Content */}
      <Animated.View
        style={[styles.content, animated && { opacity: fadeAnim }]}
      >
        {children}
      </Animated.View>
    </SafeAreaView>
  );
};

// Helper hook for accessing safe area insets with glass styling
export const useGlassSafeArea = () => {
  const statusBarHeight = StatusBar.currentHeight || 0;
  const hasNotch = Platform.OS === 'ios' && SCREEN_HEIGHT >= 812;

  return {
    top: Platform.OS === 'android' ? statusBarHeight : hasNotch ? 44 : 20,
    bottom: hasNotch ? 34 : 0,
    left: 0,
    right: 0,
  };
};

// Glass-styled status bar component
export const GlassStatusBar: React.FC<{
  style?: 'light-content' | 'dark-content';
  backgroundColor?: string;
  translucent?: boolean;
}> = ({
  style = 'light-content',
  backgroundColor = 'transparent',
  translucent = true,
}) => {
  return (
    <StatusBar
      barStyle={style}
      backgroundColor={backgroundColor}
      translucent={translucent}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50,
    zIndex: 1,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: Platform.OS === 'ios' && SCREEN_HEIGHT >= 812 ? 34 : 0,
    zIndex: 1,
  },
  overlayGradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    zIndex: 2,
  },
  fullOpacity: {
    opacity: 1,
  },
});

export default GlassSafeAreaView;
