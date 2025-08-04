import * as Haptics from 'expo-haptics';
import { logger } from '@/services/logger';

export type HapticFeedbackType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'
  | 'selection';

/**
 * Provides haptic feedback using Expo's Haptic Engine
 * This provides much more subtle and precise haptic feedback
 */
export class HapticFeedback {
  static isAvailable(): boolean {
    return true; // expo-haptics handles platform detection
  }

  static impact(type: HapticFeedbackType = 'medium'): void {
    try {
      switch (type) {
        case 'light':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          break;
        case 'medium':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          break;
        case 'heavy':
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          break;
        case 'success':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          break;
        case 'warning':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          break;
        case 'error':
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          break;
        case 'selection':
          Haptics.selectionAsync();
          break;
        default:
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch (error) {
      if (__DEV__) {
        logger.warn('Haptic feedback failed', { error });
      }
    }
  }

  static notification(type: 'success' | 'warning' | 'error'): void {
    this.impact(type);
  }

  static selection(): void {
    try {
      // This is the most subtle haptic feedback - like iOS picker selection
      Haptics.selectionAsync();
    } catch (error) {
      if (__DEV__) {
        logger.warn('Selection haptic failed', { error });
      }
    }
  }
}

export default HapticFeedback;
