import { eq, and, desc } from 'drizzle-orm';
import { getDb } from '../../db/database';
import {
  withTransaction,
  withSyncTransaction,
  type DatabaseTransaction,
} from '../../db/utils/TransactionManager';
import { notificationService } from '../notification/Notification.service';
import * as Notifications from 'expo-notifications';
import {
  sleepProfiles,
  smartAlarms,
  type SleepProfile,
  type NewSleepProfile,
  type SmartAlarm,
  type NewSmartAlarm,
} from '../../db/schema';
import { generateId } from '../../utils/idGenerator';

interface SleepCalculation {
  plannedBedtime: Date;
  plannedWakeTime: Date;
  sleepDuration: number; // hours
  isCompromise: boolean;
  reasonForWakeTime: string;
}

export class SmartAlarmService {
  /**
   * Initialize the service (call this on app startup)
   */
  static async initialize(): Promise<void> {
    await notificationService.initialize();
  }

  /**
   * Create or update user's sleep profile
   */
  static async createSleepProfile(
    profileData: Omit<NewSleepProfile, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SleepProfile> {
    return withSyncTransaction(
      async tx => {
        // Check if profile already exists
        const existingProfile = await tx
          .select()
          .from(sleepProfiles)
          .where(eq(sleepProfiles.userId, profileData.userId))
          .get();

        if (existingProfile) {
          // Update existing profile
          await tx
            .update(sleepProfiles)
            .set({
              ...profileData,
              updatedAt: new Date().toISOString(),
            })
            .where(eq(sleepProfiles.id, existingProfile.id));

          const updatedProfile = await tx
            .select()
            .from(sleepProfiles)
            .where(eq(sleepProfiles.id, existingProfile.id))
            .get();

          if (!updatedProfile) {
            throw new Error('Failed to update sleep profile');
          }

          // Schedule initial smart alarm in the same transaction
          await this.scheduleNextSmartAlarmInTransaction(
            tx,
            updatedProfile.userId
          );

          return updatedProfile;
        }

        // Create new profile
        const newProfile: NewSleepProfile = {
          id: generateId('sleepProfile'),
          ...profileData,
          preferences: profileData.preferences || {
            soundFile: 'gentle-morning.mp3',
            volume: 0.8,
            vibrate: true,
            gradualWakeup: true,
            smartSnooze: true,
            communityAccountability: false,
          },
        };

        await tx.insert(sleepProfiles).values(newProfile);

        const createdProfile = await tx
          .select()
          .from(sleepProfiles)
          .where(eq(sleepProfiles.id, newProfile.id!))
          .get();

        if (!createdProfile) {
          throw new Error('Failed to create sleep profile');
        }

        // Schedule initial smart alarm in the same transaction
        await this.scheduleNextSmartAlarmInTransaction(
          tx,
          createdProfile.userId
        );

        return createdProfile;
      },
      {
        tableName: 'sleep_profiles',
        recordId: profileData.userId,
        action: 'create',
        data: profileData,
      },
      'create_sleep_profile_with_initial_alarm'
    );
  }

  /**
   * Get user's sleep profile
   */
  static async getSleepProfile(userId: string): Promise<SleepProfile | null> {
    const db = getDb();

    const profile = await db
      .select()
      .from(sleepProfiles)
      .where(
        and(eq(sleepProfiles.userId, userId), eq(sleepProfiles.isActive, true))
      )
      .get();

    return profile || null;
  }

  /**
   * Calculate optimal sleep times based on profile and constraints
   */
  static calculateOptimalSleep(
    profile: SleepProfile,
    targetDate: Date = new Date()
  ): SleepCalculation {
    const tomorrow = new Date(targetDate);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Determine if target date is weekend
    const isWeekend = tomorrow.getDay() === 0 || tomorrow.getDay() === 6;

    // Get latest wake time based on day
    const latestWakeTimeStr = isWeekend
      ? profile.latestWakeTimeWeekend
      : profile.latestWakeTimeWeekday;

    // Parse latest wake time
    const timeParts = latestWakeTimeStr.split(':');
    const wakeHour = parseInt(timeParts[0] || '8', 10);
    const wakeMinute = parseInt(timeParts[1] || '0', 10);
    const latestWakeTime = new Date(tomorrow);
    latestWakeTime.setHours(wakeHour, wakeMinute, 0, 0);

    // Calculate ideal sleep duration (goal + any sleep debt recovery)
    let targetSleepDuration = profile.sleepDurationGoal;

    // On weekends with YOLO mode, try to recover some sleep debt
    if (isWeekend && profile.yoloWeekendMode && profile.sleepDebt > 0) {
      targetSleepDuration += Math.min(profile.sleepDebt * 0.3, 2); // Max 2h extra
    }

    // Calculate ideal bedtime (working backwards from latest wake time)
    const sleepOnsetBuffer = profile.avgSleepOnset + 15; // Add 15min settling time
    const totalSleepTimeNeeded = targetSleepDuration * 60 + sleepOnsetBuffer; // minutes

    const idealBedtime = new Date(
      latestWakeTime.getTime() - totalSleepTimeNeeded * 60 * 1000
    );

    // Calculate ideal wake time (if user goes to bed at ideal time)
    const idealWakeTime = new Date(
      idealBedtime.getTime() + targetSleepDuration * 60 * 60 * 1000
    );

    // Determine if we need to compromise
    let finalWakeTime = idealWakeTime;
    let isCompromise = false;
    let reasonForWakeTime = `Perfect! ${targetSleepDuration}h sleep to wake refreshed`;

    if (idealWakeTime > latestWakeTime) {
      // Ideal sleep would go past deadline - compromise needed
      finalWakeTime = latestWakeTime;
      isCompromise = true;
      const actualSleepHours =
        (latestWakeTime.getTime() - idealBedtime.getTime()) / (60 * 60 * 1000);
      reasonForWakeTime = `Wake by deadline (${actualSleepHours.toFixed(1)}h sleep). Try sleeping earlier tonight!`;
    }

    // Special handling for YOLO weekend mode
    if (isWeekend && profile.yoloWeekendMode && !isCompromise) {
      reasonForWakeTime = `🎉 YOLO Weekend! ${targetSleepDuration}h sleep with no rush`;
    }

    return {
      plannedBedtime: idealBedtime,
      plannedWakeTime: finalWakeTime,
      sleepDuration:
        (finalWakeTime.getTime() - idealBedtime.getTime()) / (60 * 60 * 1000),
      isCompromise,
      reasonForWakeTime,
    };
  }

  /**
   * Schedule next smart alarm based on profile
   */
  static async scheduleNextSmartAlarm(userId: string): Promise<SmartAlarm> {
    const profile = await this.getSleepProfile(userId);
    if (!profile) {
      throw new Error('Sleep profile not found');
    }

    return withSyncTransaction(
      async tx => {
        return await this.scheduleNextSmartAlarmInTransaction(
          tx,
          userId,
          profile
        );
      },
      {
        tableName: 'smart_alarms',
        recordId: userId,
        action: 'create',
      },
      'schedule_next_smart_alarm'
    );
  }

  /**
   * Internal method to schedule smart alarm within a transaction
   */
  private static async scheduleNextSmartAlarmInTransaction(
    tx: DatabaseTransaction,
    userId: string,
    profile?: SleepProfile
  ): Promise<SmartAlarm> {
    const sleepProfile =
      profile || (await this.getSleepProfileInTransaction(tx, userId));
    if (!sleepProfile) {
      throw new Error('Sleep profile not found');
    }

    // Cancel any existing scheduled alarms for tomorrow
    await this.cancelFutureAlarmsInTransaction(tx, userId);

    // Calculate optimal sleep times
    const sleepCalc = this.calculateOptimalSleep(sleepProfile);

    // Determine alarm type
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isWeekend = tomorrow.getDay() === 0 || tomorrow.getDay() === 6;

    let alarmType: 'smart' | 'weekend_yolo' | 'sleep_debt_recovery' = 'smart';
    if (isWeekend && sleepProfile.yoloWeekendMode) {
      alarmType = 'weekend_yolo';
    } else if (sleepProfile.sleepDebt > 2) {
      alarmType = 'sleep_debt_recovery';
    }

    // Create smart alarm record
    const newSmartAlarm: NewSmartAlarm = {
      id: generateId('smartAlarm'),
      userId: sleepProfile.userId,
      sleepProfileId: sleepProfile.id,
      plannedBedtime: sleepCalc.plannedBedtime.toISOString(),
      plannedWakeTime: sleepCalc.plannedWakeTime.toISOString(),
      status: 'scheduled',
      alarmType,
      metadata: {
        reasonForWakeTime: sleepCalc.reasonForWakeTime,
        compromiseMode: sleepCalc.isCompromise,
        yoloModeActive: isWeekend && sleepProfile.yoloWeekendMode,
        predictedSleepQuality: this.predictSleepQuality(
          sleepProfile,
          sleepCalc
        ),
      },
    };

    await tx.insert(smartAlarms).values(newSmartAlarm);

    // Schedule bedtime reminder notification (external service, non-transactional)
    try {
      await this.scheduleBedtimeReminder(userId, sleepCalc.plannedBedtime);
    } catch (error) {
      // Log but don't fail the transaction for notification scheduling
      console.warn('Failed to schedule bedtime reminder:', error);
    }

    // Schedule placeholder wake alarm (will be adjusted when user goes to bed)
    let notificationId: string;
    try {
      notificationId = await this.scheduleWakeNotification(
        newSmartAlarm.id!,
        sleepCalc.plannedWakeTime,
        sleepCalc.reasonForWakeTime,
        sleepProfile.preferences
      );
    } catch (error) {
      // Log but don't fail the transaction for notification scheduling
      console.warn('Failed to schedule wake notification:', error);
      notificationId = 'notification_failed';
    }

    // Update alarm with notification ID
    await tx
      .update(smartAlarms)
      .set({
        metadata: {
          ...newSmartAlarm.metadata,
          notificationId,
        },
      })
      .where(eq(smartAlarms.id, newSmartAlarm.id!));

    const createdAlarm = await tx
      .select()
      .from(smartAlarms)
      .where(eq(smartAlarms.id, newSmartAlarm.id!))
      .get();

    if (!createdAlarm) {
      throw new Error('Failed to create smart alarm');
    }

    return createdAlarm;
  }

  /**
   * User indicates they're going to bed - reschedule alarm based on actual bedtime
   */
  static async goingToBed(userId: string): Promise<SmartAlarm> {
    return withSyncTransaction(
      async tx => {
        const profile = await this.getSleepProfileInTransaction(tx, userId);
        if (!profile) {
          throw new Error('Sleep profile not found');
        }

        const now = new Date();

        // Get today's scheduled alarm
        const existingAlarm = await tx
          .select()
          .from(smartAlarms)
          .where(
            and(
              eq(smartAlarms.userId, userId),
              eq(smartAlarms.status, 'scheduled')
            )
          )
          .orderBy(desc(smartAlarms.createdAt))
          .get();

        if (!existingAlarm) {
          throw new Error('No scheduled alarm found');
        }

        // Calculate new wake time based on actual bedtime
        const actualBedtime = now;
        const tomorrow = new Date(actualBedtime);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const isWeekend = tomorrow.getDay() === 0 || tomorrow.getDay() === 6;

        const latestWakeTimeStr = isWeekend
          ? profile.latestWakeTimeWeekend
          : profile.latestWakeTimeWeekday;

        const timeParts2 = latestWakeTimeStr.split(':');
        const wakeHour2 = parseInt(timeParts2[0] || '8', 10);
        const wakeMinute2 = parseInt(timeParts2[1] || '0', 10);
        const latestWakeTime = new Date(tomorrow);
        latestWakeTime.setHours(wakeHour2, wakeMinute2, 0, 0);

        // Calculate optimal wake time
        const idealSleepDuration = profile.sleepDurationGoal * 60 * 60 * 1000; // milliseconds
        const idealWakeTime = new Date(
          actualBedtime.getTime() + idealSleepDuration
        );

        let finalWakeTime = idealWakeTime;
        let isCompromise = false;
        let reasonForWakeTime = `Perfect! ${profile.sleepDurationGoal}h sleep from your actual bedtime`;

        if (idealWakeTime > latestWakeTime) {
          // Would oversleep past deadline
          finalWakeTime = latestWakeTime;
          isCompromise = true;
          const actualSleepHours =
            (latestWakeTime.getTime() - actualBedtime.getTime()) /
            (60 * 60 * 1000);
          reasonForWakeTime = `Wake by ${latestWakeTimeStr} (${actualSleepHours.toFixed(1)}h sleep)`;

          // Track sleep debt in the same transaction
          const sleepDeficit =
            (idealSleepDuration -
              (finalWakeTime.getTime() - actualBedtime.getTime())) /
            (60 * 60 * 1000);
          if (sleepDeficit > 0) {
            await tx
              .update(sleepProfiles)
              .set({
                sleepDebt: profile.sleepDebt + sleepDeficit,
                updatedAt: new Date().toISOString(),
              })
              .where(eq(sleepProfiles.id, profile.id));
          }
        }

        // Cancel old notification (external service, non-transactional)
        if (existingAlarm.metadata?.notificationId) {
          try {
            await notificationService.cancelAlarm(
              existingAlarm.metadata.notificationId
            );
          } catch (error) {
            console.warn('Failed to cancel old notification:', error);
          }
        }

        // Schedule new wake notification (external service, non-transactional)
        let newNotificationId: string;
        try {
          newNotificationId = await this.scheduleWakeNotification(
            existingAlarm.id,
            finalWakeTime,
            reasonForWakeTime,
            profile.preferences
          );
        } catch (error) {
          console.warn('Failed to schedule new notification:', error);
          newNotificationId = 'notification_failed';
        }

        // Update alarm with actual bedtime and new wake time
        await tx
          .update(smartAlarms)
          .set({
            actualBedtime: actualBedtime.toISOString(),
            adaptedWakeTime: finalWakeTime.toISOString(),
            status: 'active',
            metadata: {
              ...existingAlarm.metadata,
              notificationId: newNotificationId,
              compromiseMode: isCompromise,
              reasonForWakeTime,
            },
            updatedAt: new Date().toISOString(),
          })
          .where(eq(smartAlarms.id, existingAlarm.id));

        const updatedAlarm = await tx
          .select()
          .from(smartAlarms)
          .where(eq(smartAlarms.id, existingAlarm.id))
          .get();

        if (!updatedAlarm) {
          throw new Error('Failed to update smart alarm');
        }

        return updatedAlarm;
      },
      {
        tableName: 'smart_alarms',
        recordId: userId,
        action: 'update',
      },
      'going_to_bed_alarm_update'
    );
  }

  /**
   * Get today's active smart alarm
   */
  static async getTodaysSmartAlarm(userId: string): Promise<SmartAlarm | null> {
    const today = new Date();
    const startOfDay = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate()
    );
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const db = getDb();
    const alarm = await db
      .select()
      .from(smartAlarms)
      .where(
        and(
          eq(smartAlarms.userId, userId)
          // Get alarms for today/tonight
        )
      )
      .orderBy(desc(smartAlarms.createdAt))
      .get();

    return alarm || null;
  }

