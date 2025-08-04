/**
 * Music Player Service - Handles music playback functionality
 *
 * This service provides a specialized interface for music playback
 * including queue management, track navigation, and music-specific features
 * while using the unified AudioManager underneath.
 */

import {
  audioManager,
  AudioSessionType,
  AudioSessionPriority,
  AudioTrack,
  AudioSessionConfig,
} from './AudioManager.service';
import { MusicAsset } from '../data/LocalStore.service';
import { logger } from '../logger';

export interface MusicPlayerState {
  // Playback state
  currentTrack: MusicAsset | null;
  isPlaying: boolean;
  isLoading: boolean;
  position: number; // milliseconds
  duration: number; // milliseconds
  volume: number;

  // Queue state
  queue: MusicAsset[];
  currentIndex: number;
  isLooping: boolean;
  isShuffled: boolean;

  // Error state
  error: string | null;
}

type MusicPlayerEventListener = (state: MusicPlayerState) => void;

class MusicPlayerService {
  private listeners: MusicPlayerEventListener[] = [];
  private isMusicSessionActive = false;

  // Queue management
  private musicQueue: MusicAsset[] = [];
  private currentQueueIndex = -1;
  private isLooping = false;
  private isShuffled = false;

  constructor() {
    // Listen to AudioManager state changes
    audioManager.on(
      'stateChange',
      this.handleAudioManagerStateChange.bind(this)
    );
    audioManager.on('sessionStart', this.handleSessionStart.bind(this));
    audioManager.on('sessionEnd', this.handleSessionEnd.bind(this));
    audioManager.on(
      'sessionInterrupted',
      this.handleSessionInterrupted.bind(this)
    );
    audioManager.on('error', this.handleError.bind(this));
  }

  /**
   * Initialize the music player service
   */
  async initialize(): Promise<void> {
    await audioManager.initialize();
    logger.debug('MusicPlayerService initialized');
  }

  /**
   * Load and play a music asset
   */
  async loadAndPlay(asset: MusicAsset): Promise<void> {
    try {
      const audioTrack = this.convertMusicAssetToAudioTrack(asset);

      const sessionConfig: AudioSessionConfig = {
        type: AudioSessionType.MUSIC,
        priority: AudioSessionPriority.MUSIC,
        track: audioTrack,
        volume: 0.7,
        loop: this.isLooping,
        fadeInDuration: 1000,
        fadeOutDuration: 500,
      };

      // Mark music session as active
      this.isMusicSessionActive = true;

      // Start the session
      await audioManager.startSession(sessionConfig);

      logger.info(`Playing music: ${asset.title}`);
    } catch (error) {
      this.isMusicSessionActive = false;
      logger.error('Failed to load and play music', error);
      throw error;
    }
  }

  /**
   * Play (resume) current track or start new track
   */
  async play(asset?: MusicAsset): Promise<void> {
    try {
      if (asset) {
        // Play specific track
        await this.loadAndPlay(asset);
      } else {
        // Resume current track
        await audioManager.resume();
      }
    } catch (error) {
      logger.error('Failed to play music', error);
      throw error;
    }
  }

  /**
   * Pause current track
   */
  async pause(): Promise<void> {
    try {
      await audioManager.pause();
    } catch (error) {
      logger.error('Failed to pause music', error);
      throw error;
    }
  }

  /**
   * Stop current track
   */
  async stop(): Promise<void> {
    try {
      if (this.isMusicSessionActive) {
        await audioManager.stopSession();
      }
    } catch (error) {
      logger.error('Failed to stop music', error);
      throw error;
    }
  }

  /**
   * Seek to position
   */
  async seekTo(positionMs: number): Promise<void> {
    try {
      await audioManager.seek(positionMs);
    } catch (error) {
      logger.error('Failed to seek', error);
      throw error;
    }
  }

  /**
   * Set volume
   */
  async setVolume(volume: number): Promise<void> {
    try {
      await audioManager.setVolume(volume);
    } catch (error) {
      logger.error('Failed to set volume', error);
      throw error;
    }
  }

  /**
   * Set loop mode
   */
  async setLoop(loop: boolean): Promise<void> {
    try {
      this.isLooping = loop;
      if (this.isMusicSessionActive) {
        await audioManager.setLoop(loop);
      }
    } catch (error) {
      logger.error('Failed to set loop mode', error);
      throw error;
    }
  }

  /**
   * Set shuffle mode
   */
  setShuffle(shuffled: boolean): void {
    this.isShuffled = shuffled;
    // TODO: Implement queue shuffling logic
    this.notifyListeners();
  }

  /**
   * Set music queue and optionally start playing
   */
  async setQueue(assets: MusicAsset[], startIndex = 0): Promise<void> {
    try {
      this.musicQueue = [...assets];
      this.currentQueueIndex = startIndex;

      // Set queue in AudioManager for navigation
      const audioTracks = assets.map(asset =>
        this.convertMusicAssetToAudioTrack(asset)
      );
      audioManager.setMusicQueue(audioTracks, startIndex);

      // Start playing if valid index
      if (assets.length > 0 && startIndex >= 0 && startIndex < assets.length) {
        await this.loadAndPlay(assets[startIndex]);
      }

      this.notifyListeners();
    } catch (error) {
      logger.error('Failed to set music queue', error);
      throw error;
    }
  }

