import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  interpolate,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useBackground,
  AnimatedBackgroundGradient,
} from '../../../contexts/Background.context';

export interface GlassContainerProps {
  children: React.ReactNode;
  style?: ViewStyle;
  statusBarStyle?: 'light-content' | 'dark-content';
  keyboardAvoidingEnabled?: boolean;
  keyboardVerticalOffset?: number;
  safeAreaEnabled?: boolean;
  testID?: string;
}

const GlassContainer: React.FC<GlassContainerProps> = ({
  children,
  style,
  statusBarStyle = 'light-content',
  keyboardAvoidingEnabled = true,
  keyboardVerticalOffset = 0,
  safeAreaEnabled = true,
  testID,
}) => {
  const { currentGradient, isTransitioning } = useBackground();
  const fadeAnim = useSharedValue(1);

  // Handle animated gradient transitions
  useEffect(() => {
    if (isTransitioning) {
      fadeAnim.value = withTiming(0.8, { duration: 150 }, () => {
        'worklet';
        fadeAnim.value = withTiming(1, { duration: 150 });
      });
    }
  }, [isTransitioning, fadeAnim]);

  // Move useAnimatedStyle outside of renderGradient to comply with React hooks rules
  const fadeStyle = useAnimatedStyle(
    () => ({
      opacity: fadeAnim.value,
    }),
    [fadeAnim]
  );

  // Create animated styles for gradient transitions (moved outside renderGradient)
  const animatedGradient = currentGradient as AnimatedBackgroundGradient;
  const previousGradientStyle = useAnimatedStyle(() => {
    'worklet';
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
  }, [animatedGradient.animationProgress]);

  const newGradientStyle = useAnimatedStyle(() => {
    'worklet';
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
  }, [animatedGradient.animationProgress]);

  const renderGradient = () => {
    // If we have animation data, render animated gradient
    if (animatedGradient.animationProgress && animatedGradient.previousColors) {
      return (
        <Animated.View style={styles.gradientContainer}>
          {/* Previous gradient (fading out) */}
          <Animated.View style={[styles.gradient, previousGradientStyle]}>
            <LinearGradient
              colors={animatedGradient.previousColors}
              start={currentGradient.start || { x: 0, y: 0 }}
              end={currentGradient.end || { x: 0, y: 1 }}
              style={styles.gradient}
            />
          </Animated.View>
          {/* New gradient (fading in) */}
          <Animated.View style={[styles.gradient, newGradientStyle]}>
            <LinearGradient
              colors={currentGradient.colors}
              start={currentGradient.start || { x: 0, y: 0 }}
              end={currentGradient.end || { x: 0, y: 1 }}
              style={styles.gradient}
            />
          </Animated.View>
        </Animated.View>
      );
    }

    // Static gradient
    return (
      <Animated.View style={[styles.gradientContainer, fadeStyle]}>
        <LinearGradient
          colors={currentGradient.colors}
          start={currentGradient.start || { x: 0, y: 0 }}
          end={currentGradient.end || { x: 0, y: 1 }}
          style={styles.gradient}
        />
      </Animated.View>
    );
  };

  const containerStyle = [
    styles.container,
    safeAreaEnabled && styles.safeAreaContainer,
    style,
  ];

  const content = (
    <View style={containerStyle} testID={testID}>
      <StatusBar
        barStyle={statusBarStyle}
        backgroundColor="transparent"
        translucent
      />
      {renderGradient()}
      <View style={styles.content}>{children}</View>
    </View>
  );

  if (keyboardAvoidingEnabled) {
    return (
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={keyboardVerticalOffset}
      >
        {content}
      </KeyboardAvoidingView>
    );
  }

  return content;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  safeAreaContainer: {
    paddingTop: StatusBar.currentHeight || 0,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  gradientContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    zIndex: 1,
  },
});

export default GlassContainer;