  /**
   * Record wake-up feedback and update learning
   */
  static async recordWakeUpFeedback(
    userId: string,
    alarmId: string,
    sleepQuality: number, // 1-5
    moodRating: number, // 1-5
    _notes?: string
  ): Promise<void> {
    await withSyncTransaction(
      async tx => {
        // Update alarm status
        await tx
          .update(smartAlarms)
          .set({
            status: 'dismissed',
            updatedAt: new Date().toISOString(),
          })
          .where(eq(smartAlarms.id, alarmId));

        // Get alarm and profile for learning
        const alarm = await tx
          .select()
          .from(smartAlarms)
          .where(eq(smartAlarms.id, alarmId))
          .get();

        if (!alarm) {
          throw new Error('Alarm not found');
        }

        const profile = await this.getSleepProfileInTransaction(tx, userId);
        if (!profile) {
          throw new Error('Sleep profile not found');
        }

        // Update sleep session with feedback
        if (alarm.actualBedtime) {
          // Create or update sleep session
          // This would integrate with your existing sleepSessions table
          // TODO: Implement sleep session tracking with sleep duration calculation
          // const sleepDuration = alarm.adaptedWakeTime
          //   ? (new Date(alarm.adaptedWakeTime).getTime() -
          //       new Date(alarm.actualBedtime).getTime()) /
          //     (60 * 60 * 1000)
          //   : null;
        }

        // Update profile learning data in the same transaction
        await this.updateLearningFromFeedbackInTransaction(
          tx,
          profile,
          alarm,
          sleepQuality,
          moodRating
        );

        // Schedule next smart alarm in the same transaction
        await this.scheduleNextSmartAlarmInTransaction(tx, userId);
      },
      {
        tableName: 'smart_alarms',
        recordId: alarmId,
        action: 'update',
        data: {
          sleepQuality,
          moodRating,
          status: 'dismissed',
        },
      },
      'record_wake_up_feedback_and_schedule_next'
    );
  }

