import React, { useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Animated,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GlassCard, { GlassDepth } from './GlassCard';

// Create Animated component aliases to fix TypeScript JSX errors
const AnimatedView = Animated.View as React.ComponentType<
  import('react-native').ViewProps
>;

export type AlertSeverity = 'info' | 'success' | 'warning' | 'error';
export type AlertPosition = 'top' | 'bottom' | 'center';

export interface GlassAlertProps {
  title?: string;
  message: string;
  severity?: AlertSeverity;
  position?: AlertPosition;
  visible?: boolean;
  onDismiss?: () => void;
  showIcon?: boolean;
  dismissible?: boolean;
  depth?: GlassDepth;
  style?: ViewStyle;
  titleStyle?: TextStyle;
  messageStyle?: TextStyle;
  duration?: number; // Auto-dismiss after duration (ms), 0 = no auto-dismiss
}

const SEVERITY_CONFIG = {
  info: {
    colors: ['#007AFF', '#34AADC'],
    borderColor: 'rgba(0, 122, 255, 0.6)',
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    icon: 'ℹ️',
    accentColor: '#007AFF',
  },
  success: {
    colors: ['#30D158', '#10B981'],
    borderColor: 'rgba(48, 209, 88, 0.6)',
    backgroundColor: 'rgba(48, 209, 88, 0.1)',
    icon: '✅',
    accentColor: '#30D158',
  },
  warning: {
    colors: ['#FF9F0A', '#FF8C00'],
    borderColor: 'rgba(255, 159, 10, 0.6)',
    backgroundColor: 'rgba(255, 159, 10, 0.1)',
    icon: '⚠️',
    accentColor: '#FF9F0A',
  },
  error: {
    colors: ['#FF3B30', '#DC2626'],
    borderColor: 'rgba(255, 59, 48, 0.6)',
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
    icon: '❌',
    accentColor: '#FF3B30',
  },
};

const GlassAlert: React.FC<GlassAlertProps> = ({
  title,
  message,
  severity = 'info',
  position = 'top',
  visible = true,
  onDismiss,
  showIcon = true,
  dismissible = true,
  depth = 2,
  style,
  titleStyle,
  messageStyle,
  duration = 0,
}) => {
  const animatedValue = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(visible ? 0 : -100)).current;
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const severityConfig = SEVERITY_CONFIG[severity];

  const handleDismiss = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    onDismiss?.();
  }, [onDismiss]);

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
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-dismiss timer
      if (duration > 0) {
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
  }, [visible, position, duration, handleDismiss, animatedValue, translateY]);

  if (!visible) return null;

  const getPositionStyle = (): ViewStyle => {
    switch (position) {
      case 'top':
        return { top: 60, left: 16, right: 16 };
      case 'bottom':
        return { bottom: 60, left: 16, right: 16 };
      case 'center':
        return { top: '50%', left: 16, right: 16, marginTop: -50 };
      default:
        return { top: 60, left: 16, right: 16 };
    }
  };

  return (
    <AnimatedView
      style={[
        styles.container,
        getPositionStyle(),
        {
          opacity: animatedValue,
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      <GlassCard depth={depth} style={styles.alertCard}>
        {/* Accent border */}
        <LinearGradient
          colors={severityConfig.colors as unknown as readonly [string, string]}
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
            {showIcon && <Text style={styles.icon}>{severityConfig.icon}</Text>}

            <View style={styles.textContainer}>
              {title && (
                <Text
                  style={[
                    styles.title,
                    { color: severityConfig.accentColor },
                    titleStyle,
                  ]}
                >
                  {title}
                </Text>
              )}
              <Text style={[styles.message, messageStyle]}>{message}</Text>
            </View>

            {dismissible && (
              <TouchableOpacity
                onPress={handleDismiss}
                style={styles.dismissButton}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Text style={styles.dismissText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </GlassCard>
    </AnimatedView>
  );
};

GlassAlert.displayName = 'GlassAlert';

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    zIndex: 1000,
  },
  alertCard: {
    overflow: 'hidden',
    minHeight: 60,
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
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 60,
  },
  icon: {
    fontSize: 20,
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  message: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  dismissButton: {
    padding: 4,
    marginLeft: 8,
  },
  dismissText: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
});

export default GlassAlert;
