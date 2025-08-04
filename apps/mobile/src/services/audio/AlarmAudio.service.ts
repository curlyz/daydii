/**
 * Alarm Audio Service - Handles wake-up and alarm audio functionality
 *
 * This service provides a specialized interface for alarm-related audio
 * while using the unified AudioManager underneath for resource management.
 */

import {
  audioManager,
  AudioSessionType,
  AudioSessionPriority,
  AudioTrack,
  AudioSessionConfig,
} from './AudioManager.service';
import { logger } from '../logger';

// Import wake-up audio assets
import wakeUpMusicFile from '../../assets/audio/wake-up-music.wav';
import wakeUpPodcastFile from '../../assets/audio/wake-up-podcast.wav';
import rainSoundsFile from '../../assets/audio/rain-sounds.wav';

export type AlarmMethodType = 'music' | 'podcast' | 'rain_sounds';
export type AlarmSessionType = 'preview' | 'wakeup' | 'background';

interface AlarmAudioAsset {
  method: AlarmMethodType;
  track: AudioTrack;
  defaultVolume: number;
  isLooping: boolean;
}

// Wake-up audio assets configuration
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

export interface AlarmAudioState {
  isPlaying: boolean;
  currentMethod: AlarmMethodType | null;
  currentSession: AlarmSessionType | null;
  volume: number;
  isLoading: boolean;
  error: string | null;
}

type AlarmAudioEventListener = (state: AlarmAudioState) => void;

class AlarmAudioService {
  private listeners: AlarmAudioEventListener[] = [];
  private currentAlarmSession: AlarmSessionType | null = null;
  private currentMethod: AlarmMethodType | null = null;

  constructor() {
    // Listen to AudioManager state changes
    audioManager.on(
      'stateChange',
      this.handleAudioManagerStateChange.bind(this)
    );
    audioManager.on('sessionStart', this.handleSessionStart.bind(this));
    audioManager.on('sessionEnd', this.handleSessionEnd.bind(this));
    audioManager.on('error', this.handleError.bind(this));
  }

  /**
   * Initialize the alarm audio service
   */
  async initialize(): Promise<void> {
    await audioManager.initialize();
    logger.debug('AlarmAudioService initialized');
  }

  /**
   * Start playing alarm audio with specific method and session type
   */
  async play(
    method: AlarmMethodType,
    sessionType: AlarmSessionType,
    options: {
      fadeInDuration?: number;
      volume?: number;
    } = {}
  ): Promise<void> {
    try {
      const asset = ALARM_AUDIO_ASSETS[method];
      const volume = options.volume ?? asset.defaultVolume;
      const fadeInDuration = options.fadeInDuration ?? 1000;

      // Determine audio session priority based on alarm session type
      const priority = this.getSessionPriority(sessionType);

      const sessionConfig: AudioSessionConfig = {
        type:
          priority === AudioSessionPriority.ALARM
            ? AudioSessionType.ALARM
            : AudioSessionType.PREVIEW,
        priority,
        track: asset.track,
        volume,
        loop: asset.isLooping,
        fadeInDuration,
        fadeOutDuration: 500,
      };

      // Store current session info
      this.currentAlarmSession = sessionType;
      this.currentMethod = method;

      // Start the session
      await audioManager.startSession(sessionConfig);

      logger.info(`Started alarm ${sessionType} session with ${method}`, {
        volume,
      });
    } catch (error) {
      logger.error(`Failed to start alarm ${sessionType} session`, error);
      throw error;
    }
  }

  /**
   * Stop current alarm audio session
   */
  async stop(_fadeOutDuration = 500): Promise<void> {
    if (!this.isAlarmSessionActive()) {
      logger.debug('No active alarm session to stop');
      return;
    }

    try {
      // Stop the session if it's an alarm session
      if (this.isAlarmSessionActive()) {
        await audioManager.stopSession();
      }

      logger.debug('Stopped alarm session successfully');
    } catch (error) {
      logger.error('Failed to stop alarm session', error);
      throw error;
    }
  }

