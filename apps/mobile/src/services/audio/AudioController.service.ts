import { AudioPlayer, AudioSource } from 'expo-audio';
import { logger } from '../logger';

// Use React Native timer types
type TimerHandle = ReturnType<typeof setTimeout>;

// Audio event types with proper parameter typing
interface AudioEvents {
  play: [soundId: string];
  pause: [soundId: string];
  stop: [soundId: string];
  loaded: [soundId: string];
  error: [error: Error, soundId?: string];
  volumeChange: [volume: number];
  positionChange: [position: number, soundId: string];
  stateChange: [state: AudioState];
}

// Type-safe event listener definitions
type AudioEventListeners = {
  [K in keyof AudioEvents]: (...args: AudioEvents[K]) => void;
};

type AudioEventListener<K extends keyof AudioEvents> = AudioEventListeners[K];

// Typed EventEmitter implementation for React Native audio system
class TypedAudioEventEmitter {
  private listeners: {
    [K in keyof AudioEvents]?: AudioEventListener<K>[];
  } = {};

  emit<K extends keyof AudioEvents>(
    event: K,
    ...args: AudioEvents[K]
  ): boolean {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      eventListeners.forEach(listener => listener(...args));
      return true;
    }
    return false;
  }

  on<K extends keyof AudioEvents>(
    event: K,
    listener: AudioEventListener<K>
  ): this {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event]!.push(listener);
    return this;
  }

  off<K extends keyof AudioEvents>(
    event: K,
    listener: AudioEventListener<K>
  ): this {
    const eventListeners = this.listeners[event];
    if (eventListeners) {
      const index = eventListeners.indexOf(listener);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
      if (eventListeners.length === 0) {
        delete this.listeners[event];
      }
    }
    return this;
  }

  removeAllListeners<K extends keyof AudioEvents>(event?: K): this {
    if (event) {
      delete this.listeners[event];
    } else {
      this.listeners = {};
    }
    return this;
  }
}

// ES6 imports for audio assets
import wakeUpMusicFile from '../../assets/audio/wake-up-music.wav';
import wakeUpPodcastFile from '../../assets/audio/wake-up-podcast.wav';
import rainSoundsFile from '../../assets/audio/rain-sounds.wav';

export type AudioMethodType = 'music' | 'podcast' | 'rain_sounds';
export type AudioSessionType = 'preview' | 'wakeup' | 'background';

interface AudioAsset {
  source: AudioSource; // Expo audio source
  defaultVolume: number;
  isLooping: boolean;
}

interface ActiveAudioSession {
  player: AudioPlayer;
  type: AudioSessionType;
  method: AudioMethodType;
  startTime: number;
  fadeInterval?: TimerHandle;
}

// Audio assets configuration
const AUDIO_ASSETS: Record<AudioMethodType, AudioAsset> = {
  music: {
    source: { assetId: wakeUpMusicFile },
    defaultVolume: 0.3,
    isLooping: true,
  },
  podcast: {
    source: { assetId: wakeUpPodcastFile },
    defaultVolume: 0.4,
    isLooping: false,
  },
  rain_sounds: {
    source: { assetId: rainSoundsFile },
    defaultVolume: 0.2,
    isLooping: true,
  },
};

export interface AudioState {
  isPlaying: boolean;
  currentMethod: AudioMethodType | null;
  currentSession: AudioSessionType | null;
  volume: number;
  isLoading: boolean;
  error: string | null;
}

class AudioController extends TypedAudioEventEmitter {
  private activeSession: ActiveAudioSession | null = null;
  private isInitialized: boolean = false;
  private fadeIntervals: Set<TimerHandle> = new Set();

  // Audio state
  private state: AudioState = {
    isPlaying: false,
    currentMethod: null,
    currentSession: null,
    volume: 0,
    isLoading: false,
    error: null,
  };

  constructor() {
    super();
    this.initializeAudio();
  }

