/**
 * Unified Music Storage Service - SQLite/Drizzle Implementation
 *
 * REPLACES: LocalStore.service.ts (AsyncStorage-based)
 *
 * This service provides unified music asset management using SQLite with proper
 * relationships instead of AsyncStorage for metadata storage.
 *
 * Key improvements:
 * - Relational data with foreign keys to users
 * - Better query performance with indexed operations
 * - Historical tracking of usage and storage statistics
 * - Type-safe operations with Drizzle ORM
 * - JOIN capabilities for user-specific music libraries
 * - Transaction support for data consistency
 */

import * as FileSystem from 'expo-file-system';
import { eq, and, desc, asc, sql, inArray } from 'drizzle-orm';
import { getDb } from '../../db/database';
import {
  musicAssets,
  storageStatistics,
  users,
  type MusicAsset,
  type NewMusicAsset,
  type StorageStatistics,
  type NewStorageStatistics,
} from '../../db/schema';
import { generateId } from '../../utils/idGenerator';
import { logger } from '../logger';

// Enhanced interfaces with additional features
export interface MusicAssetInput {
  id: string;
  title: string;
  artist?: string;
  duration?: number;
  category: 'sleep' | 'focus' | 'healing' | 'ambient';
  isPremium: boolean;
  downloadUrl: string;
  fileSize: number;
  checksum?: string;
}

export interface DownloadProgress {
  id: string;
  bytesDownloaded: number;
  totalBytes: number;
  progress: number;
  status: 'downloading' | 'completed' | 'failed' | 'paused';
}

export interface MusicLibraryStats {
  totalAssets: number;
  downloadedAssets: number;
  totalSize: number;
  usedSize: number;
  categorySizes: {
    sleep: number;
    focus: number;
    healing: number;
    ambient: number;
  };
  topPlayedAssets: Array<{ id: string; title: string; playCount: number }>;
  favoriteAssets: Array<{ id: string; title: string; artist?: string }>;
}

class UnifiedMusicStorageService {
  private static instance: UnifiedMusicStorageService;
  private musicDirectory: string;
  private readonly userId = 'demo-user-1'; // Using demo user
  private downloadListeners: Map<string, (progress: DownloadProgress) => void> =
    new Map();

  constructor() {
    this.musicDirectory = `${FileSystem.documentDirectory}music/`;
    this.initializeDirectories();
  }

