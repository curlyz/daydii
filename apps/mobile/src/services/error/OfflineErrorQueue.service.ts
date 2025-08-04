/**
 * Offline Error Queue Service
 * Handles error collection, storage, and synchronization when offline
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { logger } from '@/services/logger';
import {
  AppError,
  ErrorCategory,
  ErrorSeverity,
  ErrorFactory,
} from '@/types/errors';

interface QueuedError {
  id: string;
  error: AppError;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
  context: Record<string, unknown>;
}

interface ErrorQueueConfig {
  maxQueueSize: number;
  maxRetries: number;
  retryDelay: number;
  syncInterval: number;
  enableCompression: boolean;
}

const DEFAULT_CONFIG: ErrorQueueConfig = {
  maxQueueSize: 100,
  maxRetries: 3,
  retryDelay: 5000,
  syncInterval: 30000, // 30 seconds
  enableCompression: true,
};

const STORAGE_KEY = '@error_queue';
const PROCESSED_ERRORS_KEY = '@processed_errors';

export class OfflineErrorQueueService {
  private static instance: OfflineErrorQueueService;
  private queue: QueuedError[] = [];
  private isOnline = true;
  private syncTimer: NodeJS.Timeout | null = null;
  private config: ErrorQueueConfig;

  private constructor(config: Partial<ErrorQueueConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.initialize();
  }

  static getInstance(
    config?: Partial<ErrorQueueConfig>
  ): OfflineErrorQueueService {
    if (!OfflineErrorQueueService.instance) {
      OfflineErrorQueueService.instance = new OfflineErrorQueueService(config);
    }
    return OfflineErrorQueueService.instance;
  }

  private async initialize(): Promise<void> {
    try {
      // Load existing queue from storage
      await this.loadQueue();

      // Set up network monitoring
      NetInfo.addEventListener(this.handleNetworkChange);

      // Get initial network state
      const networkState = await NetInfo.fetch();
      this.handleNetworkChange(networkState);

      // Start sync timer
      this.startSyncTimer();

      logger.info('Offline error queue initialized', {
        queue_size: this.queue.length,
        is_online: this.isOnline,
      });
    } catch (error) {
      logger.error('Failed to initialize offline error queue', error);
    }
  }

  private handleNetworkChange = (state: NetInfoState): void => {
    const wasOnline = this.isOnline;
    this.isOnline = state.isConnected ?? false;

    if (!wasOnline && this.isOnline) {
      logger.info('Network connectivity restored, syncing error queue', {
        queue_size: this.queue.length,
      });
      this.syncQueue();
    } else if (wasOnline && !this.isOnline) {
      logger.info('Network connectivity lost, queuing errors offline');
    }
  };

  /**
   * Add an error to the queue
   */
  async addError(
    error: AppError,
    context: Record<string, unknown> = {},
    options: {
      maxRetries?: number;
      skipIfOffline?: boolean;
    } = {}
  ): Promise<void> {
    try {
      // If online and not explicitly queuing, try to send immediately
      if (this.isOnline && !options.skipIfOffline) {
        try {
          await this.sendError(error, context);
          return;
        } catch (sendError) {
          logger.warn(
            'Failed to send error immediately, queuing for later',
            sendError
          );
        }
      }

      const queuedError: QueuedError = {
        id: this.generateId(),
        error,
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: options.maxRetries ?? this.config.maxRetries,
        context,
      };

      // Add to queue
      this.queue.push(queuedError);

      // Enforce queue size limit
      if (this.queue.length > this.config.maxQueueSize) {
        const removed = this.queue.shift();
        logger.warn('Error queue full, removing oldest error', {
          removed_error_id: removed?.id,
          queue_size: this.queue.length,
        });
      }

      // Save queue to storage
      await this.saveQueue();

      logger.info('Error queued for offline sync', {
        error_id: queuedError.id,
        error_category: error.category,
        queue_size: this.queue.length,
        is_online: this.isOnline,
      });
    } catch (queueError) {
      logger.error('Failed to queue error', queueError, {
        original_error_category: error.category,
      });
    }
  }

  /**
   * Sync queued errors when online
   */
  private async syncQueue(): Promise<void> {
    if (!this.isOnline || this.queue.length === 0) {
      return;
    }

    logger.info('Starting error queue sync', {
      queue_size: this.queue.length,
    });

    const errorsToSync = [...this.queue];
    let successCount = 0;
    let failureCount = 0;

    for (const queuedError of errorsToSync) {
      try {
        await this.sendError(queuedError.error, queuedError.context);

        // Remove from queue on success
        this.queue = this.queue.filter(e => e.id !== queuedError.id);
        successCount++;

        // Track processed errors to avoid duplicates
        await this.markAsProcessed(queuedError.id);
      } catch (error) {
        queuedError.retryCount++;
        failureCount++;

        // Remove from queue if max retries exceeded
        if (queuedError.retryCount >= queuedError.maxRetries) {
          this.queue = this.queue.filter(e => e.id !== queuedError.id);

          logger.warn('Error removed from queue after max retries', {
            error_id: queuedError.id,
            retry_count: queuedError.retryCount,
            max_retries: queuedError.maxRetries,
          });
        }
      }
    }

    // Save updated queue
    await this.saveQueue();

    logger.info('Error queue sync completed', {
      success_count: successCount,
      failure_count: failureCount,
      remaining_queue_size: this.queue.length,
    });
  }

  /**
   * Send a single error to the reporting service
   */
  private async sendError(
    error: AppError,
    context: Record<string, unknown>
  ): Promise<void> {
    // This would integrate with your actual error reporting service
    // For now, we'll use the logger which integrates with PostHog

    logger.error('Offline queued error', error, {
      ...context,
      queued_error: true,
      sync_timestamp: Date.now(),
    });

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  /**
   * Load queue from persistent storage
   */
  private async loadQueue(): Promise<void> {
    try {
      const queueData = await AsyncStorage.getItem(STORAGE_KEY);
      if (queueData) {
        const parsedQueue = JSON.parse(queueData) as QueuedError[];

        // Convert plain objects back to AppError instances
        this.queue = parsedQueue.map(item => ({
          ...item,
          error: this.deserializeError(item.error),
        }));

        logger.debug('Loaded error queue from storage', {
          queue_size: this.queue.length,
        });
      }
    } catch (error) {
      logger.error('Failed to load error queue from storage', error);
      this.queue = [];
    }
  }

  /**
   * Save queue to persistent storage
   */
  private async saveQueue(): Promise<void> {
    try {
      const serializedQueue = this.queue.map(item => ({
        ...item,
        error: this.serializeError(item.error),
      }));

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(serializedQueue));
    } catch (error) {
      logger.error('Failed to save error queue to storage', error);
    }
  }

  /**
   * Serialize AppError for storage
   */
  private serializeError(error: AppError): Record<string, unknown> {
    return {
      name: error.name,
      message: error.message,
      category: error.category,
      severity: error.severity,
      userMessage: error.userMessage,
      recoveryAction: error.recoveryAction,
      metadata: error.metadata,
      timestamp: error.timestamp.toISOString(),
      component: error.component,
      userId: error.userId,
      isRetryable: error.isRetryable,
      stack: error.stack,
    };
  }

  /**
   * Deserialize AppError from storage
   */
  private deserializeError(data: Record<string, unknown>): AppError {
    const error = new AppError(
      data.message,
      data.category,
      data.severity,
      data.userMessage,
      data.recoveryAction,
      data.metadata,
      {
        component: data.component,
        userId: data.userId,
        isRetryable: data.isRetryable,
      }
    );

    // Restore timestamp
    error.timestamp = new Date(data.timestamp);

    return error;
  }

  /**
   * Mark error as processed to avoid duplicates
   */
  private async markAsProcessed(errorId: string): Promise<void> {
    try {
      const processedData = await AsyncStorage.getItem(PROCESSED_ERRORS_KEY);
      const processed = processedData ? JSON.parse(processedData) : [];

      processed.push({
        id: errorId,
        processedAt: Date.now(),
      });

      // Keep only recent processed errors (last 24 hours)
      const cutoff = Date.now() - 24 * 60 * 60 * 1000;
      const filtered = processed.filter(
        (item: { processedAt?: number }) => (item.processedAt || 0) > cutoff
      );

      await AsyncStorage.setItem(
        PROCESSED_ERRORS_KEY,
        JSON.stringify(filtered)
      );
    } catch (error) {
      logger.warn('Failed to mark error as processed', error);
    }
  }

  /**
   * Start periodic sync timer
   */
  private startSyncTimer(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
    }

    this.syncTimer = setInterval(() => {
      this.syncQueue();
    }, this.config.syncInterval);
  }

  /**
   * Generate unique ID for queued errors
   */
  private generateId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get current queue status
   */
  getQueueStatus(): {
    size: number;
    isOnline: boolean;
    oldestError?: Date;
    config: ErrorQueueConfig;
  } {
    const oldestError =
      this.queue.length > 0
        ? new Date(Math.min(...this.queue.map(e => e.timestamp)))
        : undefined;

    return {
      size: this.queue.length,
      isOnline: this.isOnline,
      oldestError,
      config: this.config,
    };
  }

  /**
   * Clear all queued errors
   */
  async clearQueue(): Promise<void> {
    this.queue = [];
    await this.saveQueue();

    logger.info('Error queue cleared');
  }

  /**
   * Force sync attempt (regardless of network status)
   */
  async forcSync(): Promise<void> {
    logger.info('Force syncing error queue');
    await this.syncQueue();
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }

    // Save current queue state
    this.saveQueue();

    logger.info('Offline error queue service destroyed');
  }
}

// Export singleton instance
export const offlineErrorQueue = OfflineErrorQueueService.getInstance();
export default offlineErrorQueue;
