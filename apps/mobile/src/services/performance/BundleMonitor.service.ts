/**
 * BUNDLE SIZE & ASSET LOADING PERFORMANCE MONITOR
 *
 * Comprehensive monitoring of app bundle size, asset loading performance,
 * and resource utilization with optimization recommendations.
 *
 * Features:
 * - Bundle size tracking and analysis
 * - Asset loading performance monitoring
 * - Network resource utilization tracking
 * - Code splitting effectiveness measurement
 * - Image and media optimization analysis
 * - Lazy loading performance tracking
 * - Bundle bloat detection and alerting
 * - Asset caching effectiveness monitoring
 */

import { Platform } from 'react-native';
import { analytics } from '@/services/analytics/PostHog.service';
import { logger } from '@/services/logger';

// Web Performance API type definitions
interface WebPerformanceTiming {
  navigationStart: number;
  loadEventEnd: number;
  domContentLoadedEventEnd: number;
  responseEnd: number;
  responseStart: number;
}

interface WebPerformanceEntry {
  name: string;
  transferSize?: number;
  encodedBodySize?: number;
  decodedBodySize?: number;
  responseEnd?: number;
  requestStart?: number;
  entryType?: string;
}

interface WebPerformance {
  timing?: WebPerformanceTiming;
  getEntriesByType?: (type: string) => WebPerformanceEntry[];
}

interface PerformanceObserverEntryList {
  getEntries: () => WebPerformanceEntry[];
}

declare global {
  interface Window {
    performance?: WebPerformance;
    PerformanceObserver?: {
      new (callback: (list: PerformanceObserverEntryList) => void): {
        observe: (options: { entryTypes: string[] }) => void;
        disconnect: () => void;
      };
    };
  }
}

// ===== INTERFACES =====

export interface BundleMetrics {
  timestamp: number;
  totalBundleSize: number; // bytes
  jsBundleSize: number;
  assetsBundleSize: number;
  compressedSize?: number;
  gzipRatio?: number;
  loadTime: number; // milliseconds
  platform: string;
}

export interface AssetLoadingMetrics {
  assetType: 'image' | 'audio' | 'video' | 'font' | 'json' | 'other';
  assetUrl: string;
  assetSize: number; // bytes
  loadTime: number; // milliseconds
  cached: boolean;
  compressionType?: 'none' | 'gzip' | 'br' | 'deflate';
  loadedFrom: 'network' | 'cache' | 'bundle';
  timestamp: number;
}

export interface CodeSplittingMetrics {
  chunkName: string;
  chunkSize: number; // bytes
  loadTime: number; // milliseconds
  cacheHit: boolean;
  dependencyCount: number;
  loadTrigger: 'initial' | 'lazy' | 'preload';
  timestamp: number;
}

export interface NetworkResourceMetrics {
  resourceType: 'xhr' | 'fetch' | 'websocket' | 'eventsource';
  url: string;
  method?: string;
  requestSize: number; // bytes
  responseSize: number; // bytes
  duration: number; // milliseconds
  statusCode?: number;
  cached: boolean;
  compressed: boolean;
  timestamp: number;
}

export interface BundleAnalysis {
  totalSize: number;
  sizeByType: Record<string, number>;
  largestAssets: Array<{ name: string; size: number; type: string }>;
  cacheEffectiveness: number; // 0-100%
  compressionRatio: number;
  loadPerformanceScore: number; // 0-100
  recommendations: string[];
  bloatIndicators: string[];
}

export interface AssetOptimizationSuggestion {
  assetPath: string;
  currentSize: number;
  estimatedOptimizedSize: number;
  optimizationType:
    | 'compression'
    | 'format_change'
    | 'lazy_loading'
    | 'caching';
  priority: 'low' | 'medium' | 'high';
  description: string;
  potentialSavings: number; // bytes
}

// ===== BUNDLE MONITOR SERVICE =====

class BundleMonitorService {
  private isInitialized = false;
  private isMonitoring = false;

