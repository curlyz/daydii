import React, {
  useState,
  useCallback,
  useRef,
  useEffect,
  useMemo,
} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ViewStyle,
  Dimensions,
  PanResponder,
  PanResponderInstance,
  GestureResponderEvent,
  PanResponderGestureState,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
// import * as Haptics from 'expo-haptics'; // Currently unused
import GlassCard, { GlassVariant } from '../layout/Card';
import { GLASS_ANIMATIONS } from '../../utils/glassUtils';

// Use Animated components from react-native-reanimated

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface GlassBottomSheetProps {
  children: React.ReactNode;
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  height?: number | 'auto';
  minHeight?: number;
  maxHeight?: number;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  variant?: Exclude<GlassVariant, 'primary'>;
  showHandle?: boolean;
  closeOnBackdropPress?: boolean;
  swipeToClose?: boolean;
  snapPoints?: number[];
  onSnapPointChange?: (snapPoint: number) => void;
  enablePanDownToClose?: boolean;
  animationType?: 'slide' | 'fade';
  header?: React.ReactNode;
  footer?: React.ReactNode;
  // Enhanced features
  accessibilityLabel?: string;
  accessibilityHint?: string;
  enableKeyboardAvoidance?: boolean;
  backdropOpacity?: number;
  springConfig?: {
    tension?: number;
    friction?: number;
  };
  onDragStart?: () => void;
  onDragEnd?: () => void;
  hapticFeedback?: boolean;
}

