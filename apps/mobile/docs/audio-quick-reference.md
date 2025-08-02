# Audio System Quick Reference

Quick reference guide for developers working with the Rise app's audio and notification system.

## 🎵 AudioPlayerService API

### Initialization

```typescript
import { audioPlayerService } from '@/services/AudioPlayerService';
await audioPlayerService.initialize();
```

### Basic Controls

```typescript
// Play a track
await audioPlayerService.loadAndPlay(musicAsset);

// Control playback
await audioPlayerService.play();
await audioPlayerService.pause();
await audioPlayerService.stop();

// Navigate tracks
await audioPlayerService.next();
await audioPlayerService.previous();

// Seek and volume
await audioPlayerService.seekTo(positionMs);
await audioPlayerService.setVolume(0.8); // 0.0 - 1.0
await audioPlayerService.setLoop(true);
```

### Queue Management

```typescript
// Set playlist
await audioPlayerService.setQueue([track1, track2, track3], 0);

// Get current state
const state = audioPlayerService.getState();
console.log(state.currentTrack, state.isPlaying, state.position);

// Subscribe to changes
const unsubscribe = audioPlayerService.subscribe(state => {
  console.log('Track changed:', state.currentTrack?.title);
});
```

## 🔔 NotificationService API

### Initialization

```typescript
import { notificationService } from '@/services/NotificationService';
await notificationService.initialize();
```

### Alarm Notifications

```typescript
// Schedule alarm
const alarm = {
  id: 'morning-alarm',
  title: 'Good Morning!',
  body: 'Time to wake up',
  scheduledFor: new Date(Date.now() + 60000), // 1 minute
  soundName: 'alarm-sound',
  snoozeMinutes: 5,
};
await notificationService.scheduleAlarm(alarm);

// Cancel alarm
await notificationService.cancelAlarm('morning-alarm');
```

### Media Control Notifications

```typescript
// Show media controls
const media = {
  trackTitle: 'Peaceful Morning',
  artistName: 'Rise Music',
  isPlaying: true,
};
await notificationService.showMusicControlNotification(media);

// Hide media controls
await notificationService.hideMusicControlNotification();
```

### General Notifications

```typescript
// Show notification
await notificationService.showNotification(
  'Download Complete',
  'Your music is ready to play',
  { type: 'download' }
);
```

## 🎛️ MusicPlayerContext Usage

### Provider Setup

```typescript
import { MusicPlayerProvider } from '@/contexts/MusicPlayerContext';

function App() {
  return (
    <MusicPlayerProvider>
      <YourApp />
    </MusicPlayerProvider>
  );
}
```

### Hook Usage

```typescript
import { useMusicPlayer } from '@/contexts/MusicPlayerContext';

function MusicControls() {
  const { state, play, pause, next, previous, setQueue } = useMusicPlayer();

  return (
    <View>
      <Text>{state.currentTrack?.title}</Text>
      <Text>{state.isPlaying ? 'Playing' : 'Paused'}</Text>

      <Button onPress={() => state.isPlaying ? pause() : play()}>
        {state.isPlaying ? 'Pause' : 'Play'}
      </Button>

      <Button onPress={previous}>Previous</Button>
      <Button onPress={next}>Next</Button>
    </View>
  );
}
```

## 📱 Configuration Required

### app.json - iOS

```json
{
  "ios": {
    "infoPlist": {
      "UIBackgroundModes": [
        "audio",
        "background-processing",
        "remote-notification"
      ]
    }
  }
}
```

### app.json - Android

```json
{
  "android": {
    "permissions": [
      "FOREGROUND_SERVICE",
      "POST_NOTIFICATIONS",
      "MODIFY_AUDIO_SETTINGS",
      "WAKE_LOCK"
    ]
  }
}
```

### package.json Dependencies

```json
{
  "dependencies": {
    "expo-av": "^15.1.7",
    "expo-notifications": "^0.31.4",
    "expo-task-manager": "^12.1.1",
    "expo-media-library": "^16.1.7"
  }
}
```

## 🔧 Common Patterns

### Play Music with Auto-Download

```typescript
const { play } = useMusicPlayer();

const handlePlayTrack = async track => {
  try {
    await play(track); // Automatically downloads if needed
  } catch (error) {
    console.error('Failed to play track:', error);
  }
};
```

