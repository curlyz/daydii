# Audio Implementation Technical Guide

This guide provides step-by-step implementation details for developers working with the Rise app's audio and notification system.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    React Components                         │
├─────────────────────────────────────────────────────────────┤
│                MusicPlayerContext                           │
│           (React Context + State Management)                │
├─────────────────────────────────────────────────────────────┤
│     AudioPlayerService          NotificationService         │
│   (Background Audio Logic)    (Push Notifications)         │
├─────────────────────────────────────────────────────────────┤
│     expo-av                expo-notifications               │
│   expo-task-manager         expo-media-library              │
├─────────────────────────────────────────────────────────────┤
│            Native iOS/Android Audio APIs                    │
└─────────────────────────────────────────────────────────────┘
```

## Service Architecture

### Singleton Pattern

Both services use the singleton pattern to ensure single instances:

```typescript
// AudioPlayerService.ts
class AudioPlayerService {
  private static instance: AudioPlayerService | null = null;

  static getInstance(): AudioPlayerService {
    if (!AudioPlayerService.instance) {
      AudioPlayerService.instance = new AudioPlayerService();
    }
    return AudioPlayerService.instance;
  }
}

export const audioPlayerService = new AudioPlayerService();
```

### State Management

Services maintain internal state and notify subscribers of changes:

```typescript
interface AudioPlayerState {
  currentTrack: MusicAsset | null;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  volume: number;
  isLooping: boolean;
  queue: MusicAsset[];
  currentIndex: number;
}

private listeners: Array<(state: AudioPlayerState) => void> = [];

subscribe(listener: (state: AudioPlayerState) => void): () => void {
  this.listeners.push(listener);
  return () => {
    this.listeners = this.listeners.filter(l => l !== listener);
  };
}

private updateState(updates: Partial<AudioPlayerState>): void {
  this.state = { ...this.state, ...updates };
  this.listeners.forEach(listener => listener(this.state));
}
```

## AudioPlayerService Implementation

### Initialization Flow

```typescript
async initialize(): Promise<void> {
  if (this.isInitialized) return;

  try {
    // 1. Configure audio session for background playback
    await this.setupAudioSession();

    // 2. Set up notification handlers for media controls
    await this.setupNotificationHandlers();

    // 3. Register background task for audio processing
    await this.registerBackgroundTask();

    this.isInitialized = true;
  } catch (error) {
    console.error('Failed to initialize AudioPlayerService:', error);
    throw error;
  }
}
```

### Audio Session Configuration

```typescript
private async setupAudioSession(): Promise<void> {
  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,                           // Disable recording
    interruptionModeIOS: InterruptionModeIOS.DoNotMix,  // Pause on interruption
    playsInSilentModeIOS: true,                         // Play in silent mode
    shouldDuckAndroid: true,                            // Lower volume for notifications
    interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
    playThroughEarpieceAndroid: false,                  // Use speakers/headphones
    staysActiveInBackground: true,                       // CRITICAL: Enable background
  });
}
```

### Media Session Integration

```typescript
private async showMediaNotification(): Promise<void> {
  const { currentTrack, isPlaying } = this.state;
  if (!currentTrack) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: currentTrack.title,
      body: currentTrack.artist || 'Rise - Wellness Music',
      data: {
        type: 'media-control',
        trackId: currentTrack.id
      },
      categoryIdentifier: 'MEDIA_CONTROL',    // Links to interactive buttons
      sticky: true,                           // Persistent notification
      priority: Notifications.AndroidNotificationPriority.HIGH,
    },
    trigger: null, // Show immediately
  });
}
```

### Playback Status Handling

```typescript
private onPlaybackStatusUpdate(status: AVPlaybackStatus): void {
  if (!status.isLoaded) return;

  this.updateState({
    isLoading: false,
    position: status.positionMillis || 0,
    duration: status.durationMillis || 0,
    isPlaying: status.isPlaying || false,
  });

  // Handle automatic track advancement
  if (status.didJustFinish && !status.isLooping) {
    this.handleTrackEnd();
  }
}

