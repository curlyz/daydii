# Audio Player & Push Notifications Documentation

This document provides comprehensive documentation for the Rise app's audio player and push notification system, designed for background music playback, media controls, and alarm functionality.

## Overview

The audio system consists of two main services:

- **AudioPlayerService**: Handles background audio playback with media session integration
- **NotificationService**: Manages push notifications for media controls and alarms

## AudioPlayerService

### Core Features

- **Background Playback**: Music continues when app is backgrounded
- **Media Session Integration**: Native lock screen controls (iOS/Android)
- **Queue Management**: Automatic track advancement and playlist handling
- **Position Tracking**: Real-time playback position updates
- **Audio Interruption Handling**: Proper behavior during calls/other audio

### Configuration

#### Audio Mode Setup

```typescript
await Audio.setAudioModeAsync({
  allowsRecordingIOS: false,
  interruptionModeIOS: InterruptionModeIOS.DoNotMix,
  playsInSilentModeIOS: true,
  shouldDuckAndroid: true,
  interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
  playThroughEarpieceAndroid: false,
  staysActiveInBackground: true, // Critical for background playback
});
```

#### iOS Background Modes (app.json)

```json
{
  "ios": {
    "infoPlist": {
      "UIBackgroundModes": [
        "audio", // Required for background audio
        "background-processing", // For background tasks
        "background-app-refresh", // For app refresh
        "remote-notification" // For push notifications
      ]
    }
  }
}
```

#### Android Permissions (app.json)

```json
{
  "android": {
    "permissions": [
      "FOREGROUND_SERVICE", // Required for background audio
      "POST_NOTIFICATIONS", // For notification display
      "MODIFY_AUDIO_SETTINGS", // For audio control
      "ACCESS_NOTIFICATION_POLICY", // For notification access
      "WAKE_LOCK", // For keeping device awake
      "VIBRATE" // For notification vibration
    ]
  }
}
```

### Usage Examples

#### Basic Playback

```typescript
import { audioPlayerService } from '@/services/AudioPlayerService';

// Initialize the service
await audioPlayerService.initialize();

// Load and play a track
const musicAsset = {
  id: 'track-1',
  title: 'Peaceful Morning',
  artist: 'Rise Music',
  localPath: '/path/to/audio.mp3',
};

await audioPlayerService.loadAndPlay(musicAsset);

// Control playback
await audioPlayerService.pause();
await audioPlayerService.play();
await audioPlayerService.stop();
```

#### Queue Management

```typescript
// Set a playlist
const playlist = [track1, track2, track3];
await audioPlayerService.setQueue(playlist, 0); // Start with first track

// Navigate tracks
await audioPlayerService.next();
await audioPlayerService.previous();

// Control settings
await audioPlayerService.setVolume(0.8);
await audioPlayerService.setLoop(true);
```

#### State Monitoring

```typescript
// Subscribe to state changes
const unsubscribe = audioPlayerService.subscribe(state => {
  console.log('Current track:', state.currentTrack?.title);
  console.log('Is playing:', state.isPlaying);
  console.log('Position:', state.position);
  console.log('Duration:', state.duration);
});

// Get current state
const currentState = audioPlayerService.getState();
```

### Media Session Integration

The service automatically creates media session notifications with:

- **Track Title & Artist**: Displayed in notification
- **Album Art**: If available in track metadata
- **Control Buttons**: Play/Pause, Next, Previous
- **Progress Bar**: Current playback position (iOS)

## NotificationService

### Core Features

- **Interactive Notifications**: Buttons for actions (snooze, dismiss, media controls)
- **Multiple Channels**: Separate channels for alarms, music, general notifications
- **Background Tasks**: Processing notifications when app is backgrounded
- **Cross-Platform**: iOS and Android optimized implementations

### Notification Categories

#### Alarm Notifications

```typescript
const alarmNotification = {
  id: 'alarm-1',
  title: 'Wake Up!',
  body: 'Your morning alarm is ringing',
  scheduledFor: new Date(),
  soundName: 'alarm-sound',
  snoozeMinutes: 5,
};

await notificationService.scheduleAlarm(alarmNotification);
```

**Interactive Actions:**

- **Snooze**: Reschedules alarm for 5 minutes (configurable)
- **Dismiss**: Cancels the alarm completely

#### Media Control Notifications

```typescript
const mediaNotification = {
  trackTitle: 'Peaceful Morning',
  artistName: 'Rise Music',
  isPlaying: true,
  artworkUri: 'path/to/artwork.jpg',
};

await notificationService.showMusicControlNotification(mediaNotification);
```

**Interactive Actions:**

- **Play/Pause**: Toggle playback
- **Next**: Skip to next track
- **Previous**: Go to previous track

### Android Notification Channels

#### Alarm Channel

```typescript
{
  name: 'Alarms',
  importance: AndroidImportance.MAX,      // Highest priority
  vibrationPattern: [0, 250, 250, 250],  // Strong vibration
  lightColor: '#FF6B35',                  // Orange light
  sound: 'default',                       // Default alarm sound
  bypassDnd: true                         // Bypass Do Not Disturb
}
```

#### Music Channel

```typescript
{
  name: 'Music Controls',
  importance: AndroidImportance.LOW,      // Low priority (no popup)
  vibrationPattern: [0],                  // No vibration
  sound: null,                            // No sound
  enableLights: false,                    // No LED
  enableVibrate: false                    // No vibration
}
```

### iOS Notification Features

#### Critical Alerts

```typescript
const permissions = await Notifications.requestPermissionsAsync({
  ios: {
    allowAlert: true,
    allowBadge: true,
    allowSound: true,
    allowCriticalAlerts: true, // For important alarms
    allowAnnouncements: true, // For Siri announcements
  },
});
```