### Progress Bar Component

```typescript
function ProgressBar() {
  const { state, seekTo } = useMusicPlayer();
  const progress = state.duration > 0 ? state.position / state.duration : 0;

  return (
    <Slider
      value={progress}
      onValueChange={(value) => seekTo(value * state.duration)}
      minimumValue={0}
      maximumValue={1}
    />
  );
}
```

### Time Display

```typescript
function TimeDisplay() {
  const { state, formatTime } = useMusicPlayer();

  return (
    <Text>
      {formatTime(state.position)} / {formatTime(state.duration)}
    </Text>
  );
}
```

### Queue Display

```typescript
function QueueList() {
  const { state, setQueue } = useMusicPlayer();

  const handleReorder = (newQueue) => {
    setQueue(newQueue, state.currentIndex);
  };

  return (
    <FlatList
      data={state.queue}
      renderItem={({ item, index }) => (
        <View style={{
          backgroundColor: index === state.currentIndex ? '#333' : 'transparent'
        }}>
          <Text>{item.title}</Text>
        </View>
      )}
    />
  );
}
```

## 🐛 Debugging Tips

### Enable Audio Logging

```typescript
// In development, add to App.tsx
if (__DEV__) {
  audioPlayerService.subscribe(state => {
    console.log('🎵 Audio State:', {
      track: state.currentTrack?.title,
      playing: state.isPlaying,
      position: Math.floor(state.position / 1000),
      duration: Math.floor(state.duration / 1000),
    });
  });
}
```

### Check Notification Permissions

```typescript
const checkPermissions = async () => {
  const status = await notificationService.getPermissionsStatus();
  console.log('Notification permissions:', status);
};
```

### Monitor Background State

```typescript
import { AppState } from 'react-native';

AppState.addEventListener('change', nextAppState => {
  console.log('App state changed to:', nextAppState);
  if (nextAppState === 'background') {
    console.log('App is now in background');
  }
});
```

## ⚠️ Common Issues

### Background Audio Not Working

- ✅ Check `UIBackgroundModes` in app.json
- ✅ Verify `staysActiveInBackground: true`
- ✅ Test on physical device (simulator limitations)

### Notifications Not Showing

- ✅ Request permissions on app start
- ✅ Check device notification settings
- ✅ Verify notification channels (Android)

### Music Not Playing

- ✅ Check audio file URL/path
- ✅ Verify network connectivity
- ✅ Check audio session configuration

### Memory Issues

- ✅ Call `audioPlayerService.cleanup()` on unmount
- ✅ Unsubscribe from state listeners
- ✅ Unload sounds when switching tracks

## 🚀 Performance Tips

### Optimize State Updates

```typescript
// Batch state updates
const handleBatchUpdate = useCallback(() => {
  // State updates are already batched in the service
  setVolume(0.8);
  setLoop(true);
  // Both will trigger only one re-render
}, []);
```

### Preload Next Track

```typescript
// In a real implementation, you might preload the next track
const preloadNextTrack = useCallback(async () => {
  const { queue, currentIndex } = state;
  if (currentIndex < queue.length - 1) {
    const nextTrack = queue[currentIndex + 1];
    // Preload logic here
  }
}, [state.queue, state.currentIndex]);
```

### Optimize Downloads

```typescript
// Download multiple tracks in background
const downloadPlaylist = async tracks => {
  const downloadPromises = tracks.map(track =>
    localDataStore.downloadMusic(track)
  );
  await Promise.allSettled(downloadPromises);
};
```

## 📚 Related Files

- `src/services/AudioPlayerService.ts` - Main audio service
- `src/services/NotificationService.ts` - Notification handling
- `src/contexts/MusicPlayerContext.tsx` - React context wrapper
- `src/services/LocalDataStore.ts` - Music download/storage
- `app.json` - App configuration and permissions

## 🔗 External Resources

- [Expo Audio Documentation](https://docs.expo.dev/versions/latest/sdk/audio/)
- [Expo Notifications Documentation](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [React Native Background Tasks](https://docs.expo.dev/versions/latest/sdk/task-manager/)
- [iOS Background Modes](https://developer.apple.com/documentation/bundleresources/information_property_list/uibackgroundmodes)
- [Android Foreground Services](https://developer.android.com/guide/components/foreground-services)
