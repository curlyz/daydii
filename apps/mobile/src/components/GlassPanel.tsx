import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  PanResponder,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassVariant, GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export type GlassPanelPosition = 'left' | 'right' | 'top' | 'bottom';
export type GlassPanelSize = 'small' | 'medium' | 'large' | 'full';

export interface GlassPanelProps {
  children: React.ReactNode;
  visible: boolean;
  onClose: () => void;
  position?: GlassPanelPosition;
  size?: GlassPanelSize;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  backdropOpacity?: number;
  gestureEnabled?: boolean;
  animationDuration?: number;
  testID?: string;
}

const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  visible,
  onClose,
  position = 'right',
  size = 'medium',
  variant = 'default',
  depth = 2,
  style,
  backdropOpacity = 0.4,
  gestureEnabled = true,
  animationDuration = 300,
  testID,
}) => {
  // Animation values
  const translateValue = useRef(new Animated.Value(0)).current;
  const backdropOpacityValue = useRef(new Animated.Value(0)).current;
  const gestureState = useRef(new Animated.Value(0)).current;

  // Panel dimensions based on size and position
  const getPanelDimensions = useCallback(() => {
    const isHorizontal = position === 'left' || position === 'right';
    const screenDimension = isHorizontal ? SCREEN_WIDTH : SCREEN_HEIGHT;

    const sizeMap = {
      small: screenDimension * 0.3,
      medium: screenDimension * 0.6,
      large: screenDimension * 0.8,
      full: screenDimension,
    };

    return {
      width: isHorizontal ? sizeMap[size] : SCREEN_WIDTH,
      height: isHorizontal ? SCREEN_HEIGHT : sizeMap[size],
    };
  }, [position, size]);

  // Get hidden position for animation
  const getHiddenPosition = useCallback(() => {
    const dimensions = getPanelDimensions();

    switch (position) {
      case 'left':
        return -dimensions.width;
      case 'right':
        return dimensions.width;
      case 'top':
        return -dimensions.height;
      case 'bottom':
        return dimensions.height;
      default:
        return 0;
    }
  }, [getPanelDimensions, position]);

  // Glass styles based on variant and depth
  const getGlassStyles = (): ViewStyle => {
    const baseStyles = {
      borderRadius: 16,
      borderWidth: 1,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowRadius: 16,
      elevation: 8,
    };

    const depthStyles = {
      1: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        shadowOpacity: 0.1,
      },
      2: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        shadowOpacity: 0.15,
      },
      3: {
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderColor: 'rgba(255, 255, 255, 0.25)',
        shadowOpacity: 0.2,
      },
      4: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderColor: 'rgba(255, 255, 255, 0.3)',
        shadowOpacity: 0.25,
      },
      5: {
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderColor: 'rgba(255, 255, 255, 0.35)',
        shadowOpacity: 0.3,
      },
    };

    const variantStyles = {
      default: depthStyles[depth],
      darker: {
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        shadowOpacity: 0.3,
      },
      lighter: {
        backgroundColor: 'rgba(255, 255, 255, 0.25)',
        borderColor: 'rgba(255, 255, 255, 0.4)',
        shadowOpacity: 0.1,
      },
      subtle: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderColor: 'rgba(255, 255, 255, 0.12)',
        shadowOpacity: 0.08,
      },
      primary: {
        backgroundColor: 'rgba(59, 130, 246, 0.3)',
        borderColor: 'rgba(96, 165, 250, 0.5)',
        shadowOpacity: 0.2,
      },
    };

    return {
      ...baseStyles,
      ...variantStyles[variant],
    };
  };

  // Initialize animation values
  useEffect(() => {
    const hiddenPosition = getHiddenPosition();
    translateValue.setValue(visible ? 0 : hiddenPosition);
    backdropOpacityValue.setValue(visible ? backdropOpacity : 0);
  }, [
    backdropOpacity,
    backdropOpacityValue,
    getHiddenPosition,
    translateValue,
    visible,
  ]);

  // Handle visibility changes
  useEffect(() => {
    const hiddenPosition = getHiddenPosition();

    Animated.parallel([
      Animated.timing(translateValue, {
        toValue: visible ? 0 : hiddenPosition,
        duration: animationDuration,
        useNativeDriver: true,
      }),
      Animated.timing(backdropOpacityValue, {
        toValue: visible ? backdropOpacity : 0,
        duration: animationDuration,
        useNativeDriver: true,
      }),
    ]).start();
  }, [
    visible,
    animationDuration,
    backdropOpacity,
    backdropOpacityValue,
    getHiddenPosition,
    translateValue,
  ]);

  // Pan responder for gesture handling
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        if (!gestureEnabled) return false;
        const { dx, dy } = gestureState;
        const isHorizontal = position === 'left' || position === 'right';
        const threshold = 10;
        return isHorizontal
          ? Math.abs(dx) > threshold
          : Math.abs(dy) > threshold;
      },

      onPanResponderGrant: () => {
        gestureState.setOffset(gestureState._value);
      },

      onPanResponderMove: (evt, gestureState) => {
        const isHorizontal = position === 'left' || position === 'right';
        const delta = isHorizontal ? gestureState.dx : gestureState.dy;

        // Restrict movement direction based on panel position
        let restrictedDelta = delta;
        if (position === 'left' && delta > 0) restrictedDelta = 0;
        if (position === 'right' && delta < 0) restrictedDelta = 0;
        if (position === 'top' && delta > 0) restrictedDelta = 0;
        if (position === 'bottom' && delta < 0) restrictedDelta = 0;

        gestureState.setValue(restrictedDelta);
      },

      onPanResponderRelease: (evt, gestureState) => {
        const isHorizontal = position === 'left' || position === 'right';
        const delta = isHorizontal ? gestureState.dx : gestureState.dy;
        const velocity = isHorizontal ? gestureState.vx : gestureState.vy;

        gestureState.flattenOffset();

        const threshold = 100;
        const shouldClose =
          (position === 'left' && (delta < -threshold || velocity < -500)) ||
          (position === 'right' && (delta > threshold || velocity > 500)) ||
          (position === 'top' && (delta < -threshold || velocity < -500)) ||
          (position === 'bottom' && (delta > threshold || velocity > 500));

        if (shouldClose) {
          onClose();
        } else {
          // Snap back to original position
          Animated.spring(gestureState, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Panel positioning styles
  const getPanelPositionStyle = (): ViewStyle => {
    const dimensions = getPanelDimensions();

    const baseStyle: ViewStyle = {
      position: 'absolute',
      ...dimensions,
    };

    switch (position) {
      case 'left':
        return {
          ...baseStyle,
          left: 0,
          top: 0,
          borderTopLeftRadius: 0,
          borderBottomLeftRadius: 0,
        };
      case 'right':
        return {
          ...baseStyle,
          right: 0,
          top: 0,
          borderTopRightRadius: 0,
          borderBottomRightRadius: 0,
        };
      case 'top':
        return {
          ...baseStyle,
          top: 0,
          left: 0,
          borderTopLeftRadius: 0,
          borderTopRightRadius: 0,
        };
      case 'bottom':
        return {
          ...baseStyle,
          bottom: 0,
          left: 0,
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
        };
      default:
        return baseStyle;
    }
  };

  // Transform style for animations
  const getTransformStyle = () => {
    const isHorizontal = position === 'left' || position === 'right';

    if (isHorizontal) {
      return {
        transform: [{ translateX: Animated.add(translateValue, gestureState) }],
      };
    } else {
      return {
        transform: [{ translateY: Animated.add(translateValue, gestureState) }],
      };
    }
  };

  if (!visible && backdropOpacityValue._value === 0) {
    return null;
  }

  return (
    <View style={styles.overlay} testID={testID}>
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={onClose}>
        <AnimatedView
          style={[
            styles.backdrop,
            {
              opacity: backdropOpacityValue,
            },
          ]}
        >
          <BlurView style={styles.blurView} intensity={20} tint="dark" />
        </AnimatedView>
      </TouchableWithoutFeedback>

      {/* Panel */}
      <AnimatedView
        style={[
          styles.panel,
          getPanelPositionStyle(),
          getGlassStyles(),
          getTransformStyle(),
          style,
        ]}
        {...(gestureEnabled ? panResponder.panHandlers : {})}
      >
        {children}
      </AnimatedView>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  blurView: {
    flex: 1,
  },
  panel: {
    zIndex: 1001,
  },
});

export default GlassPanel;
