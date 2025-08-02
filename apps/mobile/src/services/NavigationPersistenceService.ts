import { db } from '../db/database';

// Navigation preferences interface  
export interface NavigationPreferences {
  startScreen: number;
  hapticEnabled: boolean;
  swipeSensitivity: number;
  autoSaveScrollPosition: boolean;
  rememberLastScreen: boolean;
}

// Screen scroll state
export interface ScreenScrollState {
  screenIndex: number;
  scrollY: number;
  lastUpdated: Date;
}

// Navigation session for analytics
export interface NavigationSession {
  id?: number;
  sessionStart: Date;
  sessionEnd?: Date;
  lastScreen?: number;
  totalSwipes: number;
  totalScreensVisited: number;
}

// Screen visit for detailed analytics
export interface ScreenVisit {
  id?: number;
  sessionId?: number;
  screenIndex: number;
  visitStart: Date;
  visitEnd?: Date;
  timeSpentSeconds: number;
  swipesFromScreen: number;
}

/**
 * Navigation persistence service using SQLite
 * Much better than AsyncStorage for structured data
 */
class NavigationPersistenceService {
  private currentSessionId: number | null = null;
  private currentVisitId: number | null = null;
  
  // =====================
  // Session Management
  // =====================
  
  /**
   * Start a new navigation session
   */
  async startSession(): Promise<number> {
    try {
      const result = await db.execute(`
        INSERT INTO navigation_sessions (session_start, total_swipes, total_screens_visited)
        VALUES (datetime('now'), 0, 0)
      `);
      
      this.currentSessionId = result.lastInsertRowId as number;
      console.log(`Started navigation session ${this.currentSessionId}`);
      return this.currentSessionId;
    } catch (error) {
      console.error('Failed to start session:', error);
      throw error;
    }
  }
  
  /**
   * End current navigation session
   */
  async endSession(): Promise<void> {
    if (!this.currentSessionId) return;
    
    try {
      await db.execute(`
        UPDATE navigation_sessions 
        SET session_end = datetime('now')
        WHERE id = ?
      `, [this.currentSessionId]);
      
      console.log(`Ended navigation session ${this.currentSessionId}`);
      this.currentSessionId = null;
    } catch (error) {
      console.error('Failed to end session:', error);
    }
  }

  // =====================
  // Last Screen Methods
  // =====================

  /**
   * Save the last visited screen index
   */
  async saveLastScreen(screenIndex: number): Promise<void> {
    try {
      await db.execute(`
        INSERT OR REPLACE INTO last_screen_state (id, screen_index, last_updated)
        VALUES (1, ?, datetime('now'))
      `, [screenIndex]);
    } catch (error) {
      console.error('Failed to save last screen:', error);
      throw error;
    }
  }

  /**
   * Get the last visited screen index
   */
  async getLastScreen(): Promise<number> {
    try {
      const result = await db.getFirst(`
        SELECT screen_index FROM last_screen_state WHERE id = 1
      `);
      
      if (result && typeof result.screen_index === 'number') {
        return result.screen_index;
      }
      
      // Fallback to preferences default
      const preferences = await this.getNavigationPreferences();
      return preferences.startScreen;
    } catch (error) {
      console.error('Failed to get last screen:', error);
      return 2; // Default to Habit screen
    }
  }

  // ===============================
  // Navigation Preferences Methods
  // ===============================

  /**
   * Save navigation preferences (upsert)
   */
  async saveNavigationPreferences(preferences: Partial<NavigationPreferences>): Promise<void> {
    try {
      // First get current preferences
      const current = await this.getNavigationPreferences();
      const updated = { ...current, ...preferences };
      
      await db.execute(`
        INSERT OR REPLACE INTO navigation_preferences (
          id, start_screen, haptic_enabled, swipe_sensitivity, 
          auto_save_scroll_position, remember_last_screen
        ) VALUES (1, ?, ?, ?, ?, ?)
      `, [
        updated.startScreen,
        updated.hapticEnabled ? 1 : 0,
        updated.swipeSensitivity,
        updated.autoSaveScrollPosition ? 1 : 0,
        updated.rememberLastScreen ? 1 : 0
      ]);
    } catch (error) {
      console.error('Failed to save preferences:', error);
      throw error;
    }
  }

  /**
   * Get navigation preferences
   */
  async getNavigationPreferences(): Promise<NavigationPreferences> {
    try {
      const result = await db.getFirst(`
        SELECT * FROM navigation_preferences WHERE id = 1
      `);
      
      if (result) {
        return {
          startScreen: result.start_screen as number,
          hapticEnabled: Boolean(result.haptic_enabled),
          swipeSensitivity: result.swipe_sensitivity as number,
          autoSaveScrollPosition: Boolean(result.auto_save_scroll_position),
          rememberLastScreen: Boolean(result.remember_last_screen),
        };
      }
      
      // Return defaults if no preferences found
      return {
        startScreen: 2,
        hapticEnabled: true,
        swipeSensitivity: 1.0,
        autoSaveScrollPosition: true,
        rememberLastScreen: true,
      };
    } catch (error) {
      console.error('Failed to get preferences:', error);
      // Return safe defaults
      return {
        startScreen: 2,
        hapticEnabled: true,
        swipeSensitivity: 1.0,
        autoSaveScrollPosition: true,
        rememberLastScreen: true,
      };
    }
  }

