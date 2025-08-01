import React, { useEffect, useRef } from 'react';
import {
  RefreshControl,
  RefreshControlProps,
  Animated,
  View,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

export type GlassRefreshVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export interface GlassRefreshControlProps
  extends Omit<RefreshControlProps, 'colors'> {
  variant?: GlassRefreshVariant;
  showProgress?: boolean;
  animationType?: 'fade' | 'scale' | 'rotate';
  glassBackground?: boolean;
}

const VARIANT_CONFIG = {
  default: {
    colors: ['#8E8E93', '#6D6D70'],
    tintColor: '#8E8E93',
    backgroundColor: 'rgba(142, 142, 147, 0.1)',
  },
  success: {
    colors: ['#30D158', '#10B981'],
    tintColor: '#30D158',
    backgroundColor: 'rgba(48, 209, 88, 0.1)',
  },
  warning: {
    colors: ['#FF9F0A', '#FF8C00'],
    tintColor: '#FF9F0A',
    backgroundColor: 'rgba(255, 159, 10, 0.1)',
  },
  error: {
    colors: ['#FF3B30', '#DC2626'],
    tintColor: '#FF3B30',
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  info: {
    colors: ['#007AFF', '#34AADC'],
    tintColor: '#007AFF',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
  },
};

const GlassRefreshControl: React.FC<GlassRefreshControlProps> = ({
  variant = 'default',
  showProgress = true,
  animationType = 'rotate',
  glassBackground = true,
  refreshing,
  onRefresh,
  ...props
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const rotateValue = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(1)).current;
  const fadeValue = useRef(new Animated.Value(1)).current;

  const variantConfig = VARIANT_CONFIG[variant];

  useEffect(() => {
    if (refreshing) {
      // Start animations when refreshing
      switch (animationType) {
        case 'rotate':
          const rotateAnimation = Animated.loop(
            Animated.timing(rotateValue, {
              toValue: 1,
              duration: 1000,
              useNativeDriver: true,
            })
          );
          rotateAnimation.start();
          return () => rotateAnimation.stop();

        case 'scale':
          const scaleAnimation = Animated.loop(
            Animated.sequence([
              Animated.timing(scaleValue, {
                toValue: 1.2,
                duration: 500,
                useNativeDriver: true,
              }),
              Animated.timing(scaleValue, {
                toValue: 1,
                duration: 500,
                useNativeDriver: true,
              }),
            ])
          );
          scaleAnimation.start();
          return () => scaleAnimation.stop();

        case 'fade':
          const fadeAnimation = Animated.loop(
            Animated.sequence([
              Animated.timing(fadeValue, {
                toValue: 0.5,
                duration: 600,
                useNativeDriver: true,
              }),
              Animated.timing(fadeValue, {
                toValue: 1,
                duration: 600,
                useNativeDriver: true,
              }),
            ])
          );
          fadeAnimation.start();
          return () => fadeAnimation.stop();
      }
    } else {
      // Reset animations when not refreshing
      rotateValue.setValue(0);
      scaleValue.setValue(1);
      fadeValue.setValue(1);
    }
  }, [refreshing, animationType]);

  // Handle progress animation
  useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: refreshing ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [refreshing]);

  const getTransform = () => {
    const rotation = rotateValue.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });

    const transforms = [];

    if (animationType === 'rotate') {
      transforms.push({ rotate: rotation });
    }
    if (animationType === 'scale') {
      transforms.push({ scale: scaleValue });
    }

    return transforms;
  };

  const opacity = animationType === 'fade' ? fadeValue : 1;

  // Create custom refresh indicator if glass background is enabled
  const customRefreshIndicator = glassBackground ? (
    <Animated.View
      style={[
        styles.glassIndicator,
        {
          opacity: animatedValue,
          transform: getTransform(),
        },
      ]}
    >
      <LinearGradient
        colors={variantConfig.colors}
        style={styles.gradientBackground}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View
        style={[
          styles.glassOverlay,
          { backgroundColor: variantConfig.backgroundColor },
        ]}
      />
    </Animated.View>
  ) : undefined;

  return (
    <>
      <RefreshControl
        {...props}
        refreshing={refreshing}
        onRefresh={onRefresh}
        tintColor={variantConfig.tintColor}
        colors={variantConfig.colors}
        progressBackgroundColor={glassBackground ? 'transparent' : undefined}
        style={[glassBackground && styles.transparentRefresh, props.style]}
      />
      {customRefreshIndicator}
    </>
  );
};

// Specialized refresh controls
export const GlassSuccessRefresh: React.FC<
  Omit<GlassRefreshControlProps, 'variant'>
> = props => <GlassRefreshControl {...props} variant="success" />;

export const GlassErrorRefresh: React.FC<
  Omit<GlassRefreshControlProps, 'variant'>
> = props => <GlassRefreshControl {...props} variant="error" />;

export const GlassInfoRefresh: React.FC<
  Omit<GlassRefreshControlProps, 'variant'>
> = props => <GlassRefreshControl {...props} variant="info" />;

const styles = StyleSheet.create({
  transparentRefresh: {
    backgroundColor: 'transparent',
  },
  glassIndicator: {
    position: 'absolute',
    top: 60,
    left: '50%',
    width: 40,
    height: 40,
    marginLeft: -20,
    borderRadius: 20,
    overflow: 'hidden',
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  gradientBackground: {
    ...StyleSheet.absoluteFillObject,
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
  },
});

export default GlassRefreshControl;