private async handleTrackEnd(): Promise<void> {
  const { queue, currentIndex, isLooping } = this.state;

  if (isLooping) {
    await this.seekTo(0);
    return;
  }

  // Auto-advance to next track
  if (currentIndex < queue.length - 1) {
    await this.next();
  } else {
    // End of queue - stop playback
    this.updateState({ isPlaying: false, position: 0 });
    await this.hideMediaNotification();
  }
}
```

## NotificationService Implementation

### Permission Management

```typescript
private async requestPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
        allowAnnouncements: true,
        allowCriticalAlerts: true,    // For alarms that bypass DND
      },
      android: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    finalStatus = status;
  }

  return finalStatus === 'granted';
}
```

### Interactive Notification Categories

```typescript
private async setupNotificationCategories(): Promise<void> {
  // Alarm notification with snooze/dismiss actions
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

  // Media control notification with playback actions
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
```

### Android Notification Channels

```typescript
private async setupAndroidChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  // High-priority alarm channel
  await Notifications.setNotificationChannelAsync('alarms', {
    name: 'Alarms',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#FF6B35',
    sound: 'default',
    enableLights: true,
    enableVibrate: true,
    bypassDnd: true,                    // Bypass Do Not Disturb
  });

  // Low-priority music control channel
  await Notifications.setNotificationChannelAsync('music', {
    name: 'Music Controls',
    importance: Notifications.AndroidImportance.LOW,
    vibrationPattern: [0],              // No vibration
    sound: null,                        // No sound
    enableLights: false,
    enableVibrate: false,
  });
}
```

### Notification Response Handling

```typescript
private handleNotificationResponse(response: Notifications.NotificationResponse): void {
  const { notification, actionIdentifier } = response;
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

private handleAlarmResponse(actionIdentifier: string, data: any): void {
  const alarmId = data.alarmId;

  switch (actionIdentifier) {
    case 'SNOOZE':
      this.snoozeAlarm(alarmId, data.snoozeMinutes || 5);
      break;
    case 'DISMISS':
      console.log(`Alarm dismissed: ${alarmId}`);
      // Could trigger additional logic like logging sleep data
      break;
  }
}

private handleMediaControlResponse(actionIdentifier: string, data: any): void {
  switch (actionIdentifier) {
    case 'PLAY_PAUSE':
      // Communicate with AudioPlayerService
      audioPlayerService.getState().isPlaying
        ? audioPlayerService.pause()
        : audioPlayerService.play();
      break;
    case 'NEXT':
      audioPlayerService.next();
      break;
    case 'PREVIOUS':
      audioPlayerService.previous();
      break;
  }
}
```

## Background Task Implementation

### Task Registration

```typescript
private async registerBackgroundTasks(): Promise<void> {
  // Alarm background task
  if (!TaskManager.isTaskDefined(ALARM_BACKGROUND_TASK)) {
    TaskManager.defineTask(ALARM_BACKGROUND_TASK, ({ data, error }) => {
      if (error) {
        console.error('Alarm background task error:', error);
        return;
      }

      // Process alarm logic when app is backgrounded
      console.log('Processing alarm in background:', data);

      // Could include:
      // - Smart alarm calculations
      // - Sleep pattern analysis
      // - Adaptive alarm timing
    });
  }

  // Audio background task
  if (!TaskManager.isTaskDefined(BACKGROUND_AUDIO_TASK)) {
    TaskManager.defineTask(BACKGROUND_AUDIO_TASK, ({ data, error }) => {
      if (error) {
        console.error('Background audio task error:', error);
        return;
      }

      // Handle background audio processing
      // - Monitor playback status
      // - Handle interruptions
      // - Update media session
    });
  }
}
```

## Context Integration Patterns

### Service Integration in Context

```typescript
export const MusicPlayerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<MusicPlayerState>(initialState);

  // Initialize services on mount
  useEffect(() => {
    const initializeServices = async () => {
      try {
        await audioPlayerService.initialize();
        await notificationService.initialize();
        console.log('Music services initialized successfully');
      } catch (error) {
        console.error('Failed to initialize music services:', error);
      }
    };

    initializeServices();
  }, []);

  // Subscribe to audio service state changes
  useEffect(() => {
    const unsubscribe = audioPlayerService.subscribe(
      (audioState: AudioPlayerState) => {
        setState(prevState => ({
          ...prevState,
          currentTrack: audioState.currentTrack,
          isPlaying: audioState.isPlaying,
          isLoading: audioState.isLoading,
          position: audioState.position,
          duration: audioState.duration,
          volume: audioState.volume,
          isLooping: audioState.isLooping,
          queue: audioState.queue,
          currentIndex: audioState.currentIndex,
        }));
      }
    );

    return unsubscribe;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioPlayerService.cleanup();
      notificationService.cleanup();
    };
  }, []);
};
```

### Automatic Download Integration

```typescript
const loadAndPlay = async (asset: MusicAsset): Promise<void> => {
  try {
    // Check for local file first
    let localPath = await localDataStore.getLocalMusicPath(asset.id);

    if (!localPath) {
      console.log('Music not downloaded, downloading now...');
      localPath = await localDataStore.downloadMusic(asset);

      if (!localPath) {
        throw new Error('Failed to download music');
      }
    }

    // Update asset with local path for offline playback
    const assetWithPath = { ...asset, localPath };

    // Use AudioPlayerService for actual playback
    await audioPlayerService.loadAndPlay(assetWithPath);
  } catch (error) {
    console.error('Failed to load and play music:', error);
    throw error;
  }
};
```

## Error Handling Patterns

### Service-Level Error Handling

```typescript
async loadAndPlay(asset: MusicAsset): Promise<void> {
  try {
    this.updateState({ isLoading: true });

    // Validate asset
    if (!asset.localPath && !asset.downloadUrl) {
      throw new Error('No audio source available');
    }

    // Unload previous sound to prevent memory leaks
    if (this.sound) {
      await this.sound.unloadAsync();
      this.sound = null;
    }

    // Load new sound with error handling
    const { sound } = await Audio.Sound.createAsync(
      { uri: asset.localPath || asset.downloadUrl },
      {
        shouldPlay: true,
        volume: this.state.volume,
        isLooping: this.state.isLooping,
      },
      this.onPlaybackStatusUpdate.bind(this)
    );

    this.sound = sound;
    this.updateState({
      currentTrack: asset,
      isLoading: false,
      isPlaying: true,
    });

    // Show media notification
    await this.showMediaNotification();

  } catch (error) {
    console.error('Failed to load and play music:', error);
    this.updateState({
      isLoading: false,
      isPlaying: false
    });

    // Could implement retry logic or fallback behavior
    throw error;
  }
}
```

### Context-Level Error Handling

```typescript
const play = async (asset?: MusicAsset): Promise<void> => {
  try {
    if (asset) {
      await loadAndPlay(asset);
    } else {
      await audioPlayerService.play();
    }
  } catch (error) {
    console.error('Failed to play music:', error);

    // Show user-friendly error message
    // Could use notification service for error display
    await notificationService.showNotification(
      'Playback Error',
      'Unable to play the selected track. Please try again.',
      { type: 'error' }
    );
  }
};
```

## Performance Optimization Strategies

### Memory Management

```typescript
// Cleanup old sound instances
private async cleanupSound(): Promise<void> {
  if (this.sound) {
    try {
      await this.sound.unloadAsync();
    } catch (error) {
      console.warn('Error unloading sound:', error);
    } finally {
      this.sound = null;
    }
  }
}

