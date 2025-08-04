/**
 * Unified Audio Manager - Single source of truth for all audio in the app
 * 
 * Architecture:
 * - Single expo-audio AudioPlayer instance
 * - Session-based arbitration with priorities
 * - Proper resource management and cleanup
 * - Unified event system for state updates
 * - Background audio and notification support
 */

import { AudioPlayer, AudioSource } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { logger } from '../logger';

// Background task identifier
const BACKGROUND_AUDIO_TASK = 'daydii-background-audio';

export enum AudioSessionType {
  ALARM = 'alarm',
  MUSIC = 'music', 
  PREVIEW = 'preview'
}

export enum AudioSessionPriority {
  ALARM = 100,
  MUSIC = 50,
  PREVIEW = 10
}

export interface AudioTrack {
  id: string;
  title: string;
  artist?: string;
  source: AudioSource; // expo-audio source (local path or remote URL)
  duration?: number;
  isPremium?: boolean;
}

export interface AudioSessionConfig {
  type: AudioSessionType;
  priority: AudioSessionPriority;
  track: AudioTrack;
  volume?: number;
  loop?: boolean;
  fadeInDuration?: number;
  fadeOutDuration?: number;
}

export interface AudioManagerState {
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

type AudioEventType = 
  | 'stateChange'
  | 'sessionStart'
  | 'sessionEnd' 
  | 'sessionInterrupted'
  | 'trackEnd'
  | 'error';

type AudioEventListener = (data: unknown) => void;

class AudioManager {
  private static instance: AudioManager | null = null;
  
  // Core audio player
  private player: AudioPlayer | null = null;
  private currentSession: AudioSessionConfig | null = null;
  
  // State management
  private state: AudioManagerState = {
    isPlaying: false,
    isLoading: false,
    position: 0,
    duration: 0,
    volume: 1.0,
    currentSession: null,
    currentTrack: null,
    queue: [],
    currentIndex: -1,
    isLooping: false,
    isShuffled: false,
    error: null,
  };
  
  // Event system
  private eventListeners: Map<AudioEventType, AudioEventListener[]> = new Map();
  
  // Resource management
  private positionUpdateInterval: NodeJS.Timeout | null = null;
  private fadeIntervals: Set<NodeJS.Timeout> = new Set();
  private isInitialized = false;
  
  private constructor() {
    this.initializeBackgroundTask();
  }
  
  static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }
  
  /**
   * Initialize the audio manager
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      // Set up notification handlers
      await this.setupNotificationHandlers();
      
      this.isInitialized = true;
      logger.info('AudioManager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize AudioManager', error);
      this.updateState({ error: 'Failed to initialize audio system' });
      throw error;
    }
  }
  
  /**
   * Start an audio session with priority-based arbitration
   */
  async startSession(config: AudioSessionConfig): Promise<void> {
    await this.initialize();
    
    // Check if we need to interrupt current session
    if (this.currentSession) {
      const currentPriority = this.currentSession.priority;
      const newPriority = config.priority;
      
      if (newPriority <= currentPriority) {
        throw new Error(`Cannot start ${config.type} session - ${this.currentSession.type} session has higher priority`);
      }
      
      // Interrupt current session
      logger.info(`Interrupting ${this.currentSession.type} session for ${config.type} session`);
      this.emit('sessionInterrupted', { 
        interrupted: this.currentSession.type, 
        newSession: config.type 
      });
      
      await this.stopSession(false); // Don't emit sessionEnd for interruption
    }
    
    try {
      this.updateState({ isLoading: true, error: null });
      
      // Create new audio player
      this.player = new AudioPlayer(config.track.source, 0);
      this.player.loop = config.loop || false;
      this.player.volume = 0; // Start silent for fade-in
      
      // Store session config
      this.currentSession = config;
      
      // Update state
      this.updateState({
        currentSession: config.type,
        currentTrack: config.track,
        isLoading: false,
        volume: 0,
      });
      
      // Start playback
      await this.player.play();
      this.updateState({ isPlaying: true });
      
      // Fade in if configured
      if (config.fadeInDuration && config.fadeInDuration > 0) {
        await this.fadeIn(config.volume || 0.7, config.fadeInDuration);
      } else {
        this.player.volume = config.volume || 0.7;
        this.updateState({ volume: config.volume || 0.7 });
      }
      
      // Start position updates
      this.startPositionUpdates();
      
      // Show notification for background sessions
      if (config.type === AudioSessionType.MUSIC) {
        await this.showMediaNotification();
      }
      
      this.emit('sessionStart', { 
        type: config.type, 
        track: config.track 
      });
      
      logger.info(`Started ${config.type} session: ${config.track.title}`);
      
    } catch (error) {
      logger.error(`Failed to start ${config.type} session`, error);
      this.updateState({ 
        isLoading: false, 
        error: `Failed to start ${config.type} session` 
      });
      throw error;
    }
  }
  
