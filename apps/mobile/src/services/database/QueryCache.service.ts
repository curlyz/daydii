import { logger } from '../logger';

export interface CacheEntry<T = unknown> {
  data: T;
  timestamp: number;
  ttl: number;
  key: string;
  accessCount: number;
  lastAccessed: number;
}

export interface CacheConfig {
  defaultTTL: number; // milliseconds
  maxEntries: number;
  cleanupInterval: number; // milliseconds
  enableMetrics: boolean;
}

export interface CacheMetrics {
  hits: number;
  misses: number;
  hitRate: number;
  totalEntries: number;
  memoryUsage: number; // estimated bytes
  lastCleanup: Date;
}

/**
 * High-Performance Query Result Caching Service
 *
 * Provides TTL-based caching with intelligent invalidation,
 * memory management, and performance metrics.
 */
export class QueryCacheService {
  private static instance: QueryCacheService;
  private cache = new Map<string, CacheEntry>();
  private metrics: CacheMetrics;
  private config: CacheConfig;
  private cleanupTimer?: NodeJS.Timeout;

  private constructor(config?: Partial<CacheConfig>) {
    this.config = {
      defaultTTL: 5 * 60 * 1000, // 5 minutes default
      maxEntries: 500,
      cleanupInterval: 60 * 1000, // 1 minute
      enableMetrics: true,
      ...config,
    };

    this.metrics = {
      hits: 0,
      misses: 0,
      hitRate: 0,
      totalEntries: 0,
      memoryUsage: 0,
      lastCleanup: new Date(),
    };

    this.startCleanupTimer();
  }

  static getInstance(config?: Partial<CacheConfig>): QueryCacheService {
    if (!QueryCacheService.instance) {
      QueryCacheService.instance = new QueryCacheService(config);
    }
    return QueryCacheService.instance;
  }

  /**
   * Get cached data or execute query if cache miss
   */
  async getOrExecute<T>(
    key: string,
    queryExecutor: () => Promise<T>,
    options?: {
      ttl?: number;
      forceRefresh?: boolean;
      tags?: string[];
    }
  ): Promise<T> {
    const cacheKey = this.normalizeKey(key);
    const now = Date.now();

    // Check for force refresh
    if (options?.forceRefresh) {
      return await this.executeAndCache(cacheKey, queryExecutor, options);
    }

    // Check cache
    const cached = this.cache.get(cacheKey);

    if (cached && now - cached.timestamp < cached.ttl) {
      // Cache hit
      cached.accessCount++;
      cached.lastAccessed = now;
      this.recordHit();

      if (__DEV__) {
        logger.debug('Cache hit', {
          key: cacheKey,
          age: `${((now - cached.timestamp) / 1000).toFixed(1)}s`,
          accessCount: cached.accessCount,
        });
      }

      return cached.data as T;
    }

    // Cache miss - execute query and cache result
    this.recordMiss();
    return await this.executeAndCache(cacheKey, queryExecutor, options);
  }

  /**
   * Store data in cache with TTL
   */
  set<T>(key: string, data: T, ttl?: number): void {
    const cacheKey = this.normalizeKey(key);
    const now = Date.now();

    const entry: CacheEntry<T> = {
      data,
      timestamp: now,
      ttl: ttl || this.config.defaultTTL,
      key: cacheKey,
      accessCount: 0,
      lastAccessed: now,
    };

    this.cache.set(cacheKey, entry);
    this.updateMetrics();

    if (__DEV__) {
      logger.debug('Cache set', {
        key: cacheKey,
        ttl: `${((ttl || this.config.defaultTTL) / 1000).toFixed(1)}s`,
        size: this.cache.size,
      });
    }
  }

  /**
   * Get cached data without executing fallback
   */
  get<T>(key: string): T | null {
    const cacheKey = this.normalizeKey(key);
    const now = Date.now();
    const cached = this.cache.get(cacheKey);

    if (cached && now - cached.timestamp < cached.ttl) {
      cached.accessCount++;
      cached.lastAccessed = now;
      this.recordHit();
      return cached.data as T;
    }

    if (cached) {
      // Expired entry
      this.cache.delete(cacheKey);
      this.updateMetrics();
    }

    this.recordMiss();
    return null;
  }

  /**
   * Remove specific cache entry
   */
  delete(key: string): boolean {
    const cacheKey = this.normalizeKey(key);
    const deleted = this.cache.delete(cacheKey);

    if (deleted) {
      this.updateMetrics();
      if (__DEV__) {
        logger.debug('Cache delete', { key: cacheKey });
      }
    }

    return deleted;
  }

  /**
   * Invalidate cache entries by pattern or tags
   */
  invalidate(pattern?: string | RegExp, tags?: string[]): number {
    let deletedCount = 0;
    const keysToDelete: string[] = [];

    if (pattern) {
      const regex =
        typeof pattern === 'string'
          ? new RegExp(pattern.replace(/\*/g, '.*'))
          : pattern;

      for (const key of this.cache.keys()) {
        if (regex.test(key)) {
          keysToDelete.push(key);
        }
      }
    }

    if (tags && tags.length > 0) {
      // For tag-based invalidation, we'd need to store tags with cache entries
      // This is a simplified version - in production, you'd implement proper tag tracking
      logger.warn('Tag-based cache invalidation not fully implemented', {
        tags,
      });
    }

    // Delete identified keys
    keysToDelete.forEach(key => {
      if (this.cache.delete(key)) {
        deletedCount++;
      }
    });

    if (deletedCount > 0) {
      this.updateMetrics();
      logger.info('Cache invalidation completed', {
        pattern: pattern?.toString(),
        deletedCount,
        remainingEntries: this.cache.size,
      });
    }

    return deletedCount;
  }

