import {
  Audio,
  AVPlaybackStatus,
  InterruptionModeIOS,
  InterruptionModeAndroid,
} from 'expo-av';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { MusicAsset } from '../data/LocalStore.service';

// Background task identifier
const BACKGROUND_AUDIO_TASK = 'background-audio-task';

export interface AudioPlayerState {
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

export interface MediaControlAction {
  type: 'PLAY' | 'PAUSE' | 'STOP' | 'NEXT' | 'PREVIOUS' | 'SEEK';
  payload?: {
    position?: number;
    [key: string]: unknown;
  };
}

class AudioPlayerService {
  private sound: Audio.Sound | null = null;
  private state: AudioPlayerState = {
    currentTrack: null,
    isPlaying: false,
    isLoading: false,
    position: 0,
    duration: 0,
    volume: 1.0,
    isLooping: false,
    queue: [],
    currentIndex: -1,
  };

  private listeners: Array<(state: AudioPlayerState) => void> = [];
  private positionUpdateInterval: NodeJS.Timeout | null = null;
  private isInitialized = false;

  /**
   * Initialize the audio player service
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Configure audio session for background playback
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        interruptionModeIOS: InterruptionModeIOS.DoNotMix,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: true,
      });

      // Set up notification handlers
      await this.setupNotificationHandlers();

      // Register background task
      await this.registerBackgroundTask();

      this.isInitialized = true;
      console.log('🎵 AudioPlayerService initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize AudioPlayerService:', error);
      throw error;
    }
  }

  /**
   * Set up notification handlers for media controls
   */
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

    // Handle notification responses (media control buttons)
    Notifications.addNotificationResponseReceivedListener(response => {
      const action = response.notification.request.content.data
        ?.action as MediaControlAction['type'];
      if (action) {
        this.handleMediaControlAction({ type: action });
      }
    });

