import { useState, useEffect, useCallback } from 'react';
import { logger } from '@/services/logger';
import {
  localDataStore,
  MusicAsset,
  DownloadProgress,
  StorageStats,
} from '../services/data/LocalStore.service';

export interface UseLocalDataStoreReturn {
  // Download operations
  downloadMusic: (asset: MusicAsset) => Promise<string | null>;
  isDownloading: (assetId: string) => boolean;
  downloadProgress: Map<string, DownloadProgress>;

  // Music management
  downloadedMusic: MusicAsset[];
  isDownloaded: (assetId: string) => boolean;
  deleteMusic: (assetId: string) => Promise<boolean>;
  getLocalPath: (assetId: string) => Promise<string | null>;

  // Storage management
  storageStats: StorageStats | null;
  cleanupStorage: (
    maxAgeInDays?: number,
    maxSizeInMB?: number
  ) => Promise<void>;

  // Preloading
  preloadMusic: (assets: MusicAsset[], maxSizeInMB?: number) => Promise<void>;

  // State
  isLoading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
}

export const useLocalDataStore = (
  category?: MusicAsset['category']
): UseLocalDataStoreReturn => {
  const [downloadedMusic, setDownloadedMusic] = useState<MusicAsset[]>([]);
  const [downloadProgress, setDownloadProgress] = useState<
    Map<string, DownloadProgress>
  >(new Map());
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Track active downloads
  const [activeDownloads, setActiveDownloads] = useState<Set<string>>(
    new Set()
  );

  /**
   * Load initial data
   */
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [music, stats] = await Promise.all([
        localDataStore.getDownloadedMusic(category),
        localDataStore.getStorageStats(),
      ]);

      setDownloadedMusic(music);
      setStorageStats(stats);
    } catch (err) {
      logger.error('Failed to load local data store', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  }, [category]);

  /**
   * Download music with progress tracking
   */
  const downloadMusic = useCallback(
    async (asset: MusicAsset): Promise<string | null> => {
      try {
        setError(null);

        // Check if already downloaded
        const isAlreadyDownloaded = await localDataStore.isMusicDownloaded(
          asset.id
        );
        if (isAlreadyDownloaded) {
          return await localDataStore.getLocalMusicPath(asset.id);
        }

        // Add to active downloads
        setActiveDownloads(prev => new Set([...prev, asset.id]));

        // Set up progress tracking
        const progressCallback = (progress: DownloadProgress) => {
          setDownloadProgress(prev => new Map(prev.set(asset.id, progress)));
        };

        const unsubscribe = localDataStore.onDownloadProgress(
          asset.id,
          progressCallback
        );

        try {
          const localPath = await localDataStore.downloadMusic(
            asset,
            progressCallback
          );

          // Refresh data after successful download
          await loadData();

          return localPath;
        } finally {
          // Cleanup
          unsubscribe();
          setActiveDownloads(prev => {
            const newSet = new Set(prev);
            newSet.delete(asset.id);
            return newSet;
          });
          setDownloadProgress(prev => {
            const newMap = new Map(prev);
            newMap.delete(asset.id);
            return newMap;
          });
        }
      } catch (err) {
        logger.error('Failed to download music', err);
        setError(err instanceof Error ? err.message : 'Download failed');
        return null;
      }
    },
    [loadData]
  );

  /**
   * Check if asset is currently downloading
   */
  const isDownloading = useCallback(
    (assetId: string): boolean => {
      return activeDownloads.has(assetId);
    },
    [activeDownloads]
  );

  /**
   * Check if music is downloaded
   */
  const isDownloaded = useCallback(
    (assetId: string): boolean => {
      return downloadedMusic.some(music => music.id === assetId);
    },
    [downloadedMusic]
  );

  /**
   * Delete downloaded music
   */
  const deleteMusic = useCallback(
    async (assetId: string): Promise<boolean> => {
      try {
        setError(null);
        const success = await localDataStore.deleteMusic(assetId);

        if (success) {
          // Refresh data after deletion
          await loadData();
        }

        return success;
      } catch (err) {
        logger.error('Failed to delete music', err);
        setError(err instanceof Error ? err.message : 'Failed to delete music');
        return false;
      }
    },
    [loadData]
  );

  /**
   * Get local file path for downloaded music
   */
  const getLocalPath = useCallback(
    async (assetId: string): Promise<string | null> => {
      try {
        return await localDataStore.getLocalMusicPath(assetId);
      } catch (err) {
        logger.error('Failed to get local path', err);
        return null;
      }
    },
    []
  );

  /**
   * Clean up storage
   */
  const cleanupStorage = useCallback(
    async (maxAgeInDays = 30, maxSizeInMB = 500): Promise<void> => {
      try {
        setError(null);
        setIsLoading(true);

        const stats = await localDataStore.cleanupStorage(
          maxAgeInDays,
          maxSizeInMB
        );
        setStorageStats(stats);

        // Refresh downloaded music list
        await loadData();
      } catch (err) {
        logger.error('Failed to cleanup storage', err);
        setError(err instanceof Error ? err.message : 'Storage cleanup failed');
      } finally {
        setIsLoading(false);
      }
    },
    [loadData]
  );

  /**
   * Preload popular music
   */
  const preloadMusic = useCallback(
    async (assets: MusicAsset[], maxSizeInMB = 50): Promise<void> => {
      try {
        setError(null);
        setIsLoading(true);

        await localDataStore.preloadPopularMusic(assets, maxSizeInMB);

        // Refresh data after preload
        await loadData();
      } catch (err) {
        logger.error('Failed to preload music', err);
        setError(err instanceof Error ? err.message : 'Preload failed');
      } finally {
        setIsLoading(false);
      }
    },
    [loadData]
  );

  /**
   * Refresh all data
   */
  const refreshData = useCallback(async (): Promise<void> => {
    await loadData();
  }, [loadData]);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    // Download operations
    downloadMusic,
    isDownloading,
    downloadProgress,

    // Music management
    downloadedMusic,
    isDownloaded,
    deleteMusic,
    getLocalPath,

    // Storage management
    storageStats,
    cleanupStorage,

    // Preloading
    preloadMusic,

    // State
    isLoading,
    error,
    refreshData,
  };
};