  /**
   * Transaction-aware helper methods
   */
  private static async getSleepProfileInTransaction(
    tx: DatabaseTransaction,
    userId: string
  ): Promise<SleepProfile | null> {
    const profile = await tx
      .select()
      .from(sleepProfiles)
      .where(
        and(eq(sleepProfiles.userId, userId), eq(sleepProfiles.isActive, true))
      )
      .get();

    return profile || null;
  }

  private static async cancelFutureAlarmsInTransaction(
    tx: DatabaseTransaction,
    userId: string
  ): Promise<void> {
    const futureAlarms = await tx
      .select()
      .from(smartAlarms)
      .where(
        and(eq(smartAlarms.userId, userId), eq(smartAlarms.status, 'scheduled'))
      );

    for (const alarm of futureAlarms) {
      // Cancel notifications (external service, non-transactional)
      if (alarm.metadata?.notificationId) {
        try {
          await notificationService.cancelAlarm(alarm.metadata.notificationId);
        } catch (error) {
          console.warn('Failed to cancel alarm notification:', error);
        }
      }

      // Update alarm status in transaction
      await tx
        .update(smartAlarms)
        .set({ status: 'cancelled' })
        .where(eq(smartAlarms.id, alarm.id));
    }
  }

  private static async updateLearningFromFeedbackInTransaction(
    tx: DatabaseTransaction,
    profile: SleepProfile,
    alarm: SmartAlarm,
    _sleepQuality: number,
    _moodRating: number
  ): Promise<void> {
    // Update average sleep onset based on actual vs planned bedtime
    if (alarm.actualBedtime && alarm.plannedBedtime) {
      const actualBedtime = new Date(alarm.actualBedtime);
      const plannedBedtime = new Date(alarm.plannedBedtime);
      const bedtimeDiff =
        (actualBedtime.getTime() - plannedBedtime.getTime()) / (60 * 1000); // minutes

      // Adjust sleep onset prediction
      const newAvgSleepOnset =
        (profile.avgSleepOnset + Math.abs(bedtimeDiff)) / 2;

      await tx
        .update(sleepProfiles)
        .set({
          avgSleepOnset: Math.max(5, Math.min(60, newAvgSleepOnset)), // Keep between 5-60 minutes
          updatedAt: new Date().toISOString(),
        })
        .where(eq(sleepProfiles.id, profile.id));
    }

    // Future: Implement more sophisticated learning algorithms
    // - Track sleep quality patterns by day of week
    // - Adjust sleep duration goals based on consistent feedback
    // - Learn optimal bedtime patterns
  }

