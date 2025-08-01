# Smart Sleep-Based Alarm System Implementation Guide

A comprehensive guide to building an intelligent, sleep-tracking alarm system in React Native with Expo for the Wake Up app.

## 🎯 Executive Summary

Instead of traditional fixed-time alarms, Wake Up implements a **smart sleep-based alarm system** that adapts to user sleep patterns. The system uses sleep duration goals, latest wake times, and intelligent tracking to optimize user sleep health.

**Revolutionary Approach**: Rather than "wake me at 7:00 AM," users set "I need 8 hours of sleep, don't wake me after 8:00 AM, and learn my patterns."

**TL;DR**: This intelligent system combines sleep tracking, adaptive algorithms, and flexible scheduling to create a health-focused wake-up experience that works within React Native/Expo limitations.

## 🧠 Smart Alarm Concept

### **Traditional vs Intelligent Approach**

```
❌ TRADITIONAL ALARM:
   "Wake me at 7:00 AM every day"
   → Ignores sleep quality
   → Rigid schedule
   → May interrupt deep sleep
   → One-size-fits-all

✅ SMART SLEEP ALARM:
   "I need 8 hours of sleep, latest wake: 8:00 AM"
   → Tracks actual sleep patterns  
   → Adapts to user behavior
   → Optimizes sleep quality
   → Health-focused approach
```

### **Core Parameters**

#### **1. Sleep Duration Goal (Default: 8 hours)**
- User sets desired sleep duration
- System calculates optimal bedtime
- Adjusts based on historical data
- Minimum/maximum bounds (6-10 hours)

#### **2. Latest Wake Time (Hard Deadline)**
- "Don't wake me later than 8:00 AM"
- Ensures user meets work/school commitments
- Different for weekdays vs weekends
- Overrides sleep duration if necessary

#### **3. YOLO Weekend Mode**
- More flexible scheduling on Sat/Sun
- Later wake times allowed
- Can prioritize sleep duration over deadlines
- Optional "no alarm" mode

#### **4. Adaptive Learning Engine**
- Tracks when user actually goes to bed
- Monitors sleep onset time (time to fall asleep)
- Learns user's natural sleep patterns
- Adjusts predictions based on habits

### **Intelligent Decision Tree**

```
User wants to wake up by 8:00 AM for work, needs 8h sleep:

SCENARIO A - Normal Night:
├─ User in bed by 11:30 PM
├─ Falls asleep by 12:00 AM  
├─ 8h sleep = wake at 8:00 AM ✅
└─ Alarm set for 8:00 AM

SCENARIO B - Late Night:
├─ User in bed at 1:00 AM
├─ Falls asleep by 1:30 AM
├─ 8h sleep = wake at 9:30 AM ❌ (past deadline)
├─ System compromises: 6.5h sleep
└─ Alarm set for 8:00 AM (with gentle wake)

SCENARIO C - Weekend YOLO:
├─ User in bed at 2:00 AM  
├─ Falls asleep by 2:30 AM
├─ 8h sleep = wake at 10:30 AM
├─ No hard deadline on Saturday
└─ Alarm set for 10:30 AM ✅
```

### **Sleep Tracking Integration**

#### **Passive Tracking Methods**
- **Phone Motion Detection**: Detect bed placement via accelerometer
- **Screen Activity**: Last screen interaction = bedtime estimate
- **Audio Analysis**: Detect sleep sounds (breathing, movement)
- **Manual Input**: Simple "going to bed" button

#### **Sleep Quality Factors**
- Time to fall asleep (sleep onset)
- Number of wake-ups during night
- Movement patterns
- Morning mood feedback
- Historical sleep debt

### **Optimization Algorithms**

#### **Bedtime Recommendations**
```typescript
calculateOptimalBedtime(wakeDeadline: Date, sleepGoal: number): Date {
  const sleepOnsetAvg = user.avgSleepOnset; // e.g., 20 minutes
  const bufferTime = 15; // minutes for settling in
  
  const totalTime = sleepGoal * 60 + sleepOnsetAvg + bufferTime;
  return new Date(wakeDeadline.getTime() - totalTime * 60000);
}
```

#### **Wake Time Optimization**
```typescript
calculateOptimalWakeTime(
  actualBedtime: Date, 
  sleepGoal: number, 
  wakeDeadline: Date
): Date {
  const idealWake = new Date(actualBedtime.getTime() + sleepGoal * 3600000);
  const latestWake = wakeDeadline;
  
  // Prioritize sleep quality, but respect deadlines
  if (idealWake <= latestWake) {
    return idealWake; // Perfect scenario
  } else {
    // Compromise: shorter sleep to meet deadline
    return latestWake;
  }
}
```

### **User Experience Flow**

#### **Initial Setup**
1. "How many hours of sleep do you need?" (8h default)
2. "What's the latest you can wake up on weekdays?" (8:00 AM)
3. "What about weekends?" (10:00 AM or "No limit")
4. "Enable YOLO weekend mode?" (Yes/No)

#### **Daily Interaction**
1. **Evening**: App suggests optimal bedtime
2. **Bedtime**: User taps "Going to bed" or system detects
3. **Sleep Tracking**: Passive monitoring throughout night
4. **Wake Optimization**: System calculates best wake time
5. **Morning**: Gentle wake-up with sleep summary

#### **Learning & Adaptation**
- **Week 1**: Basic scheduling with defaults
- **Week 2-4**: Learning user patterns and preferences
- **Month 2+**: Fully adaptive with predictive recommendations
- **Seasonal**: Adjusts for daylight changes, holidays

## ⚠️ Critical Limitations

### What Expo/React Native **CANNOT** Do
- Wake device from deep sleep reliably
- Play sounds when app is completely killed
- Bypass system "Do Not Disturb" settings
- Override battery optimization on Android
- Guarantee alarm execution at exact times

### What **IS** Possible
- Schedule notifications with custom sounds
- Background audio playback while app is backgrounded
- Foreground alarm checking with intervals
- Wake app via notification tap
- Vibration and haptic feedback

