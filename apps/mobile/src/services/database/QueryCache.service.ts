import { logger } from '../logger';
import { analytics } from '../analytics';

export interface CacheEntry<T> {
  key: string;
  data: T;
  timestamp: number;
  ttl: number;
  hitCount: number;
  lastAccessed: number;
}

export interface CacheMetrics {
  totalEntries: number;
  hitCount: number;
  missCount: number;
  hitRate: number;
  memoryUsage: number;
  evictionCount: number;
  oldestEntry?: number;
  newestEntry?: number;
}

export interface CacheConfig {
  maxEntries?: number;
  defaultTtl?: number;
  cleanupInterval?: number;
  memoryThreshold?: number; // MB
}

/**
 * QueryCache - Intelligent TTL-based caching system with automatic invalidation
 * Optimized for database query results with memory management
 */
export class QueryCache {
  private static instance: QueryCache;
  private cache = new Map<string, CacheEntry<any>>();
  private metrics: CacheMetrics = {
    totalEntries: 0,
    hitCount: 0,
    missCount: 0,
    hitRate: 0,
    memoryUsage: 0,
    evictionCount: 0,
  };
  
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly config: Required<CacheConfig>;

  private constructor(config: CacheConfig = {}) {
    this.config = {
      maxEntries: config.maxEntries || 1000,
      defaultTtl: config.defaultTtl || 5 * 60 * 1000, // 5 minutes
      cleanupInterval: config.cleanupInterval || 60 * 1000, // 1 minute
      memoryThreshold: config.memoryThreshold || 50, // 50MB
    };

    this.startCleanupTimer();
  }

  static getInstance(config?: CacheConfig): QueryCache {
    if (!QueryCache.instance) {
      QueryCache.instance = new QueryCache(config);
    }
    return QueryCache.instance;
  }