  // Metrics storage
  private bundleMetrics: BundleMetrics[] = [];
  private assetLoadingMetrics: AssetLoadingMetrics[] = [];
  private codeSplittingMetrics: CodeSplittingMetrics[] = [];
  private networkResourceMetrics: NetworkResourceMetrics[] = [];

  // Tracking state
  private loadStartTime = Date.now();
  private initialBundleSize: number | null = null;
  private assetCache = new Map<string, AssetLoadingMetrics>();
  private resourceObserver: PerformanceObserver | null = null;

  // Performance baselines
  private bundleSizeBaseline = 0;
  private loadTimeBaseline = 0;

  /**
   * Initialize bundle monitoring
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      // Record initial bundle metrics
      await this.recordInitialBundleMetrics();

      // Set up resource monitoring
      this.setupResourceMonitoring();

      // Set up asset loading monitoring
      this.setupAssetLoadingMonitoring();

      this.isInitialized = true;
      this.isMonitoring = true;

      analytics.track('bundle_monitor_initialized', {
        platform: Platform.OS,
        initial_bundle_size: this.initialBundleSize,
      });

      if (__DEV__) {
        logger.debug('Bundle monitor initialized');
      }
    } catch (error) {
      console.error('Failed to initialize bundle monitor:', error);
      analytics.error(error as Error, { context: 'bundle_monitor_init' });
      throw error;
    }
  }

  // ===== BUNDLE METRICS =====

  private async recordInitialBundleMetrics(): Promise<void> {
    const timestamp = Date.now();
    const loadTime = timestamp - this.loadStartTime;

    // Estimate bundle size (platform-specific approaches)
    const bundleSize = await this.estimateBundleSize();
    this.initialBundleSize = bundleSize.totalBundleSize;

    const metrics: BundleMetrics = {
      timestamp,
      totalBundleSize: bundleSize.totalBundleSize,
      jsBundleSize: bundleSize.jsBundleSize,
      assetsBundleSize: bundleSize.assetsBundleSize,
      loadTime,
      platform: Platform.OS,
    };

    // Add web-specific metrics
    if (Platform.OS === 'web' && window?.performance) {
      const perfTiming = window.performance.timing;
      if (perfTiming) {
        metrics.loadTime = perfTiming.loadEventEnd - perfTiming.navigationStart;
      }

      // Estimate compression ratio if available
      const navigationEntry =
        window.performance.getEntriesByType?.('navigation')[0];
      if (navigationEntry) {
        const transferSize = navigationEntry.transferSize || 0;
        const decodedBodySize = navigationEntry.decodedBodySize || 0;
        if (decodedBodySize > 0) {
          metrics.compressedSize = transferSize;
          metrics.gzipRatio = 1 - transferSize / decodedBodySize;
        }
      }
    }

    this.bundleMetrics.push(metrics);
    this.updateBundleBaseline(metrics);
  }

  private async estimateBundleSize(): Promise<{
    totalBundleSize: number;
    jsBundleSize: number;
    assetsBundleSize: number;
  }> {
    // Platform-specific bundle size estimation
    if (Platform.OS === 'web') {
      return this.estimateWebBundleSize();
    } else {
      return this.estimateNativeBundleSize();
    }
  }

  private estimateWebBundleSize(): {
    totalBundleSize: number;
    jsBundleSize: number;
    assetsBundleSize: number;
  } {
    let jsBundleSize = 0;
    let assetsBundleSize = 0;

    if (window?.performance && window.performance.getEntriesByType) {
      const resources = window.performance.getEntriesByType?.('resource');

      for (const resource of resources) {
        const size = resource.decodedBodySize || resource.transferSize || 0;

        if (resource.name.includes('.js')) {
          jsBundleSize += size;
        } else if (
          resource.name.match(
            /\.(png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|css)$/
          )
        ) {
          assetsBundleSize += size;
        }
      }
    }

    // Fallback estimation if performance API is not available
    if (jsBundleSize === 0) {
      jsBundleSize = 2 * 1024 * 1024; // 2MB default estimate
      assetsBundleSize = 1 * 1024 * 1024; // 1MB default estimate
    }

    return {
      totalBundleSize: jsBundleSize + assetsBundleSize,
      jsBundleSize,
      assetsBundleSize,
    };
  }

  private estimateNativeBundleSize(): {
    totalBundleSize: number;
    jsBundleSize: number;
    assetsBundleSize: number;
  } {
    // For React Native, we need to estimate based on app characteristics
    // This is a simplified estimation - in practice you'd integrate with native APIs

    const baseJSSize = 1.5 * 1024 * 1024; // 1.5MB base JS bundle
    const baseAssetsSize = 0.5 * 1024 * 1024; // 0.5MB base assets

    // Adjust based on platform
    const platformMultiplier = Platform.OS === 'ios' ? 1.2 : 1.0;

    const jsBundleSize = Math.round(baseJSSize * platformMultiplier);
    const assetsBundleSize = Math.round(baseAssetsSize * platformMultiplier);

    return {
      totalBundleSize: jsBundleSize + assetsBundleSize,
      jsBundleSize,
      assetsBundleSize,
    };
  }

  private updateBundleBaseline(metrics: BundleMetrics): void {
    if (this.bundleSizeBaseline === 0) {
      this.bundleSizeBaseline = metrics.totalBundleSize;
      this.loadTimeBaseline = metrics.loadTime;
    } else {
      // Use exponential moving average
      this.bundleSizeBaseline = Math.round(
        this.bundleSizeBaseline * 0.8 + metrics.totalBundleSize * 0.2
      );
      this.loadTimeBaseline = Math.round(
        this.loadTimeBaseline * 0.8 + metrics.loadTime * 0.2
      );
    }
  }

  // ===== RESOURCE MONITORING =====

  private setupResourceMonitoring(): void {
    if (Platform.OS !== 'web' || !window?.PerformanceObserver) {
      return;
    }

    try {
      this.resourceObserver = new PerformanceObserver(list => {
        const entries = list.getEntries();

        for (const entry of entries) {
          if (entry.entryType === 'resource') {
            this.processResourceEntry(entry);
          }
        }
      });

      this.resourceObserver.observe({ entryTypes: ['resource'] });
    } catch (error) {
      console.warn('Resource monitoring not available:', error);
    }
  }

  private processResourceEntry(entry: WebPerformanceEntry): void {
    const assetType = this.determineAssetType(entry.name);
    const size = entry.decodedBodySize || entry.transferSize || 0;
    const loadTime = entry.responseEnd - entry.requestStart;
    const cached = entry.transferSize === 0 && entry.decodedBodySize > 0;

    const metrics: AssetLoadingMetrics = {
      assetType,
      assetUrl: entry.name,
      assetSize: size,
      loadTime,
      cached,
      loadedFrom: cached ? 'cache' : 'network',
      timestamp: Date.now(),
    };

    // Determine compression
    if (entry.decodedBodySize && entry.transferSize) {
      const compressionRatio = 1 - entry.transferSize / entry.decodedBodySize;
      if (compressionRatio > 0.1) {
        metrics.compressionType = 'gzip'; // Simplified - could be br or deflate
      } else {
        metrics.compressionType = 'none';
      }
    }

    this.assetLoadingMetrics.push(metrics);
    this.assetCache.set(entry.name, metrics);

    // Keep only last 200 asset loading metrics
    if (this.assetLoadingMetrics.length > 200) {
      this.assetLoadingMetrics = this.assetLoadingMetrics.slice(-200);
    }

    // Check for slow loading assets
    this.checkAssetPerformance(metrics);
  }

  private determineAssetType(url: string): AssetLoadingMetrics['assetType'] {
    if (url.match(/\.(png|jpg|jpeg|gif|svg|webp|ico)$/i)) {
      return 'image';
    }
    if (url.match(/\.(mp3|wav|ogg|m4a|aac)$/i)) {
      return 'audio';
    }
    if (url.match(/\.(mp4|webm|avi|mov)$/i)) {
      return 'video';
    }
    if (url.match(/\.(woff|woff2|ttf|eot|otf)$/i)) {
      return 'font';
    }
    if (url.match(/\.json$/i)) {
      return 'json';
    }
    return 'other';
  }

  private checkAssetPerformance(metrics: AssetLoadingMetrics): void {
    // Alert on slow loading assets
    const sizeThreshold = 1024 * 1024; // 1MB
    const timeThreshold = 3000; // 3 seconds

    if (metrics.assetSize > sizeThreshold && metrics.loadTime > timeThreshold) {
      if (__DEV__) {
        console.warn(
          `🐌 Slow asset loading: ${metrics.assetUrl} (${this.formatBytes(metrics.assetSize)}, ${metrics.loadTime}ms)`
        );
      }

      analytics.track('slow_asset_loading_detected', {
        asset_type: metrics.assetType,
        asset_size: metrics.assetSize,
        load_time: metrics.loadTime,
        cached: metrics.cached,
      });
    }
  }

  // ===== ASSET LOADING MONITORING =====

  private setupAssetLoadingMonitoring(): void {
    // This would set up monitoring for various asset loading scenarios
    // For now, we provide a manual tracking API
  }

  /**
   * Track asset loading performance
   */
  trackAssetLoading(
    assetUrl: string,
    assetType: AssetLoadingMetrics['assetType'],
    startTime: number,
    assetSize?: number,
    fromCache = false
  ): void {
    if (!this.isMonitoring) {
      return;
    }

    const loadTime = Date.now() - startTime;

    const metrics: AssetLoadingMetrics = {
      assetType,
      assetUrl,
      assetSize: assetSize || 0,
      loadTime,
      cached: fromCache,
      loadedFrom: fromCache ? 'cache' : 'network',
      timestamp: Date.now(),
    };

    this.assetLoadingMetrics.push(metrics);
    this.assetCache.set(assetUrl, metrics);

    // Keep only last 200 metrics
    if (this.assetLoadingMetrics.length > 200) {
      this.assetLoadingMetrics = this.assetLoadingMetrics.slice(-200);
    }

    this.checkAssetPerformance(metrics);

    // Track to analytics
    analytics.track('asset_loading_tracked', {
      asset_type: assetType,
      load_time: loadTime,
      asset_size: assetSize,
      from_cache: fromCache,
    });
  }

