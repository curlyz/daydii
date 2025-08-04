import React, { createContext, useContext, useState, useEffect } from 'react';
import { logger } from '@/services/logger';
import {
  localDataStore,
  MusicAsset,
} from '../services/data/LocalStore.service';
import {
  audioPlayerService,
  AudioPlayerState,
} from '../services/audio/AudioPlayer.service';
// import { notificationService } from '../services/notification/Notification.service'; // DISABLED: Causing Expo Go crash

export interface MusicPlayerState {
  currentTrack: MusicAsset | null;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  volume: number;
  isLooping: boolean;
  isShuffled: boolean;
  queue: MusicAsset[];
  currentIndex: number;
}

export interface MusicPlayerContextType {
  // State
  state: MusicPlayerState;

  // Playback controls
  play: (asset?: MusicAsset) => Promise<void>;
  pause: () => Promise<void>;
  stop: () => Promise<void>;
  seekTo: (position: number) => Promise<void>;

  // Queue management
  setQueue: (assets: MusicAsset[], startIndex?: number) => Promise<void>;
  addToQueue: (asset: MusicAsset) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;

  // Navigation
  next: () => Promise<void>;
  previous: () => Promise<void>;

  // Settings
  setVolume: (volume: number) => Promise<void>;
  setLoop: (isLooping: boolean) => Promise<void>;
  setShuffle: (isShuffled: boolean) => void;

  // Utilities
  formatTime: (milliseconds: number) => string;
  getProgress: () => number;
}

const initialState: MusicPlayerState = {
  currentTrack: null,
  isPlaying: false,
  isLoading: false,
  position: 0,
  duration: 0,
  volume: 1.0,
  isLooping: false,
  isShuffled: false,
  queue: [],
  currentIndex: -1,
};

const MusicPlayerContext = createContext<MusicPlayerContextType | null>(null);

