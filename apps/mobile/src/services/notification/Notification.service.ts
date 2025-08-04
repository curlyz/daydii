import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { logger } from '../logger';

// Background task identifiers
const ALARM_BACKGROUND_TASK = 'alarm-background-task';
const NOTIFICATION_BACKGROUND_TASK = 'notification-background-task';

export interface AlarmNotification {
  id: string;
  title: string;
  body: string;
  scheduledFor: Date;
  soundName?: string;
  isRecurring?: boolean;
  recurringDays?: number[]; // 0 = Sunday, 1 = Monday, etc.
  snoozeMinutes?: number;
}

export interface MusicControlNotification {
  trackTitle: string;
  artistName: string;
  isPlaying: boolean;
  artworkUri?: string;
}

class NotificationService {
  private isInitialized = false;
  private scheduledAlarms = new Map<string, string>(); // alarmId -> notificationId

  /**
   * Initialize notification service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      logger.info('Initializing NotificationService');

      // Request permissions (critical)
      try {
        const hasPermissions = await this.requestPermissions();
        if (!hasPermissions) {
          logger.warn(
            'Notification permissions not granted - notifications will be disabled'
          );
          // Continue initialization - app can work without notifications
        }
      } catch (permError) {
        logger.error('Failed to request permissions', permError);
        // Continue - app should work without notifications
      }

      // Set notification handler (safe operation)
      try {
        this.setupNotificationHandler();
        logger.debug('Notification handler set up');
      } catch (handlerError) {
        logger.error('Failed to set up notification handler', handlerError);
        // Continue - this is not critical for basic functionality
      }

      // Set notification categories for interactive notifications
      try {
        await this.setupNotificationCategories();
        logger.debug('Notification categories set up');
      } catch (categoryError) {
        logger.error('Failed to set up notification categories', categoryError);
        // Continue - interactive notifications just won't work
      }

      // Register background tasks (best effort)
      try {
        await this.registerBackgroundTasks();
        logger.debug('Background tasks registered');
      } catch (taskError) {
        logger.error('Failed to register background tasks', taskError);
        // Continue - background functionality just won't work
      }

      this.isInitialized = true;
      logger.success('NotificationService initialized successfully');
    } catch (error) {
      logger.error(
        'NotificationService initialization had errors, but continuing',
        error
      );

      // Mark as initialized even with errors - partial functionality is better than crashing
      this.isInitialized = true;

      // Don't throw - let the app continue without full notification support
    }
  }

  /**
   * Request notification permissions
   */
  private async requestPermissions(): Promise<boolean> {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowCriticalAlerts: true,
        },
        android: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      logger.warn('Notification permissions not granted');
      return false;
    }

    // Configure notification channel for Android
    if (Platform.OS === 'android') {
      await this.setupAndroidChannels();
    }

    return true;
  }

  /**
   * Set up notification handler
   */
  private setupNotificationHandler(): void {
    Notifications.setNotificationHandler({
      handleNotification: async notification => {
        // Handle different types of notifications
        const type = notification.request.content.data?.type;

        switch (type) {
          case 'alarm':
            return {
              shouldShowAlert: true,
              shouldPlaySound: true,
              shouldSetBadge: true,
              shouldShowBanner: true,
              shouldShowList: true,
              priority: Notifications.AndroidNotificationPriority.MAX,
            };
          case 'media-control':
            return {
              shouldShowAlert: false,
              shouldPlaySound: false,
              shouldSetBadge: false,
              shouldShowBanner: false,
              shouldShowList: false,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            };
          default:
            return {
              shouldShowAlert: true,
              shouldPlaySound: true,
              shouldSetBadge: false,
              shouldShowBanner: true,
              shouldShowList: true,
            };
        }
      },
    });

    // Handle notification responses
    Notifications.addNotificationResponseReceivedListener(response => {
      this.handleNotificationResponse(response);
    });
  }

  /**
   * Set up notification categories for interactive notifications
   */
  private async setupNotificationCategories(): Promise<void> {
    await Notifications.setNotificationCategoryAsync('ALARM', [
      {
        identifier: 'SNOOZE',
        buttonTitle: 'Snooze',
        options: { opensAppToForeground: false },
      },
      {
        identifier: 'DISMISS',
        buttonTitle: 'Dismiss',
        options: { opensAppToForeground: false },
      },
    ]);

    await Notifications.setNotificationCategoryAsync('MEDIA_CONTROL', [
      {
        identifier: 'PLAY_PAUSE',
        buttonTitle: '⏯️',
        options: { opensAppToForeground: false },
      },
      {
        identifier: 'NEXT',
        buttonTitle: '⏭️',
        options: { opensAppToForeground: false },
      },
      {
        identifier: 'PREVIOUS',
        buttonTitle: '⏮️',
        options: { opensAppToForeground: false },
      },
    ]);
  }

  /**
   * Set up Android notification channels
   */
  private async setupAndroidChannels(): Promise<void> {
    if (Platform.OS !== 'android') {
      return;
    }

    await Notifications.setNotificationChannelAsync('alarms', {
      name: 'Alarms',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF6B35',
      sound: 'default',
      enableLights: true,
      enableVibrate: true,
      bypassDnd: true,
    });

    await Notifications.setNotificationChannelAsync('music', {
      name: 'Music Controls',
      importance: Notifications.AndroidImportance.LOW,
      vibrationPattern: [0],
      sound: null,
      enableLights: false,
      enableVibrate: false,
    });

    await Notifications.setNotificationChannelAsync('general', {
      name: 'General Notifications',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 250],
      lightColor: '#7C3AED',
      sound: 'default',
    });
  }

  /**
   * Register background tasks
   */
  private async registerBackgroundTasks(): Promise<void> {
    // Alarm background task
    if (!TaskManager.isTaskDefined(ALARM_BACKGROUND_TASK)) {
      TaskManager.defineTask(ALARM_BACKGROUND_TASK, async ({ data, error }) => {
        if (error) {
          logger.error('Alarm background task error', new Error(error.message));
          return;
        }
        logger.debug('Alarm background task executing', { data });
      });
    }

    // Notification background task
    if (!TaskManager.isTaskDefined(NOTIFICATION_BACKGROUND_TASK)) {
      TaskManager.defineTask(
        NOTIFICATION_BACKGROUND_TASK,
        async ({ data, error }) => {
          if (error) {
            logger.error(
              'Notification background task error',
              new Error(error.message)
            );
            return;
          }
          logger.debug('Notification background task executing', { data });
        }
      );
    }
  }

  /**
   * Schedule an alarm notification
   */
  async scheduleAlarm(alarm: AlarmNotification): Promise<string> {
    try {
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: alarm.title,
          body: alarm.body,
          data: {
            type: 'alarm',
            alarmId: alarm.id,
            snoozeMinutes: alarm.snoozeMinutes || 5,
          },
          categoryIdentifier: 'ALARM',
          priority: Notifications.AndroidNotificationPriority.MAX,
          sound: alarm.soundName || 'default',
        },
        trigger:
          alarm.isRecurring && alarm.recurringDays
            ? this.createRecurringTrigger(
                alarm.scheduledFor,
                alarm.recurringDays
              )
            : ({
                date: alarm.scheduledFor,
              } as Notifications.NotificationTriggerInput),
      });

      this.scheduledAlarms.set(alarm.id, notificationId);
      logger.info('Alarm scheduled', {
        title: alarm.title,
        scheduledFor: alarm.scheduledFor.toString(),
      });

      return notificationId;
    } catch (error) {
      logger.error('Failed to schedule alarm', error);
      throw error;
    }
  }

  /**
   * Create recurring trigger for alarms
   */
  private createRecurringTrigger(
    date: Date,
    recurringDays: number[]
  ): Notifications.NotificationTriggerInput {
    return {
      repeats: true,
      hour: date.getHours(),
      minute: date.getMinutes(),
      weekday: recurringDays.length === 7 ? undefined : recurringDays[0],
    } as Notifications.NotificationTriggerInput;
  }

  /**
   * Cancel an alarm
   */
  async cancelAlarm(alarmId: string): Promise<void> {
    const notificationId = this.scheduledAlarms.get(alarmId);
    if (notificationId) {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      this.scheduledAlarms.delete(alarmId);
      logger.info('Alarm cancelled', { alarmId });
    }
  }

  /**
   * Show music control notification
   */
  async showMusicControlNotification(
    music: MusicControlNotification
  ): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: music.trackTitle,
          body: music.artistName,
          data: {
            type: 'media-control',
            isPlaying: music.isPlaying,
          },
          categoryIdentifier: 'MEDIA_CONTROL',
          priority: Notifications.AndroidNotificationPriority.LOW,
          sticky: true,
        },
        trigger: null, // Show immediately
      });
    } catch (error) {
      logger.error('Failed to show music control notification', error);
    }
  }

  /**
   * Hide music control notification
   */
  async hideMusicControlNotification(): Promise<void> {
    // Cancel all media control notifications
    const notifications =
      await Notifications.getAllScheduledNotificationsAsync();
    const mediaNotifications = notifications.filter(
      n => n.content.data?.type === 'media-control'
    );

    for (const notification of mediaNotifications) {
      await Notifications.cancelScheduledNotificationAsync(
        notification.identifier
      );
    }
  }

  /**
   * Snooze an alarm
   */
  async snoozeAlarm(alarmId: string, snoozeMinutes = 5): Promise<void> {
    const snoozeTime = new Date(Date.now() + snoozeMinutes * 60 * 1000);

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Snoozed Alarm',
        body: `Alarm snoozed for ${snoozeMinutes} minutes`,
        data: {
          type: 'alarm',
          alarmId: `${alarmId}-snooze`,
          isSnooze: true,
        },
        categoryIdentifier: 'ALARM',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: { date: snoozeTime } as Notifications.NotificationTriggerInput,
    });

    logger.info('Alarm snoozed', { alarmId, snoozeMinutes });
  }

  /**
   * Show general notification
   */
  async showNotification(
    title: string,
    body: string,
    data?: Record<string, unknown>
  ): Promise<string> {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: { type: 'general', ...data },
        priority: Notifications.AndroidNotificationPriority.DEFAULT,
      },
      trigger: null,
    });
  }

  /**
   * Handle notification responses
   */
  private handleNotificationResponse(
    response: Notifications.NotificationResponse
  ): void {
    const { notification, actionIdentifier } = response;
    const data = notification.request.content.data;

    logger.debug('Notification response', { actionIdentifier, data });

    switch (data?.type) {
      case 'alarm':
        this.handleAlarmResponse(actionIdentifier, data);
        break;
      case 'media-control':
        this.handleMediaControlResponse(actionIdentifier, data);
        break;
      default:
        logger.debug('General notification tapped');
    }
  }

  /**
   * Handle alarm notification responses
   */
  private handleAlarmResponse(
    actionIdentifier: string,
    data: Record<string, unknown>
  ): void {
    const alarmId = data.alarmId as string;

    switch (actionIdentifier) {
      case 'SNOOZE':
        this.snoozeAlarm(alarmId, (data.snoozeMinutes as number) || 5);
        break;
      case 'DISMISS':
        logger.info('Alarm dismissed', { alarmId });
        break;
      default:
        // Notification was tapped (not action button)
        logger.info('Alarm notification opened', { alarmId });
    }
  }

  /**
   * Handle media control responses
   */
  private handleMediaControlResponse(
    actionIdentifier: string,
    _data: Record<string, unknown>
  ): void {
    switch (actionIdentifier) {
      case 'PLAY_PAUSE':
        // Emit event for audio player to handle
        logger.debug('Play/Pause from notification');
        break;
      case 'NEXT':
        logger.debug('Next track from notification');
        break;
      case 'PREVIOUS':
        logger.debug('Previous track from notification');
        break;
      default:
        logger.debug('Music notification tapped');
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getScheduledNotifications(): Promise<
    Notifications.NotificationRequest[]
  > {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  /**
   * Cancel all notifications
   */
  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
    this.scheduledAlarms.clear();
  }

  /**
   * Get notification permissions status
   */
  async getPermissionsStatus(): Promise<Notifications.NotificationPermissionsStatus> {
    return await Notifications.getPermissionsAsync();
  }

  /**
   * COMPATIBILITY METHODS - Legacy interface support
   * These methods maintain compatibility with existing test code and consumers
   */

  /**
   * Schedule an alarm notification (legacy interface)
   * @deprecated Use scheduleAlarm instead
   */
  async scheduleAlarmNotification(alarm: AlarmNotification): Promise<string> {
    return await this.scheduleAlarm(alarm);
  }

  /**
   * Cancel an alarm notification (legacy interface)
   * @deprecated Use cancelAlarm instead
   */
  async cancelAlarmNotification(alarmId: string): Promise<boolean> {
    try {
      await this.cancelAlarm(alarmId);
      return true;
    } catch (error) {
      logger.error('Failed to cancel alarm notification', error);
      return false;
    }
  }

  /**
   * Cleanup service
   */
  cleanup(): void {
    this.scheduledAlarms.clear();
    logger.debug('NotificationService cleaned up');
  }
}

// Export singleton instance
export const notificationService = new NotificationService();

// Export class for testing
export { NotificationService };

// Export static methods for jest.spyOn compatibility
export const scheduleAlarmNotification = (
  alarm: AlarmNotification
): Promise<string> => notificationService.scheduleAlarmNotification(alarm);

export const cancelAlarmNotification = (alarmId: string): Promise<boolean> =>
  notificationService.cancelAlarmNotification(alarmId);
