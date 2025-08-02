# Audio Assets

This directory is ready for embedded audio files for the wake-up methods.

## Target Files:

- `wake-up-music.mp3` - Gentle morning music for gradual awakening
- `wake-up-podcast.mp3` - Soft speech tones for podcast wake-up method
- `rain-sounds.mp3` - Natural rain sounds for peaceful awakening

## Current Status:

- **Fallback system implemented**: Uses external URLs until local files are added
- **Ready for local assets**: Uncomment the require() statements in WakeUpService.ts when files are ready
- **Auto-detection**: Service automatically uses local files when available

## File Requirements:

- Format: MP3 (best compatibility with expo-av)
- Duration: 30-60 seconds (looped as needed)
- Quality: Moderate bitrate for reasonable file size
- Content: Calming, gradual sounds suitable for wake-up routines

## Integration:

When audio files are ready, update the audioAssets configuration in WakeUpService.ts:

```typescript
wakeUpMusic: {
  local: require('../assets/audio/wake-up-music.mp3'), // Uncomment when ready
  fallback: 'https://...' // Will be used until local file is available
}
```
