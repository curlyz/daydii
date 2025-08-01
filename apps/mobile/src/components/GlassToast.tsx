import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Animated,
  TouchableOpacity,
  Dimensions,
  PanResponder,
  GestureResponderEvent,
  PanResponderGestureState,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassDepth } from './GlassCard';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DISMISS_THRESHOLD = SCREEN_WIDTH * 0.3;

export type ToastSeverity = 'info' | 'success' | 'warning' | 'error';
export type ToastPosition = 'top' | 'bottom';

export interface ToastData {
  id: string;
  title?: string;
  message: string;
  severity?: ToastSeverity;
  duration?: number;
  showIcon?: boolean;
  onPress?: () => void;
}

export interface GlassToastProps extends ToastData {
  position?: ToastPosition;
  visible?: boolean;
  onDismiss?: (id: string) => void;
  depth?: GlassDepth;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  messageStyle?: TextStyle;
}

const SEVERITY_CONFIG = {
  info: {
    colors: ['#007AFF', '#34AADC'],
    borderColor: 'rgba(0, 122, 255, 0.6)',
    backgroundColor: 'rgba(0, 122, 255, 0.08)',
    icon: 'ℹ️',
    accentColor: '#007AFF',
  },
  success: {
    colors: ['#30D158', '#10B981'],
    borderColor: 'rgba(48, 209, 88, 0.6)',
    backgroundColor: 'rgba(48, 209, 88, 0.08)',
    icon: '✅',
    accentColor: '#30D158',
  },
  warning: {
    colors: ['#FF9F0A', '#FF8C00'],
    borderColor: 'rgba(255, 159, 10, 0.6)',
    backgroundColor: 'rgba(255, 159, 10, 0.08)',
    icon: '⚠️',
    accentColor: '#FF9F0A',
  },
  error: {
    colors: ['#FF3B30', '#DC2626'],
    borderColor: 'rgba(255, 59, 48, 0.6)',
    backgroundColor: 'rgba(255, 59, 48, 0.08)',
    icon: '❌',
    accentColor: '#FF3B30',
  },
};

const GlassToast: React.FC<GlassToastProps> = ({
  id,
  title,
  message,
  severity = 'info',
  position = 'top',
  visible = true,
  onDismiss,
  duration = 4000,
  showIcon = true,
  onPress,
  depth = 2,
  style,
  titleStyle,
  messageStyle,
}) => {
  const animatedValue = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(visible ? 0 : -100)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const timeoutRef = useRef<NodeJS.Timeout>();

  const severityConfig = SEVERITY_CONFIG[severity];

  useEffect(() => {
    if (visible) {
      // Animate in
      Animated.parallel([
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          tension: 120,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-dismiss timer
      if (duration > 0 && onDismiss) {
        timeoutRef.current = setTimeout(() => {
          handleDismiss();
        }, duration);
      }
    } else {
      // Animate out
      Animated.parallel([
        Animated.timing(animatedValue, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: position === 'bottom' ? 100 : -100,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [visible, position, duration, onDismiss]);

  const handleDismiss = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    onDismiss?.(id);
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return Math.abs(gestureState.dx) > 10;
      },
      onPanResponderGrant: () => {
        // Pause auto-dismiss timer when user starts swiping
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        const { dx } = gestureState;
        
        // Update translation
        translateX.setValue(dx);
        
        // Scale down slightly when swiping
        const scaleFactor = Math.max(0.95, 1 - Math.abs(dx) / (SCREEN_WIDTH * 2));
        scale.setValue(scaleFactor);
      },
      onPanResponderRelease: (evt, gestureState) => {
        const { dx, vx } = gestureState;
        
        const shouldDismiss = 
          Math.abs(dx) > DISMISS_THRESHOLD || 
          Math.abs(vx) > 0.5;

        if (shouldDismiss) {
          // Animate out completely
          const direction = dx > 0 ? SCREEN_WIDTH : -SCREEN_WIDTH;
          Animated.parallel([
            Animated.timing(translateX, {
              toValue: direction,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(animatedValue, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
          ]).start(() => {
            handleDismiss();
          });
        } else {
          // Spring back to center
          Animated.parallel([
            Animated.spring(translateX, {
              toValue: 0,
              tension: 120,
              friction: 8,
              useNativeDriver: true,
            }),
            Animated.spring(scale, {
              toValue: 1,
              tension: 120,
              friction: 8,
              useNativeDriver: true,
            }),
          ]).start(() => {
            // Restart auto-dismiss timer if it was active
            if (duration > 0 && onDismiss) {
              timeoutRef.current = setTimeout(() => {
                handleDismiss();
              }, duration);
            }
          });
        }
      },
    })
  ).current;

  const handlePress = () => {
    if (onPress) {
      onPress();
      handleDismiss();
    }
  };

  if (!visible) return null;

  const getPositionStyle = (): ViewStyle => {
    switch (position) {
      case 'top':
        return { top: 60, left: 16, right: 16 };
      case 'bottom':
        return { bottom: 100, left: 16, right: 16 };
      default:
        return { top: 60, left: 16, right: 16 };
    }
  };

  return (
    <Animated.View
      style={[
        styles.container,
        getPositionStyle(),
        {
          opacity: animatedValue,
          transform: [
            { translateY },
            { translateX },
            { scale },
          ],
        },
        style,
      ]}
      {...panResponder.panHandlers}
    >
      <TouchableOpacity
        activeOpacity={onPress ? 0.8 : 1}
        onPress={onPress ? handlePress : undefined}
      >
            <GlassCard depth={depth} style={styles.toastCard}>
              {/* Accent border */}
              <LinearGradient
                colors={severityConfig.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.accentBorder}
              />

              {/* Content overlay with severity background */}
              <View
                style={[
                  styles.contentOverlay,
                  { backgroundColor: severityConfig.backgroundColor },
                ]}
              >
                <View style={styles.content}>
                  {showIcon && (
                    <Text style={styles.icon}>{severityConfig.icon}</Text>
                  )}

                  <View style={styles.textContainer}>
                    {title && (
                      <Text
                        style={[
                          styles.title,
                          { color: severityConfig.accentColor },
                          titleStyle,
                        ]}
                        numberOfLines={1}
                      >
                        {title}
                      </Text>
                    )}
                    <Text 
                      style={[styles.message, messageStyle]}
                      numberOfLines={2}
                    >
                      {message}
                    </Text>
                  </View>

                  {/* Progress indicator for auto-dismiss */}
                  {duration > 0 && (
                    <View style={styles.progressContainer}>
                      <Animated.View
                        style={[
                          styles.progressBar,
                          { backgroundColor: severityConfig.accentColor },
                          {
                            width: animatedValue.interpolate({
                              inputRange: [0, 1],
                              outputRange: ['0%', '100%'],
                            }),
                          },
                        ]}
                      />
                    </View>
                  )}
                </View>
              </View>
            </GlassCard>
          </TouchableOpacity>
        </Animated.View>
      </PanGestureHandler>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 1000,
  },
  toastCard: {
    overflow: 'hidden',
    minHeight: 60,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  accentBorder: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    zIndex: 1,
  },
  contentOverlay: {
    flex: 1,
    borderRadius: 16,
    paddingLeft: 8, // Account for accent border
    position: 'relative',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 60,
  },
  icon: {
    fontSize: 18,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 1,
  },
  message: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 18,
  },
  progressContainer: {
    position: 'absolute',
    bottom: 0,
    left: 8,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 1,
  },
  progressBar: {
    height: '100%',
    borderRadius: 1,
  },
});

export default GlassToast;