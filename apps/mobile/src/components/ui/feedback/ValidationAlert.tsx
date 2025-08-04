/**
 * VALIDATION ALERT COMPONENT
 *
 * Secure, user-friendly validation error display component
 * with accessibility support and clear error messaging.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { useUIColors } from '@/hooks/useUIColors.hook';

export interface ValidationAlertProps {
  visible: boolean;
  errors: string[];
  warnings?: string[];
  onDismiss?: () => void;
  title?: string;
  type?: 'error' | 'warning' | 'info';
  showIcon?: boolean;
  dismissible?: boolean;
  autoHide?: boolean;
  autoHideDelay?: number;
}

const ValidationAlert: React.FC<ValidationAlertProps> = ({
  visible,
  errors,
  warnings = [],
  onDismiss,
  title,
  type = 'error',
  showIcon = true,
  dismissible = true,
  autoHide = false,
  autoHideDelay = 5000,
}) => {
  const _colors = useUIColors();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.8);

  // Auto-hide functionality
  React.useEffect(() => {
    if (visible && autoHide && autoHideDelay > 0) {
      const timer = setTimeout(() => {
        onDismiss?.();
      }, autoHideDelay);

      return () => clearTimeout(timer);
    }
    return undefined;
  }, [visible, autoHide, autoHideDelay, onDismiss]);

  // Animation effects
  React.useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 300 });
      scale.value = withSpring(1, { damping: 20, stiffness: 300 });
    } else {
      opacity.value = withTiming(0, { duration: 200 });
      scale.value = withTiming(0.8, { duration: 200 });
    }
  }, [visible, opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  // Don't render if not visible or no errors/warnings
  if (!visible || (errors.length === 0 && warnings.length === 0)) {
    return null;
  }

  const getIconName = (): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'error':
        return 'alert-circle';
      case 'warning':
        return 'warning';
      case 'info':
        return 'information-circle';
      default:
        return 'alert-circle';
    }
  };

  const getTypeColors = () => {
    switch (type) {
      case 'error':
        return {
          background: 'rgba(255, 59, 48, 0.1)',
          border: '#FF3B30',
          text: '#FF3B30',
          icon: '#FF3B30',
        };
      case 'warning':
        return {
          background: 'rgba(255, 159, 10, 0.1)',
          border: '#FF9F0A',
          text: '#FF9F0A',
          icon: '#FF9F0A',
        };
      case 'info':
        return {
          background: 'rgba(0, 122, 255, 0.1)',
          border: '#007AFF',
          text: '#007AFF',
          icon: '#007AFF',
        };
      default:
        return {
          background: 'rgba(255, 59, 48, 0.1)',
          border: '#FF3B30',
          text: '#FF3B30',
          icon: '#FF3B30',
        };
    }
  };

  const typeColors = getTypeColors();

  const defaultTitles = {
    error: 'Validation Error',
    warning: 'Warning',
    info: 'Information',
  };

  const alertTitle = title || defaultTitles[type];

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: typeColors.background,
          borderColor: typeColors.border,
        },
        animatedStyle,
      ]}
      accessible={true}
      accessibilityRole="alert"
      accessibilityLabel={`${alertTitle}: ${errors.concat(warnings).join(', ')}`}
    >
      {/* Header */}
      <View style={styles.header}>
        {showIcon && (
          <Ionicons
            name={getIconName()}
            size={20}
            color={typeColors.icon}
            style={styles.icon}
          />
        )}

        <Text style={[styles.title, { color: typeColors.text }]}>
          {alertTitle}
        </Text>

        {dismissible && (
          <TouchableOpacity
            onPress={onDismiss}
            style={styles.dismissButton}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Dismiss validation alert"
          >
            <Ionicons name="close" size={18} color="rgba(255, 255, 255, 0.7)" />
          </TouchableOpacity>
        )}
      </View>

      {/* Error Messages */}
      {errors.length > 0 && (
        <View style={styles.messagesContainer}>
          {errors.map((error, index) => (
            <View key={`error-${index}`} style={styles.messageRow}>
              <Text style={styles.bullet}>•</Text>
              <Text style={[styles.messageText, { color: typeColors.text }]}>
                {error}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Warning Messages */}
      {warnings.length > 0 && (
        <View style={styles.messagesContainer}>
          {warnings.map((warning, index) => (
            <View key={`warning-${index}`} style={styles.messageRow}>
              <Text style={styles.bullet}>⚠</Text>
              <Text
                style={[
                  styles.messageText,
                  styles.warningText,
                  styles.warningColor,
                ]}
              >
                {warning}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Auto-hide progress indicator */}
      {autoHide && visible && (
        <View style={styles.progressContainer}>
          <View
            style={[styles.progressBar, { backgroundColor: typeColors.border }]}
          />
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  icon: {
    marginRight: 8,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  dismissButton: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  messagesContainer: {
    marginTop: 4,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  bullet: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'rgba(255, 255, 255, 0.8)',
    marginRight: 8,
    marginTop: 2,
  },
  messageText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  warningText: {
    fontStyle: 'italic',
  },
  warningColor: {
    color: '#FF9F0A',
  },
  progressContainer: {
    marginTop: 8,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 1,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    width: '100%',
    borderRadius: 1,
    // Animation will be added programmatically
  },
});

export default ValidationAlert;
