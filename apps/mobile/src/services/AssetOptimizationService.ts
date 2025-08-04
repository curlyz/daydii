/**
 * Asset Optimization Service
 *
 * Central service for managing all asset optimization strategies including
 * preloading, caching, compression, and performance monitoring.
 */

import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import {
  EnhancedAssetPreloader,
  AssetCacheManager,
  AssetPerformanceMonitor,
  AssetOptimizationConfig,
  defaultOptimizationConfig,
} from '@/utils/assetOptimization.enhanced';
import { logger } from '@/services/logger';

export interface AssetOptimizationReport {
  totalAssets: number;
  optimizedAssets: number;
  compressionSavings: number; // Bytes saved
  cacheHitRate: number;
  averageLoadTime: number;
  errorRate: number;
  recommendations: string[];
}

export interface CriticalAssetConfig {
  screenAssets: Record<string, string[]>; // Screen name -> asset URIs
  componentAssets: Record<string, string[]>; // Component name -> asset URIs
  userFlowAssets: Record<string, string[]>; // User flow -> asset URIs
}

/**
 * Main Asset Optimization Service
 */
class AssetOptimizationService {
  private static instance: AssetOptimizationService;
  private preloader: EnhancedAssetPreloader;
  private cacheManager: AssetCacheManager;
  private performanceMonitor: AssetPerformanceMonitor;
  private config: AssetOptimizationConfig;
  private isInitialized = false;
  private criticalAssets: CriticalAssetConfig = {
    screenAssets: {},
    componentAssets: {},
    userFlowAssets: {},
  };

  // Storage keys
  private readonly STORAGE_KEYS = {
    CONFIG: '@asset_optimization_config',
    CRITICAL_ASSETS: '@critical_assets_config',
    PERFORMANCE_HISTORY: '@performance_history',
  };

  constructor() {
    this.config = defaultOptimizationConfig;
    this.preloader = EnhancedAssetPreloader.getInstance(this.config);
    this.cacheManager = AssetCacheManager.getInstance();
    this.performanceMonitor = AssetPerformanceMonitor.getInstance();
  }

  static getInstance(): AssetOptimizationService {
    if (!AssetOptimizationService.instance) {
      AssetOptimizationService.instance = new AssetOptimizationService();
    }
    return AssetOptimizationService.instance;
  }

  /**
   * Initialize the asset optimization service
   */
  async initialize(): Promise<void> {
    try {
      // Load saved configuration
      await this.loadConfiguration();

      // Load critical assets configuration
      await this.loadCriticalAssetsConfig();

      // Initialize core components
      this.preloader = EnhancedAssetPreloader.getInstance(this.config);
      await this.preloader.initialize();
      await this.cacheManager.initialize();

      // Set up network monitoring
      this.setupNetworkMonitoring();

      // Set up app state monitoring
      this.setupAppStateMonitoring();

      // Preload critical assets for current screen
      await this.preloadCriticalAssets();

      this.isInitialized = true;
      logger.info('Asset Optimization Service initialized successfully');
    } catch (error) {
      logger.error(
        'Failed to initialize Asset Optimization Service',
        error as Error
      );
    }
  }

  /**
   * Load configuration from storage
   */
  private async loadConfiguration(): Promise<void> {
    try {
      const savedConfig = await AsyncStorage.getItem(this.STORAGE_KEYS.CONFIG);
      if (savedConfig) {
        const parsedConfig = JSON.parse(savedConfig);
        this.config = { ...defaultOptimizationConfig, ...parsedConfig };
      }
    } catch (error) {
      logger.warn('Failed to load saved configuration', { error });
    }
  }

