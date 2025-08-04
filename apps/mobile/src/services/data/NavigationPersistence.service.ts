import { db } from '../../db/database';
import { eq, and } from 'drizzle-orm';
import { settings } from '../../db/schema';
import { logger } from '../logger';

// Navigation preferences interface
export interface NavigationPreferences {
  startScreen: number;
  hapticEnabled: boolean;
  swipeSensitivity: number;
  autoSaveScrollPosition: boolean;
  rememberLastScreen: boolean;
}

/**
 * Simple navigation persistence using existing settings table
 * This avoids schema changes and uses Drizzle properly
 */
class NavigationPersistenceService {
  private readonly SETTING_KEYS = {
    LAST_SCREEN: 'navigation_last_screen',
    START_SCREEN: 'navigation_start_screen',
    HAPTIC_ENABLED: 'navigation_haptic_enabled',
    SWIPE_SENSITIVITY: 'navigation_swipe_sensitivity',
    AUTO_SAVE_SCROLL: 'navigation_auto_save_scroll',
    REMEMBER_LAST_SCREEN: 'navigation_remember_last_screen',
  } as const;

  private readonly USER_ID = 'demo-user-1'; // Use the demo user

  // =====================
  // Last Screen Methods
  // =====================

  /**
   * Save the last visited screen index
   */
  async saveLastScreen(screenIndex: number): Promise<void> {
    try {
      const drizzleDb = db.getDb();

      await drizzleDb
        .insert(settings)
        .values({
          id: `${this.USER_ID}-${this.SETTING_KEYS.LAST_SCREEN}`,
          userId: this.USER_ID,
          category: 'navigation',
          key: this.SETTING_KEYS.LAST_SCREEN,
          value: screenIndex.toString(),
          type: 'number',
          isGlobal: false,
        })
        .onConflictDoUpdate({
          target: settings.id,
          set: {
            value: screenIndex.toString(),
            updatedAt: new Date().toISOString(),
          },
        });
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to save last screen', error as Error, {
          screenIndex,
        });
      }
    }
  }

  /**
   * Get the last visited screen index
   */
  async getLastScreen(): Promise<number> {
    try {
      const drizzleDb = db.getDb();

      const result = await drizzleDb
        .select({ value: settings.value })
        .from(settings)
        .where(
          and(
            eq(settings.userId, this.USER_ID),
            eq(settings.key, this.SETTING_KEYS.LAST_SCREEN)
          )
        )
        .limit(1);

      if (result.length > 0) {
        const screenIndex = parseInt(result[0].value, 10);
        if (screenIndex >= 0 && screenIndex <= 3) {
          return screenIndex;
        }
      }

      // Fallback to preferences default
      const preferences = await this.getNavigationPreferences();
      return preferences.startScreen;
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to get last screen', error as Error);
      }
      return 2; // Default to Habit screen
    }
  }

  // ===============================
  // Navigation Preferences Methods
  // ===============================

  /**
   * Save navigation preferences
   */
  async saveNavigationPreferences(
    preferences: Partial<NavigationPreferences>
  ): Promise<void> {
    try {
      const drizzleDb = db.getDb();
      const current = await this.getNavigationPreferences();
      const updated = { ...current, ...preferences };

      // Save each preference as a separate setting
      const settingValues = [
        {
          id: `${this.USER_ID}-${this.SETTING_KEYS.START_SCREEN}`,
          userId: this.USER_ID,
          category: 'navigation',
          key: this.SETTING_KEYS.START_SCREEN,
          value: updated.startScreen.toString(),
          type: 'number',
          isGlobal: false,
        },
        {
          id: `${this.USER_ID}-${this.SETTING_KEYS.HAPTIC_ENABLED}`,
          userId: this.USER_ID,
          category: 'navigation',
          key: this.SETTING_KEYS.HAPTIC_ENABLED,
          value: updated.hapticEnabled.toString(),
          type: 'boolean',
          isGlobal: false,
        },
        {
          id: `${this.USER_ID}-${this.SETTING_KEYS.SWIPE_SENSITIVITY}`,
          userId: this.USER_ID,
          category: 'navigation',
          key: this.SETTING_KEYS.SWIPE_SENSITIVITY,
          value: updated.swipeSensitivity.toString(),
          type: 'number',
          isGlobal: false,
        },
        {
          id: `${this.USER_ID}-${this.SETTING_KEYS.AUTO_SAVE_SCROLL}`,
          userId: this.USER_ID,
          category: 'navigation',
          key: this.SETTING_KEYS.AUTO_SAVE_SCROLL,
          value: updated.autoSaveScrollPosition.toString(),
          type: 'boolean',
          isGlobal: false,
        },
        {
          id: `${this.USER_ID}-${this.SETTING_KEYS.REMEMBER_LAST_SCREEN}`,
          userId: this.USER_ID,
          category: 'navigation',
          key: this.SETTING_KEYS.REMEMBER_LAST_SCREEN,
          value: updated.rememberLastScreen.toString(),
          type: 'boolean',
          isGlobal: false,
        },
      ];

      // Insert or update each setting
      for (const setting of settingValues) {
        await drizzleDb
          .insert(settings)
          .values(setting)
          .onConflictDoUpdate({
            target: settings.id,
            set: {
              value: setting.value,
              updatedAt: new Date().toISOString(),
            },
          });
      }
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to save preferences', error as Error, {
          preferences,
        });
      }
      throw error;
    }
  }

  /**
   * Get navigation preferences
   */
  async getNavigationPreferences(): Promise<NavigationPreferences> {
    try {
      const drizzleDb = db.getDb();

      const results = await drizzleDb
        .select({ key: settings.key, value: settings.value })
        .from(settings)
        .where(
          and(
            eq(settings.userId, this.USER_ID),
            eq(settings.category, 'navigation')
          )
        );

      // Parse results into preferences object
      const preferences: NavigationPreferences = {
        startScreen: 2,
        hapticEnabled: true,
        swipeSensitivity: 1.0,
        autoSaveScrollPosition: true,
        rememberLastScreen: false, // Disabled to prevent initialization crashes
      };

      for (const result of results) {
        switch (result.key) {
          case this.SETTING_KEYS.START_SCREEN:
            preferences.startScreen = parseInt(result.value, 10);
            break;
          case this.SETTING_KEYS.HAPTIC_ENABLED:
            preferences.hapticEnabled = result.value === 'true';
            break;
          case this.SETTING_KEYS.SWIPE_SENSITIVITY:
            preferences.swipeSensitivity = parseFloat(result.value);
            break;
          case this.SETTING_KEYS.AUTO_SAVE_SCROLL:
            preferences.autoSaveScrollPosition = result.value === 'true';
            break;
          case this.SETTING_KEYS.REMEMBER_LAST_SCREEN:
            preferences.rememberLastScreen = result.value === 'true';
            break;
        }
      }

      return preferences;
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to get preferences', error as Error);
      }
      // Return safe defaults
      return {
        startScreen: 2,
        hapticEnabled: true,
        swipeSensitivity: 1.0,
        autoSaveScrollPosition: true,
        rememberLastScreen: false, // Disabled to prevent initialization crashes
      };
    }
  }

  // =======================
  // Simplified Analytics (using settings)
  // =======================

  /**
   * Track screen visit (simplified)
   */
  async trackScreenVisit(screenIndex: number): Promise<void> {
    try {
      const drizzleDb = db.getDb();
      const settingId = `${this.USER_ID}-visit_count_${screenIndex}`;

      // Get current count
      const result = await drizzleDb
        .select({ value: settings.value })
        .from(settings)
        .where(eq(settings.id, settingId))
        .limit(1);

      const currentCount =
        result.length > 0 ? parseInt(result[0].value, 10) : 0;
      const newCount = currentCount + 1;

      await drizzleDb
        .insert(settings)
        .values({
          id: settingId,
          userId: this.USER_ID,
          category: 'navigation_analytics',
          key: `visit_count_${screenIndex}`,
          value: newCount.toString(),
          type: 'number',
          isGlobal: false,
        })
        .onConflictDoUpdate({
          target: settings.id,
          set: {
            value: newCount.toString(),
            updatedAt: new Date().toISOString(),
          },
        });
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to track screen visit', error as Error, {
          screenIndex,
        });
      }
    }
  }

  /**
   * Track swipe gesture (simplified)
   */
  async trackSwipe(): Promise<void> {
    try {
      const drizzleDb = db.getDb();
      const settingId = `${this.USER_ID}-total_swipes`;

      // Get current count
      const result = await drizzleDb
        .select({ value: settings.value })
        .from(settings)
        .where(eq(settings.id, settingId))
        .limit(1);

      const currentCount =
        result.length > 0 ? parseInt(result[0].value, 10) : 0;
      const newCount = currentCount + 1;

      await drizzleDb
        .insert(settings)
        .values({
          id: settingId,
          userId: this.USER_ID,
          category: 'navigation_analytics',
          key: 'total_swipes',
          value: newCount.toString(),
          type: 'number',
          isGlobal: false,
        })
        .onConflictDoUpdate({
          target: settings.id,
          set: {
            value: newCount.toString(),
            updatedAt: new Date().toISOString(),
          },
        });
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to track swipe', error as Error);
      }
    }
  }

  /**
   * Track time spent on screen (simplified - just store last session time)
   */
  async trackTimeSpent(screenIndex: number, seconds: number): Promise<void> {
    try {
      const drizzleDb = db.getDb();
      const settingId = `${this.USER_ID}-time_spent_${screenIndex}`;

      // Get current total
      const result = await drizzleDb
        .select({ value: settings.value })
        .from(settings)
        .where(eq(settings.id, settingId))
        .limit(1);

      const currentTotal =
        result.length > 0 ? parseInt(result[0].value, 10) : 0;
      const newTotal = currentTotal + seconds;

      await drizzleDb
        .insert(settings)
        .values({
          id: settingId,
          userId: this.USER_ID,
          category: 'navigation_analytics',
          key: `time_spent_${screenIndex}`,
          value: newTotal.toString(),
          type: 'number',
          isGlobal: false,
        })
        .onConflictDoUpdate({
          target: settings.id,
          set: {
            value: newTotal.toString(),
            updatedAt: new Date().toISOString(),
          },
        });
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to track time spent', error as Error, {
          screenIndex,
          seconds,
        });
      }
    }
  }

  // =================
  // Utility Methods
  // =================

  /**
   * Clear all navigation data (for testing/reset)
   */
  async clearAllData(): Promise<void> {
    try {
      const drizzleDb = db.getDb();

      await drizzleDb
        .delete(settings)
        .where(
          and(
            eq(settings.userId, this.USER_ID),
            eq(settings.category, 'navigation')
          )
        );

      await drizzleDb
        .delete(settings)
        .where(
          and(
            eq(settings.userId, this.USER_ID),
            eq(settings.category, 'navigation_analytics')
          )
        );

      if (__DEV__) {
        logger.info('All navigation data cleared');
      }
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to clear navigation data', error as Error);
      }
      throw error;
    }
  }

  /**
   * Reset navigation preferences to defaults
   */
  async resetNavigationPreferences(): Promise<void> {
    try {
      const drizzleDb = db.getDb();

      // Delete all navigation preferences
      await drizzleDb
        .delete(settings)
        .where(
          and(
            eq(settings.userId, this.USER_ID),
            eq(settings.category, 'navigation')
          )
        );

      if (__DEV__) {
        logger.info('Navigation preferences reset to defaults');
      }
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to reset navigation preferences', error as Error);
      }
      throw error;
    }
  }

  /**
   * Initialize service (lightweight version)
   */
  async initialize(): Promise<void> {
    try {
      // Just ensure we have default preferences
      const prefs = await this.getNavigationPreferences();
      if (__DEV__) {
        logger.info('Navigation persistence service initialized', {
          preferences: prefs,
        });
      }
    } catch (error) {
      if (__DEV__) {
        logger.error('Failed to initialize navigation service', error as Error);
      }
    }
  }
}

// Export singleton instance
export const navigationPersistence = new NavigationPersistenceService();
export default navigationPersistence;
