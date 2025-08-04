import { AccessibilityInfo, Platform } from 'react-native';
import { logger } from '@/services/logger';

export type AccessibilityAnnouncementType = 'polite' | 'assertive';

/**
 * Utility functions for accessibility features
 */
export class AccessibilityUtils {
  /**
   * Announces a message to screen readers
   */
  static announce(
    message: string,
    type: AccessibilityAnnouncementType = 'polite'
  ): void {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(message);
    } else if (Platform.OS === 'android') {
      // Android supports announcement types - could use type parameter in future
      AccessibilityInfo.announceForAccessibility(message);
    }

    // Note: type parameter reserved for future platform-specific implementations
    // that differentiate between 'polite' and 'assertive' announcements
    void type; // Explicitly acknowledge parameter to avoid unused variable warning
  }

  /**
   * Announces success messages
   */
  static announceSuccess(message: string): void {
    this.announce(`Success: ${message}`, 'polite');
  }

  /**
   * Announces error messages
   */
  static announceError(message: string): void {
    this.announce(`Error: ${message}`, 'assertive');
  }

  /**
   * Announces warning messages
   */
  static announceWarning(message: string): void {
    this.announce(`Warning: ${message}`, 'assertive');
  }

  /**
   * Announces info messages
   */
  static announceInfo(message: string): void {
    this.announce(`Information: ${message}`, 'polite');
  }

  /**
   * Checks if screen reader is enabled
   */
  static async isScreenReaderEnabled(): Promise<boolean> {
    try {
      return await AccessibilityInfo.isScreenReaderEnabled();
    } catch (error) {
      if (__DEV__) {
        logger.warn('Failed to check screen reader status', { error });
      }
      return false;
    }
  }

  /**
   * Gets accessibility props for alerts/toasts
   */
  static getAlertAccessibilityProps(
    severity: 'success' | 'error' | 'warning' | 'info',
    message: string,
    title?: string
  ) {
    const fullMessage = title ? `${title}. ${message}` : message;
    const role = severity === 'error' ? 'alert' : 'status';

    return {
      accessible: true,
      accessibilityRole: role,
      accessibilityLabel: fullMessage,
      accessibilityLiveRegion: severity === 'error' ? 'assertive' : 'polite',
      importantForAccessibility: 'yes' as const,
    };
  }

  /**
   * Gets accessibility props for interactive elements
   */
  static getInteractiveAccessibilityProps(
    label: string,
    hint?: string,
    disabled = false
  ) {
    return {
      accessible: true,
      accessibilityLabel: label,
      accessibilityHint: hint,
      accessibilityRole: 'button' as const,
      accessibilityState: {
        disabled,
      },
      importantForAccessibility: disabled
        ? 'no-hide-descendants'
        : ('yes' as const),
    };
  }

  /**
   * Gets accessibility props for progress indicators
   */
  static getProgressAccessibilityProps(progress: number, label?: string) {
    const percentage = Math.round(progress * 100);
    const accessibilityLabel = label
      ? `${label}: ${percentage} percent complete`
      : `${percentage} percent complete`;

    return {
      accessible: true,
      accessibilityRole: 'progressbar' as const,
      accessibilityLabel,
      accessibilityValue: {
        min: 0,
        max: 100,
        now: percentage,
      },
      importantForAccessibility: 'yes' as const,
    };
  }

  /**
   * Gets accessibility props for badges
   */
  static getBadgeAccessibilityProps(count: number, label?: string) {
    const accessibilityLabel = label
      ? `${label}: ${count} notifications`
      : `${count} notifications`;

    return {
      accessible: true,
      accessibilityRole: 'text' as const,
      accessibilityLabel,
      importantForAccessibility: count > 0 ? 'yes' : ('no' as const),
    };
  }

  /**
   * Focus management for alerts/toasts
   */
  static focusOnElement(element: { focus?: () => void } | null): void {
    if (element && element.focus) {
      // Capture the focus function to avoid race conditions
      const focusFunction = element.focus;
      // Small delay to ensure element is rendered
      setTimeout(() => {
        try {
          focusFunction();
        } catch (error) {
          if (__DEV__) {
            logger.warn('Failed to focus element', { error });
          }
        }
      }, 100);
    }
  }
}

export default AccessibilityUtils;
