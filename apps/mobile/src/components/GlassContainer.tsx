import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useBackground,
  AnimatedBackgroundGradient,
} from '../contexts/BackgroundContext';

import { AnimatedView } from './utils/animatedComponents';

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
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // Handle animated gradient transitions
  useEffect(() => {
    if (isTransitioning) {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.8,
          duration: 150,
          useNativeDriver: false,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [isTransitioning, fadeAnim]);

  const renderGradient = () => {
    const animatedGradient = currentGradient as AnimatedBackgroundGradient;

    // If we have animation data, render animated gradient
    if (animatedGradient.animationProgress && animatedGradient.previousColors) {
      return (
        <AnimatedView style={styles.gradientContainer}>
          {/* Previous gradient (fading out) */}
          <LinearGradient
            colors={animatedGradient.previousColors}
            start={currentGradient.start || { x: 0, y: 0 }}
            end={currentGradient.end || { x: 0, y: 1 }}
            style={[
              styles.gradient,
              {
                opacity: animatedGradient.animationProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 0],
                }),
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
                opacity: animatedGradient.animationProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 1],
                }),
              },
            ]}
          />
        </AnimatedView>
      );
    }

    // Static gradient
    return (
      <AnimatedView style={[styles.gradientContainer, { opacity: fadeAnim }]}>
        <LinearGradient
          colors={currentGradient.colors}
          start={currentGradient.start || { x: 0, y: 0 }}
          end={currentGradient.end || { x: 0, y: 1 }}
          style={styles.gradient}
        />
      </AnimatedView>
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
