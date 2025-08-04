# Background Services

## Overview

Daydii implements sophisticated background services for wake-up functionality, audio management, and background task execution. The system uses a unified audio architecture with session-based arbitration and comprehensive resource management.

## Core Architecture

### Audio Manager (`/apps/mobile/src/services/audio/AudioManager.service.ts`)

Unified audio manager providing single source of truth for all audio operations.

**Key Features:**
- Single expo-audio AudioPlayer instance
- Session-based arbitration with priorities  
- Background audio and notification support
- Proper resource management and cleanup
- Unified event system for state updates

**Architecture:**
```typescript
enum AudioSessionType {
  ALARM = 'alarm',    // Wake-up alarms
  MUSIC = 'music',    // Background music/media
  PREVIEW = 'preview' // UI sound previews
}

enum AudioSessionPriority {
  ALARM = 100,   // Highest priority
  MUSIC = 50,    // Medium priority  
  PREVIEW = 10   // Lowest priority
}
```

### Alarm Audio Service (`/apps/mobile/src/services/audio/AlarmAudio.service.ts`)

Specialized service for alarm-related audio functionality built on top of AudioManager.

**Core Features:**
- Multiple wake-up methods (music, podcast, rain sounds)
- Preview and wake-up session management
- Volume ramping and fade effects
- Emergency stop functionality

## Audio Session Management

### Session Configuration
```typescript
interface AudioSessionConfig {
  type: AudioSessionType;
  priority: AudioSessionPriority;
  track: AudioTrack;
  volume?: number;
  loop?: boolean;
  fadeInDuration?: number;
  fadeOutDuration?: number;
}

// Example: Start wake-up session
const sessionConfig: AudioSessionConfig = {
  type: AudioSessionType.ALARM,
  priority: AudioSessionPriority.ALARM,
  track: asset.track,
  volume: 0.3,
  loop: true,
  fadeInDuration: 1000,
  fadeOutDuration: 500,
};
```

### Priority-Based Arbitration
Higher priority sessions can interrupt lower priority ones:
- **ALARM (100)**: Wake-up alarms - cannot be interrupted
- **MUSIC (50)**: Background music - interrupted by alarms
- **PREVIEW (10)**: UI sounds - interrupted by music/alarms

## Wake-Up Methods

### Audio Assets Configuration
```typescript
const ALARM_AUDIO_ASSETS: Record<AlarmMethodType, AlarmAudioAsset> = {
  music: {
    method: 'music',
    track: {
      id: 'alarm-music',
      title: 'Gentle Wake Music',
      artist: 'Daydii',
      source: { assetId: wakeUpMusicFile },
    },
    defaultVolume: 0.3,
    isLooping: true,
  },
  podcast: {
    method: 'podcast',
    track: {
      id: 'alarm-podcast', 
      title: 'Morning Podcast',
      artist: 'Daydii',
      source: { assetId: wakeUpPodcastFile },
    },
    defaultVolume: 0.4,
    isLooping: false,
  },
  rain_sounds: {
    method: 'rain_sounds',
    track: {
      id: 'alarm-rain',
      title: 'Gentle Rain Sounds',
      artist: 'Daydii',
      source: { assetId: rainSoundsFile },
    },
    defaultVolume: 0.2,
    isLooping: true,
  },
};
```

### Session Types
```typescript
type AlarmSessionType = 'preview' | 'wakeup' | 'background';

// Preview - low volume, short duration for UI feedback
await alarmAudioService.play('music', 'preview', {
  fadeInDuration: 1000,
  volume: 0.3,
});

// Wake-up - full alarm functionality with volume ramping
await alarmAudioService.play('music', 'wakeup', {
  fadeInDuration: 800,
  volume: 0.1, // Starts low, ramps up
});
```

## WakeUp Service (`/apps/mobile/src/services/notification/WakeUp.service.ts`)

High-level wake-up orchestration service that coordinates audio and commitment levels.

### Wake-Up Configuration
```typescript
interface WakeUpConfig {
  method: WakeUpMethod;
  commitmentLevel: CommitmentLevel;
  targetTime: Date;
  prepTime: Date;
}

type CommitmentLevel = 'gentle' | 'balanced' | 'strict';
```

### Volume Ramping System
```typescript
async executeWakeUp(config: WakeUpConfig): Promise<void> {
  // Start audio with AlarmAudioService
  await alarmAudioService.play(method.type, 'wakeup', {
    fadeInDuration: 800,
    volume: this.getInitialVolume(method.type),
  });

  // Start volume ramping based on commitment level
  await this.startVolumeRamp(commitmentLevel);
}

private getVolumeRampSettings(commitment: CommitmentLevel) {
  switch (commitment) {
    case 'gentle':
      return {
        durationMs: 15 * 60 * 1000, // 15 minutes
        maxVolume: 0.6,
        steps: 30,
      };
    case 'balanced':
      return {
        durationMs: 10 * 60 * 1000, // 10 minutes  
        maxVolume: 0.8,
        steps: 20,
      };
    case 'strict':
      return {
        durationMs: 5 * 60 * 1000, // 5 minutes
        maxVolume: 1.0,
        steps: 10,
      };
  }
}
```

## Background Task Management

### Task Registration
```typescript
const BACKGROUND_AUDIO_TASK = 'daydii-background-audio';

// Register background audio task
TaskManager.defineTask(BACKGROUND_AUDIO_TASK, async ({ data, error }) => {
  if (error) {
    logger.error('Background audio task error', error);
    return;
  }
  
  // Handle background audio continuation
  logger.debug('Background audio task executing', { data });
});
```