  /**
   * Get cached value or execute function and cache result
   */
  async getOrExecute<T>(
    key: string,
    executeFn: () => Promise<T>,
    options?: {
      ttl?: number;
      force?: boolean;
    }
  ): Promise<T> {
    const ttl = options?.ttl || this.config.defaultTtl;
    const force = options?.force || false;

    // Check cache first (unless forced)
    if (!force) {
      const cached = this.get<T>(key);
      if (cached !== null) {
        return cached;
      }
    }

    try {
      // Execute function and cache result
      const result = await executeFn();
      this.set(key, result, ttl);
      return result;
    } catch (error) {
      // Don't cache errors, but log them
      logger.warn('Query cache execution failed', {
        key,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  }

  /**
   * Get cached value
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.metrics.missCount++;
      this.updateHitRate();
      return null;
    }

    // Check if expired
    if (Date.now() > entry.timestamp + entry.ttl) {
      this.cache.delete(key);
      this.metrics.missCount++;
      this.updateHitRate();
      return null;
    }

    // Update access statistics
    entry.hitCount++;
    entry.lastAccessed = Date.now();
    this.metrics.hitCount++;
    this.updateHitRate();

    logger.debug('Cache hit', { key, hitCount: entry.hitCount });

    return entry.data;
  }

  /**
   * Set cached value
   */
  set<T>(key: string, data: T, ttl?: number): void {
    const actualTtl = ttl || this.config.defaultTtl;
    const now = Date.now();

    // Create cache entry
    const entry: CacheEntry<T> = {
      key,
      data,
      timestamp: now,
      ttl: actualTtl,
      hitCount: 0,
      lastAccessed: now,
    };

    // Check if we need to evict entries
    if (this.cache.size >= this.config.maxEntries) {
      this.evictOldestEntries(Math.floor(this.config.maxEntries * 0.1)); // Evict 10%
    }

    this.cache.set(key, entry);
    this.updateMetrics();

    logger.debug('Cache set', { 
      key, 
      ttl: actualTtl, 
      size: this.cache.size 
    });

    // Track cache usage
    analytics.track('query_cache_set', {
      cache_key: key,
      ttl: actualTtl,
      cache_size: this.cache.size,
    });
  }

  /**
   * Delete cached value
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.updateMetrics();
      logger.debug('Cache delete', { key });
    }
    return deleted;
  }

  /**
   * Clear cache with optional pattern matching
   */
  clear(pattern?: string): number {
    let clearedCount = 0;

    if (pattern) {
      const regex = new RegExp(pattern);
      for (const [key] of this.cache) {
        if (regex.test(key)) {
          this.cache.delete(key);
          clearedCount++;
        }
      }
    } else {
      clearedCount = this.cache.size;
      this.cache.clear();
    }

    this.updateMetrics();
    
    logger.info('Cache cleared', { 
      pattern, 
      clearedCount, 
      remainingSize: this.cache.size 
    });

    analytics.track('query_cache_cleared', {
      pattern,
      cleared_count: clearedCount,
      remaining_size: this.cache.size,
    });

    return clearedCount;
  }

  /**
   * Invalidate cache entries by pattern
   */
  invalidate(pattern: string): number {
    return this.clear(pattern);
  }

  /**
   * Get current cache metrics
   */
  getMetrics(): CacheMetrics {
    this.updateMetrics();
    return { ...this.metrics };
  }

  /**
   * Get cache entries (for debugging)
   */
  getEntries(): Array<{ key: string; timestamp: number; ttl: number; hitCount: number }> {
    return Array.from(this.cache.values()).map(entry => ({
      key: entry.key,
      timestamp: entry.timestamp,
      ttl: entry.ttl,
      hitCount: entry.hitCount,
    }));
  }

  /**
   * Get cache size information
   */
  getSizeInfo(): {
    entryCount: number;
    estimatedMemoryMB: number;
    maxEntries: number;
    utilizationPercent: number;
  } {
    const entryCount = this.cache.size;
    const estimatedMemoryMB = this.estimateMemoryUsage();
    
    return {
      entryCount,
      estimatedMemoryMB,
      maxEntries: this.config.maxEntries,
      utilizationPercent: (entryCount / this.config.maxEntries) * 100,
    };
  }

  /**
   * Perform cache cleanup - remove expired entries
   */
  cleanup(): number {
    const now = Date.now();
    let removedCount = 0;

    for (const [key, entry] of this.cache) {
      if (now > entry.timestamp + entry.ttl) {
        this.cache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      this.updateMetrics();
      logger.debug('Cache cleanup completed', { 
        removedCount, 
        remainingSize: this.cache.size 
      });
    }

    return removedCount;
  }

  /**
   * Warm cache with data
   */
  async warmCache(entries: Array<{
    key: string;
    executeFn: () => Promise<any>;
    ttl?: number;
  }>): Promise<void> {
    logger.info('Warming cache', { entryCount: entries.length });

    const promises = entries.map(async ({ key, executeFn, ttl }) => {
      try {
        const data = await executeFn();
        this.set(key, data, ttl);
      } catch (error) {
        logger.warn('Cache warming failed for key', { 
          key, 
          error: error instanceof Error ? error.message : String(error) 
        });
      }
    });

    await Promise.allSettled(promises);
    
    logger.info('Cache warming completed', { 
      cacheSize: this.cache.size 
    });
  }

  /**
   * Update hit rate calculation
   */
  private updateHitRate(): void {
    const total = this.metrics.hitCount + this.metrics.missCount;
    this.metrics.hitRate = total > 0 ? (this.metrics.hitCount / total) * 100 : 0;
  }

  /**
   * Update cache metrics
   */
  private updateMetrics(): void {
    this.metrics.totalEntries = this.cache.size;
    this.metrics.memoryUsage = this.estimateMemoryUsage();
    
    // Find oldest and newest entries
    let oldest: number | undefined;
    let newest: number | undefined;
    
    for (const entry of this.cache.values()) {
      if (!oldest || entry.timestamp < oldest) {
        oldest = entry.timestamp;
      }
      if (!newest || entry.timestamp > newest) {
        newest = entry.timestamp;
      }
    }
    
    this.metrics.oldestEntry = oldest;
    this.metrics.newestEntry = newest;
  }

  /**
   * Estimate memory usage (rough calculation)
   */
  private estimateMemoryUsage(): number {
    let totalSize = 0;
    
    for (const entry of this.cache.values()) {
      // Rough estimation: key + metadata + JSON serialized data
      const keySize = entry.key.length * 2; // Unicode characters
      const metadataSize = 200; // Rough estimate for entry metadata
      const dataSize = JSON.stringify(entry.data).length * 2;
      
      totalSize += keySize + metadataSize + dataSize;
    }
    
    return totalSize / (1024 * 1024); // Convert to MB
  }

  /**
   * Evict oldest entries based on least recently used
   */
  private evictOldestEntries(count: number): void {
    const entries = Array.from(this.cache.entries());
    
    // Sort by last accessed time (oldest first)
    entries.sort(([, a], [, b]) => a.lastAccessed - b.lastAccessed);
    
    for (let i = 0; i < Math.min(count, entries.length); i++) {
      const [key] = entries[i];
      this.cache.delete(key);
      this.metrics.evictionCount++;
    }
    
    logger.debug('Evicted cache entries', { 
      evictedCount: Math.min(count, entries.length),
      remainingSize: this.cache.size 
    });
  }

  /**
   * Start automatic cleanup timer
   */
  private startCleanupTimer(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
      
      // Check memory usage and evict if necessary
      const memoryUsage = this.estimateMemoryUsage();
      if (memoryUsage > this.config.memoryThreshold) {
        const evictCount = Math.floor(this.cache.size * 0.2); // Evict 20%
        this.evictOldestEntries(evictCount);
        
        logger.warn('Memory threshold exceeded, evicted entries', {
          memoryUsageMB: memoryUsage,
          thresholdMB: this.config.memoryThreshold,
          evictedCount: evictCount,
        });
      }
    }, this.config.cleanupInterval);
  }

  /**
   * Stop cleanup timer
   */
  private stopCleanupTimer(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Shutdown cache gracefully
   */
  shutdown(): void {
    this.stopCleanupTimer();
    this.cache.clear();
    this.updateMetrics();
    
    logger.info('Query cache shutdown completed');
  }
}

/**
 * Export singleton instance with default configuration
 */
export const queryCacheService = QueryCache.getInstance({
  maxEntries: 1000,
  defaultTtl: 5 * 60 * 1000, // 5 minutes
  cleanupInterval: 60 * 1000, // 1 minute
  memoryThreshold: 50, // 50MB
});