## 🛠️ Smart Alarm Implementation Approaches

### Approach 1: Intelligent Notification System (Recommended)

**Pros**: Adaptive scheduling, sleep tracking, health-focused
**Cons**: Still limited by OS notification system, requires user engagement

```bash
npx expo install expo-notifications expo-av expo-haptics expo-sensors
```

#### Smart Alarm Service Implementation

```typescript
// services/SmartAlarmService.ts
import * as Notifications from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import { Accelerometer } from 'expo-sensors';

interface SleepProfile {
  userId: string;
  sleepDurationGoal: number; // hours
  latestWakeTimeWeekday: string; // HH:MM
  latestWakeTimeWeekend: string; // HH:MM
  yoloWeekendMode: boolean;
  avgSleepOnset: number; // minutes to fall asleep
  sleepDebt: number; // accumulated sleep deficit
}

interface SleepSession {
  bedtime: Date;
  actualSleepTime?: Date;
  plannedWakeTime: Date;
  actualWakeTime?: Date;
  sleepQuality?: number; // 1-5
  moodRating?: number; // 1-5
}

export class SmartAlarmService {
  private static sleepProfiles: Map<string, SleepProfile> = new Map();
  private static currentSession: SleepSession | null = null;

  static async initialize() {
    // Request permissions
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Notification permissions required for smart alarms');
    }

    // Configure intelligent notification handling
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        priority: Notifications.AndroidNotificationPriority.MAX,
      }),
    });

    // Initialize motion detection for sleep tracking
    await this.initializeSleepTracking();
  }

  /**
   * Set up user's sleep profile
   */
  static async createSleepProfile(profile: Omit<SleepProfile, 'avgSleepOnset' | 'sleepDebt'>): Promise<void> {
    const fullProfile: SleepProfile = {
      ...profile,
      avgSleepOnset: 20, // Default 20 minutes
      sleepDebt: 0, // Start with no debt
    };
    
    this.sleepProfiles.set(profile.userId, fullProfile);
    
    // Schedule initial smart alarm
    await this.scheduleSmartAlarm(profile.userId);
  }

  /**
   * Calculate optimal bedtime based on wake deadline and sleep goal
   */
  static calculateOptimalBedtime(profile: SleepProfile, wakeDeadline: Date): Date {
    const bufferTime = 15; // minutes for settling in
    const totalMinutes = (profile.sleepDurationGoal * 60) + profile.avgSleepOnset + bufferTime;
    
    return new Date(wakeDeadline.getTime() - (totalMinutes * 60 * 1000));
  }

  /**
   * Calculate optimal wake time based on actual bedtime
   */
  static calculateOptimalWakeTime(
    profile: SleepProfile,
    actualBedtime: Date,
    wakeDeadline: Date
  ): Date {
    const idealSleepDuration = profile.sleepDurationGoal * 60 * 60 * 1000; // milliseconds
    const idealWakeTime = new Date(actualBedtime.getTime() + idealSleepDuration);
    
    // Check if ideal wake time is before deadline
    if (idealWakeTime <= wakeDeadline) {
      return idealWakeTime; // Perfect scenario
    }
    
    // Compromise: shorter sleep to meet deadline
    const actualSleepDuration = wakeDeadline.getTime() - actualBedtime.getTime();
    const sleepDeficit = idealSleepDuration - actualSleepDuration;
    
    // Track sleep debt for future adjustment
    profile.sleepDebt += sleepDeficit / (60 * 60 * 1000); // convert to hours
    
    return wakeDeadline;
  }

  /**
   * Schedule smart alarm based on user profile
   */
  static async scheduleSmartAlarm(userId: string): Promise<string> {
    const profile = this.sleepProfiles.get(userId);
    if (!profile) {
      throw new Error('Sleep profile not found');
    }

    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Determine if tomorrow is weekend
    const isWeekend = tomorrow.getDay() === 0 || tomorrow.getDay() === 6;
    const latestWakeTime = isWeekend 
      ? profile.latestWakeTimeWeekend 
      : profile.latestWakeTimeWeekday;
    
    // Create wake deadline for tomorrow
    const [hours, minutes] = latestWakeTime.split(':').map(Number);
    const wakeDeadline = new Date(tomorrow);
    wakeDeadline.setHours(hours, minutes, 0, 0);
    
    // Special handling for YOLO weekend mode
    if (isWeekend && profile.yoloWeekendMode) {
      // More flexible, can sleep longer
      const optimalBedtime = this.calculateOptimalBedtime(profile, wakeDeadline);
      return await this.scheduleFlexibleAlarm(userId, optimalBedtime, wakeDeadline);
    }
    
    // Calculate optimal bedtime suggestion
    const optimalBedtime = this.calculateOptimalBedtime(profile, wakeDeadline);
    
    // Schedule bedtime reminder
    await this.scheduleBedtimeReminder(userId, optimalBedtime);
    
    // Schedule placeholder alarm (will be adjusted when user goes to bed)
    const notificationId = await Notifications.scheduleNotificationAsync({
      identifier: `smart_alarm_${userId}_${Date.now()}`,
      content: {
        title: "🌅 Good Morning!",
        body: `Time to wake up! You slept ${profile.sleepDurationGoal}h`,
        sound: 'gentle-morning.mp3',
        categoryIdentifier: 'smart_alarm',
        data: { 
          type: 'smart_alarm',
          userId,
          isAdaptive: true
        },
      },
      trigger: {
        date: wakeDeadline,
        repeats: false,
      },
    });

    return notificationId;
  }

  /**
   * User indicates they're going to bed
   */
  static async goingToBed(userId: string): Promise<void> {
    const profile = this.sleepProfiles.get(userId);
    if (!profile) return;

    const bedtime = new Date();
    
    // Cancel existing alarm and reschedule based on actual bedtime
    await this.cancelTodaysAlarm(userId);
    
    // Calculate when to wake user based on actual bedtime
    const tomorrow = new Date(bedtime);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const isWeekend = tomorrow.getDay() === 0 || tomorrow.getDay() === 6;
    
    const latestWakeTime = isWeekend 
      ? profile.latestWakeTimeWeekend 
      : profile.latestWakeTimeWeekday;
    
    const [hours, minutes] = latestWakeTime.split(':').map(Number);
    const wakeDeadline = new Date(tomorrow);
    wakeDeadline.setHours(hours, minutes, 0, 0);
    
    const optimalWakeTime = this.calculateOptimalWakeTime(profile, bedtime, wakeDeadline);
    
    // Create sleep session
    this.currentSession = {
      bedtime,
      plannedWakeTime: optimalWakeTime,
    };
    
    // Schedule adaptive alarm
    const notificationId = await Notifications.scheduleNotificationAsync({
      identifier: `adaptive_alarm_${userId}_${Date.now()}`,
      content: {
        title: "🌟 Rise & Shine!",
        body: this.generateWakeUpMessage(profile, bedtime, optimalWakeTime),
        sound: 'adaptive-wake.mp3',
        categoryIdentifier: 'adaptive_alarm',
        data: { 
          type: 'adaptive_alarm',
          userId,
          actualBedtime: bedtime.toISOString(),
          sleepDuration: (optimalWakeTime.getTime() - bedtime.getTime()) / (60 * 60 * 1000)
        },
      },
      trigger: {
        date: optimalWakeTime,
        repeats: false,
      },
    });

    console.log(`Smart alarm set: Sleep ${profile.sleepDurationGoal}h, wake at ${optimalWakeTime.toLocaleTimeString()}`);
  }

  /**
   * Generate personalized wake-up message
   */
  private static generateWakeUpMessage(
    profile: SleepProfile, 
    bedtime: Date, 
    wakeTime: Date
  ): string {
    const actualSleepHours = (wakeTime.getTime() - bedtime.getTime()) / (60 * 60 * 1000);
    const sleepGoal = profile.sleepDurationGoal;
    
    if (actualSleepHours >= sleepGoal) {
      return `Perfect! You got ${actualSleepHours.toFixed(1)}h of sleep 😴✨`;
    } else if (actualSleepHours >= sleepGoal - 0.5) {
      return `Almost there! ${actualSleepHours.toFixed(1)}h sleep (goal: ${sleepGoal}h) 🌙`;
    } else {
      return `Short night: ${actualSleepHours.toFixed(1)}h sleep. Consider sleeping earlier tonight 💤`;
    }
  }

  /**
   * Initialize sleep tracking via motion detection
   */
  private static async initializeSleepTracking(): Promise<void> {
    // Subscribe to accelerometer for sleep detection
    Accelerometer.setUpdateInterval(5000); // Check every 5 seconds
    
    let motionHistory: number[] = [];
    
    Accelerometer.addListener(({ x, y, z }) => {
      const totalMotion = Math.sqrt(x * x + y * y + z * z);
      motionHistory.push(totalMotion);
      
      // Keep only last 10 minutes of data
      if (motionHistory.length > 120) {
        motionHistory = motionHistory.slice(-120);
      }
      
      // Detect sleep onset (low motion for extended period)
      if (motionHistory.length >= 60) { // 5 minutes of data
        const avgMotion = motionHistory.reduce((a, b) => a + b, 0) / motionHistory.length;
        
        if (avgMotion < 0.1 && this.currentSession && !this.currentSession.actualSleepTime) {
          // User likely fell asleep
          this.currentSession.actualSleepTime = new Date();
          console.log('Sleep onset detected');
        }
      }
    });
  }

  /**
   * Handle morning wake-up feedback
   */
  static async recordWakeUpFeedback(
    userId: string, 
    sleepQuality: number, 
    moodRating: number
  ): Promise<void> {
    if (this.currentSession) {
      this.currentSession.actualWakeTime = new Date();
      this.currentSession.sleepQuality = sleepQuality;
      this.currentSession.moodRating = moodRating;
      
      // Update user profile based on feedback
      await this.updateProfileFromFeedback(userId, this.currentSession);
      
      // Save session to database
      // await SleepSessionService.saveSleepSession(this.currentSession);
      
      this.currentSession = null;
    }
  }

  /**
   * Update user profile based on sleep feedback
   */
  private static async updateProfileFromFeedback(
    userId: string, 
    session: SleepSession
  ): Promise<void> {
    const profile = this.sleepProfiles.get(userId);
    if (!profile || !session.actualSleepTime) return;
    
    // Update average sleep onset time
    const sleepOnsetTime = (session.actualSleepTime.getTime() - session.bedtime.getTime()) / (60 * 1000);
    profile.avgSleepOnset = (profile.avgSleepOnset + sleepOnsetTime) / 2;
    
    // Adjust sleep duration goal based on quality and mood
    if (session.sleepQuality && session.moodRating) {
      if (session.sleepQuality >= 4 && session.moodRating >= 4) {
        // Good sleep, current duration is working
      } else if (session.sleepQuality < 3 || session.moodRating < 3) {
        // Poor sleep, might need more time
        profile.sleepDurationGoal += 0.1; // Add 6 minutes
        profile.sleepDurationGoal = Math.min(profile.sleepDurationGoal, 10); // Cap at 10 hours
      }
    }
    
    this.sleepProfiles.set(userId, profile);
  }

  // ... Additional helper methods
}
```