  /**
   * Private helper methods
   */
  private static async cancelFutureAlarms(userId: string): Promise<void> {
    // Legacy method - now uses transaction internally
    await withTransaction(async tx => {
      await this.cancelFutureAlarmsInTransaction(tx, userId);
    }, 'cancel_future_alarms');
  }

  private static async scheduleBedtimeReminder(
    _userId: string,
    bedtime: Date
  ): Promise<void> {
    // Schedule notification 30 minutes before optimal bedtime
    const reminderTime = new Date(bedtime.getTime() - 30 * 60 * 1000);

    // Only schedule if reminder is in the future
    if (reminderTime > new Date()) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '💤 Bedtime Soon',
          body: `Optimal bedtime in 30 minutes for your best sleep!`,
          categoryIdentifier: 'bedtime_reminder',
          data: {
            type: 'bedtime_reminder',
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminderTime,
        },
      });
    }
  }

  private static async scheduleWakeNotification(
    alarmId: string,
    wakeTime: Date,
    message: string,
    preferences: SleepProfile['preferences']
  ): Promise<string> {
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🌅 Rise & Shine!',
        body: message,
        sound: preferences?.soundFile || 'default',
        categoryIdentifier: 'smart_alarm',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: {
          type: 'smart_alarm',
          alarmId,
          isSmartAlarm: true,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: wakeTime,
      },
    });
    return notificationId;
  }

  private static predictSleepQuality(
    profile: SleepProfile,
    sleepCalc: SleepCalculation
  ): number {
    // Simple prediction based on sleep duration and compromise
    let quality = 4; // Start with good quality

    if (sleepCalc.isCompromise) {
      quality -= 1; // Reduce for shortened sleep
    }

    if (sleepCalc.sleepDuration >= profile.sleepDurationGoal) {
      quality += 0.5; // Bonus for meeting goal
    }

    if (profile.sleepDebt > 3) {
      quality -= 0.5; // Penalty for accumulated debt
    }

    return Math.max(1, Math.min(5, quality));
  }

  private static async updateLearningFromFeedback(
    profile: SleepProfile,
    alarm: SmartAlarm,
    _sleepQuality: number,
    _moodRating: number
  ): Promise<void> {
    // Legacy method - now uses transaction internally
    await withTransaction(async tx => {
      await this.updateLearningFromFeedbackInTransaction(
        tx,
        profile,
        alarm,
        _sleepQuality,
        _moodRating
      );
    }, 'update_learning_from_feedback');
  }
}
