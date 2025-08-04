import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { schema } from './schema';
import { logger } from '../services/logger';

// Database configuration
const DATABASE_NAME = 'wakeup.db';

class DatabaseService {
  private static instance: DatabaseService;
  private database: SQLite.SQLiteDatabase | null = null;
  private drizzleDb: ReturnType<typeof drizzle> | null = null;
  private isInitialized = false;

  private constructor() {}

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    try {
      logger.info('Initializing database');

      // Open database with WAL mode for better performance
      this.database = await SQLite.openDatabaseAsync(DATABASE_NAME, {
        enableChangeListener: true, // Required for live queries
      });

      logger.debug('Database opened successfully');

      // Test basic database connectivity first
      await this.database.execAsync('SELECT 1;');
      logger.debug('Database connectivity test passed');

      // Enable WAL mode for better performance (with error handling)
      try {
        await this.database.execAsync('PRAGMA journal_mode = WAL;');
        await this.database.execAsync('PRAGMA foreign_keys = ON;');
        await this.database.execAsync('PRAGMA synchronous = NORMAL;');
        logger.debug('Database PRAGMA settings applied');
      } catch (pragmaError) {
        logger.warn('PRAGMA settings failed, continuing with defaults', {
          error: pragmaError instanceof Error ? pragmaError.message : String(pragmaError)
        });
        // Continue - these are optimizations, not critical
      }

      // Create Drizzle instance
      this.drizzleDb = drizzle(this.database, { schema });
      logger.debug('Drizzle ORM instance created');

      // Run migrations (with retry logic)
      await this.runMigrations();

      // Seed demo data for development (non-critical)
      try {
        await this.seedDemoData();
      } catch (seedError) {
        logger.warn('Demo data seeding failed, continuing', { error: seedError instanceof Error ? seedError.message : String(seedError) });
        // Continue - demo data is not critical
      }

      this.isInitialized = true;
      logger.success('Database initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize database', error);

      // Cleanup on failure
      if (this.database) {
        try {
          await this.database.closeAsync();
        } catch (closeError) {
          logger.warn('Failed to close database during cleanup', { error: closeError instanceof Error ? closeError.message : String(closeError) });
        }
        this.database = null;
        this.drizzleDb = null;
      }

      throw new Error(
        `Database initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private async runMigrations(): Promise<void> {
    const maxRetries = 3;
    let retryCount = 0;

    while (retryCount < maxRetries) {
      try {
        logger.info('Running database migrations', {
          attempt: retryCount + 1,
          maxRetries
        });

        // For now, we'll create tables manually since we don't have migration files yet
        await this.createTables();

        logger.success('Database migrations completed');
        return; // Success - exit retry loop
      } catch (error) {
        retryCount++;
        logger.error(`Migration failed (attempt ${retryCount}/${maxRetries})`, error instanceof Error ? error : new Error(String(error)));

        if (retryCount >= maxRetries) {
          throw new Error(
            `Migration failed after ${maxRetries} attempts: ${error instanceof Error ? error.message : 'Unknown error'}`
          );
        }

        // Wait before retrying (exponential backoff)
        const waitTime = Math.pow(2, retryCount) * 1000; // 2s, 4s, 8s
        logger.info('Retrying migration', { waitTimeMs: waitTime });
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }

  private async createTables(): Promise<void> {
    if (!this.database) {
      throw new Error('Database not initialized');
    }

    const createTableQueries = [
      // Users table
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT,
        avatar TEXT,
        timezone TEXT NOT NULL DEFAULT 'UTC',
        preferences TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Alarms table
      `CREATE TABLE IF NOT EXISTS alarms (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        time TEXT NOT NULL,
        days TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1,
        sound_file TEXT NOT NULL,
        volume REAL NOT NULL DEFAULT 1.0,
        vibrate INTEGER NOT NULL DEFAULT 1,
        snooze_enabled INTEGER NOT NULL DEFAULT 1,
        snooze_duration INTEGER NOT NULL DEFAULT 5,
        gradual_wakeup INTEGER NOT NULL DEFAULT 0,
        is_smart_alarm INTEGER NOT NULL DEFAULT 0,
        metadata TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Activities table
      `CREATE TABLE IF NOT EXISTS activities (
        id TEXT PRIMARY KEY,
        creator_id TEXT REFERENCES users(id),
        title TEXT NOT NULL,
        description TEXT,
        scheduled_time TEXT NOT NULL,
        duration INTEGER NOT NULL DEFAULT 30,
        type TEXT NOT NULL,
        max_participants INTEGER,
        current_participants INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'scheduled',
        is_private INTEGER NOT NULL DEFAULT 0,
        location TEXT,
        tags TEXT,
        metadata TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Participations table
      `CREATE TABLE IF NOT EXISTS participations (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        activity_id TEXT REFERENCES activities(id) ON DELETE CASCADE,
        status TEXT NOT NULL DEFAULT 'joined',
        joined_at TEXT DEFAULT (datetime('now', 'localtime')),
        completed_at TEXT,
        feedback TEXT,
        rating INTEGER
      );`,

      // Habits table
      `CREATE TABLE IF NOT EXISTS habits (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT,
        category TEXT NOT NULL,
        icon TEXT,
        color TEXT NOT NULL DEFAULT '#3B82F6',
        target_frequency TEXT NOT NULL,
        target_count INTEGER NOT NULL DEFAULT 1,
        streak INTEGER NOT NULL DEFAULT 0,
        longest_streak INTEGER NOT NULL DEFAULT 0,
        total_completions INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        reminders TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Habit completions table
      `CREATE TABLE IF NOT EXISTS habit_completions (
        id TEXT PRIMARY KEY,
        habit_id TEXT REFERENCES habits(id) ON DELETE CASCADE,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        completed_at TEXT NOT NULL,
        date TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 1,
        notes TEXT,
        mood INTEGER
      );`,

      // Sleep sessions table
      `CREATE TABLE IF NOT EXISTS sleep_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        bedtime TEXT NOT NULL,
        wake_time TEXT,
        planned_wake_time TEXT,
        sleep_duration INTEGER,
        sleep_quality INTEGER,
        sleep_score REAL,
        interruptions INTEGER NOT NULL DEFAULT 0,
        notes TEXT,
        mood INTEGER,
        metadata TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Notifications table
      `CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        data TEXT,
        scheduled_for TEXT,
        sent_at TEXT,
        read_at TEXT,
        action_taken TEXT,
        priority TEXT NOT NULL DEFAULT 'normal',
        category TEXT,
        is_read INTEGER NOT NULL DEFAULT 0,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Settings table
      `CREATE TABLE IF NOT EXISTS settings (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        category TEXT NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'string',
        is_global INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Sleep profiles table
      `CREATE TABLE IF NOT EXISTS sleep_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        sleep_duration_goal REAL NOT NULL DEFAULT 8.0,
        latest_wake_time_weekday TEXT NOT NULL DEFAULT '08:00',
        latest_wake_time_weekend TEXT NOT NULL DEFAULT '10:00',
        yolo_weekend_mode INTEGER NOT NULL DEFAULT 0,
        avg_sleep_onset REAL NOT NULL DEFAULT 20,
        sleep_debt REAL NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        learning_data TEXT,
        preferences TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Smart alarms table
      `CREATE TABLE IF NOT EXISTS smart_alarms (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        sleep_profile_id TEXT REFERENCES sleep_profiles(id) ON DELETE CASCADE,
        planned_bedtime TEXT NOT NULL,
        actual_bedtime TEXT,
        planned_wake_time TEXT NOT NULL,
        adapted_wake_time TEXT,
        status TEXT NOT NULL DEFAULT 'scheduled',
        alarm_type TEXT NOT NULL DEFAULT 'smart',
        metadata TEXT,
        created_at TEXT DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,

      // Sync status table
      `CREATE TABLE IF NOT EXISTS sync_status (
        id TEXT PRIMARY KEY,
        table_name TEXT NOT NULL,
        record_id TEXT NOT NULL,
        action TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        attempts INTEGER NOT NULL DEFAULT 0,
        last_attempt TEXT,
        error_message TEXT,
        data BLOB,
        created_at TEXT DEFAULT (datetime('now', 'localtime'))
      );`,
    ];

    // Create indexes for better performance
    const createIndexQueries = [
      'CREATE INDEX IF NOT EXISTS idx_alarms_user_id ON alarms(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_alarms_enabled ON alarms(enabled);',
      'CREATE INDEX IF NOT EXISTS idx_activities_creator_id ON activities(creator_id);',
      'CREATE INDEX IF NOT EXISTS idx_activities_scheduled_time ON activities(scheduled_time);',
      'CREATE INDEX IF NOT EXISTS idx_activities_status ON activities(status);',
      'CREATE INDEX IF NOT EXISTS idx_participations_user_id ON participations(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_participations_activity_id ON participations(activity_id);',
      'CREATE INDEX IF NOT EXISTS idx_habits_user_id ON habits(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_habits_active ON habits(is_active);',
      'CREATE INDEX IF NOT EXISTS idx_habit_completions_habit_id ON habit_completions(habit_id);',
      'CREATE INDEX IF NOT EXISTS idx_habit_completions_date ON habit_completions(date);',
      'CREATE INDEX IF NOT EXISTS idx_sleep_sessions_user_id ON sleep_sessions(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_sleep_sessions_bedtime ON sleep_sessions(bedtime);',
      'CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);',
      'CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);',
      'CREATE INDEX IF NOT EXISTS idx_settings_user_id ON settings(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_settings_category_key ON settings(category, key);',
      'CREATE INDEX IF NOT EXISTS idx_sleep_profiles_user_id ON sleep_profiles(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_sleep_profiles_active ON sleep_profiles(is_active);',
      'CREATE INDEX IF NOT EXISTS idx_smart_alarms_user_id ON smart_alarms(user_id);',
      'CREATE INDEX IF NOT EXISTS idx_smart_alarms_profile_id ON smart_alarms(sleep_profile_id);',
      'CREATE INDEX IF NOT EXISTS idx_smart_alarms_status ON smart_alarms(status);',
      'CREATE INDEX IF NOT EXISTS idx_smart_alarms_planned_wake ON smart_alarms(planned_wake_time);',
      'CREATE INDEX IF NOT EXISTS idx_sync_status_table_record ON sync_status(table_name, record_id);',
      'CREATE INDEX IF NOT EXISTS idx_sync_status_status ON sync_status(status);',
    ];

    // Execute all queries
    const allQueries = [...createTableQueries, ...createIndexQueries];

    for (const query of allQueries) {
      await this.database.execAsync(query);
    }

    logger.success('Database tables and indexes created successfully');
  }

  private async seedDemoData(): Promise<void> {
    try {
      if (!this.database) {
        throw new Error('Database not initialized');
      }

      logger.info('Seeding demo data');

      // Check if demo user already exists
      const existingUser = await this.database.getAllAsync(
        'SELECT id FROM users WHERE id = ?',
        ['demo-user-1']
      );

      if (existingUser.length === 0) {
        // Create demo user
        await this.database.runAsync(
          `INSERT INTO users (id, name, email, timezone, created_at, updated_at) 
           VALUES (?, ?, ?, ?, datetime('now', 'localtime'), datetime('now', 'localtime'))`,
          [
            'demo-user-1',
            'Demo User',
            'demo@example.com',
            Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          ]
        );
        logger.success('Demo user created successfully');
      } else {
        logger.debug('Demo user already exists, skipping creation');
      }
    } catch (error) {
      logger.error('Failed to seed demo data', error);
      // Don't throw error here - app should still work without demo data
    }
  }

  getDb(): ReturnType<typeof drizzle> {
    if (!this.drizzleDb || !this.isInitialized) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.drizzleDb;
  }

  getRawDb(): SQLite.SQLiteDatabase {
    if (!this.database || !this.isInitialized) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return this.database;
  }

  async close(): Promise<void> {
    if (this.database) {
      await this.database.closeAsync();
      this.database = null;
      this.drizzleDb = null;
      this.isInitialized = false;
      logger.debug('Database connection closed');
    }
  }

  // Health check method
  async healthCheck(): Promise<boolean> {
    try {
      if (!this.drizzleDb) return false;

      // Simple query to test connection
      await this.database?.execAsync('SELECT 1;');
      return true;
    } catch (error) {
      logger.error('Database health check failed', error);
      return false;
    }
  }

  // Database statistics
  async getStats(): Promise<{
    tables: Array<{ name: string; count: number }>;
    databaseSize: number;
  }> {
    if (!this.database) {
      throw new Error('Database not initialized');
    }

    const tableNames = [
      'users',
      'alarms',
      'sleep_profiles',
      'smart_alarms',
      'activities',
      'participations',
      'habits',
      'habit_completions',
      'sleep_sessions',
      'notifications',
      'settings',
      'sync_status',
    ];

    const tables = [];
    for (const tableName of tableNames) {
      try {
        const result = await this.database.getAllAsync(
          `SELECT COUNT(*) as count FROM ${tableName}`
        );
        tables.push({
          name: tableName,
          count: (result[0] as { count: number })?.count || 0,
        });
      } catch (error) {
        logger.warn('Failed to get count for table', { tableName, error: error.message });
        tables.push({ name: tableName, count: 0 });
      }
    }

    // Get database size (approximate)
    const sizeResult = await this.database.getAllAsync(
      'PRAGMA page_count; PRAGMA page_size;'
    );
    const pageCount =
      (sizeResult[0] as { page_count: number })?.page_count || 0;
    const pageSize = (sizeResult[1] as { page_size: number })?.page_size || 0;
    const databaseSize = pageCount * pageSize;

    return { tables, databaseSize };
  }
}

// Export singleton instance
export const db = DatabaseService.getInstance();

// Export schema for use in components
export { schema };

// Convenience function for components
export const getDb = () => db.getDb();