#### App Configuration
```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "UIBackgroundModes": ["audio"],
        "NSUserNotificationAlertStyle": "alert"
      }
    },
    "android": {
      "permissions": [
        "WAKE_LOCK",
        "RECEIVE_BOOT_COMPLETED",
        "VIBRATE",
        "SCHEDULE_EXACT_ALARM"
      ]
    },
    "plugins": [
      [
        "expo-notifications",
        {
          "sounds": ["./assets/sounds/gentle-alarm.mp3"],
          "icon": "./assets/alarm-icon.png"
        }
      ]
    ]
  }
}
```

### Approach 2: Hybrid Alarm System (Intermediate)

**Pros**: Better UX, handles foreground/background cases
**Cons**: Complex state management, still limited by OS

```typescript
// services/HybridAlarmService.ts
import * as Notifications from 'expo-notifications';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { AppState, AppStateStatus } from 'react-native';

interface AlarmConfig {
  id: string;
  time: Date;
  title: string;
  soundFile: string;
  vibrate: boolean;
  snoozeEnabled: boolean;
}

export class HybridAlarmService {
  private static alarms: Map<string, AlarmConfig> = new Map();
  private static foregroundInterval?: NodeJS.Timeout;
  private static currentAlarmSound?: Audio.Sound;
  private static appState: AppStateStatus = 'active';

  static async initialize() {
    // Initialize notification service
    await NotificationAlarmService.initialize();
    
    // Configure audio for background playback
    await Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
      interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
    });

    // Monitor app state changes
    AppState.addEventListener('change', this.handleAppStateChange);
    
    // Start foreground monitoring
    this.startForegroundMonitoring();
  }

  static async createAlarm(config: AlarmConfig): Promise<void> {
    // Store alarm configuration
    this.alarms.set(config.id, config);
    
    // Schedule notification as backup
    await NotificationAlarmService.scheduleAlarm(
      config.id,
      config.time,
      config.title,
      config.soundFile
    );
    
    console.log(`Alarm ${config.id} scheduled for ${config.time.toLocaleString()}`);
  }

  static async cancelAlarm(alarmId: string): Promise<void> {
    this.alarms.delete(alarmId);
    await Notifications.cancelScheduledNotificationAsync(alarmId);
  }

  private static startForegroundMonitoring() {
    this.foregroundInterval = setInterval(() => {
      if (this.appState === 'active') {
        this.checkAlarmsInForeground();
      }
    }, 1000); // Check every second when app is active
  }

  private static checkAlarmsInForeground() {
    const now = new Date();
    
    for (const [id, alarm] of this.alarms) {
      if (now >= alarm.time) {
        this.triggerAlarm(alarm);
        this.alarms.delete(id); // Remove triggered alarm
      }
    }
  }

  private static async triggerAlarm(alarm: AlarmConfig) {
    console.log(`Triggering alarm: ${alarm.title}`);
    
    // Play alarm sound
    await this.playAlarmSound(alarm.soundFile);
    
    // Vibration pattern
    if (alarm.vibrate) {
      this.startVibrationPattern();
    }
    
    // Navigation to alarm screen would happen here
    // NavigationService.navigate('AlarmRinging', { alarmId: alarm.id });
  }

  private static async playAlarmSound(soundFile: string) {
    try {
      const { sound } = await Audio.Sound.createAsync(
        { uri: soundFile },
        {
          shouldPlay: true,
          isLooping: true,
          volume: 1.0,
        }
      );
      
      this.currentAlarmSound = sound;
    } catch (error) {
      console.error('Failed to play alarm sound:', error);
    }
  }

  private static startVibrationPattern() {
    // Strong vibration pattern for alarms
    const pattern = [500, 1000, 500, 1000]; // vibrate, pause, vibrate, pause
    
    if (Platform.OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      // Repeat vibration on iOS
      setInterval(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }, 2000);
    } else {
      Vibration.vibrate(pattern, true); // Repeat indefinitely
    }
  }

  static async stopCurrentAlarm() {
    if (this.currentAlarmSound) {
      await this.currentAlarmSound.stopAsync();
      await this.currentAlarmSound.unloadAsync();
      this.currentAlarmSound = undefined;
    }
    
    // Stop vibration
    Vibration.cancel();
  }

  private static handleAppStateChange = (nextAppState: AppStateStatus) => {
    this.appState = nextAppState;
    
    if (nextAppState === 'background') {
      console.log('App backgrounded - relying on notifications for alarms');
    } else if (nextAppState === 'active') {
      console.log('App active - resuming foreground alarm monitoring');
    }
  };
}
```