    // Request notification permissions
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      console.warn('⚠️ Notification permissions not granted');
    }
  }

  /**
   * Register background task for audio playback
   */
  private async registerBackgroundTask(): Promise<void> {
    if (!TaskManager.isTaskDefined(BACKGROUND_AUDIO_TASK)) {
      TaskManager.defineTask(BACKGROUND_AUDIO_TASK, async ({ error }) => {
        if (error) {
          console.error('Background audio task error:', error);
          return;
        }

        // Handle background audio processing
        console.log('🎵 Background audio task executing');
      });
    }
  }

  /**
   * Load and play a music asset
   */
  async loadAndPlay(asset: MusicAsset): Promise<void> {
    try {
      this.updateState({ isLoading: true });

      // Unload previous sound
      if (this.sound) {
        await this.sound.unloadAsync();
        this.sound = null;
      }

      // Load new sound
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

      // Show notification with media controls
      await this.showMediaNotification();

      // Start position updates
      this.startPositionUpdates();

      console.log('🎵 Playing:', asset.title);
    } catch (error) {
      console.error('❌ Failed to load and play music:', error);
      this.updateState({ isLoading: false, isPlaying: false });
      throw error;
    }
  }

  /**
   * Play (resume) current track
   */
  async play(): Promise<void> {
    if (this.sound && this.state.currentTrack) {
      await this.sound.playAsync();
      this.updateState({ isPlaying: true });
      await this.showMediaNotification();
    }
  }

  /**
   * Pause current track
   */
  async pause(): Promise<void> {
    if (this.sound) {
      await this.sound.pauseAsync();
      this.updateState({ isPlaying: false });
      await this.showMediaNotification();
    }
  }

  /**
   * Stop current track
   */
  async stop(): Promise<void> {
    if (this.sound) {
      await this.sound.stopAsync();
      this.updateState({ isPlaying: false, position: 0 });
      await this.hideMediaNotification();
      this.stopPositionUpdates();
    }
  }

  /**
   * Seek to position
   */
  async seekTo(position: number): Promise<void> {
    if (this.sound) {
      await this.sound.setPositionAsync(position);
      this.updateState({ position });
    }
  }

  /**
   * Set volume
   */
  async setVolume(volume: number): Promise<void> {
    if (this.sound) {
      await this.sound.setVolumeAsync(volume);
    }
    this.updateState({ volume });
  }

  /**
   * Set loop mode
   */
  async setLoop(isLooping: boolean): Promise<void> {
    if (this.sound) {
      await this.sound.setIsLoopingAsync(isLooping);
    }
    this.updateState({ isLooping });
  }

  /**
   * Set queue and play specific track
   */
  async setQueue(assets: MusicAsset[], startIndex = 0): Promise<void> {
    this.updateState({
      queue: assets,
      currentIndex: startIndex,
    });

    if (assets.length > 0 && startIndex >= 0 && startIndex < assets.length) {
      await this.loadAndPlay(assets[startIndex]);
    }
  }

  /**
   * Play next track in queue
   */
  async next(): Promise<void> {
    const { queue, currentIndex } = this.state;
    if (currentIndex < queue.length - 1) {
      const nextIndex = currentIndex + 1;
      this.updateState({ currentIndex: nextIndex });
      await this.loadAndPlay(queue[nextIndex]);
    }
  }

  /**
   * Play previous track in queue
   */
  async previous(): Promise<void> {
    const { queue, currentIndex } = this.state;
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1;
      this.updateState({ currentIndex: prevIndex });
      await this.loadAndPlay(queue[prevIndex]);
    }
  }

  /**
   * Handle media control actions from notifications
   */
  private async handleMediaControlAction(
    action: MediaControlAction
  ): Promise<void> {
    switch (action.type) {
      case 'PLAY':
        await this.play();
        break;
      case 'PAUSE':
        await this.pause();
        break;
      case 'STOP':
        await this.stop();
        break;
      case 'NEXT':
        await this.next();
        break;
      case 'PREVIOUS':
        await this.previous();
        break;
      case 'SEEK':
        if (action.payload?.position) {
          await this.seekTo(action.payload.position);
        }
        break;
    }
  }

  /**
   * Show media notification with playback controls
   */
  private async showMediaNotification(): Promise<void> {
    const { currentTrack } = this.state;
    if (!currentTrack) return;

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: currentTrack.title,
          body: currentTrack.artist || 'Rise - Wellness Music',
          data: {
            type: 'media-control',
            trackId: currentTrack.id,
          },
          categoryIdentifier: 'MEDIA_CONTROL',
          sticky: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null, // Show immediately
      });
    } catch (error) {
      console.error('❌ Failed to show media notification:', error);
    }
  }

  /**
   * Hide media notification
   */
  private async hideMediaNotification(): Promise<void> {
    await Notifications.dismissAllNotificationsAsync();
  }

  /**
   * Handle playback status updates
   */
  private onPlaybackStatusUpdate(status: AVPlaybackStatus): void {
    if (!status.isLoaded) return;

    this.updateState({
      isLoading: false,
      position: status.positionMillis || 0,
      duration: status.durationMillis || 0,
      isPlaying: status.isPlaying || false,
    });

    // Handle track end
    if (status.didJustFinish && !status.isLooping) {
      this.handleTrackEnd();
    }
  }

  /**
   * Handle when track ends
   */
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
      // End of queue
      this.updateState({ isPlaying: false, position: 0 });
      await this.hideMediaNotification();
    }
  }

  /**
   * Start position updates
   */
  private startPositionUpdates(): void {
    this.stopPositionUpdates();
    this.positionUpdateInterval = setInterval(async () => {
      if (this.sound && this.state.isPlaying) {
        const status = await this.sound.getStatusAsync();
        if (status.isLoaded) {
          this.updateState({ position: status.positionMillis || 0 });
        }
      }
    }, 1000);
  }

  /**
   * Stop position updates
   */
  private stopPositionUpdates(): void {
    if (this.positionUpdateInterval) {
      clearInterval(this.positionUpdateInterval);
      this.positionUpdateInterval = null;
    }
  }

  /**
   * Update state and notify listeners
   */
  private updateState(updates: Partial<AudioPlayerState>): void {
    this.state = { ...this.state, ...updates };
    this.listeners.forEach(listener => listener(this.state));
  }

  /**
   * Subscribe to state changes
   */
  subscribe(listener: (state: AudioPlayerState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Get current state
   */
  getState(): AudioPlayerState {
    return { ...this.state };
  }

  /**
   * Cleanup resources
   */
  async cleanup(): Promise<void> {
    if (this.sound) {
      await this.sound.unloadAsync();
      this.sound = null;
    }

    this.stopPositionUpdates();
    await this.hideMediaNotification();
    this.listeners = [];

    console.log('🎵 AudioPlayerService cleaned up');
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
    const { position, duration } = this.state;
    if (duration === 0) return 0;
    return position / duration;
  }
}

// Export singleton instance
export const audioPlayerService = new AudioPlayerService();
