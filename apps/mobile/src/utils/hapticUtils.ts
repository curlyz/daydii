import { Vibration, Platform } from 'react-native';

export type HapticFeedbackType =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'success'
  | 'warning'
  | 'error'
  | 'selection';

/**
 * Provides haptic feedback using React Native's Vibration API
 * This is a fallback implementation that works across platforms
 */
export class HapticFeedback {
  static isAvailable(): boolean {
    return Platform.OS === 'ios' || Platform.OS === 'android';
  }

  static impact(type: HapticFeedbackType = 'medium'): void {
    if (!this.isAvailable()) return;

    const patterns = {
      light: [10],
      medium: [20],
      heavy: [40],
      success: [10, 50, 10],
      warning: [20, 100, 20],
      error: [50, 100, 50, 100, 50],
      selection: [5],
    };

    try {
      Vibration.vibrate(patterns[type]);
    } catch (error) {
      console.warn('Haptic feedback failed:', error);
    }
  }

  static notification(type: 'success' | 'warning' | 'error'): void {
    this.impact(type);
  }

  static selection(): void {
    this.impact('selection');
  }
}

export default HapticFeedback;
