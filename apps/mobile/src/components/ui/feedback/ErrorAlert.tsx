/**
 * User-Friendly Error Alert Component
 * Displays structured errors with recovery actions in a Glass design system style
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
import { Animated } from '@/components/utils/animatedComponents';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { AppError, ErrorSeverity, ErrorRecoveryAction } from '@/types/errors';
import { useUIColors } from '@/hooks/useUIColors.hook';

interface ErrorAlertProps {
  error: AppError;
  visible: boolean;
  onDismiss: () => void;
  onRetry?: () => void;
  onAction?: (action: ErrorRecoveryAction) => void;
  autoHide?: boolean;
  autoHideDelay?: number;
  position?: 'top' | 'bottom' | 'center';
  style?: import('react-native').ViewStyle;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  error,
  visible,
  onDismiss,
  onRetry,
  onAction,
  autoHide = true,
  autoHideDelay = 5000,
  position = 'top',
  style,
}) => {
  const colors = useUIColors();
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(-100));

  useEffect(() => {
    if (visible) {
      // Trigger haptic feedback
      if (
        error.severity === ErrorSeverity.HIGH ||
        error.severity === ErrorSeverity.CRITICAL
      ) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      }

      // Animate in
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto-hide for non-critical errors
      if (autoHide && error.severity !== ErrorSeverity.CRITICAL) {
        const timer = setTimeout(() => {
          handleDismiss();
        }, autoHideDelay);

        return () => clearTimeout(timer);
      }
    } else {
      // Animate out
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: position === 'bottom' ? 100 : -100,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [
    visible,
    error.severity,
    autoHide,
    autoHideDelay,
    position,
    fadeAnim,
    slideAnim,
    handleDismiss,
  ]);

  const handleDismiss = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onDismiss();
  }, [onDismiss]);

  const handleRetry = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onRetry?.();
  };

  const handleAction = (action: ErrorRecoveryAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onAction?.(action);
  };

  const getSeverityColor = () => {
    switch (error.severity) {
      case ErrorSeverity.LOW:
        return colors.success;
      case ErrorSeverity.MEDIUM:
        return colors.warning;
      case ErrorSeverity.HIGH:
        return colors.error;
      case ErrorSeverity.CRITICAL:
        return colors.destructive;
      default:
        return colors.muted;
    }
  };

  const getPositionStyles = () => {
    switch (position) {
      case 'top':
        return {
          top: Platform.OS === 'ios' ? 60 : 40,
          left: 16,
          right: 16,
        };
      case 'bottom':
        return {
          bottom: Platform.OS === 'ios' ? 100 : 80,
          left: 16,
          right: 16,
        };
      case 'center':
        return {
          top: '40%',
          left: 16,
          right: 16,
        };
    }
  };

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.overlay,
        getPositionStyles(),
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
        style,
      ]}
    >
      <BlurView intensity={20} tint="dark" style={styles.container}>
        <View style={[styles.content, { borderLeftColor: getSeverityColor() }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.icon, { color: getSeverityColor() }]}>
              {getErrorIcon(error)}
            </Text>
            <View style={styles.headerText}>
              <Text style={[styles.title, { color: colors.foreground }]}>
                {getErrorTitle(error)}
              </Text>
              <Text style={[styles.severity, { color: getSeverityColor() }]}>
                {error.severity.toUpperCase()}
              </Text>
            </View>
            <Pressable onPress={handleDismiss} style={styles.closeButton}>
              <Text style={[styles.closeText, { color: colors.muted }]}>✕</Text>
            </Pressable>
          </View>

          {/* Message */}
          <Text style={[styles.message, { color: colors.mutedForeground }]}>
            {error.userMessage}
          </Text>

          {/* Actions */}
          {(error.isRetryable ||
            error.recoveryAction !== ErrorRecoveryAction.NONE) && (
            <View style={styles.actions}>
              {error.isRetryable && onRetry && (
                <Pressable
                  onPress={handleRetry}
                  style={[
                    styles.button,
                    styles.retryButton,
                    { borderColor: colors.success },
                  ]}
                >
                  <Text style={[styles.buttonText, { color: colors.success }]}>
                    Try Again
                  </Text>
                </Pressable>
              )}

              {error.recoveryAction === ErrorRecoveryAction.REFRESH && (
                <Pressable
                  onPress={() => handleAction(ErrorRecoveryAction.REFRESH)}
                  style={[styles.button, { borderColor: colors.primary }]}
                >
                  <Text style={[styles.buttonText, { color: colors.primary }]}>
                    Refresh
                  </Text>
                </Pressable>
              )}

              {error.recoveryAction === ErrorRecoveryAction.NAVIGATE_HOME && (
                <Pressable
                  onPress={() =>
                    handleAction(ErrorRecoveryAction.NAVIGATE_HOME)
                  }
                  style={[styles.button, { borderColor: colors.primary }]}
                >
                  <Text style={[styles.buttonText, { color: colors.primary }]}>
                    Go Home
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </BlurView>
    </Animated.View>
  );
};

/**
 * Inline Error Display Component
 * For displaying errors within forms or specific components
 */
interface InlineErrorProps {
  error: AppError | null;
  style?: import('react-native').ViewStyle;
}

export const InlineError: React.FC<InlineErrorProps> = ({ error, style }) => {
  const colors = useUIColors();

  if (!error) {
    return null;
  }

  return (
    <View style={[styles.inlineContainer, style]}>
      <Text style={[styles.inlineIcon, { color: colors.error }]}>
        {getErrorIcon(error)}
      </Text>
      <Text style={[styles.inlineMessage, { color: colors.error }]}>
        {error.userMessage}
      </Text>
    </View>
  );
};

/**
 * Error Toast Component
 * Lightweight toast notification for errors
 */
interface ErrorToastProps {
  error: AppError;
  visible: boolean;
  onDismiss: () => void;
}

export const ErrorToast: React.FC<ErrorToastProps> = ({
  error,
  visible,
  onDismiss,
}) => {
  const colors = useUIColors();
  const [fadeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();

      const timer = setTimeout(onDismiss, 3000);
      return () => clearTimeout(timer);
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim, onDismiss]);

  if (!visible) {
    return null;
  }

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          opacity: fadeAnim,
          backgroundColor: colors.background,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.toastIcon, { color: colors.error }]}>
        {getErrorIcon(error)}
      </Text>
      <Text
        style={[styles.toastText, { color: colors.foreground }]}
        numberOfLines={2}
      >
        {error.userMessage}
      </Text>
    </Animated.View>
  );
};