### Approach 3: Native Module Implementation (Advanced)

**Pros**: Most reliable, platform-native behavior
**Cons**: Requires ejecting from Expo managed workflow, platform-specific code

#### Using Expo Development Build

```bash
# Install expo-dev-client
npx expo install expo-dev-client

# Add alarm module
npx expo install expo-alarm-module
# or
npm install react-native-alarm-clock
```

#### Custom Native Module (Android Example)

```typescript
// expo-modules/alarm-manager/index.ts
import { NativeModule, requireNativeModule } from 'expo';

const AlarmManagerModule = requireNativeModule('AlarmManager');

export interface AlarmOptions {
  id: string;
  hour: number;
  minute: number;
  title: string;
  message: string;
  soundUri?: string;
  vibrate?: boolean;
  repeat?: boolean;
}

export default {
  async setAlarm(options: AlarmOptions): Promise<boolean> {
    return AlarmManagerModule.setAlarm(options);
  },

  async cancelAlarm(id: string): Promise<boolean> {
    return AlarmManagerModule.cancelAlarm(id);
  },

  async getAllAlarms(): Promise<AlarmOptions[]> {
    return AlarmManagerModule.getAllAlarms();
  },
};
```

#### Android Native Implementation

```java
// expo-modules/alarm-manager/android/src/main/java/expo/modules/alarmmanager/AlarmManagerModule.java
package expo.modules.alarmmanager;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import expo.modules.kotlin.modules.Module;
import expo.modules.kotlin.modules.ModuleDefinition;
import expo.modules.kotlin.Promise;

import java.util.Calendar;

public class AlarmManagerModule extends Module {
  @Override
  public ModuleDefinition definition() {
    return ModuleDefinition.create()
      .setName("AlarmManager")
      .addAsyncFunction("setAlarm") { options: Map<String, Any>, promise: Promise ->
        try {
          val alarmManager = getContext().getSystemService(Context.ALARM_SERVICE) as AlarmManager
          val intent = Intent(getContext(), AlarmReceiver::class.java)
          
          // Add alarm data to intent
          intent.putExtra("alarm_id", options["id"])
          intent.putExtra("title", options["title"])
          intent.putExtra("message", options["message"])
          intent.putExtra("sound_uri", options["soundUri"])
          
          val pendingIntent = PendingIntent.getBroadcast(
            getContext(),
            options["id"].hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
          )
          
          val calendar = Calendar.getInstance()
          calendar.set(Calendar.HOUR_OF_DAY, options["hour"] as Int)
          calendar.set(Calendar.MINUTE, options["minute"] as Int)
          calendar.set(Calendar.SECOND, 0)
          
          // Schedule exact alarm
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            alarmManager.setExactAndAllowWhileIdle(
              AlarmManager.RTC_WAKEUP,
              calendar.timeInMillis,
              pendingIntent
            )
          } else {
            alarmManager.setExact(
              AlarmManager.RTC_WAKEUP,
              calendar.timeInMillis,
              pendingIntent
            )
          }
          
          promise.resolve(true)
        } catch (e: Exception) {
          promise.reject("ALARM_ERROR", e.message, e)
        }
      }
      .addAsyncFunction("cancelAlarm") { id: String, promise: Promise ->
        try {
          val alarmManager = getContext().getSystemService(Context.ALARM_SERVICE) as AlarmManager
          val intent = Intent(getContext(), AlarmReceiver::class.java)
          val pendingIntent = PendingIntent.getBroadcast(
            getContext(),
            id.hashCode(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
          )
          
          alarmManager.cancel(pendingIntent)
          promise.resolve(true)
        } catch (e: Exception) {
          promise.reject("CANCEL_ERROR", e.message, e)
        }
      }
  }
}
```