  /**
   * Track code splitting chunk loading
   */
  trackCodeSplittingChunk(
    chunkName: string,
    startTime: number,
    chunkSize?: number,
    fromCache = false,
    dependencyCount = 0,
    loadTrigger: CodeSplittingMetrics['loadTrigger'] = 'lazy'
  ): void {
    if (!this.isMonitoring) {
      return;
    }

    const loadTime = Date.now() - startTime;

    const metrics: CodeSplittingMetrics = {
      chunkName,
      chunkSize: chunkSize || 0,
      loadTime,
      cacheHit: fromCache,
      dependencyCount,
      loadTrigger,
      timestamp: Date.now(),
    };

    this.codeSplittingMetrics.push(metrics);

    // Keep only last 100 code splitting metrics
    if (this.codeSplittingMetrics.length > 100) {
      this.codeSplittingMetrics = this.codeSplittingMetrics.slice(-100);
    }

    // Track to analytics
    analytics.track('code_splitting_chunk_loaded', {
      chunk_name: chunkName,
      load_time: loadTime,
      chunk_size: chunkSize,
      from_cache: fromCache,
      load_trigger: loadTrigger,
    });
  }

  /**
   * Track network resource usage
   */
  trackNetworkResource(
    url: string,
    resourceType: NetworkResourceMetrics['resourceType'],
    startTime: number,
    requestSize = 0,
    responseSize = 0,
    statusCode?: number,
    fromCache = false,
    compressed = false
  ): void {
    if (!this.isMonitoring) {
      return;
    }

    const duration = Date.now() - startTime;

    const metrics: NetworkResourceMetrics = {
      resourceType,
      url,
      requestSize,
      responseSize,
      duration,
      statusCode,
      cached: fromCache,
      compressed,
      timestamp: Date.now(),
    };

    this.networkResourceMetrics.push(metrics);

    // Keep only last 200 network metrics
    if (this.networkResourceMetrics.length > 200) {
      this.networkResourceMetrics = this.networkResourceMetrics.slice(-200);
    }

    // Track to analytics
    analytics.track('network_resource_tracked', {
      resource_type: resourceType,
      duration,
      request_size: requestSize,
      response_size: responseSize,
      from_cache: fromCache,
      compressed,
    });
  }