export const MusicPlayerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<MusicPlayerState>(initialState);

  // Initialize services
  useEffect(() => {
    const initializeServices = async () => {
      try {
        await audioPlayerService.initialize();
        // await notificationService.initialize(); // DISABLED: Causing Expo Go crash
        logger.debug('Music services initialized successfully');
      } catch (error) {
        logger.error('Failed to initialize music services', error);
      }
    };

    initializeServices();
  }, []);

  // Subscribe to audio player state changes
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
      // notificationService.cleanup(); // DISABLED: Notification service not initialized
    };
  }, []);

  /**
   * Load and play a music asset with automatic download
   */
  const loadAndPlay = async (asset: MusicAsset): Promise<void> => {
    try {
      // Get local path or download if not available
      let localPath = await localDataStore.getLocalMusicPath(asset.id);

      if (!localPath) {
        logger.info('Music not downloaded, downloading now');
        localPath = await localDataStore.downloadMusic(asset);

        if (!localPath) {
          throw new Error('Failed to download music');
        }
      }

      // Update asset with local path
      const assetWithPath = { ...asset, localPath };

      // Use AudioPlayerService for playback
      await audioPlayerService.loadAndPlay(assetWithPath);

      logger.info('Playing music', { title: asset.title });
    } catch (error) {
      logger.error('Failed to load and play music', error);
      throw error;
    }
  };

  /**
   * Play music (specific track or resume current)
   */
  const play = async (asset?: MusicAsset): Promise<void> => {
    try {
      if (asset) {
        // Play specific track
        await loadAndPlay(asset);
      } else {
        // Resume current track
        await audioPlayerService.play();
      }
    } catch (error) {
      logger.error('Failed to play music', error);
    }
  };

  /**
   * Pause playback
   */
  const pause = async (): Promise<void> => {
    try {
      await audioPlayerService.pause();
    } catch (error) {
      logger.error('Failed to pause music', error);
    }
  };

  /**
   * Stop playback
   */
  const stop = async (): Promise<void> => {
    try {
      await audioPlayerService.stop();
    } catch (error) {
      logger.error('Failed to stop music', error);
    }
  };

  /**
   * Seek to position
   */
  const seekTo = async (position: number): Promise<void> => {
    try {
      await audioPlayerService.seekTo(position);
    } catch (error) {
      logger.error('Failed to seek', error);
    }
  };

  /**
   * Set playback queue
   */
  const setQueue = async (
    assets: MusicAsset[],
    startIndex = 0
  ): Promise<void> => {
    try {
      // Ensure all assets have local paths
      const assetsWithPaths = await Promise.all(
        assets.map(async asset => {
          let localPath = await localDataStore.getLocalMusicPath(asset.id);
          if (!localPath) {
            logger.info('Downloading music', { title: asset.title });
            localPath = await localDataStore.downloadMusic(asset);
          }
          return { ...asset, localPath: localPath || asset.downloadUrl };
        })
      );

      await audioPlayerService.setQueue(assetsWithPaths, startIndex);
    } catch (error) {
      logger.error('Failed to set queue', error);
    }
  };

  /**
   * Add to queue
   */
  const addToQueue = (asset: MusicAsset): void => {
    setState(prevState => ({
      ...prevState,
      queue: [...prevState.queue, asset],
    }));
  };

  /**
   * Remove from queue
   */
  const removeFromQueue = (index: number): void => {
    setState(prevState => {
      const newQueue = [...prevState.queue];
      newQueue.splice(index, 1);

      let newCurrentIndex = prevState.currentIndex;
      if (index < prevState.currentIndex) {
        newCurrentIndex--;
      } else if (index === prevState.currentIndex) {
        newCurrentIndex = -1; // Current track removed
      }

      return {
        ...prevState,
        queue: newQueue,
        currentIndex: newCurrentIndex,
      };
    });
  };

  /**
   * Clear queue
   */
  const clearQueue = (): void => {
    setState(prevState => ({
      ...prevState,
      queue: [],
      currentIndex: -1,
    }));
  };

  /**
   * Play next track
   */
  const next = async (): Promise<void> => {
    try {
      await audioPlayerService.next();
    } catch (error) {
      logger.error('Failed to play next track', error);
    }
  };

  /**
   * Play previous track
   */
  const previous = async (): Promise<void> => {
    try {
      await audioPlayerService.previous();
    } catch (error) {
      logger.error('Failed to play previous track', error);
    }
  };

  /**
   * Set volume
   */
  const setVolume = async (volume: number): Promise<void> => {
    try {
      await audioPlayerService.setVolume(volume);
    } catch (error) {
      logger.error('Failed to set volume', error);
    }
  };

  /**
   * Set loop mode
   */
  const setLoop = async (isLooping: boolean): Promise<void> => {
    try {
      await audioPlayerService.setLoop(isLooping);
      setState(prevState => ({ ...prevState, isLooping }));
    } catch (error) {
      logger.error('Failed to set loop mode', error);
    }
  };

  /**
   * Set shuffle mode
   */
  const setShuffle = (isShuffled: boolean): void => {
    setState(prevState => ({ ...prevState, isShuffled }));
    // Shuffle implementation would randomize queue order
  };

  /**
   * Format time in MM:SS format
   */
  const formatTime = (milliseconds: number): string => {
    return audioPlayerService.formatTime(milliseconds);
  };

  /**
   * Get playback progress (0-1)
   */
  const getProgress = (): number => {
    return audioPlayerService.getProgress();
  };

  const value: MusicPlayerContextType = {
    state,
    play,
    pause,
    stop,
    seekTo,
    setQueue,
    addToQueue,
    removeFromQueue,
    clearQueue,
    next,
    previous,
    setVolume,
    setLoop,
    setShuffle,
    formatTime,
    getProgress,
  };

  return (
    <MusicPlayerContext.Provider value={value}>
      {children}
    </MusicPlayerContext.Provider>
  );
};

export const useMusicPlayer = (): MusicPlayerContextType => {
  const context = useContext(MusicPlayerContext);
  if (!context) {
    throw new Error('useMusicPlayer must be used within MusicPlayerProvider');
  }
  return context;
};