## 📱 Platform-Specific Considerations

### iOS Limitations
- **Background App Refresh**: Must be enabled for app
- **Do Not Disturb**: Will silence all notifications
- **Focus Modes**: Can block alarm notifications
- **Battery Optimization**: iOS may kill backgrounded apps

### Android Complications
- **Doze Mode**: Android 6+ aggressive battery optimization
- **Background Execution Limits**: Android 8+ restricts background services
- **Exact Alarms**: Android 12+ requires `SCHEDULE_EXACT_ALARM` permission
- **Battery Optimization**: Users must whitelist app manually

### Required Permissions

#### iOS (app.json)
```json
{
  "ios": {
    "infoPlist": {
      "UIBackgroundModes": ["audio", "background-processing"],
      "NSUserNotificationAlertStyle": "alert"
    }
  }
}
```

#### Android (app.json)
```json
{
  "android": {
    "permissions": [
      "WAKE_LOCK",
      "RECEIVE_BOOT_COMPLETED", 
      "VIBRATE",
      "SCHEDULE_EXACT_ALARM",
      "USE_EXACT_ALARM",
      "REQUEST_IGNORE_BATTERY_OPTIMIZATIONS"
    ]
  }
}
```

## 🎵 Audio Implementation Details

### Custom Alarm Sounds

Place MP3 files in `assets/sounds/`:
```
assets/
  sounds/
    ├── gentle-rain.mp3
    ├── forest-birds.mp3
    ├── classic-beep.mp3
    └── energetic-wake.mp3
```

### Audio Service Implementation

```typescript
// services/AudioService.ts
import { Audio } from 'expo-av';

export class AudioService {
  private static sound: Audio.Sound | null = null;
  
  static async initialize() {
    await Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
      interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
      shouldDuckAndroid: false,
      playThroughEarpieceAndroid: false,
    });
  }

  static async playAlarmSound(soundFile: string, volume: number = 1.0): Promise<Audio.Sound> {
    try {
      // Stop any currently playing sound
      await this.stopCurrentSound();
      
      const { sound } = await Audio.Sound.createAsync(
        { uri: soundFile },
        {
          shouldPlay: true,
          isLooping: true,
          volume,
        },
        (status) => {
          if (status.isLoaded && status.error) {
            console.error('Audio playback error:', status.error);
          }
        }
      );
      
      this.sound = sound;
      return sound;
    } catch (error) {
      console.error('Failed to play alarm sound:', error);
      throw error;
    }
  }

  static async stopCurrentSound() {
    if (this.sound) {
      try {
        await this.sound.stopAsync();
        await this.sound.unloadAsync();
      } catch (error) {
        console.error('Error stopping sound:', error);
      } finally {
        this.sound = null;
      }
    }
  }

  static async fadeIn(duration: number = 3000) {
    // Implement gradual volume increase for gentle wake-up
    if (!this.sound) return;
    
    const steps = 20;
    const stepDuration = duration / steps;
    
    for (let i = 0; i <= steps; i++) {
      const volume = i / steps;
      await this.sound.setVolumeAsync(volume);
      await new Promise(resolve => setTimeout(resolve, stepDuration));
    }
  }
}
```

## 🔔 Smart Alarm UI Components

### Sleep Profile Setup Component