  private async initializeAudio() {
    if (this.isInitialized) return;

    try {
      // expo-audio doesn't require explicit audio mode setup
      // Audio session configuration is handled automatically

      this.isInitialized = true;
      if (__DEV__) logger.debug('AudioController initialized successfully');
    } catch (error) {
      if (__DEV__) logger.error('Failed to initialize audio', error);
      this.setState({ error: 'Failed to initialize audio system' });
    }
  }

  private setState(updates: Partial<AudioState>) {
    this.state = { ...this.state, ...updates };
    this.emit('stateChange', this.state);
  }

  public getState(): AudioState {
    return { ...this.state };
  }

  // Clean up any existing audio session
  private async cleanupSession(): Promise<void> {
    if (!this.activeSession) return;

    try {
      // Clear any fade intervals
      this.fadeIntervals.forEach(interval => clearTimeout(interval));
      this.fadeIntervals.clear();

      if (this.activeSession.fadeInterval) {
        clearTimeout(this.activeSession.fadeInterval);
      }

      // Stop and unload the player
      const { player } = this.activeSession;
      await player.pause();
      player.remove();

      if (__DEV__) logger.debug('Audio session cleaned up successfully');
    } catch (error) {
      if (__DEV__) logger.warn('Error during audio cleanup', { error: error.message });
    } finally {
      this.activeSession = null;
      this.setState({
        isPlaying: false,
        currentMethod: null,
        currentSession: null,
        volume: 0,
      });
    }
  }

  // Smooth fade in audio
  private async fadeIn(
    player: AudioPlayer,
    targetVolume: number,
    durationMs: number
  ): Promise<void> {
    const steps = 20;
    const stepDuration = durationMs / steps;
    const volumeStep = targetVolume / steps;

    return new Promise(resolve => {
      let currentStep = 0;

      const fadeInterval = setInterval(async () => {
        if (currentStep >= steps) {
          clearInterval(fadeInterval);
          this.fadeIntervals.delete(fadeInterval);
          resolve();
          return;
        }

        const volume = currentStep * volumeStep;
        try {
          player.volume = volume;
          currentStep++;
        } catch (error) {
          if (__DEV__) logger.warn('Fade-in interrupted', { error: error.message });
          clearInterval(fadeInterval);
          this.fadeIntervals.delete(fadeInterval);
          resolve();
        }
      }, stepDuration) as TimerHandle;

      this.fadeIntervals.add(fadeInterval);
    });
  }

  // Smooth fade out audio
  private async fadeOut(
    player: AudioPlayer,
    durationMs: number
  ): Promise<void> {
    const steps = 15;
    const stepDuration = durationMs / steps;

    try {
      const currentVolume = player.volume || 0.3;
      const volumeStep = currentVolume / steps;

      return new Promise(resolve => {
        let currentStep = steps;

        const fadeInterval = setInterval(async () => {
          if (currentStep <= 0) {
            clearInterval(fadeInterval);
            this.fadeIntervals.delete(fadeInterval);
            resolve();
            return;
          }

          const volume = currentStep * volumeStep;
          try {
            player.volume = volume;
            currentStep--;
          } catch (error) {
            if (__DEV__) logger.warn('Fade-out interrupted', { error: error.message });
            clearInterval(fadeInterval);
            this.fadeIntervals.delete(fadeInterval);
            resolve();
          }
        }, stepDuration) as TimerHandle;

        this.fadeIntervals.add(fadeInterval);
      });
    } catch (error) {
      if (__DEV__) logger.warn('Failed to fade out audio', { error: error.message });
    }
  }

