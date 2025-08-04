/**
 * Asset Optimization Configuration
 *
 * Configuration for asset optimization across the application
 */

import { AssetOptimizationConfig } from '@/utils/assetOptimization.enhanced';

/**
 * Production configuration for asset optimization
 */
export const productionAssetConfig: AssetOptimizationConfig = {
  enableCompression: true,
  enableAdaptiveQuality: true,
  enableCaching: true,
  compressionQuality: 0.8,
  maxCacheSize: 100 * 1024 * 1024, // 100MB
  cacheExpiry: 7 * 24 * 60 * 60 * 1000, // 7 days
};

/**
 * Development configuration for asset optimization
 */
export const developmentAssetConfig: AssetOptimizationConfig = {
  enableCompression: false, // Disable for faster development
  enableAdaptiveQuality: true,
  enableCaching: true,
  compressionQuality: 0.9, // Higher quality in dev
  maxCacheSize: 50 * 1024 * 1024, // 50MB
  cacheExpiry: 24 * 60 * 60 * 1000, // 1 day
};

/**
 * Critical assets that should be preloaded immediately
 */
export const criticalAssets = {
  // Navigation and core UI assets
  navigation: [
    // Add your navigation icons here
  ],

  // Onboarding and auth flow assets
  onboarding: [
    // Add onboarding images here
  ],

  // Core screen assets
  screens: {
    sleep: [
      // Add sleep screen assets
    ],
    focus: [
      // Add focus screen assets
    ],
    habit: [
      // Add habit screen assets
    ],
    sport: [
      // Add sport screen assets
    ],
  },
};

/**
 * Asset optimization recommendations based on usage patterns
 */
export const assetOptimizationRecommendations = {
  // Image quality recommendations by usage context
  imageQuality: {
    avatar: 0.8, // User avatars - good quality but optimized
    thumbnail: 0.7, // Thumbnails - can be lower quality
    hero: 0.9, // Hero images - maintain high quality
    background: 0.75, // Background images - balanced
    icon: 1.0, // Icons - maintain crisp quality
  },

  // Lazy loading thresholds by content type
  lazyLoadingThresholds: {
    hero: 0, // Load hero images immediately
    gallery: 200, // Load gallery images 200px before viewport
    feed: 300, // Load feed images 300px before viewport
    background: 500, // Load background images 500px before viewport
  },

  // Cache priorities
  cachePriorities: {
    critical: ['avatars', 'icons', 'navigation'],
    important: ['heroes', 'thumbnails'],
    normal: ['gallery', 'backgrounds'],
    low: ['decorative', 'secondary'],
  },
};

/**
 * Get the appropriate configuration based on environment
 */
export function getAssetOptimizationConfig(): AssetOptimizationConfig {
  return __DEV__ ? developmentAssetConfig : productionAssetConfig;
}
