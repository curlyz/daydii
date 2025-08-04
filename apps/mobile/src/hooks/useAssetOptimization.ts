/**
 * Asset Optimization Hook
 *
 * Provides comprehensive asset optimization management with performance monitoring,
 * adaptive loading strategies, and configuration management.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import {
  EnhancedAssetPreloader,
  AssetCacheManager,
  AssetPerformanceMonitor,
  AssetOptimizationConfig,
  defaultOptimizationConfig,
} from '@/utils/assetOptimization.enhanced';
import { logger } from '@/services/logger';

export interface AssetOptimizationStats {
  preloaded: number;
  queued: number;
  cacheStats: {
    totalSize: number;
    totalFiles: number;
    hitRate: number;
  };
  performanceStats: {
    totalLoads: number;
    totalErrors: number;
    averageLoadTime: number;
    errorRate: number;
    topErrors: Array<{ uri: string; count: number }>;
  };
}

export interface AssetOptimizationContext {
  config: AssetOptimizationConfig;
  stats: AssetOptimizationStats;
  isInitialized: boolean;
  isLowBandwidth: boolean;
  updateConfig: (newConfig: Partial<AssetOptimizationConfig>) => Promise<void>;
  preloadAssets: (
    assets: Array<{ uri: string; priority?: 'low' | 'normal' | 'high' }>
  ) => void;
  clearCache: () => Promise<void>;
  refreshStats: () => Promise<void>;
  getOptimizedConfig: () => AssetOptimizationConfig;
}

/**
 * Main hook for asset optimization management
 */