  /**
   * Clear all cache entries
   */
  clear(): void {
    const entriesCleared = this.cache.size;
    this.cache.clear();
    this.updateMetrics();

    logger.info('Cache cleared', { entriesCleared });
  }

  /**
   * Get cache performance metrics
   */
  getMetrics(): CacheMetrics {
    this.updateMetrics();
    return { ...this.metrics };
  }

  /**
   * Get cache statistics for monitoring
   */
  getStats(): {
    size: number;
    hitRate: number;
    topKeys: Array<{ key: string; accessCount: number; age: number }>;
    memoryPressure: boolean;
  } {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());

    // Get top accessed keys
    const topKeys = entries
      .map(([key, entry]) => ({
        key,
        accessCount: entry.accessCount,
        age: (now - entry.timestamp) / 1000,
      }))
      .sort((a, b) => b.accessCount - a.accessCount)
      .slice(0, 10);

    const memoryPressure = this.cache.size > this.config.maxEntries * 0.8;

    return {
      size: this.cache.size,
      hitRate: this.metrics.hitRate,
      topKeys,
      memoryPressure,
    };
  }

  /**
   * Warm up cache with commonly accessed data
   */
  async warmup(
    warmupQueries: Array<{
      key: string;
      executor: () => Promise<unknown>;
      ttl?: number;
    }>
  ): Promise<void> {
    logger.info('Starting cache warmup', { queryCount: warmupQueries.length });

    const results = await Promise.allSettled(
      warmupQueries.map(async ({ key, executor, ttl }) => {
        try {
          const data = await executor();
          this.set(key, data, ttl);
          return { key, success: true };
        } catch (error) {
          logger.warn('Cache warmup query failed', { key, error });
          return { key, success: false, error };
        }
      })
    );

    const successful = results.filter(
      r => r.status === 'fulfilled' && r.value.success
    ).length;
    const failed = results.length - successful;

    logger.info('Cache warmup completed', {
      successful,
      failed,
      cacheSize: this.cache.size,
    });
  }

  /**
   * Private helper methods
   */
  private async executeAndCache<T>(
    key: string,
    queryExecutor: () => Promise<T>,
    options?: { ttl?: number; tags?: string[] }
  ): Promise<T> {
    try {
      const startTime = performance.now();
      const data = await queryExecutor();
      const executionTime = performance.now() - startTime;

      // Cache the result
      this.set(key, data, options?.ttl);

      if (__DEV__) {
        logger.debug('Query executed and cached', {
          key,
          executionTime: `${executionTime.toFixed(2)}ms`,
          dataSize: this.estimateSize(data),
        });
      }

      return data;
    } catch (error) {
      logger.error('Query execution failed', { key, error });
      throw error;
    }
  }

  private normalizeKey(key: string): string {
    // Normalize cache keys to prevent duplication
    return key.toLowerCase().trim();
  }

  private recordHit(): void {
    if (this.config.enableMetrics) {
      this.metrics.hits++;
      this.updateHitRate();
    }
  }

  private recordMiss(): void {
    if (this.config.enableMetrics) {
      this.metrics.misses++;
      this.updateHitRate();
    }
  }

  private updateHitRate(): void {
    const total = this.metrics.hits + this.metrics.misses;
    this.metrics.hitRate = total > 0 ? (this.metrics.hits / total) * 100 : 0;
  }

  private updateMetrics(): void {
    this.metrics.totalEntries = this.cache.size;
    this.metrics.memoryUsage = this.estimateMemoryUsage();
  }

  private estimateMemoryUsage(): number {
    // Rough estimation of memory usage
    let totalSize = 0;
    for (const entry of this.cache.values()) {
      totalSize += this.estimateSize(entry);
    }
    return totalSize;
  }

  private estimateSize(obj: unknown): number {
    // Simple size estimation - in production, use a proper library
    try {
      return JSON.stringify(obj).length * 2; // Rough Unicode byte estimate
    } catch {
      return 100; // Fallback estimate
    }
  }

  private startCleanupTimer(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval);
  }

  private cleanup(): void {
    const now = Date.now();
    let expiredCount = 0;
    let evictedCount = 0;

    // Remove expired entries
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp >= entry.ttl) {
        this.cache.delete(key);
        expiredCount++;
      }
    }

    // Evict least recently used entries if over capacity
    if (this.cache.size > this.config.maxEntries) {
      const entries = Array.from(this.cache.entries()).sort(
        ([, a], [, b]) => a.lastAccessed - b.lastAccessed
      );

      const entriesToEvict = this.cache.size - this.config.maxEntries;
      for (let i = 0; i < entriesToEvict; i++) {
        const [key] = entries[i];
        this.cache.delete(key);
        evictedCount++;
      }
    }

    this.updateMetrics();
    this.metrics.lastCleanup = new Date();

    if (__DEV__ && (expiredCount > 0 || evictedCount > 0)) {
      logger.debug('Cache cleanup completed', {
        expired: expiredCount,
        evicted: evictedCount,
        remaining: this.cache.size,
      });
    }
  }

  /**
   * Cleanup on service destruction
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
    }
    this.clear();
  }
}

// Export singleton instance with production-optimized config
export const queryCacheService = QueryCacheService.getInstance({
  defaultTTL: 5 * 60 * 1000, // 5 minutes
  maxEntries: 1000,
  cleanupInterval: 2 * 60 * 1000, // 2 minutes
  enableMetrics: true,
});
