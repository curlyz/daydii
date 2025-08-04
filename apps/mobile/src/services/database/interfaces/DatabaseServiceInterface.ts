/**
 * Database Service Interface
 *
 * Defines consistent patterns and contracts for all database services
 * ensuring standardized CRUD operations, transactions, and performance monitoring.
 */

// Base interfaces for all database services
export interface DatabaseServiceConfig {
  enableTransactions: boolean;
  enableSyncTracking: boolean;
  enablePerformanceMonitoring: boolean;
  enableCaching: boolean;
  batchSize: number;
  queryTimeout: number;
}

export interface DatabaseServiceMetrics {
  totalQueries: number;
  averageQueryTime: number;
  cacheHitRate: number;
  transactionCount: number;
  errorCount: number;
  lastQueryTime: number;
}

// Generic CRUD interface for entity-based services
export interface IDatabaseService<TEntity, TNewEntity, TEntityId = string> {
  /**
   * Service identification
   */
  readonly serviceName: string;
  readonly tableName: string;

  /**
   * Create a new entity
   */
  create(data: TNewEntity): Promise<TEntity>;

  /**
   * Get entity by ID
   */
  getById(id: TEntityId): Promise<TEntity | null>;

  /**
   * Get all entities for a user
   */
  getUserEntities(userId: string): Promise<TEntity[]>;

  /**
   * Update an entity
   */
  update(id: TEntityId, updates: Partial<TEntity>): Promise<TEntity>;

  /**
   * Delete an entity
   */
  delete(id: TEntityId): Promise<void>;

  /**
   * Check if entity exists
   */
  exists(id: TEntityId): Promise<boolean>;

  /**
   * Get count of entities for a user
   */
  getUserEntityCount(userId: string): Promise<number>;
}

// Extended interface for services with advanced features
export interface IAdvancedDatabaseService<
  TEntity,
  TNewEntity,
  TEntityId = string,
> extends IDatabaseService<TEntity, TNewEntity, TEntityId> {
  /**
   * Batch operations
   */
  createMultiple(data: TNewEntity[]): Promise<TEntity[]>;
  updateMultiple(
    updates: Array<{ id: TEntityId; updates: Partial<TEntity> }>
  ): Promise<TEntity[]>;
  deleteMultiple(ids: TEntityId[]): Promise<void>;

  /**
   * Search and filtering
   */
  search(userId: string, query: string): Promise<TEntity[]>;
  filter(userId: string, filters: Record<string, unknown>): Promise<TEntity[]>;

  /**
   * Pagination
   */
  getPaginated(
    userId: string,
    options: PaginationOptions
  ): Promise<PaginatedResult<TEntity>>;

  /**
   * Statistics and analytics
   */
  getStats(userId: string): Promise<EntityStats>;

  /**
   * Cleanup operations
   */
  cleanup(options?: CleanupOptions): Promise<number>;
}

// Interface for services with caching capabilities
export interface ICachedDatabaseService<TEntity, TNewEntity, TEntityId = string>
  extends IAdvancedDatabaseService<TEntity, TNewEntity, TEntityId> {
  /**
   * Cache management
   */
  invalidateCache(pattern?: string): Promise<void>;
  warmupCache(userId: string): Promise<void>;
  getCacheMetrics(): CacheMetrics;
}

// Interface for services with performance monitoring
export interface IMonitoredDatabaseService<
  TEntity,
  TNewEntity,
  TEntityId = string,
> extends ICachedDatabaseService<TEntity, TNewEntity, TEntityId> {
  /**
   * Performance monitoring
   */
  getMetrics(): DatabaseServiceMetrics;
  resetMetrics(): void;
  enableMonitoring(enabled: boolean): void;
}

// Interface for services with secure operations
export interface ISecureDatabaseService<TEntity, TNewEntity, TEntityId = string>
  extends IMonitoredDatabaseService<TEntity, TNewEntity, TEntityId> {
  /**
   * Encrypted operations
   */
  createSecure(data: TNewEntity, encryptionKey?: string): Promise<TEntity>;
  getByIdSecure(id: TEntityId, decryptionKey?: string): Promise<TEntity | null>;
  updateSecure(
    id: TEntityId,
    updates: Partial<TEntity>,
    encryptionKey?: string
  ): Promise<TEntity>;

  /**
   * Access control
   */
  validateAccess(
    userId: string,
    entityId: TEntityId,
    operation: 'read' | 'write' | 'delete'
  ): Promise<boolean>;

  /**
   * Audit logging
   */
  getAuditLog(entityId: TEntityId): Promise<AuditLogEntry[]>;
}

// Supporting interfaces
export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, unknown>;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface EntityStats {
  total: number;
  active?: number;
  inactive?: number;
  recentActivity?: number;
  [key: string]: unknown;
}

export interface CleanupOptions {
  beforeDate?: Date;
  excludeActive?: boolean;
  dryRun?: boolean;
}

