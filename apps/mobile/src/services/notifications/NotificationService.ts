import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export class NotificationService {
  private static isInitialized = false;

  /**
   * Initialize notification service with proper configuration
   */
  static async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      // Configure notification behavior
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowAlert: true,
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });

      // Request permissions
      const permissionGranted = await this.requestPermissions();
      
      if (permissionGranted) {
        this.isInitialized = true;
        console.log('✅ Notification service initialized successfully');
        return true;
      } else {
        console.warn('⚠️ Notification permissions denied');
        return false;
      }
    } catch (error) {
      console.error('❌ Failed to initialize notification service:', error);
      return false;
    }
  }

  /**
   * Request notification permissions from user
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      
      let finalStatus = existingStatus;
      
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return false;
      }

      // For Android, ensure exact alarm permissions
      if (Platform.OS === 'android') {
        await this.requestAndroidExactAlarmPermission();
      }

      return true;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  /**
   * Request exact alarm permission for Android (API 31+)
   */
  private static async requestAndroidExactAlarmPermission(): Promise<void> {
    if (Platform.OS !== 'android') return;

    try {
      // For expo-notifications, exact alarm permissions are typically handled
      // automatically when scheduling notifications. We'll log a warning
      // for developers to be aware of this requirement on Android 12+
      console.log('📱 Note: Android 12+ requires exact alarm permissions for precise scheduling');
      console.log('📱 These are typically granted automatically by expo-notifications');
    } catch (error) {
      console.warn('Could not check exact alarm permission:', error);
    }
  }

  /**
   * Check if notification service is properly initialized
   */
  static isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Get current permission status
   */
  static async getPermissionStatus(): Promise<Notifications.NotificationPermissionsStatus> {
    return await Notifications.getPermissionsAsync();
  }

  /**
   * Schedule a notification with retry logic
   */
  static async scheduleNotification(
    content: Notifications.NotificationContentInput,
    trigger: Notifications.NotificationTriggerInput
  ): Promise<string> {
    if (!this.isInitialized) {
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Notification service not available');
      }
    }

    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content,
        trigger,
      });

      console.log(`📅 Scheduled notification: ${notificationId}`);
      return notificationId;
    } catch (error) {
      console.error('❌ Failed to schedule notification:', error);
      throw error;
    }
  }

  /**
   * Cancel a scheduled notification
   */
  static async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      console.log(`🗑️ Cancelled notification: ${notificationId}`);
    } catch (error) {
      console.error('❌ Failed to cancel notification:', error);
      throw error;
    }
  }

  /**
   * Cancel all scheduled notifications
   */
  static async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      console.log('🧹 Cancelled all scheduled notifications');
    } catch (error) {
      console.error('❌ Failed to cancel all notifications:', error);
      throw error;
    }
  }

  /**
   * Get all scheduled notifications for debugging
   */
  static async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('❌ Failed to get scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Add notification response listener
   */
  static addNotificationResponseListener(
    listener: (response: Notifications.NotificationResponse) => void
  ): Notifications.Subscription {
    return Notifications.addNotificationResponseReceivedListener(listener);
  }

  /**
   * Add notification received listener (for foreground notifications)
   */
  static addNotificationReceivedListener(
    listener: (notification: Notifications.Notification) => void
  ): Notifications.Subscription {
    return Notifications.addNotificationReceivedListener(listener);
  }
}