### Background Audio Support
- **iOS**: Configured for background audio capability
- **Android**: Uses foreground service for wake-up functionality
- **Task Management**: Registered with expo-task-manager
- **Resource Cleanup**: Proper disposal to prevent memory leaks

## State Management

### AudioManager State
```typescript
interface AudioManagerState {
  // Playback state
  isPlaying: boolean;
  isLoading: boolean;
  position: number; // milliseconds
  duration: number; // milliseconds
  volume: number;
  
  // Session state  
  currentSession: AudioSessionType | null;
  currentTrack: AudioTrack | null;
  
  // Queue state (for MUSIC sessions)
  queue: AudioTrack[];
  currentIndex: number;
  isLooping: boolean;
  isShuffled: boolean;
  
  // Error state
  error: string | null;
}
```

### Event System
```typescript
type AudioEventType = 
  | 'stateChange'
  | 'sessionStart'
  | 'sessionEnd'
  | 'sessionInterrupted'
  | 'trackEnd'
  | 'error';

// Subscribe to audio events
audioManager.on('stateChange', handleStateChange);
audioManager.on('sessionStart', handleSessionStart);
audioManager.on('sessionEnd', handleSessionEnd);
```

## Resource Management

### Cleanup and Disposal
```typescript
// Emergency cleanup for all audio
await audioManager.emergencyCleanup();

// Service-specific cleanup
await alarmAudioService.dispose();
await wakeUpService.stopWakeUp();
```

### Memory Management
- Single AudioPlayer instance to prevent resource conflicts
- Proper cleanup on session end
- Background task lifecycle management
- Event listener cleanup on component unmount

## Integration Points

### Notification System Integration
```typescript
// Coordinate with notification service for alarm delivery
import { notificationService } from '../notification';

// Music control notifications
await notificationService.showMusicControlNotification({
  trackTitle: currentTrack.title,
  artistName: currentTrack.artist,
  isPlaying: audioManager.getState().isPlaying,
});
```

### Database Integration
```typescript
// References smart alarm and sleep profile data
interface WakeUpConfig {
  method: WakeUpMethod;
  commitmentLevel: CommitmentLevel; // From sleep profile
  targetTime: Date;                 // From smart alarm
  prepTime: Date;                   // Calculated prep time
}
```

## Error Handling

### Robust Error Recovery
```typescript
// AlarmAudioService error handling
try {
  await audioManager.startSession(sessionConfig);
} catch (error) {
  logger.error(`Failed to start alarm ${sessionType} session`, error);
  // Attempt emergency cleanup
  await this.emergencyStop();
  throw error;
}

// WakeUp service fallback
catch (error) {
  if (__DEV__) console.error('Wake-up execution failed:', error);
  // Ensure cleanup even on failure
  await this.stopWakeUp();
  throw error;
}
```

### Graceful Degradation
- Continue core functionality even if background audio fails
- Log errors but don't crash the app
- Provide user feedback when audio is unavailable

## Platform Considerations

### iOS Specific
- **Background Audio Capability**: Required in Info.plist
- **Audio Session Categories**: Proper AVAudioSession configuration
- **App Background Modes**: Background audio and background processing

### Android Specific  
- **Foreground Service**: For reliable wake-up functionality
- **Wake Lock**: Ensure device wakes up for alarms
- **Audio Focus**: Proper audio focus management
- **Battery Optimization**: Handle Doze mode and battery optimization

## Implementation Status

✅ **Working:**
- Unified AudioManager with session arbitration
- AlarmAudioService with three wake-up methods
- WakeUp service with commitment-based volume ramping
- Background task registration
- Event-driven state management
- Emergency cleanup and resource management
- Asset-based audio loading
- Preview functionality

⚠️ **Partial:**
- Background task execution (registered but needs testing)
- Music control notifications (structure ready)
- Volume ramping in WakeUp service (logs progression, needs AudioManager integration)

❌ **Not Implemented:**
- Queue management for music sessions
- Shuffle/repeat functionality for music
- Custom sound file uploads
- Advanced audio processing (EQ, effects)
- Cross-fade between tracks

## Usage Examples

### Basic Wake-Up Flow
```typescript
import { wakeUpService } from '@/services/notification/WakeUp.service';

// Execute wake-up with specific configuration
const config: WakeUpConfig = {
  method: {
    type: 'music',
    settings: { volume: 50 },
  },
  commitmentLevel: 'balanced',
  targetTime: new Date(),
  prepTime: new Date(),
};

await wakeUpService.executeWakeUp(config);
```

### Direct Alarm Audio Control
```typescript
import { alarmAudioService } from '@/services/audio/AlarmAudio.service';

// Preview wake-up sound
await alarmAudioService.play('rain_sounds', 'preview', {
  volume: 0.3,
  fadeInDuration: 1000,
});

// Start actual wake-up
await alarmAudioService.play('music', 'wakeup', {
  volume: 0.1,
  fadeInDuration: 800, 
});

// Emergency stop
await alarmAudioService.emergencyStop();
```

### State Monitoring
```typescript
// Subscribe to alarm audio state changes
const unsubscribe = alarmAudioService.subscribe((state) => {
  console.log('Alarm state:', state);
  if (state.isPlaying && state.currentMethod === 'music') {
    // Handle wake-up in progress
  }
});

// Cleanup subscription
unsubscribe();
```

## Dependencies

```json
{
  "expo-audio": "~14.x.x",
  "expo-notifications": "~0.x.x", 
  "expo-task-manager": "~11.x.x",
  "@react-native-async-storage/async-storage": "~2.x.x"
}
```