// Helper functions
const getErrorIcon = (error: AppError): string => {
  switch (error.category) {
    case 'network':
      return '🌐';
    case 'database':
      return '💾';
    case 'authentication':
      return '🔐';
    case 'validation':
      return '📝';
    case 'audio':
      return '🔊';
    case 'notification':
      return '🔔';
    case 'device':
      return '📱';
    case 'storage':
      return '💿';
    default:
      return '⚠️';
  }
};

const getErrorTitle = (error: AppError): string => {
  switch (error.severity) {
    case ErrorSeverity.LOW:
      return 'Notice';
    case ErrorSeverity.MEDIUM:
      return 'Warning';
    case ErrorSeverity.HIGH:
      return 'Error';
    case ErrorSeverity.CRITICAL:
      return 'Critical Error';
    default:
      return 'Alert';
  }
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    zIndex: 1000,
  },
  container: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  content: {
    padding: 16,
    borderLeftWidth: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    fontSize: 20,
    marginRight: 8,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  severity: {
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  closeButton: {
    padding: 4,
  },
  closeText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  retryButton: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
  },
  buttonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Inline error styles
  inlineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 6,
    marginVertical: 4,
  },
  inlineIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  inlineMessage: {
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
  },
  // Toast styles
  toast: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    zIndex: 1000,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  toastIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  toastText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 18,
  },
});

export default ErrorAlert;
