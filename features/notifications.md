# Notifications System

## Overview

Daydii implements a comprehensive notification system using **Expo Notifications** with support for alarm notifications, media controls, and background task management. The system handles permissions, notification channels, interactive notifications, and background processing.

## Core Implementation

### NotificationService (`/apps/mobile/src/services/notification/Notification.service.ts`)

Singleton service managing all notification functionality with robust error handling and platform-specific optimizations.

**Key Features:**
- iOS/Android permission management
- Interactive notification categories  
- Background task registration
- Alarm scheduling with recurrence
- Media control notifications
- Comprehensive error handling

## Architecture

### Service Initialization

```typescript
class NotificationService {
  private isInitialized = false;
  private scheduledAlarms = new Map<string, string>(); // alarmId -> notificationId

  async initialize(): Promise<void> {
    // Request permissions (critical)
    const hasPermissions = await this.requestPermissions();
    
    // Set notification handler (safe operation)
    this.setupNotificationHandler();
    
    // Set notification categories for interactive notifications
    await this.setupNotificationCategories();
    
    // Register background tasks (best effort)
    await this.registerBackgroundTasks();
  }
}
```

**Error Handling Strategy:**
- Continue initialization even with partial failures
- Log errors but don't block app functionality
- Graceful degradation for missing permissions

## Permission Management

### Cross-Platform Permissions
```typescript
await Notifications.requestPermissionsAsync({
  ios: {
    allowAlert: true,
    allowBadge: true,
    allowSound: true,
    allowCriticalAlerts: true,  // For alarms
  },
  android: {
    allowAlert: true,
    allowBadge: true,
    allowSound: true,
  },
});
```

### Android Notification Channels
```typescript
// Alarm channel - Maximum priority
await Notifications.setNotificationChannelAsync('alarms', {
  name: 'Alarms',
  importance: Notifications.AndroidImportance.MAX,
  vibrationPattern: [0, 250, 250, 250],
  lightColor: '#FF6B35',
  sound: 'default',
  enableLights: true,
  enableVibrate: true,
  bypassDnd: true,  // Critical for wake-up alarms
});

// Music controls - Low priority  
await Notifications.setNotificationChannelAsync('music', {
  name: 'Music Controls',
  importance: Notifications.AndroidImportance.LOW,
  vibrationPattern: [0],
  sound: null,
  enableLights: false,
  enableVibrate: false,
});
```

## Notification Types

### 1. Alarm Notifications

```typescript
interface AlarmNotification {
  id: string;
  title: string;
  body: string;
  scheduledFor: Date;
  soundName?: string;
  isRecurring?: boolean;
  recurringDays?: number[]; // 0 = Sunday, 1 = Monday, etc.
  snoozeMinutes?: number;
}

// Schedule alarm
const notificationId = await notificationService.scheduleAlarm({
  id: 'alarm-123',
  title: 'Wake Up!',
  body: 'Time to start your day',
  scheduledFor: new Date('2024-01-01T07:00:00'),
  isRecurring: true,
  recurringDays: [1, 2, 3, 4, 5], // Weekdays
  snoozeMinutes: 5
});
```

**Recurring Alarm Logic:**
```typescript
private createRecurringTrigger(date: Date, recurringDays: number[]) {
  return {
    repeats: true,
    hour: date.getHours(),
    minute: date.getMinutes(),
    weekday: recurringDays.length === 7 ? undefined : recurringDays[0],
  };
}
```

### 2. Music Control Notifications

```typescript
interface MusicControlNotification {
  trackTitle: string;
  artistName: string;
  isPlaying: boolean;
  artworkUri?: string;
}

// Show persistent music controls
await notificationService.showMusicControlNotification({
  trackTitle: 'Morning Meditation',
  artistName: 'Sleep Sounds',
  isPlaying: true,
});
```

### 3. Interactive Notifications

**Alarm Actions:**
```typescript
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
```

**Media Control Actions:**
```typescript
await Notifications.setNotificationCategoryAsync('MEDIA_CONTROL', [
  { identifier: 'PLAY_PAUSE', buttonTitle: '⏯️' },
  { identifier: 'NEXT', buttonTitle: '⏭️' },
  { identifier: 'PREVIOUS', buttonTitle: '⏮️' },
]);
```

## Background Tasks

### Task Registration
```typescript
const ALARM_BACKGROUND_TASK = 'alarm-background-task';
const NOTIFICATION_BACKGROUND_TASK = 'notification-background-task';

// Define background task handlers
TaskManager.defineTask(ALARM_BACKGROUND_TASK, async ({ data, error }) => {
  if (error) {
    logger.error('Alarm background task error', error);
    return;
  }
  logger.debug('Alarm background task executing', { data });
});
```

**Integration with TaskManager:**
- Handles notifications when app is backgrounded
- Manages alarm state transitions
- Processes notification interactions