  /**
   * Stop current audio session
   */
  async stopSession(emitSessionEnd = true): Promise<void> {
    if (!this.currentSession || !this.player) {
      logger.debug('No active session to stop');
      return;
    }
    
    const sessionType = this.currentSession.type;
    
    try {
      // Fade out if configured
      const fadeOutDuration = this.currentSession.fadeOutDuration || 500;
      if (fadeOutDuration > 0) {
        await this.fadeOut(fadeOutDuration);
      }
      
      // Stop playback and cleanup
      await this.cleanupCurrentSession();
      
      if (emitSessionEnd) {
        this.emit('sessionEnd', { type: sessionType });
      }
      
      logger.info(`Stopped ${sessionType} session`);
      
    } catch (error) {
      logger.error(`Failed to stop ${sessionType} session`, error);
      // Force cleanup even if stop failed  
      await this.emergencyCleanup();
    }
  }
  
  /**
   * Emergency cleanup - force stop everything immediately
   */
  async emergencyCleanup(): Promise<void> {
    logger.warn('Emergency audio cleanup');
    
    try {
      // Clear all timers
      this.clearAllTimers();
      
      // Force stop player
      if (this.player) {
        await this.player.pause();
        this.player.remove();
        this.player = null;
      }
      
      // Hide notifications
      await this.hideMediaNotification();
      
      // Reset state
      this.currentSession = null;
      this.updateState({
        isPlaying: false,
        currentSession: null,
        currentTrack: null,
        position: 0,
        volume: 0,
      });
      
    } catch (error) {
      logger.debug('Emergency cleanup error (expected)', error);
    }
  }
  
  /**
   * Resume playback (only if paused)
   */
  async resume(): Promise<void> {
    if (this.player && this.currentSession && !this.state.isPlaying) {
      await this.player.play();
      this.updateState({ isPlaying: true });
      
      if (this.currentSession.type === AudioSessionType.MUSIC) {
        await this.showMediaNotification();
      }
    }
  }
  
  /**
   * Pause playback
   */
  async pause(): Promise<void> {
    if (this.player && this.state.isPlaying) {
      await this.player.pause();
      this.updateState({ isPlaying: false });
      
      if (this.currentSession?.type === AudioSessionType.MUSIC) {
        await this.showMediaNotification();
      }
    }
  }
  
  /**
   * Seek to position
   */
  async seek(positionMs: number): Promise<void> {
    if (this.player) {
      this.player.currentTime = positionMs / 1000; // expo-audio uses seconds
      this.updateState({ position: positionMs });
    }
  }
  
  /**
   * Set volume
   */
  async setVolume(volume: number): Promise<void> {
    if (this.player) {
      this.player.volume = Math.max(0, Math.min(1, volume));
    }
    this.updateState({ volume });
  }
  
