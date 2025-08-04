import React, { createContext, useContext, useState, useEffect } from 'react';
import { logger } from '@/services/logger';
import {
  localDataStore,
  MusicAsset,
} from '../services/data/LocalStore.service';
import {
  musicPlayerService,
  MusicPlayerState,
} from '../services/audio/MusicPlayer.service';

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

// Initial state will come from service

const MusicPlayerContext = createContext<MusicPlayerContextType | null>(null);

export const MusicPlayerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<MusicPlayerState>(() => musicPlayerService.getState());

  // Initialize services
  useEffect(() => {
    const initializeServices = async () => {
      try {
        await musicPlayerService.initialize();
        logger.debug('Music services initialized successfully');
      } catch (error) {
        logger.error('Failed to initialize music services', error);
      }
    };

    initializeServices();
  }, []);

  // Subscribe to music player state changes
  useEffect(() => {
    const unsubscribe = musicPlayerService.subscribe((newState: MusicPlayerState) => {
      setState(newState);
    });

    return unsubscribe;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      musicPlayerService.cleanup();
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

      // Use new MusicPlayerService for playback
      await musicPlayerService.loadAndPlay(assetWithPath);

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
        await musicPlayerService.play();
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
      await musicPlayerService.pause();
    } catch (error) {
      logger.error('Failed to pause music', error);
    }
  };

  /**
   * Stop playback
   */
  const stop = async (): Promise<void> => {
    try {
      await musicPlayerService.stop();
    } catch (error) {
      logger.error('Failed to stop music', error);
    }
  };

  /**
   * Seek to position
   */
  const seekTo = async (position: number): Promise<void> => {
    try {
      await musicPlayerService.seekTo(position);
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

      await musicPlayerService.setQueue(assetsWithPaths, startIndex);
    } catch (error) {
      logger.error('Failed to set queue', error);
    }
  };

  /**
   * Add to queue
   */
  const addToQueue = (asset: MusicAsset): void => {
    musicPlayerService.addToQueue(asset);
  };

  /**
   * Remove from queue
   */
  const removeFromQueue = (index: number): void => {
    musicPlayerService.removeFromQueue(index);
  };

  /**
   * Clear queue
   */
  const clearQueue = (): void => {
    musicPlayerService.clearQueue();
  };

  /**
   * Play next track
   */
  const next = async (): Promise<void> => {
    try {
      await musicPlayerService.next();
    } catch (error) {
      logger.error('Failed to play next track', error);
    }
  };

  /**
   * Play previous track
   */
  const previous = async (): Promise<void> => {
    try {
      await musicPlayerService.previous();
    } catch (error) {
      logger.error('Failed to play previous track', error);
    }
  };

  /**
   * Set volume
   */
  const setVolume = async (volume: number): Promise<void> => {
    try {
      await musicPlayerService.setVolume(volume);
    } catch (error) {
      logger.error('Failed to set volume', error);
    }
  };

  /**
   * Set loop mode
   */
  const setLoop = async (isLooping: boolean): Promise<void> => {
    try {
      await musicPlayerService.setLoop(isLooping);
    } catch (error) {
      logger.error('Failed to set loop mode', error);
    }
  };

  /**
   * Set shuffle mode
   */
  const setShuffle = (isShuffled: boolean): void => {
    musicPlayerService.setShuffle(isShuffled);
  };

  /**
   * Format time in MM:SS format
   */
  const formatTime = (milliseconds: number): string => {
    return musicPlayerService.formatTime(milliseconds);
  };

  /**
   * Get playback progress (0-1)
   */
  const getProgress = (): number => {
    return musicPlayerService.getProgress();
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