  public static getInstance(): UnifiedMusicStorageService {
    if (!UnifiedMusicStorageService.instance) {
      UnifiedMusicStorageService.instance = new UnifiedMusicStorageService();
    }
    return UnifiedMusicStorageService.instance;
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
   * MUSIC ASSET OPERATIONS
   */

  /**
   * Download a music asset with progress tracking and database updates
   */
  public async downloadMusic(
    asset: MusicAssetInput,
    onProgress?: (progress: DownloadProgress) => void
  ): Promise<string> {
    const localFileName = `${asset.id}.${this.getFileExtension(asset.downloadUrl)}`;
    const localPath = `${this.musicDirectory}${localFileName}`;

    try {
      // Check if file already exists
      const fileInfo = await FileSystem.getInfoAsync(localPath);
      if (fileInfo.exists) {
        logger.debug('Music already downloaded', { title: asset.title });
        await this.updateAssetDatabase(asset, localPath, true);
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

      // Update database with new asset
      await this.updateAssetDatabase(asset, localPath, false);

      // Update storage statistics
      await this.updateStorageStatistics();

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
   * Update or insert asset in database
   */
  private async updateAssetDatabase(
    asset: MusicAssetInput,
    localPath: string,
    isExisting: boolean
  ): Promise<void> {
    try {
      const db = getDb();
      const now = new Date().toISOString();

      const assetData: NewMusicAsset = {
        id: asset.id,
        userId: this.userId,
        title: asset.title,
        artist: asset.artist,
        duration: asset.duration,
        category: asset.category,
        isPremium: asset.isPremium,
        downloadUrl: asset.downloadUrl,
        localPath,
        fileSize: asset.fileSize,
        checksum: asset.checksum,
        downloadedAt: isExisting ? undefined : now,
        lastAccessedAt: now,
        playCount: 0,
        isFavorite: false,
        isPreloaded: false,
      };

      await db
        .insert(musicAssets)
        .values(assetData)
        .onConflictDoUpdate({
          target: musicAssets.id,
          set: {
            localPath,
            lastAccessedAt: now,
            updatedAt: now,
          },
        });

      logger.debug('Asset database updated', {
        assetId: asset.id,
        title: asset.title,
        isExisting,
      });
    } catch (error) {
      logger.error('Failed to update asset database', error);
      throw error;
    }
  }

  /**
   * Get local path for a music asset if it exists
   */
  public async getLocalMusicPath(assetId: string): Promise<string | null> {
    try {
      const db = getDb();
      const asset = await db
        .select({ localPath: musicAssets.localPath })
        .from(musicAssets)
        .where(
          and(eq(musicAssets.id, assetId), eq(musicAssets.userId, this.userId))
        )
        .limit(1);

      if (asset.length === 0 || !asset[0].localPath) {
        return null;
      }

      // Verify file still exists
      const fileInfo = await FileSystem.getInfoAsync(asset[0].localPath);
      if (!fileInfo.exists) {
        // File was deleted, update database
        await this.removeAssetFromDatabase(assetId);
        return null;
      }

      // Update last accessed time
      await this.updateLastAccessed(assetId);

      return asset[0].localPath;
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
   * Get all downloaded music assets with advanced filtering
   */
  public async getDownloadedMusic(options?: {
    category?: 'sleep' | 'focus' | 'healing' | 'ambient';
    favoritesOnly?: boolean;
    limit?: number;
    sortBy?: 'lastAccessed' | 'playCount' | 'title' | 'downloadedAt';
  }): Promise<MusicAsset[]> {
    try {
      const db = getDb();
      let query = db
        .select()
        .from(musicAssets)
        .where(
          and(
            eq(musicAssets.userId, this.userId),
            sql`${musicAssets.localPath} IS NOT NULL`
          )
        );

      // Apply filters
      if (options?.category) {
        query = query.where(
          and(
            eq(musicAssets.userId, this.userId),
            eq(musicAssets.category, options.category),
            sql`${musicAssets.localPath} IS NOT NULL`
          )
        );
      }

      if (options?.favoritesOnly) {
        query = query.where(
          and(
            eq(musicAssets.userId, this.userId),
            eq(musicAssets.isFavorite, true),
            sql`${musicAssets.localPath} IS NOT NULL`
          )
        );
      }

      // Apply sorting
      switch (options?.sortBy) {
        case 'playCount':
          query = query.orderBy(desc(musicAssets.playCount));
          break;
        case 'title':
          query = query.orderBy(asc(musicAssets.title));
          break;
        case 'downloadedAt':
          query = query.orderBy(desc(musicAssets.downloadedAt));
          break;
        case 'lastAccessed':
        default:
          query = query.orderBy(desc(musicAssets.lastAccessedAt));
          break;
      }

      // Apply limit
      if (options?.limit) {
        query = query.limit(options.limit);
      }

      const assets = await query;

      logger.debug('Retrieved downloaded music', {
        count: assets.length,
        category: options?.category,
        favoritesOnly: options?.favoritesOnly,
      });

      return assets;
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
      const db = getDb();

      // Get asset info before deletion
      const asset = await db
        .select()
        .from(musicAssets)
        .where(
          and(eq(musicAssets.id, assetId), eq(musicAssets.userId, this.userId))
        )
        .limit(1);

      if (asset.length === 0) {
        logger.warn('Asset not found for deletion', { assetId });
        return true;
      }

      const assetData = asset[0];

      // Delete physical file if it exists
      if (assetData.localPath) {
        await FileSystem.deleteAsync(assetData.localPath, { idempotent: true });
      }

      // Update database (remove local path but keep metadata)
      await db
        .update(musicAssets)
        .set({
          localPath: null,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(musicAssets.id, assetId));

      // Update storage statistics
      await this.updateStorageStatistics();

      logger.info('Deleted music', {
        title: assetData.title,
        fileSize: assetData.fileSize,
      });
      return true;
    } catch (error) {
      logger.error('Failed to delete music', error, { assetId });
      return false;
    }
  }

  /**
   * ENHANCED MUSIC LIBRARY FEATURES
   */

  /**
   * Mark/unmark asset as favorite
   */
  public async toggleFavorite(assetId: string): Promise<boolean> {
    try {
      const db = getDb();

      // Get current favorite status
      const asset = await db
        .select({ isFavorite: musicAssets.isFavorite })
        .from(musicAssets)
        .where(
          and(eq(musicAssets.id, assetId), eq(musicAssets.userId, this.userId))
        )
        .limit(1);

      if (asset.length === 0) {
        throw new Error('Asset not found');
      }

      const newFavoriteStatus = !asset[0].isFavorite;

      await db
        .update(musicAssets)
        .set({
          isFavorite: newFavoriteStatus,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(musicAssets.id, assetId));

      logger.debug('Toggled favorite status', {
        assetId,
        isFavorite: newFavoriteStatus,
      });
      return newFavoriteStatus;
    } catch (error) {
      logger.error('Failed to toggle favorite', error);
      return false;
    }
  }

  /**
   * Track music play (increment play count)
   */
  public async trackMusicPlay(assetId: string): Promise<void> {
    try {
      const db = getDb();

      // Increment play count and update last accessed
      await db
        .update(musicAssets)
        .set({
          playCount: sql`${musicAssets.playCount} + 1`,
          lastAccessedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .where(
          and(eq(musicAssets.id, assetId), eq(musicAssets.userId, this.userId))
        );

      logger.debug('Tracked music play', { assetId });
    } catch (error) {
      logger.error('Failed to track music play', error);
    }
  }

  /**
   * Get comprehensive music library statistics
   */
  public async getMusicLibraryStats(): Promise<MusicLibraryStats> {
    try {
      const db = getDb();

      // Get overall statistics
      const overallStats = await db
        .select({
          totalAssets: sql<number>`COUNT(*)`,
          downloadedAssets: sql<number>`SUM(CASE WHEN ${musicAssets.localPath} IS NOT NULL THEN 1 ELSE 0 END)`,
          totalSize: sql<number>`SUM(${musicAssets.fileSize})`,
          usedSize: sql<number>`SUM(CASE WHEN ${musicAssets.localPath} IS NOT NULL THEN ${musicAssets.fileSize} ELSE 0 END)`,
        })
        .from(musicAssets)
        .where(eq(musicAssets.userId, this.userId));

      // Get category sizes
      const categorySizes = await db
        .select({
          category: musicAssets.category,
          size: sql<number>`SUM(CASE WHEN ${musicAssets.localPath} IS NOT NULL THEN ${musicAssets.fileSize} ELSE 0 END)`,
        })
        .from(musicAssets)
        .where(eq(musicAssets.userId, this.userId))
        .groupBy(musicAssets.category);

      // Get top played assets
      const topPlayed = await db
        .select({
          id: musicAssets.id,
          title: musicAssets.title,
          playCount: musicAssets.playCount,
        })
        .from(musicAssets)
        .where(eq(musicAssets.userId, this.userId))
        .orderBy(desc(musicAssets.playCount))
        .limit(10);

      // Get favorite assets
      const favorites = await db
        .select({
          id: musicAssets.id,
          title: musicAssets.title,
          artist: musicAssets.artist,
        })
        .from(musicAssets)
        .where(
          and(
            eq(musicAssets.userId, this.userId),
            eq(musicAssets.isFavorite, true)
          )
        )
        .orderBy(desc(musicAssets.lastAccessedAt));

      // Process category sizes
      const categorySizeMap = {
        sleep: 0,
        focus: 0,
        healing: 0,
        ambient: 0,
      };

      categorySizes.forEach(cat => {
        if (cat.category in categorySizeMap) {
          categorySizeMap[cat.category as keyof typeof categorySizeMap] =
            cat.size;
        }
      });

      const stats: MusicLibraryStats = {
        totalAssets: overallStats[0]?.totalAssets || 0,
        downloadedAssets: overallStats[0]?.downloadedAssets || 0,
        totalSize: overallStats[0]?.totalSize || 0,
        usedSize: overallStats[0]?.usedSize || 0,
        categorySizes: categorySizeMap,
        topPlayedAssets: topPlayed,
        favoriteAssets: favorites,
      };

      logger.debug('Generated music library stats', {
        totalAssets: stats.totalAssets,
        downloadedAssets: stats.downloadedAssets,
        usedSize: stats.usedSize,
      });

      return stats;
    } catch (error) {
      logger.error('Failed to get music library stats', error);
      return {
        totalAssets: 0,
        downloadedAssets: 0,
        totalSize: 0,
        usedSize: 0,
        categorySizes: { sleep: 0, focus: 0, healing: 0, ambient: 0 },
        topPlayedAssets: [],
        favoriteAssets: [],
      };
    }
  }

  /**
   * STORAGE MANAGEMENT
   */

  /**
   * Clean up old or unused music files with advanced criteria
   */
  public async cleanupStorage(options?: {
    maxAgeInDays?: number;
    maxSizeInMB?: number;
    keepFavorites?: boolean;
    keepTopPlayed?: number;
  }): Promise<StorageStatistics> {
    const {
      maxAgeInDays = 30,
      maxSizeInMB = 500,
      keepFavorites = true,
      keepTopPlayed = 10,
    } = options || {};

    try {
      logger.info('Starting storage cleanup', {
        maxAgeInDays,
        maxSizeInMB,
        keepFavorites,
        keepTopPlayed,
      });

      const db = getDb();
      const maxAge = Date.now() - maxAgeInDays * 24 * 60 * 60 * 1000;
      const maxSizeInBytes = maxSizeInMB * 1024 * 1024;

      // Find candidates for deletion
      let deletionQuery = db
        .select()
        .from(musicAssets)
        .where(
          and(
            eq(musicAssets.userId, this.userId),
            sql`${musicAssets.localPath} IS NOT NULL`,
            sql`${musicAssets.lastAccessedAt} < ${new Date(maxAge).toISOString()}`
          )
        );

      // Exclude favorites if specified
      if (keepFavorites) {
        deletionQuery = deletionQuery.where(
          and(
            eq(musicAssets.userId, this.userId),
            eq(musicAssets.isFavorite, false),
            sql`${musicAssets.localPath} IS NOT NULL`,
            sql`${musicAssets.lastAccessedAt} < ${new Date(maxAge).toISOString()}`
          )
        );
      }

      let candidates = await deletionQuery.orderBy(
        asc(musicAssets.lastAccessedAt)
      );

      // Exclude top played tracks if specified
      if (keepTopPlayed > 0) {
        const topPlayed = await db
          .select({ id: musicAssets.id })
          .from(musicAssets)
          .where(eq(musicAssets.userId, this.userId))
          .orderBy(desc(musicAssets.playCount))
          .limit(keepTopPlayed);

        const topPlayedIds = topPlayed.map(asset => asset.id);
        candidates = candidates.filter(
          asset => !topPlayedIds.includes(asset.id)
        );
      }

      // Calculate current usage
      const currentStats = await this.getStorageStatistics();
      let freedBytes = 0;

      // Delete files if over size limit
      if (currentStats.usedSize > maxSizeInBytes) {
        const targetReduction = currentStats.usedSize - maxSizeInBytes;

        for (const candidate of candidates) {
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

      const updatedStats = await this.updateStorageStatistics(
        freedBytes,
        candidates.length
      );
      logger.success('Cleanup completed', {
        freedMB: (freedBytes / 1024 / 1024).toFixed(1),
        itemsRemoved: candidates.length,
      });

      return updatedStats;
    } catch (error) {
      logger.error('Storage cleanup failed', error);
      return await this.getStorageStatistics();
    }
  }

  /**
   * Update storage statistics in database
   */
  private async updateStorageStatistics(
    bytesFreed = 0,
    itemsCleanedUp = 0
  ): Promise<StorageStatistics> {
    try {
      const db = getDb();
      const stats = await this.calculateStorageStatistics();

      const newStats: NewStorageStatistics = {
        id: generateId('storage_stats'),
        userId: this.userId,
        totalSize: stats.totalSize,
        usedSize: stats.usedSize,
        availableSize: stats.availableSize,
        musicCount: stats.musicCount,
        sleepMusicSize: stats.sleepMusicSize,
        focusMusicSize: stats.focusMusicSize,
        healingMusicSize: stats.healingMusicSize,
        ambientMusicSize: stats.ambientMusicSize,
        lastCleanup: bytesFreed > 0 ? new Date().toISOString() : undefined,
        itemsCleanedUp,
        bytesFreed,
      };

      await db.insert(storageStatistics).values(newStats);

      return newStats as StorageStatistics;
    } catch (error) {
      logger.error('Failed to update storage statistics', error);
      throw error;
    }
  }

  /**
   * Calculate current storage statistics
   */
  private async calculateStorageStatistics(): Promise<StorageStatistics> {
    try {
      const db = getDb();

      // Get overall stats
      const overallStats = await db
        .select({
          musicCount: sql<number>`COUNT(CASE WHEN ${musicAssets.localPath} IS NOT NULL THEN 1 END)`,
          usedSize: sql<number>`SUM(CASE WHEN ${musicAssets.localPath} IS NOT NULL THEN ${musicAssets.fileSize} ELSE 0 END)`,
        })
        .from(musicAssets)
        .where(eq(musicAssets.userId, this.userId));

      // Get category-specific sizes
      const categoryStats = await db
        .select({
          category: musicAssets.category,
          size: sql<number>`SUM(CASE WHEN ${musicAssets.localPath} IS NOT NULL THEN ${musicAssets.fileSize} ELSE 0 END)`,
        })
        .from(musicAssets)
        .where(eq(musicAssets.userId, this.userId))
        .groupBy(musicAssets.category);

      const diskInfo = await FileSystem.getFreeDiskStorageAsync();
      const usedSize = overallStats[0]?.usedSize || 0;

      // Process category sizes
      const categorySizes = { sleep: 0, focus: 0, healing: 0, ambient: 0 };
      categoryStats.forEach(cat => {
        if (cat.category in categorySizes) {
          categorySizes[cat.category as keyof typeof categorySizes] = cat.size;
        }
      });

      return {
        id: generateId('storage_stats'),
        userId: this.userId,
        totalSize: diskInfo,
        usedSize,
        availableSize: diskInfo - usedSize,
        musicCount: overallStats[0]?.musicCount || 0,
        sleepMusicSize: categorySizes.sleep,
        focusMusicSize: categorySizes.focus,
        healingMusicSize: categorySizes.healing,
        ambientMusicSize: categorySizes.ambient,
        lastCleanup: null,
        itemsCleanedUp: 0,
        bytesFreed: 0,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      logger.error('Failed to calculate storage statistics', error);
      return {
        id: generateId('storage_stats'),
        userId: this.userId,
        totalSize: 0,
        usedSize: 0,
        availableSize: 0,
        musicCount: 0,
        sleepMusicSize: 0,
        focusMusicSize: 0,
        healingMusicSize: 0,
        ambientMusicSize: 0,
        lastCleanup: null,
        itemsCleanedUp: 0,
        bytesFreed: 0,
        createdAt: new Date().toISOString(),
      };
    }
  }

  /**
   * Get storage statistics
   */
  public async getStorageStatistics(): Promise<StorageStatistics> {
    try {
      const db = getDb();

      // Get latest statistics record
      const latest = await db
        .select()
        .from(storageStatistics)
        .where(eq(storageStatistics.userId, this.userId))
        .orderBy(desc(storageStatistics.createdAt))
        .limit(1);

      if (latest.length > 0) {
        return latest[0];
      }

      // If no stats exist, calculate and store them
      return await this.updateStorageStatistics();
    } catch (error) {
      logger.error('Failed to get storage statistics', error);
      return await this.calculateStorageStatistics();
    }
  }

  /**
   * HELPER METHODS
   */

  private async removeAssetFromDatabase(assetId: string): Promise<void> {
    try {
      const db = getDb();
      await db
        .update(musicAssets)
        .set({
          localPath: null,
          updatedAt: new Date().toISOString(),
        })
        .where(
          and(eq(musicAssets.id, assetId), eq(musicAssets.userId, this.userId))
        );
    } catch (error) {
      logger.error('Failed to remove asset from database', error);
    }
  }

  private async updateLastAccessed(assetId: string): Promise<void> {
    try {
      const db = getDb();
      await db
        .update(musicAssets)
        .set({
          lastAccessedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
        .where(
          and(eq(musicAssets.id, assetId), eq(musicAssets.userId, this.userId))
        );
    } catch (error) {
      logger.error('Failed to update last accessed', error);
    }
  }

  private getFileExtension(url: string): string {
    const extension = url.split('.').pop()?.split('?')[0];
    return extension || 'mp3';
  }

  /**
   * COMPATIBILITY METHODS (for migration)
   */

  /**
   * Register download progress listener (for compatibility)
   */
  public onDownloadProgress(
    assetId: string,
    callback: (progress: DownloadProgress) => void
  ): () => void {
    this.downloadListeners.set(assetId, callback);

    return () => {
      this.downloadListeners.delete(assetId);
    };
  }

  /**
   * Preload popular music assets (enhanced with user preferences)
   */
  public async preloadPopularMusic(
    assets: MusicAssetInput[],
    options?: {
      maxSizeInMB?: number;
      preferredCategories?: Array<'sleep' | 'focus' | 'healing' | 'ambient'>;
      skipPremium?: boolean;
    }
  ): Promise<void> {
    const {
      maxSizeInMB = 50,
      preferredCategories,
      skipPremium = false,
    } = options || {};

    try {
      logger.info('Starting music preload', {
        maxSizeInMB,
        preferredCategories,
        skipPremium,
      });

      const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
      let totalDownloaded = 0;

      // Sort assets by preference and size
      const sortedAssets = assets
        .filter(asset => {
          if (skipPremium && asset.isPremium) {
            return false;
          }
          if (
            preferredCategories &&
            !preferredCategories.includes(asset.category)
          ) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          // Prioritize preferred categories
          if (preferredCategories) {
            const aIndex = preferredCategories.indexOf(a.category);
            const bIndex = preferredCategories.indexOf(b.category);
            if (aIndex !== bIndex) {
              return aIndex - bIndex;
            }
          }

          // Then by premium status (free first)
          if (a.isPremium !== b.isPremium) {
            return a.isPremium ? 1 : -1;
          }

          // Finally by file size (smaller first)
          return a.fileSize - b.fileSize;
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
              error: error instanceof Error ? error.message : String(error),
            });
          }
        }
      }

      logger.success('Preload completed', {
        downloadedMB: (totalDownloaded / 1024 / 1024).toFixed(1),
        assetsProcessed: sortedAssets.length,
      });
    } catch (error) {
      logger.error('Music preload failed', error);
    }
  }
}

// Export singleton instance
export const unifiedMusicStorage = UnifiedMusicStorageService.getInstance();