  // ==========================
  // Scroll Position Methods
  // ==========================

  /**
   * Save scroll position for a specific screen
   */
  async saveScrollPosition(screenIndex: number, scrollY: number): Promise<void> {
    if (scrollY < 0 || screenIndex < 0 || screenIndex > 3) return;
    
    try {
      await db.execute(`
        INSERT OR REPLACE INTO screen_scroll_positions (screen_index, scroll_y)
        VALUES (?, ?)
      `, [screenIndex, scrollY]);
    } catch (error) {
      console.error('Failed to save scroll position:', error);
    }
  }

  /**
   * Get scroll position for a specific screen
   */
  async getScrollPosition(screenIndex: number): Promise<number> {
    try {
      const result = await db.getFirst(`
        SELECT scroll_y, last_updated 
        FROM screen_scroll_positions 
        WHERE screen_index = ?
      `, [screenIndex]);
      
      if (result) {
        // Check if position is not too old (24 hours)
        const lastUpdated = new Date(result.last_updated as string);
        const isStale = Date.now() - lastUpdated.getTime() > 24 * 60 * 60 * 1000;
        
        if (!isStale) {
          return result.scroll_y as number;
        }
      }
      
      return 0; // Default to top
    } catch (error) {
      console.error('Failed to get scroll position:', error);
      return 0;
    }
  }

  /**
   * Clear old scroll positions (called periodically)
   */
  async cleanupScrollPositions(): Promise<void> {
    try {
      const result = await db.execute(`
        DELETE FROM screen_scroll_positions 
        WHERE last_updated < datetime('now', '-7 days')
      `);
      
      if (result.changes && result.changes > 0) {
        console.log(`Cleaned up ${result.changes} old scroll positions`);
      }
    } catch (error) {
      console.error('Failed to cleanup scroll positions:', error);
    }
  }

  // =======================
  // Usage Analytics Methods
  // =======================

  /**
   * Track screen visit start
   */
  async trackScreenVisit(screenIndex: number): Promise<void> {
    if (!this.currentSessionId) {
      await this.startSession();
    }

    try {
      // End previous visit if exists
      if (this.currentVisitId) {
        await this.endScreenVisit();
      }

      const result = await db.execute(`
        INSERT INTO screen_visits (session_id, screen_index, visit_start)
        VALUES (?, ?, datetime('now'))
      `, [this.currentSessionId, screenIndex]);
      
      this.currentVisitId = result.lastInsertRowId as number;
      
      // Update session stats
      await db.execute(`
        UPDATE navigation_sessions 
        SET total_screens_visited = total_screens_visited + 1,
            last_screen = ?
        WHERE id = ?
      `, [screenIndex, this.currentSessionId]);
      
    } catch (error) {
      console.error('Failed to start screen visit:', error);
    }
  }

  /**
   * Track screen visit end
   */
  async endScreenVisit(): Promise<void> {
    if (!this.currentVisitId) return;

    try {
      await db.execute(`
        UPDATE screen_visits 
        SET visit_end = datetime('now'),
            time_spent_seconds = CAST((julianday(datetime('now')) - julianday(visit_start)) * 86400 AS INTEGER)
        WHERE id = ?
      `, [this.currentVisitId]);
      
      this.currentVisitId = null;
    } catch (error) {
      console.error('Failed to end screen visit:', error);
    }
  }

  /**
   * Track swipe gesture
   */
  async trackSwipe(fromScreenIndex?: number): Promise<void> {
    if (!this.currentSessionId) return;

    try {
      // Update session swipe count
      await db.execute(`
        UPDATE navigation_sessions 
        SET total_swipes = total_swipes + 1
        WHERE id = ?
      `, [this.currentSessionId]);
      
      // Update current visit swipe count if we know the from screen
      if (fromScreenIndex !== undefined && this.currentVisitId) {
        await db.execute(`
          UPDATE screen_visits 
          SET swipes_from_screen = swipes_from_screen + 1
          WHERE id = ?
        `, [this.currentVisitId]);
      }
    } catch (error) {
      console.error('Failed to track swipe:', error);
    }
  }

  /**
   * Track time spent on screen
   */
  async trackTimeSpent(screenIndex: number, seconds: number): Promise<void> {
    // This is handled automatically by endScreenVisit
    // Keeping this method for compatibility
  }