// Cleanup on service destruction
async cleanup(): Promise<void> {
  await this.cleanupSound();
  this.stopPositionUpdates();
  await this.hideMediaNotification();
  this.listeners = [];

  console.log('AudioPlayerService cleaned up');
}
```

### Position Update Optimization

```typescript
private startPositionUpdates(): void {
  this.stopPositionUpdates();

  // Update position every second (balance between accuracy and performance)
  this.positionUpdateInterval = setInterval(async () => {
    if (this.sound && this.state.isPlaying) {
      const status = await this.sound.getStatusAsync();
      if (status.isLoaded) {
        this.updateState({ position: status.positionMillis || 0 });
      }
    }
  }, 1000);
}

private stopPositionUpdates(): void {
  if (this.positionUpdateInterval) {
    clearInterval(this.positionUpdateInterval);
    this.positionUpdateInterval = null;
  }
}
```

### Notification Optimization

```typescript
// Avoid notification spam by tracking state
private lastNotificationState: { isPlaying?: boolean, trackId?: string } = {};

private async showMediaNotification(): Promise<void> {
  const { currentTrack, isPlaying } = this.state;
  if (!currentTrack) return;

  // Only update notification if state actually changed
  const currentState = {
    isPlaying,
    trackId: currentTrack.id
  };

  if (JSON.stringify(currentState) === JSON.stringify(this.lastNotificationState)) {
    return; // No change, skip update
  }

  this.lastNotificationState = currentState;

  // Show updated notification
  await Notifications.scheduleNotificationAsync({
    // ... notification content
  });
}
```

## Testing Strategies

### Unit Testing Services

```typescript
// Example test for AudioPlayerService
describe('AudioPlayerService', () => {
  let service: AudioPlayerService;

  beforeEach(() => {
    service = new AudioPlayerService();
  });

  afterEach(async () => {
    await service.cleanup();
  });

  test('should initialize successfully', async () => {
    await expect(service.initialize()).resolves.not.toThrow();
    expect(service.getState().isInitialized).toBe(true);
  });

  test('should load and play audio', async () => {
    const mockAsset = {
      id: 'test-track',
      title: 'Test Track',
      localPath: '/path/to/test.mp3',
    };

    await service.loadAndPlay(mockAsset);

    const state = service.getState();
    expect(state.currentTrack).toEqual(mockAsset);
    expect(state.isPlaying).toBe(true);
  });
});
```

### Integration Testing

```typescript
// Test service integration with context
describe('MusicPlayerContext', () => {
  test('should integrate with AudioPlayerService', async () => {
    const { result } = renderHook(() => useMusicPlayer(), {
      wrapper: MusicPlayerProvider,
    });

    // Test service initialization
    await waitFor(() => {
      expect(result.current.state.isInitialized).toBe(true);
    });

    // Test playback functionality
    const testTrack = { id: '1', title: 'Test' };
    await act(async () => {
      await result.current.play(testTrack);
    });

    expect(result.current.state.currentTrack).toEqual(testTrack);
    expect(result.current.state.isPlaying).toBe(true);
  });
});
```

This implementation guide provides developers with all the technical details needed to understand, modify, and extend the audio and notification system.