### Background Tasks

#### Alarm Processing

```typescript
TaskManager.defineTask('alarm-background-task', ({ data, error }) => {
  if (error) {
    console.error('Alarm background task error:', error);
    return;
  }

  // Process alarm logic when app is backgrounded
  console.log('Processing alarm in background:', data);
});
```

#### Notification Processing

```typescript
TaskManager.defineTask('notification-background-task', ({ data, error }) => {
  if (error) {
    console.error('Notification background task error:', error);
    return;
  }

  // Handle notification responses in background
  console.log('Processing notification in background:', data);
});
```

## Integration with React Context

### MusicPlayerContext Integration

The MusicPlayerContext serves as the main interface, wrapping the AudioPlayerService:

```typescript
import { audioPlayerService } from '@/services/AudioPlayerService';
import { notificationService } from '@/services/NotificationService';

export const MusicPlayerProvider = ({ children }) => {
  useEffect(() => {
    const initializeServices = async () => {
      await audioPlayerService.initialize();
      await notificationService.initialize();
    };

    initializeServices();
  }, []);

  // Subscribe to audio service state changes
  useEffect(() => {
    const unsubscribe = audioPlayerService.subscribe(audioState => {
      setState(prevState => ({
        ...prevState,
        ...audioState,
      }));
    });

    return unsubscribe;
  }, []);
};
```

### Usage in Components

```typescript
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';

export const MusicControls = () => {
  const { state, play, pause, next, previous } = useMusicPlayer();

  return (
    <View>
      <Text>{state.currentTrack?.title}</Text>
      <Button onPress={() => state.isPlaying ? pause() : play()}>
        {state.isPlaying ? 'Pause' : 'Play'}
      </Button>
      <Button onPress={previous}>Previous</Button>
      <Button onPress={next}>Next</Button>
    </View>
  );
};
```

## Platform-Specific Considerations

### iOS Specific

#### Background App Refresh

- **Must be enabled** in device settings for background audio
- Users can disable per-app in Settings > General > Background App Refresh

#### Silent Mode

- `playsInSilentModeIOS: true` ensures audio plays even in silent mode
- Critical for alarm functionality

#### Interruption Handling

- Automatically pauses during phone calls
- Resumes when call ends (if was playing before)
- Respects other audio apps (DoNotMix mode)

### Android Specific

#### Foreground Service

- Required for long-running background audio
- Displays persistent notification while audio is playing
- Cannot be dismissed by user while service is active

#### Battery Optimization

- Users may need to disable battery optimization for the app
- Required for reliable background processing
- Can be requested programmatically

#### Do Not Disturb

- Alarm notifications can bypass DND mode with proper permissions
- Music controls respect DND settings

## Performance Optimizations

### Memory Management

```typescript
// Cleanup when no longer needed
useEffect(() => {
  return () => {
    audioPlayerService.cleanup();
    notificationService.cleanup();
  };
}, []);
```

### Battery Efficiency

- Position updates limited to 1-second intervals
- Background tasks only run when necessary
- Audio session properly configured to avoid conflicts

### Network Optimization

- Automatic download and caching of music files
- Fallback to streaming if local file unavailable
- Efficient queue preloading

## Debugging & Troubleshooting

### Common Issues

#### Background Audio Not Working

1. Check `UIBackgroundModes` in app.json
2. Verify `staysActiveInBackground: true` in audio mode
3. Ensure proper permissions are granted

#### Notifications Not Appearing

1. Check notification permissions
2. Verify notification channels (Android)
3. Check Do Not Disturb settings

#### Media Controls Not Responding

1. Verify notification response handlers are registered
2. Check media session setup
3. Ensure proper notification categories

### Debugging Tools

#### Service State Logging

```typescript
// Enable detailed logging
audioPlayerService.subscribe(state => {
  console.log('Audio State:', {
    track: state.currentTrack?.title,
    playing: state.isPlaying,
    position: state.position,
    duration: state.duration,
  });
});
```

#### Notification Debugging

```typescript
// Log all notification events
Notifications.addNotificationReceivedListener(notification => {
  console.log('Notification received:', notification);
});

Notifications.addNotificationResponseReceivedListener(response => {
  console.log('Notification response:', response);
});
```

## Security Considerations

### Audio File Access

- All audio files should be properly validated before playback
- Use secure local storage for cached files
- Implement proper error handling for corrupted files

### Notification Content

- Never include sensitive information in notification content
- Validate all notification data before processing
- Implement proper authentication for notification actions

### Background Processing

- Limit background task duration to prevent battery drain
- Implement proper error handling for background failures
- Use secure communication for any network requests

## Testing Guidelines

### Unit Testing

- Test audio service state management
- Verify notification scheduling and cancellation
- Test queue management functionality

### Integration Testing

- Test background audio playback
- Verify notification interactions
- Test service initialization and cleanup

### Device Testing

- Test on various iOS and Android versions
- Verify behavior with different notification settings
- Test with various audio interruption scenarios

## Future Enhancements

### Planned Features

- **Crossfade**: Smooth transitions between tracks
- **Equalizer**: Audio enhancement controls
- **Sleep Timer**: Automatic playback stop
- **Smart Volume**: Adaptive volume based on environment
- **Lyrics Display**: Synchronized lyrics in notifications

### Performance Improvements

- **Audio Streaming**: Direct streaming without full download
- **Predictive Caching**: Preload likely next tracks
- **Compression**: Optimized audio formats for mobile

This documentation provides a complete reference for the audio player and push notification system. For implementation details, refer to the source code in `src/services/AudioPlayerService.ts` and `src/services/NotificationService.ts`.
