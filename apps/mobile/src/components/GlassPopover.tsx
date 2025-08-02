import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ViewStyle,
  Animated,
  Dimensions,
  LayoutChangeEvent,
} from 'react-native';
import { BlurView } from 'expo-blur';
import GlassCard from './GlassCard';
import {
  calculateOptimalPosition,
  GLASS_ANIMATIONS,
  Position,
  Size,
} from './utils/glassUtils';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface GlassPopoverProps {
  children: React.ReactNode;
  content: React.ReactNode;
  trigger?: 'press' | 'long-press' | 'manual';
  visible?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
  placement?: 'auto' | 'top' | 'bottom' | 'left' | 'right';
  offset?: number;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  variant?: 'light' | 'medium' | 'dark' | 'primary';
  showArrow?: boolean;
  closeOnBackdropPress?: boolean;
  animationType?: 'fade' | 'scale' | 'slide';
  disabled?: boolean;
}

const GlassPopover: React.FC<GlassPopoverProps> = ({
  children,
  content,
  trigger = 'press',
  visible: controlledVisible,
  onVisibilityChange,
  placement = 'auto',
  offset = 8,
  style,
  contentStyle,
  variant = 'medium',
  showArrow = true,
  closeOnBackdropPress = true,
  animationType = 'scale',
  disabled = false,
}) => {
  const [internalVisible, setInternalVisible] = useState(false);
  const [triggerLayout, setTriggerLayout] = useState<{
    position: Position;
    size: Size;
  } | null>(null);
  const [contentSize, setContentSize] = useState<Size>({ width: 0, height: 0 });
  const [optimalPosition, setOptimalPosition] = useState<{
    position: Position;
    arrowPosition: 'top' | 'bottom' | 'left' | 'right';
  } | null>(null);

  const triggerRef = useRef<View>(null);
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.8));
  const [translateAnim] = useState(new Animated.Value(20));

  const isVisible =
    controlledVisible !== undefined ? controlledVisible : internalVisible;

  const setVisible = useCallback(
    (visible: boolean) => {
      if (controlledVisible === undefined) {
        setInternalVisible(visible);
      }
      onVisibilityChange?.(visible);
    },
    [controlledVisible, onVisibilityChange]
  );

  const measureTrigger = useCallback(() => {
    if (triggerRef.current) {
      triggerRef.current.measureInWindow((x, y, width, height) => {
        setTriggerLayout({
          position: { x, y },
          size: { width, height },
        });
      });
    }
  }, []);

  const openPopover = useCallback(() => {
    if (disabled) return;

    measureTrigger();
    setVisible(true);

    const animations: Animated.CompositeAnimation[] = [
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: GLASS_ANIMATIONS.fadeIn.duration,
        useNativeDriver: true,
      }),
    ];

    if (animationType === 'scale') {
      animations.push(
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        })
      );
    } else if (animationType === 'slide') {
      animations.push(
        Animated.timing(translateAnim, {
          toValue: 0,
          duration: GLASS_ANIMATIONS.slideIn.duration,
          useNativeDriver: true,
        })
      );
    }

    Animated.parallel(animations).start();
  }, [
    disabled,
    measureTrigger,
    setVisible,
    fadeAnim,
    scaleAnim,
    translateAnim,
    animationType,
  ]);

  const closePopover = useCallback(() => {
    const animations: Animated.CompositeAnimation[] = [
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: GLASS_ANIMATIONS.fadeOut.duration,
        useNativeDriver: true,
      }),
    ];

    if (animationType === 'scale') {
      animations.push(
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: GLASS_ANIMATIONS.fadeOut.duration,
          useNativeDriver: true,
        })
      );
    } else if (animationType === 'slide') {
      animations.push(
        Animated.timing(translateAnim, {
          toValue: 20,
          duration: GLASS_ANIMATIONS.slideOut.duration,
          useNativeDriver: true,
        })
      );
    }

    Animated.parallel(animations).start(() => {
      setVisible(false);
    });
  }, [fadeAnim, scaleAnim, translateAnim, animationType, setVisible]);

  const handleTriggerPress = useCallback(() => {
    if (trigger === 'press') {
      if (isVisible) {
        closePopover();
      } else {
        openPopover();
      }
    }
  }, [trigger, isVisible, closePopover, openPopover]);

  const handleTriggerLongPress = useCallback(() => {
    if (trigger === 'long-press') {
      openPopover();
    }
  }, [trigger, openPopover]);

  const handleBackdropPress = useCallback(() => {
    if (closeOnBackdropPress) {
      closePopover();
    }
  }, [closeOnBackdropPress, closePopover]);

  const handleContentLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = (event as any).nativeEvent.layout;
    setContentSize({ width, height });
  }, []);

  // Calculate optimal position when trigger layout or content size changes
  useEffect(() => {
    if (triggerLayout && contentSize.width > 0 && contentSize.height > 0) {
      if (placement === 'auto') {
        const calculated = calculateOptimalPosition(
          triggerLayout.position,
          triggerLayout.size,
          contentSize,
          16 // screen margin
        );
        setOptimalPosition(calculated);
      } else {
        // Manual placement logic
        let position: Position;
        let arrowPosition: 'top' | 'bottom' | 'left' | 'right';

        switch (placement) {
          case 'top':
            position = {
              x:
                triggerLayout.position.x +
                triggerLayout.size.width / 2 -
                contentSize.width / 2,
              y: triggerLayout.position.y - contentSize.height - offset,
            };
            arrowPosition = 'bottom';
            break;
          case 'bottom':
            position = {
              x:
                triggerLayout.position.x +
                triggerLayout.size.width / 2 -
                contentSize.width / 2,
              y: triggerLayout.position.y + triggerLayout.size.height + offset,
            };
            arrowPosition = 'top';
            break;
          case 'left':
            position = {
              x: triggerLayout.position.x - contentSize.width - offset,
              y:
                triggerLayout.position.y +
                triggerLayout.size.height / 2 -
                contentSize.height / 2,
            };
            arrowPosition = 'right';
            break;
          case 'right':
            position = {
              x: triggerLayout.position.x + triggerLayout.size.width + offset,
              y:
                triggerLayout.position.y +
                triggerLayout.size.height / 2 -
                contentSize.height / 2,
            };
            arrowPosition = 'left';
            break;
          default:
            position = { x: 0, y: 0 };
            arrowPosition = 'top';
        }

        // Clamp to screen bounds
        position.x = Math.max(
          16,
          Math.min(SCREEN_WIDTH - contentSize.width - 16, position.x)
        );
        position.y = Math.max(
          16,
          Math.min(SCREEN_HEIGHT - contentSize.height - 16, position.y)
        );

        setOptimalPosition({ position, arrowPosition });
      }
    }
  }, [triggerLayout, contentSize, placement, offset]);

  const getArrowStyle = (
    arrowPosition: 'top' | 'bottom' | 'left' | 'right'
  ) => {
    const arrowSize = 8;
    const baseStyle = {
      position: 'absolute' as const,
      width: 0,
      height: 0,
      backgroundColor: 'transparent',
      borderStyle: 'solid' as const,
    };

    switch (arrowPosition) {
      case 'top':
        return {
          ...baseStyle,
          top: -arrowSize,
          left: '50%',
          marginLeft: -arrowSize,
          borderLeftWidth: arrowSize,
          borderRightWidth: arrowSize,
          borderBottomWidth: arrowSize,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: 'rgba(255, 255, 255, 0.2)',
        };
      case 'bottom':
        return {
          ...baseStyle,
          bottom: -arrowSize,
          left: '50%',
          marginLeft: -arrowSize,
          borderLeftWidth: arrowSize,
          borderRightWidth: arrowSize,
          borderTopWidth: arrowSize,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: 'rgba(255, 255, 255, 0.2)',
        };
      case 'left':
        return {
          ...baseStyle,
          left: -arrowSize,
          top: '50%',
          marginTop: -arrowSize,
          borderTopWidth: arrowSize,
          borderBottomWidth: arrowSize,
          borderRightWidth: arrowSize,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          borderRightColor: 'rgba(255, 255, 255, 0.2)',
        };
      case 'right':
        return {
          ...baseStyle,
          right: -arrowSize,
          top: '50%',
          marginTop: -arrowSize,
          borderTopWidth: arrowSize,
          borderBottomWidth: arrowSize,
          borderLeftWidth: arrowSize,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
          borderLeftColor: 'rgba(255, 255, 255, 0.2)',
        };
      default:
        return baseStyle;
    }
  };

  const getAnimatedStyle = () => {
    const baseStyle = {
      opacity: fadeAnim,
    };

    if (animationType === 'scale') {
      return {
        ...baseStyle,
        transform: [{ scale: scaleAnim }],
      };
    } else if (animationType === 'slide') {
      const translateDirection =
        optimalPosition?.arrowPosition === 'top' ? -1 : 1;
      return {
        ...baseStyle,
        transform: [
          { translateY: Animated.multiply(translateAnim, translateDirection) },
        ],
      };
    }

    return baseStyle;
  };

  // Effect to handle controlled visibility changes
  useEffect(() => {
    if (controlledVisible !== undefined) {
      if (controlledVisible && !isVisible) {
        openPopover();
      } else if (!controlledVisible && isVisible) {
        closePopover();
      }
    }
  }, [controlledVisible, isVisible, openPopover, closePopover]);

  return (
    <>
      <View ref={triggerRef} style={style}>
        <TouchableOpacity
          onPress={handleTriggerPress}
          onLongPress={handleTriggerLongPress}
          disabled={disabled}
          activeOpacity={0.7}
        >
          {children}
        </TouchableOpacity>
      </View>

      <Modal
        visible={isVisible}
        transparent
        animationType="none"
        onRequestClose={closePopover}
      >
        <Pressable style={styles.modalOverlay} onPress={handleBackdropPress}>
          <BlurView intensity={10} style={styles.modalOverlay}>
            {optimalPosition && (
              <AnimatedView
                style={[
                  styles.popoverContainer,
                  {
                    left: optimalPosition.position.x,
                    top: optimalPosition.position.y,
                  },
                  getAnimatedStyle(),
                ]}
                onLayout={handleContentLayout}
              >
                <Pressable onPress={e => e.stopPropagation()}>
                  <GlassCard
                    variant={variant}
                    depth={4}
                    style={[styles.popoverContent, contentStyle]}
                  >
                    {showArrow && (
                      <View
                        style={getArrowStyle(optimalPosition.arrowPosition)}
                      />
                    )}
                    {content}
                  </GlassCard>
                </Pressable>
              </AnimatedView>
            )}
          </BlurView>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  popoverContainer: {
    position: 'absolute',
    zIndex: 1000,
  },
  popoverContent: {
    minWidth: 100,
    maxWidth: 300,
    padding: 12,
  },
});

export default GlassPopover;
