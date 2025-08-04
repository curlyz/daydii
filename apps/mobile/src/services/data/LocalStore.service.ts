import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logger } from '../logger';

export interface MusicAsset {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  category: 'sleep' | 'focus' | 'healing' | 'ambient';
  isPremium: boolean;
  downloadUrl: string;
  localPath?: string;
  fileSize: number;
  checksum?: string;
  downloadedAt?: string;
  lastAccessedAt?: string;
}

export interface DownloadProgress {
  id: string;
  bytesDownloaded: number;
  totalBytes: number;
  progress: number;
  status: 'downloading' | 'completed' | 'failed' | 'paused';
}

export interface StorageStats {
  totalSize: number;
  usedSize: number;
  availableSize: number;
  musicCount: number;
  lastCleanup: string;
}

class LocalDataStoreService {
  private static instance: LocalDataStoreService;
  private musicDirectory: string;
  private metadataKey = '@daydii_music_metadata';
  private statsKey = '@daydii_storage_stats';
  private downloadListeners: Map<string, (progress: DownloadProgress) => void> =
    new Map();

  constructor() {
    this.musicDirectory = `${FileSystem.documentDirectory}music/`;
    this.initializeDirectories();
  }

  public static getInstance(): LocalDataStoreService {
    if (!LocalDataStoreService.instance) {
      LocalDataStoreService.instance = new LocalDataStoreService();
    }
    return LocalDataStoreService.instance;
  }

