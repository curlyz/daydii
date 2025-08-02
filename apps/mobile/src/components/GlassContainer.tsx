import React, { useEffect } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, { useAnimatedStyle, interpolate, useSharedValue, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useBackground,
  AnimatedBackgroundGradient,
} from '../contexts/BackgroundContext';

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

  const renderGradient = () => {
    const animatedGradient = currentGradient as AnimatedBackgroundGradient;

    // If we have animation data, render animated gradient
    if (animatedGradient.animationProgress && animatedGradient.previousColors) {
      return (
        <Animated.View style={styles.gradientContainer}>
          {/* Previous gradient (fading out) */}
          <LinearGradient
            colors={animatedGradient.previousColors}
            start={currentGradient.start || { x: 0, y: 0 }}
            end={currentGradient.end || { x: 0, y: 1 }}
            style={[
              styles.gradient,
              {
                opacity: animatedGradient.animationProgress 
                  ? interpolate(animatedGradient.animationProgress.value, [0, 1], [1, 0])
                  : 1,
              },
            ]}
          />
          {/* New gradient (fading in) */}
          <LinearGradient
            colors={currentGradient.colors}
            start={currentGradient.start || { x: 0, y: 0 }}
            end={currentGradient.end || { x: 0, y: 1 }}
            style={[
              styles.gradient,
              {
                opacity: animatedGradient.animationProgress 
                  ? interpolate(animatedGradient.animationProgress.value, [0, 1], [0, 1])
                  : 1,
              },
            ]}
          />
        </Animated.View>
      );
    }

    // Static gradient
    const fadeStyle = useAnimatedStyle(() => ({
      opacity: fadeAnim.value,
    }), [fadeAnim]);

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