  /**
   * Set loop mode (only for current session)
   */
  async setLoop(loop: boolean): Promise<void> {
    if (this.player) {
      this.player.loop = loop;
    }
    if (this.currentSession) {
      this.currentSession.loop = loop;
    }
    this.updateState({ isLooping: loop });
  }
  
  // ===============================
  // MUSIC-SPECIFIC METHODS
  // ===============================
  
  /**
   * Set music queue (only works for MUSIC sessions)
   */
  setMusicQueue(tracks: AudioTrack[], startIndex = 0): void {
    if (this.currentSession?.type !== AudioSessionType.MUSIC) {
      throw new Error('Queue operations only available for MUSIC sessions');
    }
    
    this.updateState({
      queue: tracks,
      currentIndex: startIndex,
    });
  }
  
  /**
   * Play next track in queue
   */
  async playNext(): Promise<void> {
    if (this.currentSession?.type !== AudioSessionType.MUSIC) {
      throw new Error('Queue navigation only available for MUSIC sessions');
    }
    
    const { queue, currentIndex } = this.state;
    if (currentIndex < queue.length - 1) {
      const nextTrack = queue[currentIndex + 1];
      await this.switchTrack(nextTrack, currentIndex + 1);
    }
  }
  
  /**
   * Play previous track in queue
   */
  async playPrevious(): Promise<void> {
    if (this.currentSession?.type !== AudioSessionType.MUSIC) {
      throw new Error('Queue navigation only available for MUSIC sessions');
    }
    
    const { queue, currentIndex } = this.state;
    if (currentIndex > 0) {
      const prevTrack = queue[currentIndex - 1];
      await this.switchTrack(prevTrack, currentIndex - 1);
    }
  }
  
  /**
   * Switch to a specific track in queue
   */
  private async switchTrack(track: AudioTrack, index: number): Promise<void> {
    if (!this.currentSession) return;
    
    // Update session config with new track
    const newSession: AudioSessionConfig = {
      ...this.currentSession,
      track,
    };
    
    // Stop current playback
    await this.cleanupCurrentSession();
    
    // Update queue index
    this.updateState({ currentIndex: index });
    
    // Start new track
    await this.startSession(newSession);
  }
  
  // ===============================
  // EVENT SYSTEM
  // ===============================
  