## Notification Handler

### Dynamic Behavior Based on Type
```typescript
Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const type = notification.request.content.data?.type;
    
    switch (type) {
      case 'alarm':
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: true,
          priority: Notifications.AndroidNotificationPriority.MAX,
        };
      case 'media-control':
        return {
          shouldShowAlert: false,
          shouldPlaySound: false,
          shouldSetBadge: false,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        };
      default:
        return {
          shouldShowAlert: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        };
    }
  },
});
```

## Response Handling

### Action Processing
```typescript
private handleNotificationResponse(response: Notifications.NotificationResponse) {
  const { actionIdentifier, notification } = response;
  const data = notification.request.content.data;

  switch (data?.type) {
    case 'alarm':
      this.handleAlarmResponse(actionIdentifier, data);
      break;
    case 'media-control':
      this.handleMediaControlResponse(actionIdentifier, data);
      break;
  }
}

private handleAlarmResponse(actionIdentifier: string, data: Record<string, unknown>) {
  const alarmId = data.alarmId as string;
  
  switch (actionIdentifier) {
    case 'SNOOZE':
      this.snoozeAlarm(alarmId, (data.snoozeMinutes as number) || 5);
      break;
    case 'DISMISS':
      logger.info('Alarm dismissed', { alarmId });
      break;
  }
}
```

## Advanced Features

### Snooze Functionality
```typescript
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
    trigger: { date: snoozeTime },
  });
}
```

### Notification Management
```typescript
// Get all scheduled notifications
const notifications = await notificationService.getScheduledNotifications();

// Cancel specific alarm
await notificationService.cancelAlarm('alarm-123');

// Cancel all notifications
await notificationService.cancelAllNotifications();

// Check permissions status
const status = await notificationService.getPermissionsStatus();
```

## Integration Points

### Database Integration
```typescript
// Maps to database schema
const scheduledAlarms = new Map<string, string>(); // alarmId -> notificationId

// References alarm entries from schema
interface AlarmNotification {
  id: string; // References alarms.id or smartAlarms.id
  // ... other properties
}
```

### Logger Integration
```typescript
import { logger } from '../logger';

// Comprehensive logging throughout service
logger.info('Alarm scheduled', { title, scheduledFor });
logger.error('Failed to schedule alarm', error);
logger.debug('Notification response', { actionIdentifier, data });
```

## Platform Differences

### iOS Specific
- **Critical Alerts**: Bypass Do Not Disturb
- **Background App Refresh**: Required for background notifications
- **Sound Files**: Custom alarm sounds in app bundle

### Android Specific  
- **Notification Channels**: Required for targeting API 26+
- **Battery Optimization**: May affect background delivery
- **Exact Alarms**: Special permission for precise timing

## Error Handling

### Graceful Degradation
```typescript
async initialize(): Promise<void> {
  try {
    // Core initialization
  } catch (error) {
    logger.error('NotificationService initialization had errors, but continuing', error);
    
    // Mark as initialized even with errors - partial functionality is better than crashing
    this.isInitialized = true;
    
    // Don't throw - let the app continue without full notification support
  }
}
```

### Permission Fallbacks
- Continue app functionality without notification permissions
- Provide clear user feedback about disabled features
- Graceful handling of permission denials

## Implementation Status

✅ **Working:**
- Cross-platform permission management
- Android notification channels
- Interactive notification categories  
- Alarm scheduling and cancellation
- Snooze functionality
- Media control notifications
- Background task registration
- Response handling for all notification types
- Comprehensive error handling

⚠️ **Partial:**
- Background task execution (defined but not fully tested)
- Custom sound file integration
- Deep notification analytics

❌ **Not Implemented:**
- Push notification server integration
- Notification history/persistence
- Advanced scheduling (lunar cycles, etc.)
- Location-based notifications

## Usage Examples

### Basic Setup
```typescript
import { notificationService } from '@/services/notification';

// Initialize service
await notificationService.initialize();

// Check permissions
const status = await notificationService.getPermissionsStatus();
```

### Schedule Wake-up Alarm
```typescript
await notificationService.scheduleAlarm({
  id: 'morning-alarm',
  title: 'Good Morning!',
  body: 'Time to start your wellness journey',
  scheduledFor: new Date('2024-01-01T07:00:00'),
  isRecurring: true,
  recurringDays: [1, 2, 3, 4, 5], // Weekdays only
  snoozeMinutes: 5
});
```

### Show Music Controls
```typescript
await notificationService.showMusicControlNotification({
  trackTitle: 'Rain Sounds',
  artistName: 'Nature Audio',
  isPlaying: true,
});
```

## Dependencies

```json
{
  "expo-notifications": "~0.x.x",
  "expo-task-manager": "~11.x.x", 
  "@react-native-community/push-notification-ios": "^1.x.x"
}
```