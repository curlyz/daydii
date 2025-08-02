import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ViewStyle,
  Dimensions,
  LayoutChangeEvent,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { BlurView } from 'expo-blur';
import GlassCard from './GlassCard';
import {
  calculateOptimalPosition,
  GLASS_ANIMATIONS,
  Position,
  Size,
} from './utils/glassUtils';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface GlassTooltipProps {
  children: React.ReactNode;
  text: string;
  description?: string;
  trigger?: 'press' | 'long-press' | 'hover' | 'manual';
  visible?: boolean;
  onVisibilityChange?: (visible: boolean) => void;
  placement?: 'auto' | 'top' | 'bottom' | 'left' | 'right';
  offset?: number;
  style?: ViewStyle;
  tooltipStyle?: ViewStyle;
  variant?: 'lighter' | 'default' | 'darker' | 'primary';
  showArrow?: boolean;
  autoHide?: boolean;
  autoHideDelay?: number;
  maxWidth?: number;
  disabled?: boolean;
  icon?: React.ReactNode;
}

const GlassTooltip: React.FC<GlassTooltipProps> = ({
  children,
  text,
  description,
  trigger = 'long-press',
  visible: controlledVisible,
  onVisibilityChange,
  placement = 'auto',
  offset = 8,
  style,
  tooltipStyle,
  variant = 'darker',
  showArrow = true,
  autoHide = true,
  autoHideDelay = 3000,
  maxWidth = 250,
  disabled = false,
  icon,
}) => {
  const [internalVisible, setInternalVisible] = useState(false);
  const [triggerLayout, setTriggerLayout] = useState<{
    position: Position;
    size: Size;
  } | null>(null);
  const [tooltipSize, setTooltipSize] = useState<Size>({ width: 0, height: 0 });
  const [optimalPosition, setOptimalPosition] = useState<{
    position: Position;
    arrowPosition: 'top' | 'bottom' | 'left' | 'right';
  } | null>(null);

  const triggerRef = useRef<View>(null);
  const autoHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeAnim = useSharedValue(0);
  const scaleAnim = useSharedValue(0.8);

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

  const clearAutoHideTimeout = useCallback(() => {
    if (autoHideTimeoutRef.current) {
      clearTimeout(autoHideTimeoutRef.current);
      autoHideTimeoutRef.current = null;
    }
  }, []);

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

  const hideTooltip = useCallback(() => {
    clearAutoHideTimeout();

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: GLASS_ANIMATIONS.fadeOut.duration,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.8,
        duration: GLASS_ANIMATIONS.fadeOut.duration,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
    });
  }, [clearAutoHideTimeout, fadeAnim, scaleAnim, setVisible]);

  const showTooltip = useCallback(() => {
    if (disabled) return;

    clearAutoHideTimeout();
    measureTrigger();
    setVisible(true);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: GLASS_ANIMATIONS.fadeIn.duration,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    if (autoHide) {
      autoHideTimeoutRef.current = setTimeout(() => {
        hideTooltip();
      }, autoHideDelay);
    }
  }, [
    disabled,
    clearAutoHideTimeout,
    measureTrigger,
    setVisible,
    fadeAnim,
    scaleAnim,
    autoHide,
    autoHideDelay,
    hideTooltip,
  ]);

  const handleTriggerPress = useCallback(() => {
    if (trigger === 'press') {
      if (isVisible) {
        hideTooltip();
      } else {
        showTooltip();
      }
    }
  }, [trigger, isVisible, hideTooltip, showTooltip]);

  const handleTriggerLongPress = useCallback(() => {
    if (trigger === 'long-press') {
      showTooltip();
    }
  }, [trigger, showTooltip]);

  const handleTriggerPressIn = useCallback(() => {
    if (trigger === 'hover') {
      showTooltip();
    }
  }, [trigger, showTooltip]);

  const handleTriggerPressOut = useCallback(() => {
    if (trigger === 'hover') {
      hideTooltip();
    }
  }, [trigger, hideTooltip]);

  const handleBackdropPress = useCallback(() => {
    hideTooltip();
  }, [hideTooltip]);

  const handleTooltipLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setTooltipSize({ width, height });
  }, []);

  // Calculate optimal position when trigger layout or tooltip size changes
  useEffect(() => {
    if (triggerLayout && tooltipSize.width > 0 && tooltipSize.height > 0) {
      if (placement === 'auto') {
        const calculated = calculateOptimalPosition(
          triggerLayout.position,
          triggerLayout.size,
          tooltipSize,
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
                tooltipSize.width / 2,
              y: triggerLayout.position.y - tooltipSize.height - offset,
            };
            arrowPosition = 'bottom';
            break;
          case 'bottom':
            position = {
              x:
                triggerLayout.position.x +
                triggerLayout.size.width / 2 -
                tooltipSize.width / 2,
              y: triggerLayout.position.y + triggerLayout.size.height + offset,
            };
            arrowPosition = 'top';
            break;
          case 'left':
            position = {
              x: triggerLayout.position.x - tooltipSize.width - offset,
              y:
                triggerLayout.position.y +
                triggerLayout.size.height / 2 -
                tooltipSize.height / 2,
            };
            arrowPosition = 'right';
            break;
          case 'right':
            position = {
              x: triggerLayout.position.x + triggerLayout.size.width + offset,
              y:
                triggerLayout.position.y +
                triggerLayout.size.height / 2 -
                tooltipSize.height / 2,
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
          Math.min(SCREEN_WIDTH - tooltipSize.width - 16, position.x)
        );
        position.y = Math.max(
          16,
          Math.min(SCREEN_HEIGHT - tooltipSize.height - 16, position.y)
        );

        setOptimalPosition({ position, arrowPosition });
      }
    }
  }, [triggerLayout, tooltipSize, placement, offset]);

  const getArrowStyle = (
    arrowPosition: 'top' | 'bottom' | 'left' | 'right'
  ) => {
    const arrowSize = 6;
    const baseStyle = {
      position: 'absolute' as const,
      width: 0,
      height: 0,
      backgroundColor: 'transparent',
      borderStyle: 'solid' as const,
    };

    const arrowColor =
      variant === 'lighter'
        ? 'rgba(255, 255, 255, 0.3)'
        : variant === 'default'
          ? 'rgba(255, 255, 255, 0.2)'
          : variant === 'darker'
            ? 'rgba(0, 0, 0, 0.8)'
            : 'rgba(59, 130, 246, 0.8)';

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
          borderBottomColor: arrowColor,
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
          borderTopColor: arrowColor,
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
          borderRightColor: arrowColor,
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
          borderLeftColor: arrowColor,
        };
      default:
        return baseStyle;
    }
  };

  // Effect to handle controlled visibility changes
  useEffect(() => {
    if (controlledVisible !== undefined) {
      if (controlledVisible && !isVisible) {
        showTooltip();
      } else if (!controlledVisible && isVisible) {
        hideTooltip();
      }
    }
  }, [controlledVisible, isVisible, showTooltip, hideTooltip]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      clearAutoHideTimeout();
    };
  }, [clearAutoHideTimeout]);

  return (
    <>
      <View ref={triggerRef} style={style}>
        <TouchableOpacity
          onPress={handleTriggerPress}
          onLongPress={handleTriggerLongPress}
          onPressIn={handleTriggerPressIn}
          onPressOut={handleTriggerPressOut}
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
        onRequestClose={hideTooltip}
      >
        <Pressable style={styles.modalOverlay} onPress={handleBackdropPress}>
          <BlurView intensity={5} style={styles.modalOverlay}>
            {optimalPosition && (
              <Animated.View
                style={[
                  styles.tooltipContainer,
                  {
                    left: optimalPosition.position.x,
                    top: optimalPosition.position.y,
                    maxWidth,
                  },
                  {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }],
                  },
                ]}
                onLayout={handleTooltipLayout}
              >
                <Pressable onPress={e => e.stopPropagation()}>
                  <GlassCard
                    variant={variant}
                    depth={3}
                    style={StyleSheet.flatten([styles.tooltip, tooltipStyle])}
                  >
                    {showArrow && (
                      <View
                        style={
                          getArrowStyle(
                            optimalPosition.arrowPosition
                          ) as ViewStyle
                        }
                      />
                    )}

                    <View style={styles.tooltipContent}>
                      {icon && <View style={styles.tooltipIcon}>{icon}</View>}

                      <View style={styles.tooltipTextContainer}>
                        <Text
                          style={[
                            styles.tooltipText,
                            variant === 'darker' && styles.darkTooltipText,
                          ]}
                        >
                          {text}
                        </Text>

                        {description && (
                          <Text
                            style={[
                              styles.tooltipDescription,
                              variant === 'darker' &&
                                styles.darkTooltipDescription,
                            ]}
                          >
                            {description}
                          </Text>
                        )}
                      </View>
                    </View>
                  </GlassCard>
                </Pressable>
              </Animated.View>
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
    backgroundColor: 'transparent',
  },
  tooltipContainer: {
    position: 'absolute',
    zIndex: 1000,
  },
  tooltip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 60,
  },
  tooltipContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tooltipIcon: {
    marginRight: 8,
    marginTop: 1,
  },
  tooltipTextContainer: {
    flex: 1,
  },
  tooltipText: {
    fontSize: 14,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 18,
  },
  darkTooltipText: {
    color: 'rgba(255, 255, 255, 1)',
  },
  tooltipDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 16,
    marginTop: 2,
  },
  darkTooltipDescription: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
});

export default GlassTooltip;
