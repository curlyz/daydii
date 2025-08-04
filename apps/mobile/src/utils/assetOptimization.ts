/**
 * Asset Optimization Utilities
 *
 * Provides lazy loading and optimization strategies for images and other assets
 * to reduce initial bundle size and improve performance.
 */

import React from 'react';
import { Image, ImageSource } from 'expo-image';
import { Platform, ViewStyle } from 'react-native';
import { logger } from '@/services/logger';

// Asset preload cache
const preloadedAssets = new Set<string>();

/**
 * Lazy image component that only loads when needed
 */
export interface LazyImageProps {
  source: ImageSource;
  style?: ViewStyle;
  placeholder?: ImageSource;
  onLoad?: () => void;
  onError?: (error: Error) => void;
  priority?: 'low' | 'normal' | 'high';
}

/**
 * Asset preloading utility
 * Preloads critical assets in the background to improve perceived performance
 */
export class AssetPreloader {
  private static instance: AssetPreloader;
  private preloadQueue: string[] = [];
  private isPreloading = false;

  static getInstance(): AssetPreloader {
    if (!AssetPreloader.instance) {
      AssetPreloader.instance = new AssetPreloader();
    }
    return AssetPreloader.instance;
  }

  /**
   * Add assets to preload queue
   */
  queueAssets(assets: string[]): void {
    this.preloadQueue.push(
      ...assets.filter(asset => !preloadedAssets.has(asset))
    );
    this.processQueue();
  }

  /**
   * Preload critical assets immediately
   */
  async preloadCritical(assets: string[]): Promise<void> {
    const promises = assets.map(asset => this.preloadSingle(asset));
    await Promise.allSettled(promises);
  }

  /**
   * Process the preload queue
   */
  private async processQueue(): Promise<void> {
    if (this.isPreloading || this.preloadQueue.length === 0) {
      return;
    }

    this.isPreloading = true;

    while (this.preloadQueue.length > 0) {
      const asset = this.preloadQueue.shift();
      if (asset && !preloadedAssets.has(asset)) {
        try {
          await this.preloadSingle(asset);
          // Small delay to avoid blocking the main thread
          await new Promise(resolve => setTimeout(resolve, 10));
        } catch (error) {
          logger.warn('Failed to preload asset', { asset, error });
        }
      }
    }

    this.isPreloading = false;
  }

  /**
   * Preload a single asset
   */
  private async preloadSingle(asset: string): Promise<void> {
    try {
      await Image.prefetch(asset);
      preloadedAssets.add(asset);
    } catch (error) {
      throw new Error(`Failed to preload ${asset}: ${error}`);
    }
  }

  /**
   * Check if an asset is preloaded
   */
  isPreloaded(asset: string): boolean {
    return preloadedAssets.has(asset);
  }

  /**
   * Get preload statistics
   */
  getStats(): { preloaded: number; queued: number } {
    return {
      preloaded: preloadedAssets.size,
      queued: this.preloadQueue.length,
    };
  }
}

/**
 * Optimized image loading strategies
 */
export const ImageLoadingStrategy = {
  /**
   * Get optimal image format based on platform and asset type
   */
  getOptimalFormat(originalUri: string): string {
    // For web, prefer WebP if supported, fallback to original
    if (Platform.OS === 'web') {
      const supportsWebP =
        typeof document !== 'undefined' &&
        document
          .createElement('canvas')
          .toDataURL('image/webp')
          .startsWith('data:image/webp');

      if (
        (supportsWebP && originalUri.includes('.jpg')) ||
        originalUri.includes('.png')
      ) {
        return originalUri.replace(/\.(jpg|jpeg|png)$/i, '.webp');
      }
    }

    return originalUri;
  },

  /**
   * Generate responsive image sources
   */
  getResponsiveSources(
    baseUri: string,
    sizes: number[] = [1, 2, 3]
  ): ImageSource[] {
    return sizes.map(scale => ({
      uri: baseUri.replace(/(\.[^.]+)$/, `@${scale}x$1`),
      scale,
    }));
  },

  /**
   * Get placeholder image for loading states
   */
  getPlaceholder(
    width: number,
    height: number,
    backgroundColor = '#f0f0f0'
  ): ImageSource {
    return {
      uri: `data:image/svg+xml;base64,${btoa(`
        <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="${backgroundColor}"/>
        </svg>
      `)}`,
    };
  },
};

/**
 * Asset bundle analysis utilities
 */
export const BundleAnalyzer = {
  /**
   * Track asset usage for optimization insights
   */
  trackAssetUsage(assetPath: string, context: string): void {
    if (__DEV__) {
      logger.debug(`Asset used: ${assetPath} in ${context}`);
    }
  },

  /**
   * Get bundle size estimation for assets
   */
  estimateAssetImpact(
    assets: string[]
  ): Promise<{ totalSize: number; largeAssets: string[] }> {
    // This would integrate with bundle analysis tools in a real implementation
    return Promise.resolve({
      totalSize: assets.length * 50000, // Rough estimation
      largeAssets: assets.filter(
        asset => asset.includes('large') || asset.includes('hd')
      ),
    });
  },
};

/**
 * Lazy loading hook for components
 */
export function useLazyAssetPreloader(assets: string[], immediate = false) {
  const preloader = AssetPreloader.getInstance();

  React.useEffect(() => {
    if (immediate) {
      preloader.preloadCritical(assets);
    } else {
      preloader.queueAssets(assets);
    }
  }, [assets, immediate, preloader]);

  return {
    isPreloaded: (asset: string) => preloader.isPreloaded(asset),
    stats: preloader.getStats(),
  };
}

// Export the singleton instance
export const assetPreloader = AssetPreloader.getInstance();