```tsx
// components/SleepProfileSetup.tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GlassCard, GlassButton } from './GlassCard';
import { SmartAlarmService } from '../services/SmartAlarmService';

interface SleepProfileSetupProps {
  userId: string;
  onProfileCreated: () => void;
}

export const SleepProfileSetup: React.FC<SleepProfileSetupProps> = ({ 
  userId, 
  onProfileCreated 
}) => {
  const [sleepDuration, setSleepDuration] = useState(8);
  const [weekdayWakeTime, setWeekdayWakeTime] = useState('08:00');
  const [weekendWakeTime, setWeekendWakeTime] = useState('10:00');
  const [yoloMode, setYoloMode] = useState(false);

  const handleCreateProfile = async () => {
    await SmartAlarmService.createSleepProfile({
      userId,
      sleepDurationGoal: sleepDuration,
      latestWakeTimeWeekday: weekdayWakeTime,
      latestWakeTimeWeekend: weekendWakeTime,
      yoloWeekendMode: yoloMode,
    });
    
    onProfileCreated();
  };

  return (
    <GlassCard variant="lighter" style={styles.container}>
      <Text style={styles.title}>🌙 Setup Your Sleep Profile</Text>
      <Text style={styles.subtitle}>Let's optimize your sleep schedule</Text>
      
      {/* Sleep Duration Selector */}
      <View style={styles.section}>
        <Text style={styles.label}>How many hours of sleep do you need?</Text>
        <View style={styles.durationSelector}>
          {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((hours) => (
            <GlassButton
              key={hours}
              title={`${hours}h`}
              variant={sleepDuration === hours ? 'primary' : 'ghost'}
              size="small"
              onPress={() => setSleepDuration(hours)}
              style={styles.durationButton}
            />
          ))}
        </View>
      </View>

      {/* Weekday Wake Time */}
      <View style={styles.section}>
        <Text style={styles.label}>Latest wake time (weekdays)</Text>
        <Text style={styles.helperText}>When do you MUST be awake for work/school?</Text>
        <GlassButton
          title={weekdayWakeTime}
          variant="secondary"
          onPress={() => {/* Show time picker */}}
          style={styles.timeButton}
        />
      </View>

      {/* Weekend Wake Time */}
      <View style={styles.section}>
        <Text style={styles.label}>Latest wake time (weekends)</Text>
        <GlassButton
          title={weekendWakeTime}
          variant="secondary"
          onPress={() => {/* Show time picker */}}
          style={styles.timeButton}
        />
      </View>

      {/* YOLO Weekend Mode */}
      <View style={styles.section}>
        <Text style={styles.label}>🎉 YOLO Weekend Mode</Text>
        <Text style={styles.helperText}>
          Prioritize sleep over deadlines on weekends
        </Text>
        <GlassButton
          title={yoloMode ? '🎊 YOLO Mode ON' : '😴 Normal Mode'}
          variant={yoloMode ? 'primary' : 'secondary'}
          onPress={() => setYoloMode(!yoloMode)}
          style={styles.yoloButton}
        />
      </View>

      <GlassButton
        title="🚀 Create Smart Alarm"
        variant="primary"
        size="large"
        onPress={handleCreateProfile}
        style={styles.createButton}
      />
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  container: {
    margin: 16,
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 30,
  },
  section: {
    marginBottom: 25,
  },
  label: {
    fontSize: 18,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 12,
    fontStyle: 'italic',
  },
  durationSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationButton: {
    flex: 0,
    minWidth: 60,
  },
  timeButton: {
    alignSelf: 'flex-start',
    minWidth: 120,
  },
  yoloButton: {
    alignSelf: 'flex-start',
  },
  createButton: {
    marginTop: 20,
  },
});
```

### Smart Alarm Dashboard

```tsx
// components/SmartAlarmDashboard.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { GlassCard, GlassButton, GlassProgressBar } from './GlassCard';
import { SmartAlarmService } from '../services/SmartAlarmService';

interface SmartAlarmDashboardProps {
  userId: string;
}

export const SmartAlarmDashboard: React.FC<SmartAlarmDashboardProps> = ({ userId }) => {
  const [sleepProfile, setSleepProfile] = useState(null);
  const [nextWakeTime, setNextWakeTime] = useState<Date | null>(null);
  const [bedtimeRecommendation, setBedtimeRecommendation] = useState<Date | null>(null);
  const [sleepDebtHours, setSleepDebtHours] = useState(0);

  const handleGoingToBed = async () => {
    await SmartAlarmService.goingToBed(userId);
    // Update UI to show sleep tracking is active
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      {/* Next Wake Time Card */}
      <GlassCard variant="primary" style={styles.wakeTimeCard}>
        <Text style={styles.cardTitle}>🌅 Next Wake Up</Text>
        {nextWakeTime ? (
          <Text style={styles.wakeTime}>{formatTime(nextWakeTime)}</Text>
        ) : (
          <Text style={styles.noAlarm}>Tap "Going to bed" to set smart alarm</Text>
        )}
        <Text style={styles.sleepGoal}>
          Goal: {sleepProfile?.sleepDurationGoal || 8}h sleep
        </Text>
      </GlassCard>

      {/* Bedtime Recommendation */}
      <GlassCard variant="lighter" style={styles.bedtimeCard}>
        <View style={styles.bedtimeHeader}>
          <Text style={styles.cardTitle}>💤 Optimal Bedtime</Text>
          {bedtimeRecommendation && (
            <Text style={styles.bedtimeTime}>
              {formatTime(bedtimeRecommendation)}
            </Text>
          )}
        </View>
        
        <Text style={styles.bedtimeHint}>
          To get {sleepProfile?.sleepDurationGoal || 8}h sleep and wake by{' '}
          {sleepProfile?.latestWakeTimeWeekday || '8:00 AM'}
        </Text>

        <GlassButton
          title="😴 Going to Bed"
          variant="primary"
          size="large"
          onPress={handleGoingToBed}
          style={styles.bedtimeButton}
        />
      </GlassCard>

      {/* Sleep Debt Tracker */}
      {sleepDebtHours > 0 && (
        <GlassCard variant="darker" style={styles.sleepDebtCard}>
          <Text style={styles.cardTitle}>⚠️ Sleep Debt</Text>
          <Text style={styles.sleepDebtText}>
            You owe yourself {sleepDebtHours.toFixed(1)} hours of sleep
          </Text>
          <GlassProgressBar 
            progress={Math.min(sleepDebtHours / 10, 1)} 
            style={styles.debtProgress}
          />
          <Text style={styles.sleepDebtHint}>
            Consider sleeping early this weekend to catch up
          </Text>
        </GlassCard>
      )}

      {/* Weekend YOLO Status */}
      {sleepProfile?.yoloWeekendMode && (
        <GlassCard variant="primary" style={styles.yoloCard}>
          <Text style={styles.yoloTitle}>🎉 YOLO Weekend Mode</Text>
          <Text style={styles.yoloText}>
            Flexible sleep schedule on weekends - prioritizing rest over deadlines
          </Text>
        </GlassCard>
      )}

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <GlassButton
          title="📊 Sleep Stats"
          variant="ghost"
          size="medium"
          onPress={() => {/* Navigate to sleep analytics */}}
        />
        <GlassButton
          title="⚙️ Adjust Profile"
          variant="ghost"
          size="medium"
          onPress={() => {/* Navigate to profile settings */}}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
  },
  wakeTimeCard: {
    padding: 24,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 12,
  },
  wakeTime: {
    fontSize: 48,
    fontWeight: '200',
    color: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 8,
  },
  noAlarm: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  sleepGoal: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  bedtimeCard: {
    padding: 20,
  },
  bedtimeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bedtimeTime: {
    fontSize: 24,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.95)',
  },
  bedtimeHint: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 16,
  },
  bedtimeButton: {
    alignSelf: 'center',
  },
  sleepDebtCard: {
    padding: 20,
  },
  sleepDebtText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 12,
  },
  debtProgress: {
    marginBottom: 8,
  },
  sleepDebtHint: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    fontStyle: 'italic',
  },
  yoloCard: {
    padding: 16,
    alignItems: 'center',
  },
  yoloTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.95)',
    marginBottom: 8,
  },
  yoloText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
});
```

