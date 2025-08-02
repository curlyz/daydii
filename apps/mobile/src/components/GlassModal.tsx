import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ViewStyle,
  Animated,
  Dimensions,
  TouchableWithoutFeedback,
  Modal,
  PanResponder,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassVariant, GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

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
  const scaleValue = useRef(new Animated.Value(0)).current;
  const translateYValue = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const opacityValue = useRef(new Animated.Value(0)).current;
  const backdropOpacityValue = useRef(new Animated.Value(0)).current;
  const swipeValue = useRef(new Animated.Value(0)).current;

  // Modal dimensions based on size
  const getModalDimensions = () => {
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

  // Glass styles based on variant and depth
  const getGlassStyles = (): ViewStyle => {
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
    };

    return {
      ...baseStyles,
      ...variantStyles[variant],
    };
  };

  // Pan responder for swipe to close
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        if (!swipeToClose) return false;
        return Math.abs(gestureState.dy) > 10;
      },

      onPanResponderGrant: () => {
        swipeValue.setOffset(swipeValue._value);
      },

      onPanResponderMove: (evt, gestureState) => {
        // Only allow downward swipes
        const deltaY = Math.max(0, gestureState.dy);
        swipeValue.setValue(deltaY);
      },

      onPanResponderRelease: (evt, gestureState) => {
        swipeValue.flattenOffset();

        const threshold = 100;
        const velocity = gestureState.vy;

        if (gestureState.dy > threshold || velocity > 500) {
          // Close modal
          closeModal();
        } else {
          // Snap back
          Animated.spring(swipeValue, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  // Animation functions
  const openModal = useCallback(() => {
    const animations = [];

    // Backdrop animation
    animations.push(
      Animated.timing(backdropOpacityValue, {
        toValue: backdropOpacity,
        duration: animationDuration,
        useNativeDriver: true,
      })
    );

    // Modal animations based on type
    switch (animationType) {
      case 'scale':
        scaleValue.setValue(0.7);
        opacityValue.setValue(0);
        animations.push(
          Animated.parallel([
            Animated.spring(scaleValue, {
              toValue: 1,
              tension: 100,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 1,
              duration: animationDuration,
              useNativeDriver: true,
            }),
          ])
        );
        break;

      case 'slide':
        translateYValue.setValue(SCREEN_HEIGHT);
        animations.push(
          Animated.spring(translateYValue, {
            toValue: 0,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          })
        );
        break;

      case 'fade':
        opacityValue.setValue(0);
        animations.push(
          Animated.timing(opacityValue, {
            toValue: 1,
            duration: animationDuration,
            useNativeDriver: true,
          })
        );
        break;
    }

    Animated.parallel(animations).start();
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
    const animations = [];

    // Backdrop animation
    animations.push(
      Animated.timing(backdropOpacityValue, {
        toValue: 0,
        duration: animationDuration * 0.8,
        useNativeDriver: true,
      })
    );

    // Modal animations based on type
    switch (animationType) {
      case 'scale':
        animations.push(
          Animated.parallel([
            Animated.timing(scaleValue, {
              toValue: 0.7,
              duration: animationDuration * 0.8,
              useNativeDriver: true,
            }),
            Animated.timing(opacityValue, {
              toValue: 0,
              duration: animationDuration * 0.8,
              useNativeDriver: true,
            }),
          ])
        );
        break;

      case 'slide':
        animations.push(
          Animated.timing(translateYValue, {
            toValue: SCREEN_HEIGHT,
            duration: animationDuration * 0.8,
            useNativeDriver: true,
          })
        );
        break;

      case 'fade':
        animations.push(
          Animated.timing(opacityValue, {
            toValue: 0,
            duration: animationDuration * 0.8,
            useNativeDriver: true,
          })
        );
        break;
    }

    Animated.parallel(animations).start(() => {
      onClose();
    });
  };

  // Handle visibility changes
  useEffect(() => {
    if (visible) {
      openModal();
    }
  }, [visible, openModal]);

  // Get transform style based on animation type
  const getTransformStyle = () => {
    const transforms = [];

    switch (animationType) {
      case 'scale':
        transforms.push({ scale: scaleValue });
        break;
      case 'slide':
        transforms.push({ translateY: translateYValue });
        break;
    }

    // Add swipe transform if enabled
    if (swipeToClose) {
      transforms.push({ translateY: swipeValue });
    }

    const opacity =
      animationType === 'fade' || animationType === 'scale' ? opacityValue : 1;

    return {
      transform: transforms,
      opacity,
    };
  };

  const modalDimensions = getModalDimensions();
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
          <AnimatedView
            style={[
              styles.backdrop,
              {
                opacity: backdropOpacityValue,
              },
            ]}
          >
            <BlurView style={styles.blurView} intensity={30} tint="dark" />
          </AnimatedView>
        </TouchableWithoutFeedback>

        {/* Modal Content */}
        <View
          style={[
            styles.modalContainer,
            isFullscreen && styles.fullscreenContainer,
          ]}
        >
          <AnimatedView
            style={[
              styles.modal,
              {
                width: modalDimensions.width,
                height: modalDimensions.height,
                maxWidth: modalDimensions.maxWidth,
                maxHeight: modalDimensions.maxHeight,
              },
              getGlassStyles(),
              getTransformStyle(),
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
          </AnimatedView>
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
