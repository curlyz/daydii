/**
 * Enhanced Asset Optimization Utilities
 *
 * Provides comprehensive lazy loading, compression, caching, and optimization
 * strategies for images and other assets to reduce initial bundle size and
 * improve performance across all device types.
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Image, ImageSource, ImageContentFit } from 'expo-image';
import {
  Platform,
  Dimensions,
  PixelRatio,
  StyleProp,
  ViewStyle,
} from 'react-native';
import * as FileSystem from 'expo-file-system';

// Asset caches and state management
const preloadedAssets = new Set<string>();
const assetCache = new Map<
  string,
  { uri: string; timestamp: number; size: number }
>();
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CACHE_SIZE = 50 * 1024 * 1024; // 50MB

// Device capability detection
const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
const pixelDensity = PixelRatio.get();
const isHighDensityDevice = pixelDensity >= 2;
const isLowEndDevice = Platform.OS === 'android' && screenWidth < 400;

/**
 * Enhanced lazy image component with adaptive loading and caching
 */
export interface LazyImageProps {
  source: ImageSource;
  style?: StyleProp<ViewStyle>;
  placeholder?: ImageSource;
  onLoad?: () => void;
  onError?: (error: Error | string) => void;
  priority?: 'low' | 'normal' | 'high';
  enableCache?: boolean;
  adaptiveQuality?: boolean;
  compressionLevel?: 'low' | 'medium' | 'high';
  lazy?: boolean;
  threshold?: number; // Distance from viewport to start loading
  contentFit?: ImageContentFit;
}

/**
 * Asset optimization configuration
 */
export interface AssetOptimizationConfig {
  enableCompression: boolean;
  enableAdaptiveQuality: boolean;
  enableCaching: boolean;
  compressionQuality: number;
  maxCacheSize: number;
  cacheExpiry: number;
}

/**
 * Default optimization configuration
 */
export const defaultOptimizationConfig: AssetOptimizationConfig = {
  enableCompression: true,
  enableAdaptiveQuality: true,
  enableCaching: true,
  compressionQuality: isLowEndDevice ? 0.6 : 0.8,
  maxCacheSize: MAX_CACHE_SIZE,
  cacheExpiry: CACHE_EXPIRY,
};

/**
 * Asset Cache Manager - Handles persistent caching of optimized assets
 */
export class AssetCacheManager {
  private static instance: AssetCacheManager;
  private cacheDir: string;

  constructor() {
    this.cacheDir = `${FileSystem.cacheDirectory}optimized-assets/`;
  }

  static getInstance(): AssetCacheManager {
    if (!AssetCacheManager.instance) {
      AssetCacheManager.instance = new AssetCacheManager();
    }
    return AssetCacheManager.instance;
  }

  /**
   * Initialize cache directory
   */
  async initialize(): Promise<void> {
    try {
      const dirInfo = await FileSystem.getInfoAsync(this.cacheDir);
      if (!dirInfo.exists) {
        await FileSystem.makeDirectoryAsync(this.cacheDir, {
          intermediates: true,
        });
      }
      await this.cleanExpiredCache();
    } catch (error) {
      console.warn('Failed to initialize asset cache:', error);
    }
  }