export interface CacheMetrics {
  hitRate: number;
  missRate: number;
  size: number;
  maxSize: number;
  evictions: number;
}

export interface AuditLogEntry {
  id: string;
  entityId: string;
  userId: string;
  operation: string;
  timestamp: number;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

// Transaction interfaces
export interface ITransactionService {
  /**
   * Execute operation within a transaction
   */
  withTransaction<T>(operation: (tx: unknown) => Promise<T>): Promise<T>;

  /**
   * Execute operation with sync tracking
   */
  withSyncTransaction<T>(
    operation: (tx: unknown) => Promise<T>,
    syncMetadata: SyncMetadata
  ): Promise<T>;

  /**
   * Execute batch operations
   */
  withBatchTransaction<T>(
    operations: BatchOperation<T>[],
    batchId?: string
  ): Promise<T[]>;
}

export interface SyncMetadata {
  tableName: string;
  recordId: string;
  action: 'create' | 'update' | 'delete';
  data?: Record<string, unknown>;
}

export interface BatchOperation<T> {
  operation: (tx: unknown) => Promise<T>;
  syncMetadata?: SyncMetadata;
}

// Service-specific interfaces
export interface IAlarmDatabaseService
  extends ISecureDatabaseService<Alarm, NewAlarm, string> {
  // Alarm-specific methods
  getActiveAlarms(userId: string): Promise<Alarm[]>;
  getTodaysAlarms(userId: string): Promise<Alarm[]>;
  getNextAlarm(userId: string): Promise<Alarm | null>;
  toggleAlarm(alarmId: string): Promise<Alarm>;
  updateAlarmMetadata(
    alarmId: string,
    metadata: Partial<Record<string, unknown>>
  ): Promise<Alarm>;
}

export interface IHabitDatabaseService
  extends ISecureDatabaseService<Habit, NewHabit, string> {
  // Habit-specific methods
  getActiveHabits(userId: string): Promise<Habit[]>;
  completeHabit(
    habitId: string,
    completionData?: Record<string, unknown>
  ): Promise<HabitCompletion>;
  getHabitStreak(habitId: string): Promise<number>;
  getHabitCompletions(
    habitId: string,
    fromDate?: Date,
    toDate?: Date
  ): Promise<HabitCompletion[]>;
  getHabitStats(userId: string): Promise<HabitStats>;
}

export interface ISmartAlarmDatabaseService
  extends IMonitoredDatabaseService<SmartAlarm, NewSmartAlarm, string> {
  // Smart alarm-specific methods
  getPendingAlarms(): Promise<SmartAlarm[]>;
  getAlarmsForProfile(profileId: string): Promise<SmartAlarm[]>;
  updateAlarmStatus(alarmId: string, status: string): Promise<SmartAlarm>;
  generateSmartAlarm(
    profileId: string,
    options?: Record<string, unknown>
  ): Promise<SmartAlarm>;
}

// Type definitions for common entities (these would typically be imported from schema)
interface Alarm {
  id: string;
  userId: string;
  title: string;
  time: string;
  enabled: boolean;
  days: number[];
  soundFile: string;
  vibration: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface NewAlarm extends Omit<Alarm, 'id' | 'createdAt' | 'updatedAt'> {
  id?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface Habit {
  id: string;
  userId: string;
  title: string;
  description?: string;
  targetFrequency: 'daily' | 'weekly' | 'monthly';
  reminders?: Record<string, unknown>;
  streak: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NewHabit extends Omit<Habit, 'id' | 'createdAt' | 'updatedAt'> {
  id?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface HabitCompletion {
  id: string;
  habitId: string;
  completedAt: string;
  notes?: string;
  metadata?: Record<string, unknown>;
}

interface SmartAlarm {
  id: string;
  profileId: string;
  scheduledFor: string;
  status: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

interface NewSmartAlarm
  extends Omit<SmartAlarm, 'id' | 'createdAt' | 'updatedAt'> {
  id?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface HabitStats {
  totalHabits: number;
  activeHabits: number;
  totalCompletions: number;
  currentStreaks: number;
  longestStreak: number;
  averageCompletionRate: number;
}

// Factory interface for creating database services
export interface IDatabaseServiceFactory {
  /**
   * Create an alarm service
   */
  createAlarmService(
    type: 'standard' | 'optimized' | 'secure'
  ): IAlarmDatabaseService;

  /**
   * Create a habit service
   */
  createHabitService(
    type: 'standard' | 'optimized' | 'secure'
  ): IHabitDatabaseService;

  /**
   * Create a smart alarm service
   */
  createSmartAlarmService(
    type: 'standard' | 'optimized'
  ): ISmartAlarmDatabaseService;

  /**
   * Create a generic entity service
   */
  createEntityService<TEntity, TNewEntity>(
    tableName: string,
    type: 'standard' | 'optimized' | 'secure'
  ): IDatabaseService<TEntity, TNewEntity>;
}