export function useAssetOptimization(
  initialConfig?: Partial<AssetOptimizationConfig>
): AssetOptimizationContext {
  const [config, setConfig] = useState<AssetOptimizationConfig>({
    ...defaultOptimizationConfig,
    ...initialConfig,
  });

  const [stats, setStats] = useState<AssetOptimizationStats>({
    preloaded: 0,
    queued: 0,
    cacheStats: { totalSize: 0, totalFiles: 0, hitRate: 0 },
    performanceStats: {
      totalLoads: 0,
      totalErrors: 0,
      averageLoadTime: 0,
      errorRate: 0,
      topErrors: [],
    },
  });

  const [isInitialized, setIsInitialized] = useState(false);
  const [isLowBandwidth, setIsLowBandwidth] = useState(false);

  // Refs for managers
  const preloaderRef = useRef<EnhancedAssetPreloader>();
  const cacheManagerRef = useRef<AssetCacheManager>();
  const performanceMonitorRef = useRef<AssetPerformanceMonitor>();

  // Initialize managers
  useEffect(() => {
    const initialize = async () => {
      try {
        preloaderRef.current = EnhancedAssetPreloader.getInstance(config);
        cacheManagerRef.current = AssetCacheManager.getInstance();
        performanceMonitorRef.current = AssetPerformanceMonitor.getInstance();

        await preloaderRef.current.initialize();
        await cacheManagerRef.current.initialize();

        setIsInitialized(true);
      } catch (error) {
        logger.warn('Failed to initialize asset optimization', { error });
      }
    };

    initialize();
  }, []);

  // Monitor network conditions
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      const isConnected = state.isConnected;
      const connectionType = state.type;
      const isSlowConnection =
        connectionType === '2g' || connectionType === '3g';

      setIsLowBandwidth(!isConnected || isSlowConnection);

      // Adjust config based on network conditions
      if (isSlowConnection || !isConnected) {
        setConfig(prevConfig => ({
          ...prevConfig,
          compressionQuality: Math.min(prevConfig.compressionQuality, 0.6),
          enableCompression: true,
        }));
      }
    });

    return unsubscribe;
  }, []); // Config is set within the effect, including it would cause infinite loops

  // Monitor app state changes
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === 'background') {
        // Pause preloading when app goes to background
        // This would require additional API in the preloader
      } else if (nextAppState === 'active') {
        // Resume preloading and refresh stats
        refreshStats();
      }
    };

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, [refreshStats]);

  // Refresh stats periodically
  const refreshStats = useCallback(async () => {
    if (
      !isInitialized ||
      !preloaderRef.current ||
      !performanceMonitorRef.current
    ) {
      return;
    }

    try {
      const preloaderStats = await preloaderRef.current.getStats();
      const performanceStats = performanceMonitorRef.current.getMetrics();

      setStats({
        preloaded: preloaderStats.preloaded,
        queued: preloaderStats.queued,
        cacheStats: preloaderStats.cacheStats,
        performanceStats,
      });
    } catch (error) {
      logger.warn('Failed to refresh asset optimization stats', { error });
    }
  }, [isInitialized]);

  // Auto-refresh stats
  useEffect(() => {
    if (!isInitialized) {
      return;
    }

    const interval = setInterval(refreshStats, 10000); // Every 10 seconds
    refreshStats(); // Initial load

    return () => clearInterval(interval);
  }, [isInitialized, refreshStats]);

  // Update configuration
  const updateConfig = useCallback(
    async (newConfig: Partial<AssetOptimizationConfig>) => {
      const updatedConfig = { ...config, ...newConfig };
      setConfig(updatedConfig);

      // Reinitialize preloader with new config
      if (preloaderRef.current) {
        preloaderRef.current =
          EnhancedAssetPreloader.getInstance(updatedConfig);
        await preloaderRef.current.initialize();
      }
    },
    [config]
  );

  // Preload assets
  const preloadAssets = useCallback(
    (assets: Array<{ uri: string; priority?: 'low' | 'normal' | 'high' }>) => {
      if (preloaderRef.current) {
        preloaderRef.current.queueAssets(assets);
      }
    },
    []
  );

  // Clear cache
  const clearCache = useCallback(async () => {
    if (preloaderRef.current) {
      await preloaderRef.current.clearCache();
    }
    if (performanceMonitorRef.current) {
      performanceMonitorRef.current.reset();
    }
    await refreshStats();
  }, [refreshStats]);

  // Get optimized configuration based on current conditions
  const getOptimizedConfig = useCallback((): AssetOptimizationConfig => {
    let optimizedConfig = { ...config };

    // Adjust for low bandwidth
    if (isLowBandwidth) {
      optimizedConfig = {
        ...optimizedConfig,
        compressionQuality: Math.min(optimizedConfig.compressionQuality, 0.6),
        enableCompression: true,
        enableAdaptiveQuality: true,
      };
    }

    // Adjust for high error rate
    if (stats.performanceStats.errorRate > 0.1) {
      optimizedConfig = {
        ...optimizedConfig,
        enableCaching: true,
        cacheExpiry: optimizedConfig.cacheExpiry * 2, // Cache longer
      };
    }

    // Adjust for slow loading
    if (stats.performanceStats.averageLoadTime > 3000) {
      optimizedConfig = {
        ...optimizedConfig,
        enableCompression: true,
        compressionQuality: Math.min(optimizedConfig.compressionQuality, 0.7),
      };
    }

    return optimizedConfig;
  }, [config, isLowBandwidth, stats]);

  return {
    config,
    stats,
    isInitialized,
    isLowBandwidth,
    updateConfig,
    preloadAssets,
    clearCache,
    refreshStats,
    getOptimizedConfig,
  };
}

/**
 * Hook for batch asset preloading with smart prioritization
 */