  on(event: AudioEventType, listener: AudioEventListener): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(listener);
  }
  
  off(event: AudioEventType, listener: AudioEventListener): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }
  
  private emit(event: AudioEventType, data?: unknown): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(listener => listener(data));
    }
  }
  
  // ===============================
  // STATE MANAGEMENT
  // ===============================
  
  getState(): AudioManagerState {
    return { ...this.state };
  }
  
  private updateState(updates: Partial<AudioManagerState>): void {
    this.state = { ...this.state, ...updates };
    this.emit('stateChange', this.state);
  }
  
  // ===============================
  // PRIVATE METHODS
  // ===============================
  
  private async cleanupCurrentSession(): Promise<void> {
    if (!this.player) return;
    
    // Stop position updates
    this.stopPositionUpdates();
    
    // Clear fade intervals
    this.clearAllTimers();
    
    // Stop and remove player
    await this.player.pause();
    this.player.remove();
    this.player = null;
    
    // Hide notifications
    await this.hideMediaNotification();
    
    // Reset session
    this.currentSession = null;
    this.updateState({
      isPlaying: false,
      currentSession: null,
      currentTrack: null,
      position: 0,
    });
  }
  
  private async fadeIn(targetVolume: number, durationMs: number): Promise<void> {
    if (!this.player) return;
    
    const steps = 20;
    const stepDuration = durationMs / steps;
    const volumeStep = targetVolume / steps;
    
    return new Promise(resolve => {
      let currentStep = 0;
      
      const interval = setInterval(() => {
        if (currentStep >= steps || !this.player) {
          clearInterval(interval);
          this.fadeIntervals.delete(interval);
          resolve();
          return;
        }
        
        const volume = currentStep * volumeStep;
        this.player.volume = volume;
        this.updateState({ volume });
        currentStep++;
      }, stepDuration);
      
      this.fadeIntervals.add(interval);
    });
  }
  
  private async fadeOut(durationMs: number): Promise<void> {
    if (!this.player) return;
    
    const steps = 15;
    const stepDuration = durationMs / steps;
    const currentVolume = this.player.volume || 0.7;
    const volumeStep = currentVolume / steps;
    
    return new Promise(resolve => {
      let currentStep = steps;
      
      const interval = setInterval(() => {
        if (currentStep <= 0 || !this.player) {
          clearInterval(interval);
          this.fadeIntervals.delete(interval);
          resolve();
          return;
        }
        
        const volume = currentStep * volumeStep;
        this.player.volume = volume;
        this.updateState({ volume });
        currentStep--;
      }, stepDuration);
      
      this.fadeIntervals.add(interval);
    });
  }
  
  private startPositionUpdates(): void {
    this.stopPositionUpdates();
    
    this.positionUpdateInterval = setInterval(() => {
      if (this.player && this.state.isPlaying) {
        const position = (this.player.currentTime || 0) * 1000;
        const duration = (this.player.duration || 0) * 1000;
        this.updateState({ position, duration });
      }
    }, 1000);
  }
  
  private stopPositionUpdates(): void {
    if (this.positionUpdateInterval) {
      clearInterval(this.positionUpdateInterval);
      this.positionUpdateInterval = null;
    }
  }
  
  private clearAllTimers(): void {
    // Clear position updates
    this.stopPositionUpdates();
    
    // Clear fade intervals
    this.fadeIntervals.forEach(interval => clearInterval(interval));
    this.fadeIntervals.clear();
  }
  
  private async setupNotificationHandlers(): Promise<void> {
    // Configure notification behavior
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: false,
      }),
    });
    
    // Handle media control responses
    Notifications.addNotificationResponseReceivedListener(response => {
      const action = response.notification.request.content.data?.action as string;
      if (action) {
        this.handleMediaControlAction(action);
      }
    });
    
    // Request permissions
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      logger.warn('Notification permissions not granted');
    }
  }
  
  private async showMediaNotification(): Promise<void> {
    const { currentTrack } = this.state;
    if (!currentTrack) return;
    
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: currentTrack.title,
          body: currentTrack.artist || 'Daydii - Wellness Music',
          data: { 
            action: 'media-control',
            trackId: currentTrack.id,
          },
          categoryIdentifier: 'MEDIA_CONTROL',
          sticky: true,
        },
        trigger: null,
      });
    } catch (error) {
      logger.error('Failed to show media notification', error);
    }
  }
  
  private async hideMediaNotification(): Promise<void> {
    await Notifications.dismissAllNotificationsAsync();
  }
  
  private async handleMediaControlAction(action: string): Promise<void> {
    switch (action) {
      case 'play':
        await this.resume();
        break;
      case 'pause':
        await this.pause();
        break;
      case 'stop':
        await this.stopSession();
        break;
      case 'next':
        await this.playNext();
        break;
      case 'previous':
        await this.playPrevious();
        break;
    }
  }
  
  private initializeBackgroundTask(): void {
    if (!TaskManager.isTaskDefined(BACKGROUND_AUDIO_TASK)) {
      TaskManager.defineTask(BACKGROUND_AUDIO_TASK, async ({ error }) => {
        if (error) {
          logger.error('Background audio task error', new Error(error.message));
          return;
        }
        logger.debug('Background audio task executing');
      });
    }
  }
  
  /**
   * Cleanup on app termination
   */
  async dispose(): Promise<void> {
    logger.info('Disposing AudioManager');
    await this.emergencyCleanup();
    this.eventListeners.clear();
  }
}

// Export singleton instance
export const audioManager = AudioManager.getInstance();
export default AudioManager;