  // Start playing audio with specific session type
  public async play(
    method: AudioMethodType,
    sessionType: AudioSessionType,
    options: {
      fadeInDuration?: number;
      volume?: number;
    } = {}
  ): Promise<void> {
    await this.initializeAudio();

    // Clean up any existing session first
    await this.cleanupSession();

    this.setState({ isLoading: true, error: null });

    try {
      const asset = AUDIO_ASSETS[method];
      const targetVolume = options.volume ?? asset.defaultVolume;
      const fadeInDuration = options.fadeInDuration ?? 1000;

      // Create new audio player
      const player = new AudioPlayer(asset.source, 0); // Second param might be initial time
      player.loop = asset.isLooping;
      player.volume = 0.0; // Start silent for fade-in

      await player.play();

      // Create session
      this.activeSession = {
        player,
        type: sessionType,
        method,
        startTime: Date.now(),
      };

      // Update state
      this.setState({
        isPlaying: true,
        currentMethod: method,
        currentSession: sessionType,
        isLoading: false,
        volume: 0,
      });

      // Smooth fade-in
      await this.fadeIn(player, targetVolume, fadeInDuration);

      this.setState({ volume: targetVolume });

      if (__DEV__)
        logger.info('Started audio session', {
          sessionType,
          method,
          volume: targetVolume
        });
    } catch (error) {
      if (__DEV__) logger.error('Failed to start audio', error);
      this.setState({
        isLoading: false,
        error: `Failed to play ${method}`,
      });
      throw error;
    }
  }

  // Stop current audio session
  public async stop(fadeOutDuration: number = 500): Promise<void> {
    if (!this.activeSession) {
      if (__DEV__) logger.debug('No active audio session to stop');
      return;
    }

    try {
      const { player, type, method } = this.activeSession;

      if (__DEV__) logger.debug('Stopping audio session', { type, method });

      // Fade out if specified
      if (fadeOutDuration > 0) {
        await this.fadeOut(player, fadeOutDuration);
      }

      // Cleanup session
      await this.cleanupSession();

      if (__DEV__) logger.debug('Audio session stopped successfully');
    } catch (error) {
      if (__DEV__) logger.error('Failed to stop audio', error);
      // Force cleanup even if stop failed
      this.activeSession = null;
      this.setState({
        isPlaying: false,
        currentMethod: null,
        currentSession: null,
        volume: 0,
        error: 'Failed to stop audio cleanly',
      });
    }
  }

  // Emergency stop - immediately stops all audio without fade
  public async emergencyStop(): Promise<void> {
    if (__DEV__) logger.warn('EMERGENCY AUDIO STOP');

    try {
      // Clear all fade intervals immediately
      this.fadeIntervals.forEach(interval => clearInterval(interval));
      this.fadeIntervals.clear();

      if (this.activeSession) {
        const { player } = this.activeSession;
        await player.pause();
        player.remove();
      }
    } catch (error) {
      if (__DEV__) logger.debug('Emergency stop error (expected)', { error: error.message });
    } finally {
      this.activeSession = null;
      this.setState({
        isPlaying: false,
        currentMethod: null,
        currentSession: null,
        volume: 0,
        error: null,
      });
    }
  }

  // Check if a specific method is currently playing
  public isMethodPlaying(method: AudioMethodType): boolean {
    return this.state.isPlaying && this.state.currentMethod === method;
  }

  // Check if a specific session type is active
  public isSessionActive(sessionType: AudioSessionType): boolean {
    return this.state.isPlaying && this.state.currentSession === sessionType;
  }

  // Get current audio session info
  public getCurrentSession(): {
    method: AudioMethodType | null;
    type: AudioSessionType | null;
    duration: number;
  } {
    return {
      method: this.state.currentMethod,
      type: this.state.currentSession,
      duration: this.activeSession
        ? Date.now() - this.activeSession.startTime
        : 0,
    };
  }

  // Cleanup on app termination
  public async dispose(): Promise<void> {
    if (__DEV__) logger.debug('Disposing AudioController');
    await this.emergencyStop();
    this.removeAllListeners();
  }
}

// Singleton instance
export const audioController = new AudioController();
export default AudioController;