  /**
   * Emergency stop - immediately stops all alarm audio
   */
  async emergencyStop(): Promise<void> {
    logger.warn('Emergency stop for alarm audio');

    try {
      await audioManager.emergencyCleanup();

      // Reset alarm session state
      this.currentAlarmSession = null;
      this.currentMethod = null;
    } catch (error) {
      logger.error('Emergency stop failed', error);
    }
  }

  /**
   * Check if a specific alarm method is currently playing
   */
  isMethodPlaying(method: AlarmMethodType): boolean {
    const state = audioManager.getState();
    return (
      state.isPlaying &&
      this.currentMethod === method &&
      this.isAlarmSessionActive()
    );
  }

  /**
   * Check if a specific alarm session type is active
   */
  isSessionActive(sessionType: AlarmSessionType): boolean {
    return (
      this.currentAlarmSession === sessionType && this.isAlarmSessionActive()
    );
  }

  /**
   * Get current alarm session info
   */
  getCurrentSession(): {
    method: AlarmMethodType | null;
    type: AlarmSessionType | null;
    duration: number;
  } {
    const managerState = audioManager.getState();
    return {
      method: this.currentMethod,
      type: this.currentAlarmSession,
      duration: managerState.position,
    };
  }

  /**
   * Get current alarm audio state
   */
  getState(): AlarmAudioState {
    const managerState = audioManager.getState();

    return {
      isPlaying: managerState.isPlaying && this.isAlarmSessionActive(),
      currentMethod: this.isAlarmSessionActive() ? this.currentMethod : null,
      currentSession: this.isAlarmSessionActive()
        ? this.currentAlarmSession
        : null,
      volume: managerState.volume,
      isLoading: managerState.isLoading,
      error: managerState.error,
    };
  }

  /**
   * Subscribe to alarm audio state changes
   */
  subscribe(listener: AlarmAudioEventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Cleanup resources
   */
  async dispose(): Promise<void> {
    this.listeners = [];
    await this.emergencyStop();
    logger.debug('AlarmAudioService disposed');
  }

  // ===============================
  // PRIVATE METHODS
  // ===============================

  private getSessionPriority(
    sessionType: AlarmSessionType
  ): AudioSessionPriority {
    switch (sessionType) {
      case 'wakeup':
        return AudioSessionPriority.ALARM; // Highest priority
      case 'background':
        return AudioSessionPriority.MUSIC; // Medium priority
      case 'preview':
        return AudioSessionPriority.PREVIEW; // Lowest priority
      default:
        return AudioSessionPriority.PREVIEW;
    }
  }

  private isAlarmSessionActive(): boolean {
    const managerState = audioManager.getState();
    return (
      (managerState.currentSession === AudioSessionType.ALARM ||
        managerState.currentSession === AudioSessionType.PREVIEW) &&
      this.currentAlarmSession !== null
    );
  }

  private handleAudioManagerStateChange(_managerState: unknown): void {
    // Only notify listeners if this is an alarm session
    if (this.isAlarmSessionActive()) {
      const alarmState = this.getState();
      this.notifyListeners(alarmState);
    }
  }

  private handleSessionStart(_data: { type: AudioSessionType }): void {
    // Session started, but we track our own alarm session state
    if (this.isAlarmSessionActive()) {
      const alarmState = this.getState();
      this.notifyListeners(alarmState);
    }
  }

  private handleSessionEnd(data: { type: AudioSessionType }): void {
    // If an alarm session ended, reset our state
    if (
      data.type === AudioSessionType.ALARM ||
      data.type === AudioSessionType.PREVIEW
    ) {
      this.currentAlarmSession = null;
      this.currentMethod = null;

      const alarmState = this.getState();
      this.notifyListeners(alarmState);
    }
  }

  private handleError(_error: unknown): void {
    // Forward error to alarm listeners if this was an alarm session
    if (this.isAlarmSessionActive()) {
      const alarmState = this.getState();
      this.notifyListeners(alarmState);
    }
  }

  private notifyListeners(state: AlarmAudioState): void {
    this.listeners.forEach(listener => listener(state));
  }
}

// Export singleton instance
export const alarmAudioService = new AlarmAudioService();
export default AlarmAudioService;