  /**
   * Get usage analytics summary
   */
  async getUsageAnalytics(daysSince: number = 30): Promise<{
    totalSessions: number;
    totalSwipes: number;
    totalTimeSpent: number;
    screenStats: { [screenIndex: number]: { visits: number; timeSpent: number } };
    favoriteScreen: number;
  }> {
    try {
      // Get session stats
      const sessionStats = await db.getFirst(`
        SELECT 
          COUNT(*) as total_sessions,
          COALESCE(SUM(total_swipes), 0) as total_swipes
        FROM navigation_sessions 
        WHERE session_start > datetime('now', '-${daysSince} days')
      `);

      // Get screen stats
      const screenStatsResult = await db.getAll(`
        SELECT 
          screen_index,
          COUNT(*) as visits,
          COALESCE(SUM(time_spent_seconds), 0) as time_spent
        FROM screen_visits sv
        JOIN navigation_sessions ns ON sv.session_id = ns.id
        WHERE ns.session_start > datetime('now', '-${daysSince} days')
        GROUP BY screen_index
        ORDER BY time_spent DESC
      `);

      const screenStats: { [key: number]: { visits: number; timeSpent: number } } = {};
      let totalTimeSpent = 0;
      let favoriteScreen = 2; // Default to Habit

      for (const stat of screenStatsResult) {
        const screenIndex = stat.screen_index as number;
        const timeSpent = stat.time_spent as number;
        
        screenStats[screenIndex] = {
          visits: stat.visits as number,
          timeSpent: timeSpent,
        };
        
        totalTimeSpent += timeSpent;
        
        // Update favorite screen (most time spent)
        if (!screenStats[favoriteScreen] || timeSpent > screenStats[favoriteScreen].timeSpent) {
          favoriteScreen = screenIndex;
        }
      }

      return {
        totalSessions: sessionStats?.total_sessions as number || 0,
        totalSwipes: sessionStats?.total_swipes as number || 0,
        totalTimeSpent,
        screenStats,
        favoriteScreen,
      };
    } catch (error) {
      console.error('Failed to get usage analytics:', error);
      return {
        totalSessions: 0,
        totalSwipes: 0,
        totalTimeSpent: 0,
        screenStats: {},
        favoriteScreen: 2,
      };
    }
  }

  // =================
  // Utility Methods
  // =================

  /**
   * Initialize service (call on app start)
   */
  async initialize(): Promise<void> {
    try {
      // Cleanup old data
      await this.cleanupScrollPositions();
      await this.cleanupOldSessions();
      
      // Start new session
      await this.startSession();
      
      console.log('Navigation persistence service initialized');
    } catch (error) {
      console.error('Failed to initialize navigation service:', error);
    }
  }

  /**
   * Cleanup old sessions (older than 30 days)
   */
  private async cleanupOldSessions(): Promise<void> {
    try {
      const result = await db.execute(`
        DELETE FROM navigation_sessions 
        WHERE session_start < datetime('now', '-30 days')
      `);
      
      if (result.changes && result.changes > 0) {
        console.log(`Cleaned up ${result.changes} old sessions`);
      }
    } catch (error) {
      console.error('Failed to cleanup old sessions:', error);
    }
  }

  /**
   * Clear all navigation data (for testing/reset)
   */
  async clearAllData(): Promise<void> {
    try {
      await db.transaction(async () => {
        await db.execute('DELETE FROM screen_visits');
        await db.execute('DELETE FROM navigation_sessions');
        await db.execute('DELETE FROM screen_scroll_positions');
        await db.execute('UPDATE navigation_preferences SET start_screen = 2, haptic_enabled = 1, swipe_sensitivity = 1.0, auto_save_scroll_position = 1, remember_last_screen = 1 WHERE id = 1');
        await db.execute('UPDATE last_screen_state SET screen_index = 2 WHERE id = 1');
      });
      
      this.currentSessionId = null;
      this.currentVisitId = null;
      
      console.log('All navigation data cleared');
    } catch (error) {
      console.error('Failed to clear navigation data:', error);
      throw error;
    }
  }

  /**
   * Get database size for debugging
   */
  async getDatabaseSize(): Promise<{ 
    totalRows: number; 
    tableStats: { [tableName: string]: number } 
  }> {
    try {
      const tables = [
        'navigation_preferences',
        'screen_scroll_positions', 
        'navigation_sessions',
        'screen_visits',
        'last_screen_state'
      ];
      
      const tableStats: { [key: string]: number } = {};
      let totalRows = 0;
      
      for (const table of tables) {
        const result = await db.getFirst(`SELECT COUNT(*) as count FROM ${table}`);
        const count = result?.count as number || 0;
        tableStats[table] = count;
        totalRows += count;
      }
      
      return { totalRows, tableStats };
    } catch (error) {
      console.error('Failed to get database size:', error);
      return { totalRows: 0, tableStats: {} };
    }
  }
}

// Export singleton instance
export const navigationPersistence = new NavigationPersistenceService();
export default navigationPersistence;