  // ===== ANALYSIS & OPTIMIZATION =====

  /**
   * Perform comprehensive bundle analysis
   */
  analyzeBundlePerformance(): BundleAnalysis {
    const latestBundle = this.bundleMetrics[this.bundleMetrics.length - 1];
    if (!latestBundle) {
      return this.getEmptyBundleAnalysis();
    }

    // Calculate size by type
    const sizeByType: Record<string, number> = {};
    for (const asset of this.assetLoadingMetrics) {
      sizeByType[asset.assetType] =
        (sizeByType[asset.assetType] || 0) + asset.assetSize;
    }

    // Find largest assets
    const largestAssets = this.assetLoadingMetrics
      .sort((a, b) => b.assetSize - a.assetSize)
      .slice(0, 10)
      .map(asset => ({
        name: asset.assetUrl.split('/').pop() || 'unknown',
        size: asset.assetSize,
        type: asset.assetType,
      }));

    // Calculate cache effectiveness
    const totalAssets = this.assetLoadingMetrics.length;
    const cachedAssets = this.assetLoadingMetrics.filter(a => a.cached).length;
    const cacheEffectiveness =
      totalAssets > 0 ? (cachedAssets / totalAssets) * 100 : 0;

    // Calculate compression ratio
    const compressedAssets = this.assetLoadingMetrics.filter(
      a => a.compressionType && a.compressionType !== 'none'
    );
    const compressionRatio =
      compressedAssets.length > 0
        ? compressedAssets.reduce(
            (sum, a) => sum + (1 - a.assetSize * 0.7),
            0
          ) / compressedAssets.length // Simplified
        : 0;

    // Calculate load performance score
    const loadPerformanceScore = this.calculateLoadPerformanceScore();

    // Generate recommendations
    const recommendations = this.generateOptimizationRecommendations();
    const bloatIndicators = this.detectBundleBloat();

    return {
      totalSize: latestBundle.totalBundleSize,
      sizeByType,
      largestAssets,
      cacheEffectiveness,
      compressionRatio: compressionRatio * 100,
      loadPerformanceScore,
      recommendations,
      bloatIndicators,
    };
  }

