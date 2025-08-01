import { eq, and, desc } from 'drizzle-orm';
// import * as Notifications from 'expo-notifications'; // TODO: Install expo-notifications package
import { getDb } from '../database';
import {
  sleepProfiles,
  smartAlarms,
  type SleepProfile,
  type NewSleepProfile,
  type SmartAlarm,
  type NewSmartAlarm,
} from '../schema';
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
   * Create or update user's sleep profile
   */
  static async createSleepProfile(
    profileData: Omit<NewSleepProfile, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SleepProfile> {
    const db = getDb();

    // Check if profile already exists
    const existingProfile = await db
      .select()
      .from(sleepProfiles)
      .where(eq(sleepProfiles.userId, profileData.userId))
      .get();

    if (existingProfile) {
      // Update existing profile
      await db
        .update(sleepProfiles)
        .set({
          ...profileData,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(sleepProfiles.id, existingProfile.id));

      const updatedProfile = await db
        .select()
        .from(sleepProfiles)
        .where(eq(sleepProfiles.id, existingProfile.id))
        .get();

      if (!updatedProfile) {
        throw new Error('Failed to update sleep profile');
      }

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

    await db.insert(sleepProfiles).values(newProfile);

    const createdProfile = await db
      .select()
      .from(sleepProfiles)
      .where(eq(sleepProfiles.id, newProfile.id!))
      .get();

    if (!createdProfile) {
      throw new Error('Failed to create sleep profile');
    }

    // Schedule initial smart alarm
    await this.scheduleNextSmartAlarm(createdProfile.userId);

    return createdProfile;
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

    // Cancel any existing scheduled alarms for tomorrow
    await this.cancelFutureAlarms(userId);

    // Calculate optimal sleep times
    const sleepCalc = this.calculateOptimalSleep(profile);

    // Determine alarm type
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isWeekend = tomorrow.getDay() === 0 || tomorrow.getDay() === 6;

    let alarmType: 'smart' | 'weekend_yolo' | 'sleep_debt_recovery' = 'smart';
    if (isWeekend && profile.yoloWeekendMode) {
      alarmType = 'weekend_yolo';
    } else if (profile.sleepDebt > 2) {
      alarmType = 'sleep_debt_recovery';
    }

    // Create smart alarm record
    const newSmartAlarm: NewSmartAlarm = {
      id: generateId('smartAlarm'),
      userId: profile.userId,
      sleepProfileId: profile.id,
      plannedBedtime: sleepCalc.plannedBedtime.toISOString(),
      plannedWakeTime: sleepCalc.plannedWakeTime.toISOString(),
      status: 'scheduled',
      alarmType,
      metadata: {
        reasonForWakeTime: sleepCalc.reasonForWakeTime,
        compromiseMode: sleepCalc.isCompromise,
        yoloModeActive: isWeekend && profile.yoloWeekendMode,
        predictedSleepQuality: this.predictSleepQuality(profile, sleepCalc),
      },
    };

    const db = getDb();
    await db.insert(smartAlarms).values(newSmartAlarm);

    // Schedule bedtime reminder notification
    await this.scheduleBedtimeReminder(userId, sleepCalc.plannedBedtime);

    // Schedule placeholder wake alarm (will be adjusted when user goes to bed)
    const notificationId = await this.scheduleWakeNotification(
      newSmartAlarm.id!,
      sleepCalc.plannedWakeTime,
      sleepCalc.reasonForWakeTime,
      profile.preferences
    );

    // Update alarm with notification ID
    await db
      .update(smartAlarms)
      .set({
        metadata: {
          ...newSmartAlarm.metadata,
          notificationId,
        },
      })
      .where(eq(smartAlarms.id, newSmartAlarm.id!));

    const createdAlarm = await db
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
    const profile = await this.getSleepProfile(userId);
    if (!profile) {
      throw new Error('Sleep profile not found');
    }

    const now = new Date();

    // Get today's scheduled alarm
    const db = getDb();
    const existingAlarm = await db
      .select()
      .from(smartAlarms)
      .where(
        and(eq(smartAlarms.userId, userId), eq(smartAlarms.status, 'scheduled'))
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
        (latestWakeTime.getTime() - actualBedtime.getTime()) / (60 * 60 * 1000);
      reasonForWakeTime = `Wake by ${latestWakeTimeStr} (${actualSleepHours.toFixed(1)}h sleep)`;

      // Track sleep debt
      const sleepDeficit =
        (idealSleepDuration -
          (finalWakeTime.getTime() - actualBedtime.getTime())) /
        (60 * 60 * 1000);
      if (sleepDeficit > 0) {
        await db
          .update(sleepProfiles)
          .set({
            sleepDebt: profile.sleepDebt + sleepDeficit,
            updatedAt: new Date().toISOString(),
          })
          .where(eq(sleepProfiles.id, profile.id));
      }
    }

    // Cancel old notification
    if (existingAlarm.metadata?.notificationId) {
      // TODO: Install expo-notifications and uncomment
      // await Notifications.cancelScheduledNotificationAsync(
      //   existingAlarm.metadata.notificationId
      // );
    }

    // Schedule new wake notification
    const newNotificationId = await this.scheduleWakeNotification(
      existingAlarm.id,
      finalWakeTime,
      reasonForWakeTime,
      profile.preferences
    );

    // Update alarm with actual bedtime and new wake time
    await db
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

    const updatedAlarm = await db
      .select()
      .from(smartAlarms)
      .where(eq(smartAlarms.id, existingAlarm.id))
      .get();

    if (!updatedAlarm) {
      throw new Error('Failed to update smart alarm');
    }

    return updatedAlarm;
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _notes?: string
  ): Promise<void> {
    const db = getDb();

    // Update alarm status
    await db
      .update(smartAlarms)
      .set({
        status: 'dismissed',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(smartAlarms.id, alarmId));

    // Get alarm and profile for learning
    const alarm = await db
      .select()
      .from(smartAlarms)
      .where(eq(smartAlarms.id, alarmId))
      .get();

    if (!alarm) return;

    const profile = await this.getSleepProfile(userId);
    if (!profile) return;

    // Update sleep session with feedback
    if (alarm.actualBedtime) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const _sleepDuration = alarm.adaptedWakeTime
        ? (new Date(alarm.adaptedWakeTime).getTime() -
            new Date(alarm.actualBedtime).getTime()) /
          (60 * 60 * 1000)
        : null;

      // Create or update sleep session
      // This would integrate with your existing sleepSessions table
      // TODO: Implement sleep session tracking with _sleepDuration
    }

    // Update profile learning data
    await this.updateLearningFromFeedback(
      profile,
      alarm,
      sleepQuality,
      moodRating
    );

    // Schedule next smart alarm
    await this.scheduleNextSmartAlarm(userId);
  }

  /**
   * Private helper methods
   */
  private static async cancelFutureAlarms(userId: string): Promise<void> {
    const db = getDb();

    const futureAlarms = await db
      .select()
      .from(smartAlarms)
      .where(
        and(eq(smartAlarms.userId, userId), eq(smartAlarms.status, 'scheduled'))
      );

    for (const alarm of futureAlarms) {
      if (alarm.metadata?.notificationId) {
        // TODO: Install expo-notifications and uncomment
        // await Notifications.cancelScheduledNotificationAsync(
        //   alarm.metadata.notificationId
        // );
      }

      await db
        .update(smartAlarms)
        .set({ status: 'cancelled' })
        .where(eq(smartAlarms.id, alarm.id));
    }
  }

  private static async scheduleBedtimeReminder(
    _userId: string,
    bedtime: Date
  ): Promise<void> {
    // Schedule notification 30 minutes before optimal bedtime
    const reminderTime = new Date(bedtime.getTime() - 30 * 60 * 1000);

    // Only schedule if reminder is in the future
    if (reminderTime > new Date()) {
      // TODO: Install expo-notifications and uncomment
      // await Notifications.scheduleNotificationAsync({
      //   content: {
      //     title: '💤 Bedtime Soon',
      //     body: `Optimal bedtime in 30 minutes for your best sleep!`,
      //     categoryIdentifier: 'bedtime_reminder',
      //   },
      //   trigger: {
      //     date: reminderTime,
      //   },
      // });
    }
  }

  private static async scheduleWakeNotification(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _alarmId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _wakeTime: Date,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _message: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _preferences: SleepProfile['preferences']
  ): Promise<string> {
    // TODO: Install expo-notifications and uncomment
    // const notificationId = await Notifications.scheduleNotificationAsync({
    //   content: {
    //     title: '🌅 Rise & Shine!',
    //     body: message,
    //     sound: preferences?.soundFile || 'gentle-morning.mp3',
    //     categoryIdentifier: 'smart_alarm',
    //     data: {
    //       type: 'smart_alarm',
    //       alarmId,
    //       isSmartAlarm: true,
    //     },
    //   },
    //   trigger: {
    //     date: wakeTime,
    //   },
    // });
    // return notificationId;

    // Temporary placeholder until expo-notifications is installed
    return `temp-notification-${Date.now()}`;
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
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _sleepQuality: number,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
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

      const db = getDb();
      await db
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
}