### Alarm Ringing Screen

```tsx
// screens/AlarmRingingScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, Dimensions, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { GlassButton } from '../components/GlassCard';
import { AudioService } from '../services/AudioService';

interface AlarmRingingScreenProps {
  route: {
    params: {
      alarmId: string;
      title: string;
      soundFile: string;
    };
  };
  navigation: any;
}

export const AlarmRingingScreen: React.FC<AlarmRingingScreenProps> = ({
  route,
  navigation,
}) => {
  const { alarmId, title, soundFile } = route.params;
  const [snoozeCount, setSnoozeCount] = useState(0);

  useEffect(() => {
    // Start playing alarm sound
    AudioService.playAlarmSound(soundFile);
    
    // Fade in volume for gentle wake-up
    AudioService.fadeIn(2000);

    return () => {
      // Cleanup when component unmounts
      AudioService.stopCurrentSound();
    };
  }, [soundFile]);

  const handleDismiss = async () => {
    await AudioService.stopCurrentSound();
    navigation.goBack();
  };

  const handleSnooze = async () => {
    await AudioService.stopCurrentSound();
    setSnoozeCount(prev => prev + 1);
    
    // Schedule snooze (5 minutes)
    const snoozeTime = new Date(Date.now() + 5 * 60 * 1000);
    // Reschedule alarm logic here
    
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* Gradient background with sunrise colors */}
      <LinearGradient
        colors={['#FF6B35', '#F89541', '#FFE4B5']}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      />

      <View style={styles.content}>
        <Text style={styles.timeText}>
          {new Date().toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </Text>
        
        <Text style={styles.titleText}>{title}</Text>
        
        {snoozeCount > 0 && (
          <Text style={styles.snoozeText}>
            Snoozed {snoozeCount} time{snoozeCount > 1 ? 's' : ''}
          </Text>
        )}
      </View>

      <View style={styles.buttonContainer}>
        <GlassButton
          title="Snooze (5 min)"
          onPress={handleSnooze}
          variant="secondary"
          size="large"
          style={styles.snoozeButton}
        />
        
        <GlassButton
          title="Dismiss"
          onPress={handleDismiss}
          variant="primary"
          size="large"
          style={styles.dismissButton}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 50,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timeText: {
    fontSize: 72,
    fontWeight: '200',
    color: 'rgba(255, 255, 255, 0.95)',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  titleText: {
    fontSize: 24,
    fontWeight: '300',
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    marginTop: 20,
    letterSpacing: 1,
  },
  snoozeText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginTop: 10,
  },
  buttonContainer: {
    width: '100%',
    paddingHorizontal: 32,
    gap: 16,
  },
  snoozeButton: {
    marginBottom: 12,
  },
  dismissButton: {
    marginBottom: 20,
  },
});
```

## 📋 User Education & UX Best Practices

### Setting User Expectations

1. **Clear Onboarding**: Explain app limitations upfront
2. **Permission Requests**: Justify why each permission is needed
3. **Battery Optimization**: Guide users through device settings
4. **Backup Suggestions**: Recommend keeping device plugged in

### UX Patterns for Reliability

```typescript
// components/AlarmReliabilityCheck.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, Linking, Platform } from 'react-native';
import { GlassCard, GlassButton } from './GlassCard';
import * as Notifications from 'expo-notifications';

export const AlarmReliabilityCheck: React.FC = () => {
  const [permissions, setPermissions] = useState({
    notifications: false,
    backgroundRefresh: false,
    doNotDisturb: false,
  });

  useEffect(() => {
    checkPermissions();
  }, []);

  const checkPermissions = async () => {
    const notificationStatus = await Notifications.getPermissionsAsync();
    
    setPermissions(prev => ({
      ...prev,
      notifications: notificationStatus.status === 'granted',
    }));
  };

  const openSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };

  return (
    <GlassCard variant="lighter" style={{ margin: 16, padding: 20 }}>
      <Text style={styles.title}>Alarm Reliability Check</Text>
      
      <View style={styles.checkItem}>
        <Text style={styles.checkText}>
          ✅ Notifications: {permissions.notifications ? 'Enabled' : 'Disabled'}
        </Text>
      </View>

      <Text style={styles.subtitle}>For best results:</Text>
      <Text style={styles.tip}>• Keep app open while sleeping</Text>
      <Text style={styles.tip}>• Connect to power source</Text>
      <Text style={styles.tip}>• Disable "Do Not Disturb"</Text>
      <Text style={styles.tip}>• Allow background app refresh</Text>

      <GlassButton
        title="Open Settings"
        onPress={openSettings}
        variant="secondary"
        style={{ marginTop: 15 }}
      />
    </GlassCard>
  );
};
```