const GlassBottomSheet: React.FC<GlassBottomSheetProps> = ({
  children,
  visible,
  onClose,
  title,
  subtitle,
  height = 'auto',
  minHeight = 200,
  maxHeight = SCREEN_HEIGHT * 0.9,
  style,
  contentStyle,
  variant = 'default',
  showHandle = true,
  closeOnBackdropPress = true,
  swipeToClose = true,
  snapPoints,
  onSnapPointChange,
  enablePanDownToClose = true,
  // animationType = 'slide', // Currently unused
  header,
  footer,
  // accessibilityLabel, // Currently unused
  // accessibilityHint, // Currently unused
  // enableKeyboardAvoidance = true, // Currently unused
  backdropOpacity = 0.5,
  // springConfig = { tension: 100, friction: 8 }, // Currently unused
  // onDragStart, // Currently unused
  // onDragEnd, // Currently unused
  // hapticFeedback = true, // Currently unused
}) => {
  const [sheetHeight, setSheetHeight] = useState(
    height === 'auto'
      ? minHeight
      : typeof height === 'number'
        ? height
        : minHeight
  );
  const [currentSnapPoint, setCurrentSnapPoint] = useState(0);

  const translateY = useSharedValue(SCREEN_HEIGHT);
  const backgroundOpacity = useSharedValue(0);
  const panResponder = useRef<PanResponderInstance | null>(null);
  const lastGestureY = useRef(0);
  const isDragging = useRef(false);
  // const keyboardHeight = useRef(new Animated.Value(0)).current; // Currently unused

  // const triggerHapticFeedback = useCallback(
  //   async (type: 'light' | 'medium' | 'heavy' = 'light') => {
  //     if (hapticFeedback) {
  //       try {
  //         switch (type) {
  //           case 'light':
  //             await Haptics.selectionAsync();
  //             break;
  //           case 'medium':
  //             await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  //             break;
  //           case 'heavy':
  //             await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  //             break;
  //         }
  //       } catch (error) {
  //         // Haptics not available
  //       }
  //     }
  //   },
  //   [hapticFeedbook]
  // );

  const effectiveSnapPoints = useMemo(
    () => snapPoints || [sheetHeight],
    [snapPoints, sheetHeight]
  );
  const closingThreshold = sheetHeight * 0.3;

  const animateIn = useCallback(() => {
    const targetY =
      SCREEN_HEIGHT - (effectiveSnapPoints[currentSnapPoint] || minHeight);

    translateY.value = withTiming(targetY, {
      duration: GLASS_ANIMATIONS.slideIn.duration,
    });
    backgroundOpacity.value = withTiming(backdropOpacity, {
      duration: GLASS_ANIMATIONS.fadeIn.duration,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveSnapPoints, currentSnapPoint, minHeight, backdropOpacity]);

  const animateOut = useCallback(() => {
    translateY.value = withTiming(
      SCREEN_HEIGHT,
      {
        duration: GLASS_ANIMATIONS.slideOut.duration,
      },
      finished => {
        if (finished) {
          runOnJS(onClose)();
        }
      }
    );
    backgroundOpacity.value = withTiming(0, {
      duration: GLASS_ANIMATIONS.fadeOut.duration,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  const snapToPoint = useCallback(
    (snapPointIndex: number) => {
      const targetY =
        SCREEN_HEIGHT - (effectiveSnapPoints[snapPointIndex] || minHeight);

      translateY.value = withSpring(targetY, {
        stiffness: 100,
        damping: 8,
      });

      setCurrentSnapPoint(snapPointIndex);
      onSnapPointChange?.(snapPointIndex);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effectiveSnapPoints, onSnapPointChange, minHeight]
  );

  const findNearestSnapPoint = useCallback(
    (currentY: number): number => {
      const currentHeight = SCREEN_HEIGHT - currentY;
      let nearestIndex = 0;
      let minDifference = Math.abs(
        (effectiveSnapPoints[0] || minHeight) - currentHeight
      );

      effectiveSnapPoints.forEach((point, index) => {
        const difference = Math.abs(point - currentHeight);
        if (difference < minDifference) {
          minDifference = difference;
          nearestIndex = index;
        }
      });

      return nearestIndex;
    },
    [effectiveSnapPoints, minHeight]
  );

  const handlePanResponderGrant = useCallback(() => {
    isDragging.current = true;
    lastGestureY.current = 0;
  }, []);

  const handlePanResponderMove = useCallback(
    (_: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      if (!isDragging.current) {
        return;
      }

      const currentY =
        SCREEN_HEIGHT -
        (effectiveSnapPoints[currentSnapPoint] || minHeight) +
        gestureState.dy;
      const clampedY = Math.max(
        SCREEN_HEIGHT - maxHeight,
        Math.min(SCREEN_HEIGHT, currentY)
      );

      translateY.value = clampedY;
      lastGestureY.current = gestureState.dy;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effectiveSnapPoints, currentSnapPoint, maxHeight, minHeight]
  );

  const handlePanResponderRelease = useCallback(
    (_: GestureResponderEvent, gestureState: PanResponderGestureState) => {
      isDragging.current = false;

      const currentY =
        SCREEN_HEIGHT -
        (effectiveSnapPoints[currentSnapPoint] || minHeight) +
        gestureState.dy;
      const velocity = gestureState.vy;

      // Check if should close
      if (
        enablePanDownToClose &&
        (gestureState.dy > closingThreshold || velocity > 0.5)
      ) {
        animateOut();
        return;
      }

      // Find nearest snap point
      const nearestSnapPointIndex = findNearestSnapPoint(currentY);

      // Consider velocity for snap point selection
      if (Math.abs(velocity) > 0.5) {
        if (
          velocity < 0 &&
          nearestSnapPointIndex < effectiveSnapPoints.length - 1
        ) {
          // Swipe up - go to next higher snap point
          snapToPoint(nearestSnapPointIndex + 1);
        } else if (velocity > 0 && nearestSnapPointIndex > 0) {
          // Swipe down - go to next lower snap point
          snapToPoint(nearestSnapPointIndex - 1);
        } else {
          snapToPoint(nearestSnapPointIndex);
        }
      } else {
        snapToPoint(nearestSnapPointIndex);
      }
    },
    [
      effectiveSnapPoints,
      currentSnapPoint,
      enablePanDownToClose,
      closingThreshold,
      animateOut,
      findNearestSnapPoint,
      snapToPoint,
      minHeight,
    ]
  );

  // Initialize pan responder
  useEffect(() => {
    if (swipeToClose || snapPoints) {
      panResponder.current = PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) => {
          return Math.abs(gestureState.dy) > 10;
        },
        onPanResponderGrant: handlePanResponderGrant,
        onPanResponderMove: handlePanResponderMove,
        onPanResponderRelease: handlePanResponderRelease,
        onPanResponderTerminate: handlePanResponderRelease,
      });
    }
  }, [
    swipeToClose,
    snapPoints,
    handlePanResponderGrant,
    handlePanResponderMove,
    handlePanResponderRelease,
  ]);

  // Handle visibility changes
  useEffect(() => {
    if (visible) {
      animateIn();
    } else {
      translateY.value = SCREEN_HEIGHT;
      backgroundOpacity.value = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, animateIn]);

  const handleBackdropPress = useCallback(() => {
    if (closeOnBackdropPress) {
      animateOut();
    }
  }, [closeOnBackdropPress, animateOut]);

  const handleContentLayout = useCallback(
    (event: { nativeEvent: { layout: { height: number; width: number } } }) => {
      if (height === 'auto') {
        const layoutHeight = event.nativeEvent.layout.height;
        const newHeight = Math.max(
          minHeight,
          Math.min(maxHeight, layoutHeight)
        );
        setSheetHeight(newHeight);
      }
    },
    [height, minHeight, maxHeight]
  );

  const backdropAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: backgroundOpacity.value,
    };
  });

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateY: translateY.value }],
    };
  });

  if (!visible) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <Animated.View
          style={[styles.backdrop, backdropAnimatedStyle]}
          accessible
          accessibilityLabel="Sheet backdrop"
          accessibilityRole="button"
          accessibilityHint={
            closeOnBackdropPress ? 'Double tap to close sheet' : undefined
          }
        >
          <Pressable
            style={styles.backdropPressable}
            onPress={handleBackdropPress}
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight,
              minHeight,
            },
            sheetAnimatedStyle,
            typeof height === 'number' && { height },
            style,
          ]}
          onLayout={handleContentLayout}
          {...(panResponder.current?.panHandlers || {})}
        >
          <GlassCard
            variant={variant}
            depth={4}
            style={StyleSheet.flatten([styles.sheetContent, contentStyle])}
          >
            {showHandle && (
              <View style={styles.handleContainer}>
                <View style={styles.handle} />
              </View>
            )}

            {(title || subtitle || header) && (
              <View style={styles.header}>
                {header || (
                  <View style={styles.titleContainer}>
                    {title && <Text style={styles.title}>{title}</Text>}
                    {subtitle && (
                      <Text style={styles.subtitle}>{subtitle}</Text>
                    )}
                  </View>
                )}
              </View>
            )}

            <View style={styles.content}>{children}</View>

            {footer && <View style={styles.footer}>{footer}</View>}
          </GlassCard>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  backdropPressable: {
    flex: 1,
  },
  sheet: {
    backgroundColor: 'transparent',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
    height: 'auto',
  },
  sheetContent: {
    flex: 1,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  titleContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginTop: 4,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
});

export default GlassBottomSheet;