  private getEmptyBundleAnalysis(): BundleAnalysis {
    return {
      totalSize: 0,
      sizeByType: {},
      largestAssets: [],
      cacheEffectiveness: 0,
      compressionRatio: 0,
      loadPerformanceScore: 0,
      recommendations: ['Initialize bundle monitoring to get recommendations'],
      bloatIndicators: [],
    };
  }

  private calculateLoadPerformanceScore(): number {
    if (this.bundleMetrics.length === 0) {
      return 0;
    }

    let score = 100;
    const latestMetrics = this.bundleMetrics[this.bundleMetrics.length - 1];

    // Bundle size penalty
    const sizeMB = latestMetrics.totalBundleSize / (1024 * 1024);
    if (sizeMB > 5) {
      score -= (sizeMB - 5) * 10;
    } // Penalty for large bundles
    if (sizeMB > 10) {
      score -= 20;
    } // Additional penalty for very large bundles

    // Load time penalty
    if (latestMetrics.loadTime > 3000) {
      score -= (latestMetrics.loadTime - 3000) / 100;
    }
    if (latestMetrics.loadTime > 5000) {
      score -= 20;
    } // Additional penalty for slow loading

    // Cache effectiveness bonus
    const cacheEffectiveness = this.calculateCacheEffectiveness();
    if (cacheEffectiveness > 80) {
      score += 10;
    } // Bonus for good caching
    else if (cacheEffectiveness < 50) {
      score -= 15;
    } // Penalty for poor caching

    // Compression bonus
    const compressionUsage = this.calculateCompressionUsage();
    if (compressionUsage > 80) {
      score += 5;
    } // Bonus for good compression
    else if (compressionUsage < 30) {
      score -= 10;
    } // Penalty for poor compression

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  private calculateCacheEffectiveness(): number {
    if (this.assetLoadingMetrics.length === 0) {
      return 0;
    }

    const cachedAssets = this.assetLoadingMetrics.filter(a => a.cached).length;
    return (cachedAssets / this.assetLoadingMetrics.length) * 100;
  }

  private calculateCompressionUsage(): number {
    if (this.assetLoadingMetrics.length === 0) {
      return 0;
    }

    const compressedAssets = this.assetLoadingMetrics.filter(
      a => a.compressionType && a.compressionType !== 'none'
    ).length;
    return (compressedAssets / this.assetLoadingMetrics.length) * 100;
  }

  private generateOptimizationRecommendations(): string[] {
    const recommendations: string[] = [];
    const analysis = this.analyzeBundlePerformance();

    // Bundle size recommendations
    if (analysis.totalSize > 10 * 1024 * 1024) {
      // 10MB
      recommendations.push(
        'Consider implementing code splitting to reduce initial bundle size'
      );
      recommendations.push('Review and remove unused dependencies');
    }

    // Cache effectiveness recommendations
    if (analysis.cacheEffectiveness < 70) {
      recommendations.push(
        'Improve asset caching strategy to reduce load times'
      );
      recommendations.push('Implement proper cache headers for static assets');
    }

    // Compression recommendations
    if (analysis.compressionRatio < 50) {
      recommendations.push(
        'Enable gzip/brotli compression for better performance'
      );
      recommendations.push(
        'Optimize image compression and consider modern formats (WebP, AVIF)'
      );
    }

    // Large asset recommendations
    const largeAssets = analysis.largestAssets.filter(a => a.size > 500 * 1024); // 500KB
    if (largeAssets.length > 0) {
      recommendations.push(
        `Optimize large assets: ${largeAssets.map(a => a.name).join(', ')}`
      );
      recommendations.push('Consider lazy loading for non-critical assets');
    }

    // Code splitting recommendations
    const avgChunkSize =
      this.codeSplittingMetrics.length > 0
        ? this.codeSplittingMetrics.reduce((sum, c) => sum + c.chunkSize, 0) /
          this.codeSplittingMetrics.length
        : 0;

    if (avgChunkSize > 1024 * 1024) {
      // 1MB average chunk size
      recommendations.push(
        'Consider more granular code splitting for better loading performance'
      );
    }

    return recommendations;
  }

  private detectBundleBloat(): string[] {
    const bloatIndicators: string[] = [];

    // Check for bundle size growth
    if (this.bundleMetrics.length >= 2) {
      const recent = this.bundleMetrics.slice(-5); // Last 5 measurements
      const first = recent[0];
      const last = recent[recent.length - 1];

      const growthPercent =
        ((last.totalBundleSize - first.totalBundleSize) /
          first.totalBundleSize) *
        100;

      if (growthPercent > 20) {
        bloatIndicators.push(
          `Bundle size grew by ${growthPercent.toFixed(1)}% in recent builds`
        );
      }
    }

    // Check for excessive asset types
    const assetsByType: Record<string, number> = {};
    let totalSize = 0;

    for (const asset of this.assetLoadingMetrics) {
      assetsByType[asset.assetType] =
        (assetsByType[asset.assetType] || 0) + asset.assetSize;
      totalSize += asset.assetSize;
    }

    for (const [type, size] of Object.entries(assetsByType)) {
      const percentage = (size / totalSize) * 100;

      if (type === 'image' && percentage > 60) {
        bloatIndicators.push(
          'Images account for >60% of bundle size - consider optimization'
        );
      } else if (type === 'audio' && percentage > 30) {
        bloatIndicators.push('Audio assets account for >30% of bundle size');
      } else if (type === 'video' && percentage > 40) {
        bloatIndicators.push('Video assets account for >40% of bundle size');
      }
    }

    // Check for duplicate assets
    const assetNames = this.assetLoadingMetrics.map(
      a => a.assetUrl.split('/').pop() || ''
    );
    const duplicates = assetNames.filter(
      (name, index) => assetNames.indexOf(name) !== index
    );

    if (duplicates.length > 0) {
      bloatIndicators.push(
        `Potential duplicate assets detected: ${[...new Set(duplicates)].join(', ')}`
      );
    }

    return bloatIndicators;
  }

  /**
   * Generate asset optimization suggestions
   */
  generateAssetOptimizationSuggestions(): AssetOptimizationSuggestion[] {
    const suggestions: AssetOptimizationSuggestion[] = [];

    // Large uncompressed assets
    const largeAssets = this.assetLoadingMetrics.filter(
      a =>
        a.assetSize > 100 * 1024 &&
        (!a.compressionType || a.compressionType === 'none')
    );

    for (const asset of largeAssets) {
      const estimatedSavings = asset.assetSize * 0.7; // Assume 70% compression

      suggestions.push({
        assetPath: asset.assetUrl,
        currentSize: asset.assetSize,
        estimatedOptimizedSize: asset.assetSize - estimatedSavings,
        optimizationType: 'compression',
        priority: asset.assetSize > 1024 * 1024 ? 'high' : 'medium',
        description: `Enable compression for ${asset.assetType} asset`,
        potentialSavings: estimatedSavings,
      });
    }

    // Large images that could use modern formats
    const largeImages = this.assetLoadingMetrics.filter(
      a => a.assetType === 'image' && a.assetSize > 200 * 1024
    );

    for (const image of largeImages) {
      const estimatedSavings = image.assetSize * 0.4; // Assume 40% savings with WebP

      suggestions.push({
        assetPath: image.assetUrl,
        currentSize: image.assetSize,
        estimatedOptimizedSize: image.assetSize - estimatedSavings,
        optimizationType: 'format_change',
        priority: image.assetSize > 500 * 1024 ? 'high' : 'medium',
        description: 'Convert to modern image format (WebP/AVIF)',
        potentialSavings: estimatedSavings,
      });
    }

    // Assets not loaded from cache
    const uncachedAssets = this.assetLoadingMetrics.filter(
      a => !a.cached && a.assetSize > 50 * 1024
    );

    for (const asset of uncachedAssets.slice(0, 5)) {
      // Top 5
      suggestions.push({
        assetPath: asset.assetUrl,
        currentSize: asset.assetSize,
        estimatedOptimizedSize: asset.assetSize,
        optimizationType: 'caching',
        priority: 'medium',
        description: 'Improve caching strategy for better performance',
        potentialSavings: 0, // Time savings, not size
      });
    }

    return suggestions.sort((a, b) => b.potentialSavings - a.potentialSavings);
  }

  // ===== UTILITY METHODS =====

  private formatBytes(bytes: number): string {
    if (bytes === 0) {
      return '0 Bytes';
    }

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // ===== PUBLIC API =====

  /**
   * Get bundle metrics
   */
  getBundleMetrics(): BundleMetrics[] {
    return [...this.bundleMetrics];
  }

  /**
   * Get asset loading metrics
   */
  getAssetLoadingMetrics(): AssetLoadingMetrics[] {
    return [...this.assetLoadingMetrics];
  }

  /**
   * Get code splitting metrics
   */
  getCodeSplittingMetrics(): CodeSplittingMetrics[] {
    return [...this.codeSplittingMetrics];
  }

  /**
   * Get network resource metrics
   */
  getNetworkResourceMetrics(): NetworkResourceMetrics[] {
    return [...this.networkResourceMetrics];
  }

  /**
   * Get comprehensive bundle analysis
   */
  getBundleAnalysis(): BundleAnalysis {
    return this.analyzeBundlePerformance();
  }

  /**
   * Generate bundle performance report
   */
  generateBundleReport(): string {
    const analysis = this.analyzeBundlePerformance();
    const suggestions = this.generateAssetOptimizationSuggestions();
    const latestBundle = this.bundleMetrics[this.bundleMetrics.length - 1];

    const totalSavings = suggestions.reduce(
      (sum, s) => sum + s.potentialSavings,
      0
    );

    return `
📦 BUNDLE SIZE & ASSET PERFORMANCE REPORT
=========================================

📊 Bundle Overview:
- Total Bundle Size: ${this.formatBytes(analysis.totalSize)}
- JS Bundle: ${this.formatBytes(latestBundle?.jsBundleSize || 0)}
- Assets Bundle: ${this.formatBytes(latestBundle?.assetsBundleSize || 0)}
- Load Performance Score: ${analysis.loadPerformanceScore}/100

🎯 Performance Metrics:
- Cache Effectiveness: ${analysis.cacheEffectiveness.toFixed(1)}%
- Compression Ratio: ${analysis.compressionRatio.toFixed(1)}%
- Bundle Load Time: ${latestBundle?.loadTime || 0}ms

📈 Asset Breakdown:
${Object.entries(analysis.sizeByType)
  .map(([type, size]) => `- ${type}: ${this.formatBytes(size)}`)
  .join('\n')}

🔝 Largest Assets:
${analysis.largestAssets
  .slice(0, 5)
  .map(
    asset => `- ${asset.name} (${asset.type}): ${this.formatBytes(asset.size)}`
  )
  .join('\n')}

💡 Recommendations:
${analysis.recommendations.map(r => `- ${r}`).join('\n')}

⚠️ Bloat Indicators:
${
  analysis.bloatIndicators.length > 0
    ? analysis.bloatIndicators.map(b => `- ${b}`).join('\n')
    : '- No significant bloat detected'
}

🎯 Optimization Opportunities:
- Potential Savings: ${this.formatBytes(totalSavings)}
- Top Suggestions: ${suggestions.slice(0, 3).length}
${suggestions
  .slice(0, 3)
  .map(
    s => `  - ${s.description}: ${this.formatBytes(s.potentialSavings)} savings`
  )
  .join('\n')}

📈 Tracking Stats:
- Bundle Measurements: ${this.bundleMetrics.length}
- Asset Loads Tracked: ${this.assetLoadingMetrics.length}
- Code Splitting Events: ${this.codeSplittingMetrics.length}
- Network Resources: ${this.networkResourceMetrics.length}

Generated: ${new Date().toLocaleString()}
    `.trim();
  }

  /**
   * Stop monitoring and cleanup
   */
  stop(): void {
    this.isMonitoring = false;

    if (this.resourceObserver) {
      this.resourceObserver.disconnect();
      this.resourceObserver = null;
    }

    if (__DEV__) {
      logger.debug('Bundle monitor stopped');
    }
  }

  /**
   * Reset all metrics
   */
  reset(): void {
    this.bundleMetrics = [];
    this.assetLoadingMetrics = [];
    this.codeSplittingMetrics = [];
    this.networkResourceMetrics = [];
    this.assetCache.clear();

    this.bundleSizeBaseline = 0;
    this.loadTimeBaseline = 0;
    this.initialBundleSize = null;

    if (__DEV__) {
      logger.debug('Bundle monitor reset');
    }
  }
}

// Export singleton instance
export const bundleMonitor = new BundleMonitorService();
export default bundleMonitor;