  /**
   * Add track to queue
   */
  addToQueue(asset: MusicAsset): void {
    this.musicQueue.push(asset);

    // Update AudioManager queue as well
    const audioTracks = this.musicQueue.map(a =>
      this.convertMusicAssetToAudioTrack(a)
    );
    audioManager.setMusicQueue(audioTracks, this.currentQueueIndex);

    this.notifyListeners();
  }

  /**
   * Remove track from queue
   */
  removeFromQueue(index: number): void {
    if (index >= 0 && index < this.musicQueue.length) {
      this.musicQueue.splice(index, 1);

      // Adjust current index if needed
      if (index < this.currentQueueIndex) {
        this.currentQueueIndex--;
      } else if (index === this.currentQueueIndex) {
        this.currentQueueIndex = -1; // Current track removed
      }

      // Update AudioManager queue
      const audioTracks = this.musicQueue.map(a =>
        this.convertMusicAssetToAudioTrack(a)
      );
      audioManager.setMusicQueue(audioTracks, this.currentQueueIndex);

      this.notifyListeners();
    }
  }

  /**
   * Clear entire queue
   */
  clearQueue(): void {
    this.musicQueue = [];
    this.currentQueueIndex = -1;
    this.notifyListeners();
  }

  /**
   * Play next track in queue
   */
  async next(): Promise<void> {
    try {
      if (this.isMusicSessionActive) {
        await audioManager.playNext();
        // AudioManager will handle the actual track switching
        // We'll get notified via the state change handler
      }
    } catch (error) {
      logger.error('Failed to play next track', error);
      throw error;
    }
  }

  /**
   * Play previous track in queue
   */
  async previous(): Promise<void> {
    try {
      if (this.isMusicSessionActive) {
        await audioManager.playPrevious();
        // AudioManager will handle the actual track switching
        // We'll get notified via the state change handler
      }
    } catch (error) {
      logger.error('Failed to play previous track', error);
      throw error;
    }
  }

  /**
   * Get current music player state
   */
  getState(): MusicPlayerState {
    const managerState = audioManager.getState();

    // Find current MusicAsset from queue
    let currentTrack: MusicAsset | null = null;
    if (
      this.isMusicSessionActive &&
      this.currentQueueIndex >= 0 &&
      this.currentQueueIndex < this.musicQueue.length
    ) {
      currentTrack = this.musicQueue[this.currentQueueIndex];
    }

    return {
      currentTrack,
      isPlaying: this.isMusicSessionActive && managerState.isPlaying,
      isLoading: managerState.isLoading,
      position: managerState.position,
      duration: managerState.duration,
      volume: managerState.volume,
      queue: [...this.musicQueue],
      currentIndex: this.currentQueueIndex,
      isLooping: this.isLooping,
      isShuffled: this.isShuffled,
      error: managerState.error,
    };
  }

  /**
   * Subscribe to music player state changes
   */
  subscribe(listener: MusicPlayerEventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Format time in MM:SS format
   */
  formatTime(milliseconds: number): string {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  /**
   * Get playback progress (0-1)
   */
  getProgress(): number {
    const state = this.getState();
    if (state.duration === 0) {
      return 0;
    }
    return state.position / state.duration;
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    if (this.isMusicSessionActive) {
      await this.stop();
    }
    this.listeners = [];
    this.musicQueue = [];
    this.currentQueueIndex = -1;
    logger.debug('MusicPlayerService cleaned up');
  }

  // ===============================
  // PRIVATE METHODS
  // ===============================

  private convertMusicAssetToAudioTrack(asset: MusicAsset): AudioTrack {
    return {
      id: asset.id,
      title: asset.title,
      artist: asset.artist,
      source: { uri: asset.localPath || asset.downloadUrl },
      duration: asset.duration,
      isPremium: asset.isPremium,
    };
  }

  private handleAudioManagerStateChange(managerState: unknown): void {
    // Only notify if this is a music session
    const state = managerState as { currentSession: AudioSessionType };
    if (
      this.isMusicSessionActive &&
      state.currentSession === AudioSessionType.MUSIC
    ) {
      this.notifyListeners();
    }
  }

  private handleSessionStart(data: {
    type: AudioSessionType;
    track: AudioTrack;
  }): void {
    if (data.type === AudioSessionType.MUSIC) {
      this.isMusicSessionActive = true;

      // Find the current track index in our queue
      const trackIndex = this.musicQueue.findIndex(
        asset => asset.id === data.track.id
      );
      if (trackIndex >= 0) {
        this.currentQueueIndex = trackIndex;
      }

      this.notifyListeners();
    }
  }

  private handleSessionEnd(data: { type: AudioSessionType }): void {
    if (data.type === AudioSessionType.MUSIC) {
      this.isMusicSessionActive = false;
      this.notifyListeners();
    }
  }

  private handleSessionInterrupted(data: {
    interrupted: AudioSessionType;
    newSession: AudioSessionType;
  }): void {
    if (data.interrupted === AudioSessionType.MUSIC) {
      // Music session was interrupted (likely by alarm)
      logger.info('Music session interrupted by higher priority session');
      this.notifyListeners();
    }
  }

  private handleError(error: unknown): void {
    if (this.isMusicSessionActive) {
      logger.error('Music player error', error as Error);
      this.notifyListeners();
    }
  }

  private notifyListeners(): void {
    const state = this.getState();
    this.listeners.forEach(listener => listener(state));
  }
}

// Export singleton instance
export const musicPlayerService = new MusicPlayerService();
export default MusicPlayerService;