  /**
   * Save configuration to storage
   */
  private async saveConfiguration(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.STORAGE_KEYS.CONFIG,
        JSON.stringify(this.config)
      );
    } catch (error) {
      logger.warn('Failed to save configuration', { error });
    }
  }

  /**
   * Load critical assets configuration
   */
  private async loadCriticalAssetsConfig(): Promise<void> {
    try {
      const savedAssets = await AsyncStorage.getItem(
        this.STORAGE_KEYS.CRITICAL_ASSETS
      );
      if (savedAssets) {
        this.criticalAssets = JSON.parse(savedAssets);
      }
    } catch (error) {
      logger.warn('Failed to load critical assets configuration', { error });
    }
  }

  /**
   * Save critical assets configuration
   */
  private async saveCriticalAssetsConfig(): Promise<void> {
    try {
      await AsyncStorage.setItem(
        this.STORAGE_KEYS.CRITICAL_ASSETS,
        JSON.stringify(this.criticalAssets)
      );
    } catch (error) {
      logger.warn('Failed to save critical assets configuration', { error });
    }
  }

  /**
   * Set up network condition monitoring
   */
  private setupNetworkMonitoring(): void {
    NetInfo.addEventListener(state => {
      const isConnected = state.isConnected;
      const connectionType = state.type;
      const isSlowConnection =
        connectionType === '2g' || connectionType === '3g';

      // Adjust configuration based on network conditions
      if (isSlowConnection || !isConnected) {
        this.updateConfiguration({
          compressionQuality: Math.min(this.config.compressionQuality, 0.6),
          enableCompression: true,
          enableAdaptiveQuality: true,
        });
      }
    });
  }

  /**
   * Set up app state monitoring
   */
  private setupAppStateMonitoring(): void {
    AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'background') {
        // Save current state and reduce background processing
        this.saveConfiguration();
        this.savePerformanceHistory();
      } else if (nextAppState === 'active') {
        // Resume full optimization
        this.preloadCriticalAssets();
      }
    });
  }

  /**
   * Update optimization configuration
   */
  async updateConfiguration(
    newConfig: Partial<AssetOptimizationConfig>
  ): Promise<void> {
    this.config = { ...this.config, ...newConfig };

    // Reinitialize preloader with new config
    this.preloader = EnhancedAssetPreloader.getInstance(this.config);
    await this.preloader.initialize();

    // Save updated configuration
    await this.saveConfiguration();
  }

  /**
   * Register critical assets for a screen
   */
  async registerScreenAssets(
    screenName: string,
    assetUris: string[]
  ): Promise<void> {
    this.criticalAssets.screenAssets[screenName] = assetUris;
    await this.saveCriticalAssetsConfig();
  }

  /**
   * Register critical assets for a component
   */
  async registerComponentAssets(
    componentName: string,
    assetUris: string[]
  ): Promise<void> {
    this.criticalAssets.componentAssets[componentName] = assetUris;
    await this.saveCriticalAssetsConfig();
  }

  /**
   * Register assets for a user flow
   */
  async registerUserFlowAssets(
    flowName: string,
    assetUris: string[]
  ): Promise<void> {
    this.criticalAssets.userFlowAssets[flowName] = assetUris;
    await this.saveCriticalAssetsConfig();
  }

  /**
   * Preload critical assets based on current context
   */
  private async preloadCriticalAssets(): Promise<void> {
    if (!this.isInitialized) {
      return;
    }

    try {
      // Get all registered critical assets
      const allCriticalAssets = [
        ...Object.values(this.criticalAssets.screenAssets).flat(),
        ...Object.values(this.criticalAssets.componentAssets).flat(),
        ...Object.values(this.criticalAssets.userFlowAssets).flat(),
      ];

      // Remove duplicates
      const uniqueAssets = [...new Set(allCriticalAssets)];

      // Preload with high priority
      const highPriorityAssets = uniqueAssets.map(uri => ({
        uri,
        priority: 'high' as const,
      }));

      this.preloader.queueAssets(highPriorityAssets);
    } catch (error) {
      logger.warn('Failed to preload critical assets', { error });
    }
  }

  /**
   * Preload assets for a specific screen
   */
  async preloadScreenAssets(screenName: string): Promise<void> {
    const screenAssets = this.criticalAssets.screenAssets[screenName];
    if (screenAssets && screenAssets.length > 0) {
      const assets = screenAssets.map(uri => ({
        uri,
        priority: 'high' as const,
      }));
      this.preloader.queueAssets(assets);
    }
  }

  /**
   * Preload assets for a user flow
   */
  async preloadUserFlowAssets(flowName: string): Promise<void> {
    const flowAssets = this.criticalAssets.userFlowAssets[flowName];
    if (flowAssets && flowAssets.length > 0) {
      const assets = flowAssets.map(uri => ({
        uri,
        priority: 'normal' as const,
      }));
      this.preloader.queueAssets(assets);
    }
  }

  /**
   * Get optimization report with recommendations
   */
  async getOptimizationReport(): Promise<AssetOptimizationReport> {
    const stats = await this.preloader.getStats();
    const performanceStats = this.performanceMonitor.getMetrics();
    const cacheStats = stats.cacheStats;

    // Calculate compression savings (estimated)
    const averageAssetSize = 50000; // 50KB average
    const compressionRatio = 1 - this.config.compressionQuality;
    const compressionSavings =
      stats.preloaded * averageAssetSize * compressionRatio;

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      performanceStats,
      cacheStats
    );

    return {
      totalAssets: stats.preloaded + stats.queued,
      optimizedAssets: stats.preloaded,
      compressionSavings,
      cacheHitRate: cacheStats.hitRate,
      averageLoadTime: performanceStats.averageLoadTime,
      errorRate: performanceStats.errorRate,
      recommendations,
    };
  }

  /**
   * Generate optimization recommendations
   */
  private generateRecommendations(
    performanceStats: Record<string, unknown>,
    cacheStats: Record<string, unknown>
  ): string[] {
    const recommendations: string[] = [];

    // Performance-based recommendations
    if (performanceStats.averageLoadTime > 3000) {
      recommendations.push(
        'Consider reducing image quality or implementing progressive loading for faster load times'
      );
    }

    if (performanceStats.errorRate > 0.1) {
      recommendations.push(
        'High error rate detected. Consider implementing better error handling and retry mechanisms'
      );
    }

    // Cache-based recommendations
    if (cacheStats.hitRate < 0.7) {
      recommendations.push(
        'Low cache hit rate. Consider preloading more critical assets or increasing cache expiry time'
      );
    }

    if (cacheStats.totalSize > this.config.maxCacheSize * 0.9) {
      recommendations.push(
        'Cache is nearly full. Consider clearing old cache entries or increasing cache size limit'
      );
    }

    // Configuration recommendations
    if (!this.config.enableCompression) {
      recommendations.push(
        'Enable image compression to reduce bandwidth usage and improve load times'
      );
    }

    if (!this.config.enableAdaptiveQuality) {
      recommendations.push(
        'Enable adaptive quality to optimize images based on device capabilities'
      );
    }

    // Asset-specific recommendations
    if (performanceStats.topErrors.length > 0) {
      recommendations.push(
        `Top failing assets: ${performanceStats.topErrors.map((e: any) => e.uri).join(', ')}`
      );
    }

    return recommendations;
  }

  /**
   * Save performance history for analysis
   */
  private async savePerformanceHistory(): Promise<void> {
    try {
      const stats = this.performanceMonitor.getMetrics();
      const history = {
        timestamp: Date.now(),
        ...stats,
      };

      const savedHistory = await AsyncStorage.getItem(
        this.STORAGE_KEYS.PERFORMANCE_HISTORY
      );
      const historyArray = savedHistory ? JSON.parse(savedHistory) : [];

      historyArray.push(history);

      // Keep only last 100 entries
      if (historyArray.length > 100) {
        historyArray.splice(0, historyArray.length - 100);
      }

      await AsyncStorage.setItem(
        this.STORAGE_KEYS.PERFORMANCE_HISTORY,
        JSON.stringify(historyArray)
      );
    } catch (error) {
      logger.warn('Failed to save performance history', { error });
    }
  }

  /**
   * Clear all caches and reset optimization state
   */
  async clearAllOptimizations(): Promise<void> {
    try {
      await this.preloader.clearCache();
      this.performanceMonitor.reset();

      // Clear storage
      await AsyncStorage.multiRemove([
        this.STORAGE_KEYS.CONFIG,
        this.STORAGE_KEYS.PERFORMANCE_HISTORY,
      ]);

      // Reset to default configuration
      this.config = defaultOptimizationConfig;

      logger.info('All asset optimizations cleared');
    } catch (error) {
      logger.error('Failed to clear optimizations', error as Error);
    }
  }

  /**
   * Get current optimization status
   */
  getOptimizationStatus(): {
    isInitialized: boolean;
    config: AssetOptimizationConfig;
    criticalAssetsCount: number;
  } {
    const criticalAssetsCount =
      Object.values(this.criticalAssets.screenAssets).flat().length +
      Object.values(this.criticalAssets.componentAssets).flat().length +
      Object.values(this.criticalAssets.userFlowAssets).flat().length;

    return {
      isInitialized: this.isInitialized,
      config: this.config,
      criticalAssetsCount,
    };
  }

  /**
   * Export configuration for debugging
   */
  exportConfiguration(): {
    config: AssetOptimizationConfig;
    criticalAssets: CriticalAssetConfig;
  } {
    return {
      config: this.config,
      criticalAssets: this.criticalAssets,
    };
  }

  /**
   * Import configuration
   */
  async importConfiguration(data: {
    config?: Partial<AssetOptimizationConfig>;
    criticalAssets?: Partial<CriticalAssetConfig>;
  }): Promise<void> {
    if (data.config) {
      await this.updateConfiguration(data.config);
    }

    if (data.criticalAssets) {
      this.criticalAssets = {
        ...this.criticalAssets,
        ...data.criticalAssets,
      };
      await this.saveCriticalAssetsConfig();
    }
  }
}

// Export singleton instance
export const assetOptimizationService = AssetOptimizationService.getInstance();

// Export class for testing
export default AssetOptimizationService;