## 🔧 Testing & Debugging

### Testing Strategies

1. **Foreground Testing**: App active, screen on
2. **Background Testing**: App backgrounded, screen off
3. **Killed App Testing**: Force quit app, test notifications
4. **Low Battery Testing**: Test with various battery levels
5. **Different Time Zones**: Test alarm scheduling across zones

### Debug Logging

```typescript
// utils/AlarmLogger.ts
export class AlarmLogger {
  static log(event: string, data?: any) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      event,
      data,
      appState: AppState.currentState,
      batteryLevel: 'unknown', // Would need expo-battery
    };
    
    console.log('ALARM_LOG:', JSON.stringify(logEntry, null, 2));
    
    // In production, send to analytics service
    // Analytics.track('alarm_event', logEntry);
  }
}
```

## 📈 Production Considerations

### Monitoring & Analytics

Track key metrics:
- Alarm creation success rate
- Alarm trigger accuracy
- Snooze patterns
- Dismissal time after alarm
- User settings preferences

### Error Handling

```typescript
// utils/AlarmErrorHandler.ts
export class AlarmErrorHandler {
  static handleError(error: Error, context: string) {
    AlarmLogger.log('alarm_error', {
      error: error.message,
      context,
      stack: error.stack,
    });

    // Show user-friendly error messages
    if (error.message.includes('permissions')) {
      // Guide user to enable permissions
    } else if (error.message.includes('audio')) {
      // Fallback to system sounds
    }
  }
}
```

### Performance Optimization

1. **Lazy Loading**: Only load audio when needed
2. **Memory Management**: Unload sounds after use
3. **Battery Efficiency**: Minimize background processing
4. **Network Usage**: Cache alarm sounds locally

## 🚀 Future Enhancements

### Advanced Features
- **Smart Wake-up**: Wake during lighter sleep phases
- **Location-based Alarms**: Different alarms for different places
- **Weather Integration**: Adjust alarm based on weather
- **Community Features**: Group alarms with friends
- **Health Integration**: Connect with sleep tracking apps

### Technical Roadmap
1. **Phase 1**: Basic notification alarms
2. **Phase 2**: Hybrid foreground/background system
3. **Phase 3**: Custom native modules
4. **Phase 4**: AI-powered wake optimization

## 📚 Additional Resources

### Libraries & Tools
- **expo-notifications**: Official Expo notification API
- **expo-av**: Audio playback and recording
- **expo-haptics**: Haptic feedback
- **expo-keep-awake**: Prevent screen sleep
- **react-native-alarm-clock**: Third-party alarm library
- **expo-alarm-module**: Custom alarm module for Expo

### Platform Documentation
- [iOS Local Notifications](https://developer.apple.com/documentation/usernotifications)
- [Android AlarmManager](https://developer.android.com/reference/android/app/AlarmManager)
- [Expo Notifications Guide](https://docs.expo.dev/versions/latest/sdk/notifications/)

### Community Examples
- [Expo Alarm Clock Example](https://github.com/expo/examples/tree/master/alarm-clock)
- [React Native Alarm Apps](https://github.com/topics/react-native-alarm)

---

## 💡 Final Recommendations for Smart Sleep Alarms

For the "Wake Up" app, I recommend implementing the **Smart Sleep-Based Alarm System**:

### **Phase 1: Core Smart Alarm (MVP)**
1. **Sleep Profile Setup**: Duration goal, latest wake times, YOLO weekend mode
2. **Bedtime Recommendations**: Calculate optimal bedtime suggestions  
3. **Adaptive Scheduling**: "Going to bed" button reschedules alarm dynamically
4. **Basic Sleep Tracking**: Motion detection for sleep onset
5. **Morning Feedback**: Sleep quality and mood ratings

### **Phase 2: Enhanced Intelligence**
1. **Sleep Debt Tracking**: Accumulate and suggest recovery periods
2. **Pattern Learning**: Improve predictions based on user behavior
3. **Seasonal Adjustments**: Adapt to daylight changes and holidays
4. **Community Integration**: Sleep challenges with friends
5. **Health App Integration**: Sync with Apple Health/Google Fit

### **Phase 3: Advanced Features** 
1. **Light Sleep Detection**: Wake during lighter sleep phases
2. **Environmental Factors**: Consider weather, stress, calendar events
3. **Smart Home Integration**: Adjust room temperature, lighting
4. **AI Coaching**: Personalized sleep improvement suggestions

### **Why This Approach Is Revolutionary**

1. **Health-First**: Prioritizes sleep quality over rigid schedules
2. **Adaptive**: Learns and adjusts to real user behavior
3. **Forgiving**: Accommodates late nights and lifestyle changes
4. **Community-Driven**: Leverages social accountability for better sleep habits
5. **Glass Morphism Perfect**: The fluid, adaptive UI matches fluid, adaptive scheduling

### **Technical Implementation Priority**

```typescript
// Start with this simple but intelligent approach:
const smartAlarm = {
  sleepGoal: 8, // hours
  latestWake: "8:00 AM", // deadline
  yoloWeekend: true, // flexible Saturdays
  adaptToUser: true // learn patterns
};
```

### **Competitive Advantage**

Unlike traditional alarm apps that fight against user behavior, your smart system **works with human nature**:

- **Traditional**: "You must wake at 7:00 AM" (rigid, stressful)
- **Wake Up**: "Let's get you 8 hours of sleep, waking by 8:00 AM" (flexible, supportive)

The glass morphism UI and community features perfectly complement this approach - users who engage with the community naturally keep better sleep schedules, making the smart alarm system more effective.

**Remember**: You're not building an alarm clock, you're building a **sleep wellness platform** that happens to wake people up optimally.