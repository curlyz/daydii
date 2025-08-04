import React, { useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Dimensions,
  TouchableWithoutFeedback,
  Modal,
  PanResponder,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
  useAnimatedStyle,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import { GlassVariant, GlassDepth } from '../ui/forms/FormTypes';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export type GlassModalSize = 'small' | 'medium' | 'large' | 'fullscreen';
export type GlassModalAnimation = 'slide' | 'fade' | 'scale';

export interface GlassModalProps {
  children: React.ReactNode;
  visible: boolean;
  onClose: () => void;
  size?: GlassModalSize;
  variant?: GlassVariant;
  depth?: GlassDepth;
  style?: ViewStyle;
  backdropOpacity?: number;
  dismissible?: boolean;
  swipeToClose?: boolean;
  animationType?: GlassModalAnimation;
  animationDuration?: number;
  keyboardAvoidingEnabled?: boolean;
  testID?: string;
}

// Extract modal dimensions helper to reduce complexity
const getModalDimensions = (size: GlassModalSize) => {
  switch (size) {
    case 'small':
      return {
        width: SCREEN_WIDTH * 0.8,
        height: SCREEN_HEIGHT * 0.4,
        maxWidth: 320,
        maxHeight: 400,
      };
    case 'medium':
      return {
        width: SCREEN_WIDTH * 0.9,
        height: SCREEN_HEIGHT * 0.6,
        maxWidth: 400,
        maxHeight: 600,
      };
    case 'large':
      return {
        width: SCREEN_WIDTH * 0.95,
        height: SCREEN_HEIGHT * 0.8,
        maxWidth: 500,
        maxHeight: 800,
      };
    case 'fullscreen':
      return {
        width: SCREEN_WIDTH,
        height: SCREEN_HEIGHT,
        maxWidth: SCREEN_WIDTH,
        maxHeight: SCREEN_HEIGHT,
      };
    default:
      return {
        width: SCREEN_WIDTH * 0.9,
        height: SCREEN_HEIGHT * 0.6,
        maxWidth: 400,
        maxHeight: 600,
      };
  }
};

// Extract glass styles helper to reduce complexity
const getGlassStyles = (
  size: GlassModalSize,
  variant: GlassVariant,
  depth: GlassDepth
): ViewStyle => {
  const baseStyles = {
    borderRadius: size === 'fullscreen' ? 0 : 20,
    borderWidth: size === 'fullscreen' ? 0 : 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowRadius: 24,
    elevation: 16,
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
    medium: {
      backgroundColor: 'rgba(255, 255, 255, 0.15)',
      borderColor: 'rgba(255, 255, 255, 0.25)',
      shadowOpacity: 0.2,
    },
    shallow: {
      backgroundColor: 'rgba(255, 255, 255, 0.02)',
      borderColor: 'rgba(255, 255, 255, 0.05)',
      shadowOpacity: 0.05,
    },
  };

  const variantStyles = {
    default: depthStyles[depth],
    darker: {
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
      borderColor: 'rgba(255, 255, 255, 0.15)',
      shadowOpacity: 0.4,
    },
    lighter: {
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
      borderColor: 'rgba(255, 255, 255, 0.5)',
      shadowOpacity: 0.15,
    },
    subtle: {
      backgroundColor: 'rgba(255, 255, 255, 0.12)',
      borderColor: 'rgba(255, 255, 255, 0.18)',
      shadowOpacity: 0.12,
    },
    primary: {
      backgroundColor: 'rgba(59, 130, 246, 0.4)',
      borderColor: 'rgba(96, 165, 250, 0.6)',
      shadowOpacity: 0.3,
    },
    prominent: {
      backgroundColor: 'rgba(255, 255, 255, 0.45)',
      borderColor: 'rgba(255, 255, 255, 0.6)',
      shadowOpacity: 0.35,
    },
  };

  return {
    ...baseStyles,
    ...variantStyles[variant],
  };
};

// Extract pan responder creation to reduce complexity
const createPanResponder = (
  swipeToClose: boolean,
  swipeValue: Animated.SharedValue<number>,
  closeModal: () => void
) =>
  PanResponder.create({
    onMoveShouldSetPanResponder: (evt, gestureState) => {
      if (!swipeToClose) {
        return false;
      }
      return Math.abs(gestureState.dy) > 10;
    },

    onPanResponderGrant: () => {
      // No setOffset equivalent needed in reanimated v3
    },

    onPanResponderMove: (evt, gestureState) => {
      // Only allow downward swipes
      const deltaY = Math.max(0, gestureState.dy);
      swipeValue.value = deltaY;
    },

    onPanResponderRelease: (evt, gestureState) => {
      const threshold = 100;
      const velocity = gestureState.vy;

      if (gestureState.dy > threshold || velocity > 500) {
        // Close modal
        runOnJS(closeModal)();
      } else {
        // Snap back
        swipeValue.value = withSpring(0);
      }
    },
  });

const GlassModal: React.FC<GlassModalProps> = ({
  children,
  visible,
  onClose,
  size = 'medium',
  variant = 'default',
  depth = 3,
  style,
  backdropOpacity = 0.6,
  dismissible = true,
  swipeToClose = true,
  animationType = 'scale',
  animationDuration = 300,
  keyboardAvoidingEnabled = true,
  testID,
}) => {
  // Animation values
  const scaleValue = useSharedValue(0);
  const translateYValue = useSharedValue(SCREEN_HEIGHT);
  const opacityValue = useSharedValue(0);
  const backdropOpacityValue = useSharedValue(0);
  const swipeValue = useSharedValue(0);

  const panResponder = useRef(
    createPanResponder(swipeToClose, swipeValue, () => closeModal())
  ).current;

  // Animation functions
  const openModal = useCallback(() => {
    // Backdrop animation
    backdropOpacityValue.value = withTiming(backdropOpacity, {
      duration: animationDuration,
    });

    // Modal animations based on type
    switch (animationType) {
      case 'scale':
        scaleValue.value = 0.7;
        opacityValue.value = 0;
        // Run animations in parallel using reanimated v3
        scaleValue.value = withSpring(1, {
          stiffness: 100,
          damping: 8,
        });
        opacityValue.value = withTiming(1, {
          duration: animationDuration,
        });
        break;

      case 'slide':
        translateYValue.value = SCREEN_HEIGHT;
        translateYValue.value = withSpring(0, {
          stiffness: 100,
          damping: 8,
        });
        break;

      case 'fade':
        opacityValue.value = 0;
        opacityValue.value = withTiming(1, {
          duration: animationDuration,
        });
        break;
    }
  }, [
    animationType,
    animationDuration,
    backdropOpacity,
    backdropOpacityValue,
    opacityValue,
    scaleValue,
    translateYValue,
  ]);

  const closeModal = () => {
    // Backdrop animation
    backdropOpacityValue.value = withTiming(0, {
      duration: animationDuration * 0.8,
    });

    // Modal animations based on type
    switch (animationType) {
      case 'scale':
        // Run animations in parallel using reanimated v3
        scaleValue.value = withTiming(0.7, {
          duration: animationDuration * 0.8,
        });
        opacityValue.value = withTiming(
          0,
          {
            duration: animationDuration * 0.8,
          },
          () => {
            runOnJS(onClose)();
          }
        );
        break;

      case 'slide':
        translateYValue.value = withTiming(
          SCREEN_HEIGHT,
          {
            duration: animationDuration * 0.8,
          },
          () => {
            runOnJS(onClose)();
          }
        );
        break;

      case 'fade':
        opacityValue.value = withTiming(
          0,
          {
            duration: animationDuration * 0.8,
          },
          () => {
            runOnJS(onClose)();
          }
        );
        break;
    }
  };

  // Handle visibility changes
  useEffect(() => {
    if (visible) {
      openModal();
    }
  }, [visible, openModal]);

  // Animated styles using reanimated v3
  const animatedModalStyle = useAnimatedStyle(() => {
    const transforms = [];

    switch (animationType) {
      case 'scale':
        transforms.push({ scale: scaleValue.value });
        break;
      case 'slide':
        transforms.push({ translateY: translateYValue.value });
        break;
    }

    // Add swipe transform if enabled
    if (swipeToClose) {
      transforms.push({ translateY: swipeValue.value });
    }

    const opacity =
      animationType === 'fade' || animationType === 'scale'
        ? opacityValue.value
        : 1;

    return {
      transform: transforms,
      opacity,
    };
  }, [animationType, swipeToClose]);

  const animatedBackdropStyle = useAnimatedStyle(() => {
    return {
      opacity: backdropOpacityValue.value,
    };
  }, []);

  const modalDimensions = getModalDimensions(size);
  const isFullscreen = size === 'fullscreen';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={dismissible ? onClose : undefined}
      testID={testID}
    >
      <View style={styles.overlay}>
        {/* Backdrop */}
        <TouchableWithoutFeedback
          onPress={dismissible ? closeModal : undefined}
        >
          <Animated.View style={[styles.backdrop, animatedBackdropStyle]}>
            <BlurView style={styles.blurView} intensity={30} tint="dark" />
          </Animated.View>
        </TouchableWithoutFeedback>

        {/* Modal Content */}
        <View
          style={[
            styles.modalContainer,
            isFullscreen && styles.fullscreenContainer,
          ]}
        >
          <Animated.View
            style={[
              styles.modal,
              {
                width: modalDimensions.width,
                height: modalDimensions.height,
                maxWidth: modalDimensions.maxWidth,
                maxHeight: modalDimensions.maxHeight,
              },
              getGlassStyles(size, variant, depth),
              animatedModalStyle,
              style,
            ]}
            {...(swipeToClose ? panResponder.panHandlers : {})}
          >
            {keyboardAvoidingEnabled ? (
              <KeyboardAvoidingView
                style={styles.keyboardAvoidingView}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              >
                {children}
              </KeyboardAvoidingView>
            ) : (
              children
            )}
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  blurView: {
    flex: 1,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 32,
  },
  fullscreenContainer: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  modal: {
    overflow: 'hidden',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
});

export default GlassModal;