export function useBatchAssetPreloader(
  assetBatches: Array<{
    assets: Array<{ uri: string; priority?: 'low' | 'normal' | 'high' }>;
    condition?: () => boolean; // Optional condition for loading this batch
    delay?: number; // Delay before loading this batch
  }>,
  dependencies: React.DependencyList = []
) {
  const { preloadAssets, isInitialized } = useAssetOptimization();
  const [loadedBatches, setLoadedBatches] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!isInitialized) {
      return;
    }

    const loadBatches = async () => {
      for (let i = 0; i < assetBatches.length; i++) {
        const batch = assetBatches[i];

        // Check if batch should be loaded
        if (batch.condition && !batch.condition()) {
          continue;
        }

        // Check if batch already loaded
        if (loadedBatches.has(i)) {
          continue;
        }

        // Apply delay if specified
        if (batch.delay) {
          await new Promise(resolve => setTimeout(resolve, batch.delay));
        }

        // Preload assets in this batch
        preloadAssets(batch.assets);

        // Mark batch as loaded
        setLoadedBatches(prev => new Set(prev).add(i));
      }
    };

    loadBatches();
  }, [
    isInitialized,
    assetBatches,
    loadedBatches,
    preloadAssets,
    ...dependencies,
  ]);

  return {
    loadedBatches: loadedBatches.size,
    totalBatches: assetBatches.length,
    progress:
      assetBatches.length > 0 ? loadedBatches.size / assetBatches.length : 0,
  };
}

/**
 * Hook for critical asset preloading on app start
 */
export function useCriticalAssetPreloader(
  criticalAssets: string[],
  onComplete?: () => void
) {
  const { preloadAssets, isInitialized, stats } = useAssetOptimization();
  const [isPreloading, setIsPreloading] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const initialAssetsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isInitialized || isPreloading || isComplete) {
      return;
    }

    setIsPreloading(true);

    // Track initial asset set
    initialAssetsRef.current = new Set(criticalAssets);

    // Preload with high priority
    const highPriorityAssets = criticalAssets.map(uri => ({
      uri,
      priority: 'high' as const,
    }));

    preloadAssets(highPriorityAssets);
  }, [isInitialized, criticalAssets, isPreloading, isComplete, preloadAssets]);

  // Check for completion
  useEffect(() => {
    if (!isPreloading || isComplete) {
      return;
    }

    const allPreloaded = criticalAssets.every(
      uri => stats.preloaded > 0 // This is a simplified check - would need more sophisticated tracking
    );

    if (allPreloaded) {
      setIsComplete(true);
      setIsPreloading(false);
      onComplete?.();
    }
  }, [stats, criticalAssets, isPreloading, isComplete, onComplete]);

  return {
    isPreloading,
    isComplete,
    progress:
      criticalAssets.length > 0 ? stats.preloaded / criticalAssets.length : 0,
  };
}

/**
 * Hook for adaptive image quality based on device performance
 */
export function useAdaptiveImageQuality() {
  const { config, updateConfig, stats, isLowBandwidth } =
    useAssetOptimization();
  const [currentQuality, setCurrentQuality] = useState(
    config.compressionQuality
  );

  useEffect(() => {
    let newQuality = config.compressionQuality;

    // Reduce quality on slow connections
    if (isLowBandwidth) {
      newQuality = Math.min(newQuality, 0.6);
    }

    // Reduce quality if error rate is high
    if (stats.performanceStats.errorRate > 0.1) {
      newQuality = Math.min(newQuality, 0.7);
    }

    // Reduce quality if loading is slow
    if (stats.performanceStats.averageLoadTime > 3000) {
      newQuality = Math.min(newQuality, 0.8);
    }

    if (newQuality !== currentQuality) {
      setCurrentQuality(newQuality);
      updateConfig({ compressionQuality: newQuality });
    }
  }, [
    isLowBandwidth,
    stats,
    config.compressionQuality, // Only specific property to avoid infinite loop
    currentQuality,
    updateConfig,
  ]);

  const getQualityForContext = useCallback(
    (context: 'avatar' | 'thumbnail' | 'hero' | 'gallery') => {
      const contextMultipliers = {
        avatar: 0.8, // Avatars can be lower quality
        thumbnail: 0.7, // Thumbnails can be much lower
        hero: 1.0, // Hero images should be high quality
        gallery: 0.9, // Gallery images balance quality/performance
      };

      return Math.max(0.4, currentQuality * contextMultipliers[context]);
    },
    [currentQuality]
  );

  return {
    currentQuality,
    getQualityForContext,
    isOptimizing: currentQuality < config.compressionQuality,
  };
}
