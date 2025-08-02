// Audio asset exports for wake-up methods
// These will be replaced with actual audio files

// ES6 imports for audio assets
// Note: WAV audio files are used for compatibility
import wakeUpMusicFile from './wake-up-music.wav';
import wakeUpPodcastFile from './wake-up-podcast.wav';
import rainSoundsFile from './rain-sounds.wav';

export const audioAssets = {
  wakeUpMusic: wakeUpMusicFile,
  wakeUpPodcast: wakeUpPodcastFile,
  rainSounds: rainSoundsFile,
} as const;

export type AudioAssetKey = keyof typeof audioAssets;