  /**
   * Initialize required directories
   */
  private async initializeDirectories(): Promise<void> {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.musicDirectory);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.musicDirectory, {
          intermediates: true,
        });
        logger.debug('Music directory created', {
          directory: this.musicDirectory,
        });
      }
    } catch (error) {
      logger.error('Failed to initialize directories', error);
      throw new Error('Failed to initialize local storage');
    }
  }

  /**
   * Download a music asset with progress tracking
   */
  public async downloadMusic(
    asset: MusicAsset,
    onProgress?: (progress: DownloadProgress) => void
  ): Promise<string> {
    const localFileName = `${asset.id}.${this.getFileExtension(asset.downloadUrl)}`;
    const localPath = `${this.musicDirectory}${localFileName}`;

    try {
      // Check if file already exists
      const fileInfo = await FileSystem.getInfoAsync(localPath);
      if (fileInfo.exists) {
        logger.debug('Music already downloaded', { title: asset.title });
        await this.updateAssetMetadata(asset, localPath);
        return localPath;
      }

      logger.info('Starting download', { title: asset.title });

      // Create download progress tracking
      const progressCallback = (
        downloadProgress: FileSystem.DownloadProgressData
      ) => {
        const progress: DownloadProgress = {
          id: asset.id,
          bytesDownloaded: downloadProgress.totalBytesWritten,
          totalBytes: downloadProgress.totalBytesExpectedToWrite,
          progress:
            downloadProgress.totalBytesWritten /
            downloadProgress.totalBytesExpectedToWrite,
          status: 'downloading',
        };

        if (onProgress) {
          onProgress(progress);
        }

        // Notify any registered listeners
        const listener = this.downloadListeners.get(asset.id);
        if (listener) {
          listener(progress);
        }
      };

      // Start download
      const downloadResult = await FileSystem.createDownloadResumable(
        asset.downloadUrl,
        localPath,
        {},
        progressCallback
      ).downloadAsync();

      if (!downloadResult) {
        throw new Error('Download failed - no result');
      }

      logger.success('Download completed', { title: asset.title });

      // Update metadata
      await this.updateAssetMetadata(asset, localPath);

      // Update storage stats
      await this.updateStorageStats();

      // Notify completion
      const completionProgress: DownloadProgress = {
        id: asset.id,
        bytesDownloaded: asset.fileSize,
        totalBytes: asset.fileSize,
        progress: 1,
        status: 'completed',
      };

      if (onProgress) {
        onProgress(completionProgress);
      }

      return localPath;
    } catch (error) {
      logger.error('Download failed', error, { title: asset.title });

      // Clean up partial download
      try {
        await FileSystem.deleteAsync(localPath, { idempotent: true });
      } catch (cleanupError) {
        logger.error('Failed to clean up partial download', cleanupError);
      }

      // Notify failure
      const failureProgress: DownloadProgress = {
        id: asset.id,
        bytesDownloaded: 0,
        totalBytes: asset.fileSize,
        progress: 0,
        status: 'failed',
      };

      if (onProgress) {
        onProgress(failureProgress);
      }

      throw error;
    }
  }

  /**
   * Get local path for a music asset if it exists
   */
  public async getLocalMusicPath(assetId: string): Promise<string | null> {
    try {
      const metadata = await this.getMusicMetadata();
      const asset = metadata.find(m => m.id === assetId);

      if (!asset?.localPath) {
        return null;
      }

      // Verify file still exists
      const fileInfo = await FileSystem.getInfoAsync(asset.localPath);
      if (!fileInfo.exists) {
        // File was deleted, update metadata
        await this.removeAssetFromMetadata(assetId);
        return null;
      }

      // Update last accessed time
      await this.updateLastAccessed(assetId);

      return asset.localPath;
    } catch (error) {
      logger.error('Failed to get local music path', error);
      return null;
    }
  }

  /**
   * Check if music is downloaded locally
   */
  public async isMusicDownloaded(assetId: string): Promise<boolean> {
    const localPath = await this.getLocalMusicPath(assetId);
    return localPath !== null;
  }

  /**
   * Get all downloaded music assets
   */
  public async getDownloadedMusic(
    category?: MusicAsset['category']
  ): Promise<MusicAsset[]> {
    try {
      const metadata = await this.getMusicMetadata();
      let filtered = metadata.filter(asset => asset.localPath);

      if (category) {
        filtered = filtered.filter(asset => asset.category === category);
      }

      return filtered.sort((a, b) => {
        const aDate = new Date(a.lastAccessedAt || a.downloadedAt || 0);
        const bDate = new Date(b.lastAccessedAt || b.downloadedAt || 0);
        return bDate.getTime() - aDate.getTime();
      });
    } catch (error) {
      logger.error('Failed to get downloaded music', error);
      return [];
    }
  }

  /**
   * Delete downloaded music asset
   */
  public async deleteMusic(assetId: string): Promise<boolean> {
    try {
      const metadata = await this.getMusicMetadata();
      const asset = metadata.find(m => m.id === assetId);

      if (!asset?.localPath) {
        return true;
      }

      // Delete physical file
      await FileSystem.deleteAsync(asset.localPath, { idempotent: true });

      // Remove from metadata
      await this.removeAssetFromMetadata(assetId);

      // Update storage stats
      await this.updateStorageStats();

      logger.info('Deleted music', { title: asset.title });
      return true;
    } catch (error) {
      logger.error('Failed to delete music', error, { title: asset.title });
      return false;
    }
  }

  /**
   * Clean up old or unused music files
   */
  public async cleanupStorage(
    maxAgeInDays = 30,
    maxSizeInMB = 500
  ): Promise<StorageStats> {
    try {
      logger.info('Starting storage cleanup');

      const metadata = await this.getMusicMetadata();
      const maxAge = Date.now() - maxAgeInDays * 24 * 60 * 60 * 1000;
      const maxSizeInBytes = maxSizeInMB * 1024 * 1024;

      // Find candidates for deletion (old or large files)
      const deletionCandidates = metadata
        .filter(asset => {
          if (!asset.localPath || !asset.lastAccessedAt) {
            return false;
          }

          const lastAccessed = new Date(asset.lastAccessedAt).getTime();
          return lastAccessed < maxAge;
        })
        .sort((a, b) => {
          const aDate = new Date(a.lastAccessedAt || 0).getTime();
          const bDate = new Date(b.lastAccessedAt || 0).getTime();
          return aDate - bDate; // Oldest first
        });

      // Calculate current usage
      const currentStats = await this.getStorageStats();
      let freedBytes = 0;

      // Delete files if over size limit
      if (currentStats.usedSize > maxSizeInBytes) {
        const targetReduction = currentStats.usedSize - maxSizeInBytes;

        for (const candidate of deletionCandidates) {
          if (freedBytes >= targetReduction) {
            break;
          }

          const success = await this.deleteMusic(candidate.id);
          if (success) {
            freedBytes += candidate.fileSize;
            logger.info('Cleaned up storage item', {
              title: candidate.title,
              sizeMB: (candidate.fileSize / 1024 / 1024).toFixed(1),
            });
          }
        }
      }

      const updatedStats = await this.updateStorageStats();
      logger.success('Cleanup completed', {
        freedMB: (freedBytes / 1024 / 1024).toFixed(1),
      });

      return updatedStats;
    } catch (error) {
      logger.error('Storage cleanup failed', error);
      return await this.getStorageStats();
    }
  }

  /**
   * Get storage statistics
   */
  public async getStorageStats(): Promise<StorageStats> {
    try {
      const metadata = await this.getMusicMetadata();
      const downloadedAssets = metadata.filter(asset => asset.localPath);

      const usedSize = downloadedAssets.reduce(
        (total, asset) => total + asset.fileSize,
        0
      );
      const diskInfo = await FileSystem.getFreeDiskStorageAsync();

      const stats: StorageStats = {
        totalSize: diskInfo,
        usedSize,
        availableSize: diskInfo - usedSize,
        musicCount: downloadedAssets.length,
        lastCleanup: new Date().toISOString(),
      };

      await AsyncStorage.setItem(this.statsKey, JSON.stringify(stats));
      return stats;
    } catch (error) {
      logger.error('Failed to get storage stats', error);
      return {
        totalSize: 0,
        usedSize: 0,
        availableSize: 0,
        musicCount: 0,
        lastCleanup: new Date().toISOString(),
      };
    }
  }

  /**
   * Register download progress listener
   */
  public onDownloadProgress(
    assetId: string,
    callback: (progress: DownloadProgress) => void
  ): () => void {
    this.downloadListeners.set(assetId, callback);

    // Return unsubscribe function
    return () => {
      this.downloadListeners.delete(assetId);
    };
  }

  /**
   * Preload popular music assets
   */
  public async preloadPopularMusic(
    assets: MusicAsset[],
    maxSizeInMB = 50
  ): Promise<void> {
    try {
      logger.info('Starting music preload');

      const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
      let totalDownloaded = 0;

      // Sort by popularity (you could add a popularity score to MusicAsset)
      const sortedAssets = assets.sort((a, b) => {
        // Prioritize non-premium content for broader access
        if (a.isPremium !== b.isPremium) {
          return a.isPremium ? 1 : -1;
        }
        return a.fileSize - b.fileSize; // Smaller files first
      });

      for (const asset of sortedAssets) {
        if (totalDownloaded + asset.fileSize > maxSizeInBytes) {
          logger.debug('Preload size limit reached');
          break;
        }

        const isDownloaded = await this.isMusicDownloaded(asset.id);
        if (!isDownloaded) {
          try {
            await this.downloadMusic(asset);
            totalDownloaded += asset.fileSize;
            logger.success('Preloaded asset', { title: asset.title });
          } catch (error) {
            logger.warn('Failed to preload asset', {
              title: asset.title,
              error: error.message,
            });
          }
        }
      }

      logger.success('Preload completed', {
        downloadedMB: (totalDownloaded / 1024 / 1024).toFixed(1),
      });
    } catch (error) {
      logger.error('Music preload failed', error);
    }
  }

  // Private helper methods

  private async getMusicMetadata(): Promise<MusicAsset[]> {
    try {
      const data = await AsyncStorage.getItem(this.metadataKey);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      logger.error('Failed to get music metadata', error);
      return [];
    }
  }

  private async saveMusicMetadata(metadata: MusicAsset[]): Promise<void> {
    try {
      await AsyncStorage.setItem(this.metadataKey, JSON.stringify(metadata));
    } catch (error) {
      logger.error('Failed to save music metadata', error);
    }
  }

  private async updateAssetMetadata(
    asset: MusicAsset,
    localPath: string
  ): Promise<void> {
    try {
      const metadata = await this.getMusicMetadata();
      const existingIndex = metadata.findIndex(m => m.id === asset.id);

      const updatedAsset: MusicAsset = {
        ...asset,
        localPath,
        downloadedAt: new Date().toISOString(),
        lastAccessedAt: new Date().toISOString(),
      };

      if (existingIndex >= 0) {
        metadata[existingIndex] = updatedAsset;
      } else {
        metadata.push(updatedAsset);
      }

      await this.saveMusicMetadata(metadata);
    } catch (error) {
      logger.error('Failed to update asset metadata', error);
    }
  }

  private async removeAssetFromMetadata(assetId: string): Promise<void> {
    try {
      const metadata = await this.getMusicMetadata();
      const filtered = metadata.filter(m => m.id !== assetId);
      await this.saveMusicMetadata(filtered);
    } catch (error) {
      logger.error('Failed to remove asset from metadata', error);
    }
  }

  private async updateLastAccessed(assetId: string): Promise<void> {
    try {
      const metadata = await this.getMusicMetadata();
      const assetIndex = metadata.findIndex(m => m.id === assetId);

      if (assetIndex >= 0) {
        metadata[assetIndex].lastAccessedAt = new Date().toISOString();
        await this.saveMusicMetadata(metadata);
      }
    } catch (error) {
      logger.error('Failed to update last accessed', error);
    }
  }

  private async updateStorageStats(): Promise<StorageStats> {
    const stats = await this.getStorageStats();
    await AsyncStorage.setItem(this.statsKey, JSON.stringify(stats));
    return stats;
  }

  private getFileExtension(url: string): string {
    const extension = url.split('.').pop()?.split('?')[0];
    return extension || 'mp3';
  }
}

export const localDataStore = LocalDataStoreService.getInstance();