  /**
   * Clean expired cache entries
   */
  private async cleanExpiredCache(): Promise<void> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.cacheDir);
      const now = Date.now();
      let totalSize = 0;

      // Check each cached file
      for (const file of files) {
        const filePath = `${this.cacheDir}${file}`;
        try {
          const fileInfo = await FileSystem.getInfoAsync(filePath);

          if (fileInfo.exists && fileInfo.modificationTime) {
            const age = now - fileInfo.modificationTime * 1000;

            if (age > CACHE_EXPIRY) {
              await FileSystem.deleteAsync(filePath);
              assetCache.delete(file);
            } else {
              totalSize += fileInfo.size || 0;
            }
          }
        } catch (error) {
          // If we can't read file info, delete it
          await FileSystem.deleteAsync(filePath);
        }
      }

      // If cache is too large, remove oldest files
      if (totalSize > MAX_CACHE_SIZE) {
        await this.evictOldestFiles(totalSize - MAX_CACHE_SIZE);
      }
    } catch (error) {
      console.warn('Failed to clean asset cache:', error);
    }
  }

  /**
   * Evict oldest files to free up space
   */
  private async evictOldestFiles(bytesToFree: number): Promise<void> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.cacheDir);
      const fileInfos: Array<{
        name: string;
        path: string;
        modTime: number;
        size: number;
      }> = [];

      // Get file info for all cached files
      for (const file of files) {
        const filePath = `${this.cacheDir}${file}`;
        try {
          const fileInfo = await FileSystem.getInfoAsync(filePath);
          if (fileInfo.exists && fileInfo.modificationTime) {
            fileInfos.push({
              name: file,
              path: filePath,
              modTime: fileInfo.modificationTime * 1000,
              size: fileInfo.size || 0,
            });
          }
        } catch (error) {
          // If we can't read file info, add it for deletion
          fileInfos.push({
            name: file,
            path: filePath,
            modTime: 0,
            size: 0,
          });
        }
      }

      // Sort by modification time (oldest first)
      fileInfos.sort((a, b) => a.modTime - b.modTime);

      let freedBytes = 0;
      for (const fileInfo of fileInfos) {
        if (freedBytes >= bytesToFree) {
          break;
        }

        try {
          await FileSystem.deleteAsync(fileInfo.path);
          assetCache.delete(fileInfo.name);
          freedBytes += fileInfo.size;
        } catch (error) {
          console.warn('Failed to delete cached file:', fileInfo.path, error);
        }
      }
    } catch (error) {
      console.warn('Failed to evict cached files:', error);
    }
  }

  /**
   * Get cached asset URI if available
   */
  async getCachedAsset(uri: string): Promise<string | null> {
    const cacheKey = this.getCacheKey(uri);
    const cachedPath = `${this.cacheDir}${cacheKey}`;

    try {
      const fileInfo = await FileSystem.getInfoAsync(cachedPath);
      if (fileInfo.exists) {
        return cachedPath;
      }
    } catch (error) {
      // File doesn't exist or can't be read
    }

    return null;
  }

  /**
   * Cache an asset locally
   */
  async cacheAsset(
    uri: string,
    optimizedData?: string
  ): Promise<string | null> {
    const cacheKey = this.getCacheKey(uri);
    const cachedPath = `${this.cacheDir}${cacheKey}`;

    try {
      if (optimizedData) {
        // Cache optimized data directly
        await FileSystem.writeAsStringAsync(cachedPath, optimizedData, {
          encoding: FileSystem.EncodingType.Base64,
        });
      } else {
        // Download and cache original asset
        const downloadResult = await FileSystem.downloadAsync(uri, cachedPath);
        if (downloadResult.status !== 200) {
          return null;
        }
      }

      const fileInfo = await FileSystem.getInfoAsync(cachedPath);
      if (fileInfo.exists) {
        assetCache.set(cacheKey, {
          uri: cachedPath,
          timestamp: Date.now(),
          size: fileInfo.size || 0,
        });
        return cachedPath;
      }
    } catch (error) {
      console.warn('Failed to cache asset:', uri, error);
    }

    return null;
  }

  /**
   * Generate cache key from URI
   */
  private getCacheKey(uri: string): string {
    // Simple hash function for generating cache keys
    let hash = 0;
    for (let i = 0; i < uri.length; i++) {
      const char = uri.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * Get cache statistics
   */
  async getCacheStats(): Promise<{
    totalSize: number;
    totalFiles: number;
    hitRate: number;
  }> {
    try {
      const files = await FileSystem.readDirectoryAsync(this.cacheDir);
      let totalSize = 0;

      for (const file of files) {
        const filePath = `${this.cacheDir}${file}`;
        const fileInfo = await FileSystem.getInfoAsync(filePath);
        if (fileInfo.exists && 'size' in fileInfo) {
          totalSize += fileInfo.size;
        }
      }

      return {
        totalSize,
        totalFiles: files.length,
        hitRate:
          assetCache.size > 0 ? preloadedAssets.size / assetCache.size : 0,
      };
    } catch (error) {
      return { totalSize: 0, totalFiles: 0, hitRate: 0 };
    }
  }
}

/**
 * Enhanced Asset Preloader with adaptive loading and compression
 */
export class EnhancedAssetPreloader {
  private static instance: EnhancedAssetPreloader;
  private preloadQueue: Array<{
    uri: string;
    priority: 'low' | 'normal' | 'high';
  }> = [];
  private isPreloading = false;
  private cacheManager: AssetCacheManager;
  private config: AssetOptimizationConfig;

  constructor(config: AssetOptimizationConfig = defaultOptimizationConfig) {
    this.config = config;
    this.cacheManager = AssetCacheManager.getInstance();
  }

  static getInstance(config?: AssetOptimizationConfig): EnhancedAssetPreloader {
    if (!EnhancedAssetPreloader.instance) {
      EnhancedAssetPreloader.instance = new EnhancedAssetPreloader(config);
    }
    return EnhancedAssetPreloader.instance;
  }

  /**
   * Initialize preloader and cache manager
   */
  async initialize(): Promise<void> {
    await this.cacheManager.initialize();
  }

  /**
   * Add assets to preload queue with priority
   */
  queueAssets(
    assets: Array<{ uri: string; priority?: 'low' | 'normal' | 'high' }>
  ): void {
    const newAssets = assets
      .filter(asset => !preloadedAssets.has(asset.uri))
      .map(asset => ({ uri: asset.uri, priority: asset.priority || 'normal' }));

    this.preloadQueue.push(...newAssets);
    this.sortQueueByPriority();
    this.processQueue();
  }

  /**
   * Sort queue by priority (high -> normal -> low)
   */
  private sortQueueByPriority(): void {
    const priorityOrder = { high: 0, normal: 1, low: 2 };
    this.preloadQueue.sort(
      (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
    );
  }

  /**
   * Process the preload queue with adaptive loading
   */
  private async processQueue(): Promise<void> {
    if (this.isPreloading || this.preloadQueue.length === 0) {
      return;
    }

    this.isPreloading = true;

    while (this.preloadQueue.length > 0) {
      const asset = this.preloadQueue.shift();
      if (asset && !preloadedAssets.has(asset.uri)) {
        try {
          const optimizedUri = await this.preloadWithOptimization(asset.uri);
          if (optimizedUri) {
            preloadedAssets.add(asset.uri);
          }

          // Adaptive delay based on priority and device capability
          const delay = this.getAdaptiveDelay(asset.priority);
          await new Promise(resolve => setTimeout(resolve, delay));
        } catch (error) {
          console.warn('Failed to preload asset:', asset.uri, error);
        }
      }
    }

    this.isPreloading = false;
  }

  /**
   * Get adaptive delay based on priority and device capabilities
   */
  private getAdaptiveDelay(priority: 'low' | 'normal' | 'high'): number {
    const baseDelay = isLowEndDevice ? 50 : 20;
    const priorityMultiplier = { high: 0.5, normal: 1, low: 2 };
    return baseDelay * priorityMultiplier[priority];
  }

  /**
   * Preload asset with optimization and caching
   */
  private async preloadWithOptimization(uri: string): Promise<string | null> {
    try {
      // Check if already cached
      if (this.config.enableCaching) {
        const cachedUri = await this.cacheManager.getCachedAsset(uri);
        if (cachedUri) {
          await Image.prefetch(cachedUri);
          return cachedUri;
        }
      }

      // Get optimized URI based on device capabilities
      const optimizedUri = this.getOptimizedUri(uri);

      // Prefetch the asset
      await Image.prefetch(optimizedUri);

      // Cache the asset if caching is enabled
      if (this.config.enableCaching && optimizedUri !== uri) {
        await this.cacheManager.cacheAsset(uri);
      }

      return optimizedUri;
    } catch (error) {
      throw new Error(`Failed to preload ${uri}: ${error}`);
    }
  }

  /**
   * Get optimized URI based on device capabilities and configuration
   */
  private getOptimizedUri(uri: string): string {
    if (!this.config.enableAdaptiveQuality) {
      return uri;
    }

    // For low-end devices, prefer smaller images
    if (isLowEndDevice) {
      // If URI has quality parameters, reduce them
      if (uri.includes('?')) {
        return `${uri}&q=${Math.floor(this.config.compressionQuality * 100)}`;
      } else {
        return `${uri}?q=${Math.floor(this.config.compressionQuality * 100)}`;
      }
    }

    // For high-density devices, prefer higher quality
    if (isHighDensityDevice && pixelDensity >= 3) {
      return uri.replace(/(@[12]x)/, '@3x');
    }

    return uri;
  }

  /**
   * Check if an asset is preloaded
   */
  isPreloaded(uri: string): boolean {
    return preloadedAssets.has(uri);
  }

  /**
   * Get preloader statistics
   */
  async getStats(): Promise<{
    preloaded: number;
    queued: number;
    cacheStats: { totalSize: number; totalFiles: number; hitRate: number };
  }> {
    const cacheStats = await this.cacheManager.getCacheStats();
    return {
      preloaded: preloadedAssets.size,
      queued: this.preloadQueue.length,
      cacheStats,
    };
  }

  /**
   * Clear all caches and reset state
   */
  async clearCache(): Promise<void> {
    preloadedAssets.clear();
    this.preloadQueue = [];
    // Note: FileSystem cache clearing would need to be implemented in cacheManager
  }
}

/**
 * Enhanced Image Loading Strategy with device adaptation
 */
export const EnhancedImageLoadingStrategy = {
  /**
   * Get optimal image format and URI based on platform and device capabilities
   */
  getOptimalSource(
    uri: string,
    options?: {
      width?: number;
      height?: number;
      quality?: number;
    }
  ): ImageSource {
    const { width, height, quality } = options || {};

    // Determine optimal format
    let optimizedUri = uri;

    // For web, prefer WebP if supported
    if (Platform.OS === 'web') {
      const supportsWebP =
        typeof document !== 'undefined' &&
        document
          .createElement('canvas')
          .toDataURL('image/webp')
          .startsWith('data:image/webp');

      if (supportsWebP && (uri.includes('.jpg') || uri.includes('.png'))) {
        optimizedUri = uri.replace(/\.(jpg|jpeg|png)$/i, '.webp');
      }
    }

    // Add quality parameter for remote images
    if (quality && optimizedUri.startsWith('http')) {
      const separator = optimizedUri.includes('?') ? '&' : '?';
      optimizedUri = `${optimizedUri}${separator}q=${Math.floor(quality * 100)}`;
    }

    // Add dimensions for remote images if specified
    if ((width || height) && optimizedUri.startsWith('http')) {
      const separator = optimizedUri.includes('?') ? '&' : '?';
      const params = [];
      if (width) {
        params.push(`w=${Math.floor(width * pixelDensity)}`);
      }
      if (height) {
        params.push(`h=${Math.floor(height * pixelDensity)}`);
      }
      optimizedUri = `${optimizedUri}${separator}${params.join('&')}`;
    }

    return { uri: optimizedUri };
  },

  /**
   * Generate responsive image sources for different screen densities
   */
  getResponsiveSources(
    baseUri: string,
    sizes: number[] = [1, 2, 3]
  ): ImageSource[] {
    return sizes
      .filter(scale => scale <= pixelDensity + 0.5) // Only load up to device density + buffer
      .map(scale => ({
        uri: baseUri.replace(/(\.[^.]+)$/, `@${scale}x$1`),
        scale,
      }));
  },

  /**
   * Get adaptive placeholder based on device capabilities
   */
  getAdaptivePlaceholder(
    width: number,
    height: number,
    options?: {
      backgroundColor?: string;
      blurRadius?: number;
      showSkeleton?: boolean;
    }
  ): ImageSource {
    const {
      backgroundColor = '#f0f0f0',
      blurRadius = 0,
      showSkeleton = false,
    } = options || {};

    if (showSkeleton) {
      return {
        uri: `data:image/svg+xml;base64,${btoa(`
          <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="shimmer" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" style="stop-color:${backgroundColor};stop-opacity:1" />
                <stop offset="50%" style="stop-color:#ffffff;stop-opacity:0.5" />
                <stop offset="100%" style="stop-color:${backgroundColor};stop-opacity:1" />
                <animateTransform attributeName="gradientTransform" type="translate" 
                  values="-100 0;100 0;-100 0" dur="2s" repeatCount="indefinite"/>
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#shimmer)"/>
          </svg>
        `)}`,
      };
    }

    return {
      uri: `data:image/svg+xml;base64,${btoa(`
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="${backgroundColor}"/>
          ${blurRadius > 0 ? `<filter id="blur"><feGaussianBlur stdDeviation="${blurRadius}"/></filter>` : ''}
        </svg>
      `)}`,
    };
  },

  /**
   * Calculate optimal image dimensions based on container and device
   */
  getOptimalDimensions(
    containerWidth: number,
    containerHeight: number,
    aspectRatio?: number
  ): {
    width: number;
    height: number;
  } {
    const maxWidth = Math.min(
      containerWidth * pixelDensity,
      screenWidth * pixelDensity
    );
    const maxHeight = Math.min(
      containerHeight * pixelDensity,
      screenHeight * pixelDensity
    );

    if (aspectRatio) {
      const calculatedHeight = maxWidth / aspectRatio;
      if (calculatedHeight <= maxHeight) {
        return { width: maxWidth, height: calculatedHeight };
      } else {
        return { width: maxHeight * aspectRatio, height: maxHeight };
      }
    }

    return { width: maxWidth, height: maxHeight };
  },
};

/**
 * Performance monitoring for asset loading
 */
export class AssetPerformanceMonitor {
  private static instance: AssetPerformanceMonitor;
  private loadTimes = new Map<string, number>();
  private errorCounts = new Map<string, number>();
  private metrics = {
    totalLoads: 0,
    totalErrors: 0,
    averageLoadTime: 0,
    cacheHitRate: 0,
  };

  static getInstance(): AssetPerformanceMonitor {
    if (!AssetPerformanceMonitor.instance) {
      AssetPerformanceMonitor.instance = new AssetPerformanceMonitor();
    }
    return AssetPerformanceMonitor.instance;
  }

  /**
   * Track asset load start
   */
  trackLoadStart(uri: string): void {
    this.loadTimes.set(uri, Date.now());
  }

  /**
   * Track asset load success
   */
  trackLoadSuccess(uri: string): void {
    const startTime = this.loadTimes.get(uri);
    if (startTime) {
      const loadTime = Date.now() - startTime;
      this.metrics.totalLoads++;
      this.metrics.averageLoadTime =
        (this.metrics.averageLoadTime * (this.metrics.totalLoads - 1) +
          loadTime) /
        this.metrics.totalLoads;
      this.loadTimes.delete(uri);
    }
  }

  /**
   * Track asset load error
   */
  trackLoadError(uri: string): void {
    this.metrics.totalErrors++;
    const currentErrors = this.errorCounts.get(uri) || 0;
    this.errorCounts.set(uri, currentErrors + 1);
    this.loadTimes.delete(uri);
  }

  /**
   * Get performance metrics
   */
  getMetrics(): {
    totalLoads: number;
    totalErrors: number;
    averageLoadTime: number;
    errorRate: number;
    topErrors: Array<{ uri: string; count: number }>;
  } {
    const errorRate =
      this.metrics.totalLoads > 0
        ? this.metrics.totalErrors / this.metrics.totalLoads
        : 0;

    const topErrors = Array.from(this.errorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([uri, count]) => ({ uri, count }));

    return {
      ...this.metrics,
      errorRate,
      topErrors,
    };
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.loadTimes.clear();
    this.errorCounts.clear();
    this.metrics = {
      totalLoads: 0,
      totalErrors: 0,
      averageLoadTime: 0,
      cacheHitRate: 0,
    };
  }
}

/**
 * Custom hook for enhanced lazy asset preloading
 */
export function useEnhancedAssetPreloader(
  assets: Array<{ uri: string; priority?: 'low' | 'normal' | 'high' }>,
  options?: {
    immediate?: boolean;
    config?: Partial<AssetOptimizationConfig>;
  }
) {
  const { immediate = false, config = {} } = options || {};
  const preloader = EnhancedAssetPreloader.getInstance({
    ...defaultOptimizationConfig,
    ...config,
  });
  const [stats, setStats] = useState({
    preloaded: 0,
    queued: 0,
    cacheStats: { totalSize: 0, totalFiles: 0, hitRate: 0 },
  });

  useEffect(() => {
    const initAndPreload = async () => {
      await preloader.initialize();

      if (immediate) {
        // For immediate loading, use high priority
        const highPriorityAssets = assets.map(asset => ({
          ...asset,
          priority: 'high' as const,
        }));
        preloader.queueAssets(highPriorityAssets);
      } else {
        preloader.queueAssets(assets);
      }
    };

    initAndPreload();
  }, [assets, immediate, preloader]);

  const refreshStats = useCallback(async () => {
    const currentStats = await preloader.getStats();
    setStats(currentStats);
  }, [preloader]);

  useEffect(() => {
    refreshStats();
    const interval = setInterval(refreshStats, 5000); // Update stats every 5 seconds
    return () => clearInterval(interval);
  }, [refreshStats]);

  return {
    isPreloaded: (uri: string) => preloader.isPreloaded(uri),
    stats,
    refreshStats,
  };
}

// Export singleton instances
export const enhancedAssetPreloader = EnhancedAssetPreloader.getInstance();
export const assetCacheManager = AssetCacheManager.getInstance();
export const assetPerformanceMonitor = AssetPerformanceMonitor.getInstance();
