/**
 * Sleep Intelligence Services - Main Export
 * Provides a unified interface to all sleep-related services
 *
 * This is the enterprise-grade refactored version of the monolithic SleepIntelligenceService.ts
 * Split into focused, maintainable modules with clear separation of concerns.
 */

import { SleepProfileService } from './SleepProfileService.js';
import { SmartAlarmService } from './SmartAlarmService.js';
import { SleepSessionService } from './SleepSessionService.js';
import { SleepAnalyticsService } from './SleepAnalyticsService.js';
import { CircadianService } from './CircadianService.js';
import { SleepUtils } from './utils.js';

// Export all types
export * from './types.js';

// Export individual services
export {
  SleepProfileService,
  SmartAlarmService,
  SleepSessionService,
  SleepAnalyticsService,
  CircadianService,
  SleepUtils,
};

/**
 * Unified Sleep Intelligence Service
 * Provides a single entry point for all sleep-related functionality
 * while maintaining the modular architecture underneath
 */
export class SleepIntelligenceService {
  // ============================================================================
  // SLEEP PROFILE MANAGEMENT
  // ============================================================================

  /**
   * Create or update a user's sleep profile
   */
  static async createOrUpdateSleepProfile(
    userId: string,
    profileData: Parameters<
      typeof SleepProfileService.createOrUpdateSleepProfile
    >[1],
  ) {
    return SleepProfileService.createOrUpdateSleepProfile(userId, profileData);
  }

  /**
   * Get user's sleep profile
   */
  static async getSleepProfile(userId: string) {
    return SleepProfileService.getSleepProfile(userId);
  }

  /**
   * Update profile preferences
   */
  static async updateSleepProfilePreferences(
    userId: string,
    preferences: Record<string, any>,
  ) {
    return SleepProfileService.updatePreferences(userId, preferences);
  }

  /**
   * Update environmental preferences
   */
  static async updateEnvironmentalPreferences(
    userId: string,
    environmentalPreferences: Parameters<
      typeof SleepProfileService.updateEnvironmentalPreferences
    >[1],
  ) {
    return SleepProfileService.updateEnvironmentalPreferences(
      userId,
      environmentalPreferences,
    );
  }

  /**
   * Update sleep goals
   */
  static async updateSleepGoals(userId: string, goals: string[]) {
    return SleepProfileService.updateSleepGoals(userId, goals);
  }

  /**
   * Update target sleep parameters
   */
  static async updateSleepTargets(
    userId: string,
    targets: Parameters<typeof SleepProfileService.updateSleepTargets>[1],
  ) {
    return SleepProfileService.updateSleepTargets(userId, targets);
  }

  /**
   * Get profile statistics and insights
   */
  static async getProfileStats(userId: string) {
    return SleepProfileService.getProfileStats(userId);
  }

  // ============================================================================
  // SMART ALARM MANAGEMENT
  // ============================================================================

  /**
   * Create an advanced smart alarm
   */
  static async createAdvancedSmartAlarm(
    userId: string,
    targetWakeTime: Date,
    options?: Parameters<typeof SmartAlarmService.createAdvancedSmartAlarm>[2],
  ) {
    return SmartAlarmService.createAdvancedSmartAlarm(
      userId,
      targetWakeTime,
      options,
    );
  }

  /**
   * Get all alarms for a user
   */
  static async getAllUserAlarms(
    userId: string,
    options?: Parameters<typeof SmartAlarmService.getAllUserAlarms>[1],
  ) {
    return SmartAlarmService.getAllUserAlarms(userId, options);
  }

  /**
   * Update an existing alarm
   */
  static async updateAlarm(
    userId: string,
    alarmId: string,
    updates: Parameters<typeof SmartAlarmService.updateAlarm>[2],
  ) {
    return SmartAlarmService.updateAlarm(userId, alarmId, updates);
  }

  /**
   * Delete an alarm
   */
  static async deleteAlarm(userId: string, alarmId: string) {
    return SmartAlarmService.deleteAlarm(userId, alarmId);
  }

  /**
   * Mark alarm as triggered/used
   */
  static async triggerAlarm(
    userId: string,
    alarmId: string,
    actualWakeTime: Date,
  ) {
    return SmartAlarmService.triggerAlarm(userId, alarmId, actualWakeTime);
  }

  /**
   * Get alarm effectiveness analytics
   */
  static async getAlarmEffectiveness(
    userId: string,
    timeframe?: Parameters<typeof SmartAlarmService.getAlarmEffectiveness>[1],
  ) {
    return SmartAlarmService.getAlarmEffectiveness(userId, timeframe);
  }

  // ============================================================================
  // SLEEP SESSION TRACKING
  // ============================================================================

  /**
   * Create a new sleep session
   */
  static async createSleepSession(
    userId: string,
    sessionData: Parameters<typeof SleepSessionService.createSleepSession>[1],
  ) {
    return SleepSessionService.createSleepSession(userId, sessionData);
  }

  /**
   * Get sleep sessions for a user
   */
  static async getSleepSessions(
    userId: string,
    options?: Parameters<typeof SleepSessionService.getSleepSessions>[1],
  ) {
    return SleepSessionService.getSleepSessions(userId, options);
  }

  /**
   * Update an existing sleep session
   */
  static async updateSleepSession(
    userId: string,
    sessionId: string,
    updates: Parameters<typeof SleepSessionService.updateSleepSession>[2],
  ) {
    return SleepSessionService.updateSleepSession(userId, sessionId, updates);
  }

  /**
   * Delete a sleep session
   */
  static async deleteSleepSession(userId: string, sessionId: string) {
    return SleepSessionService.deleteSleepSession(userId, sessionId);
  }

  /**
   * Get session statistics
   */
  static async getSessionStats(userId: string, sessionId: string) {
    return SleepSessionService.getSessionStats(userId, sessionId);
  }

  /**
   * Get recent sessions for quick access
   */
  static async getRecentSessions(userId: string, limit?: number) {
    return SleepSessionService.getRecentSessions(userId, limit);
  }

  // ============================================================================
  // COMPREHENSIVE SLEEP ANALYTICS
  // ============================================================================

  /**
   * Calculate comprehensive sleep analytics
   */
  static async calculateSleepAnalytics(
    userId: string,
    options: Parameters<
      typeof SleepAnalyticsService.calculateSleepAnalytics
    >[1],
  ) {
    return SleepAnalyticsService.calculateSleepAnalytics(userId, options);
  }

  /**
   * Generate AI-powered sleep insights
   */
  static async generateSleepInsights(userId: string) {
    return SleepAnalyticsService.generateSleepInsights(userId);
  }

  // ============================================================================
  // CIRCADIAN RHYTHM & SLEEP SCIENCE
  // ============================================================================

  /**
   * Detect user's chronotype
   */
  static async detectChronotype(
    tx: Parameters<typeof CircadianService.detectChronotype>[0],
    userId: string,
  ) {
    return CircadianService.detectChronotype(tx, userId);
  }

  /**
   * Get comprehensive circadian profile
   */
  static async getCircadianProfile(
    tx: Parameters<typeof CircadianService.getCircadianProfile>[0],
    userId: string,
  ) {
    return CircadianService.getCircadianProfile(tx, userId);
  }

  /**
   * Calculate current sleep debt
   */
  static async calculateSleepDebt(
    tx: Parameters<typeof CircadianService.calculateSleepDebt>[0],
    userId: string,
  ) {
    return CircadianService.calculateSleepDebt(tx, userId);
  }

  /**
   * Analyze circadian alignment with sleep patterns
   */
  static async analyzeCircadianAlignment(
    tx: Parameters<typeof CircadianService.analyzeCircadianAlignment>[0],
    userId: string,
    sessions: Parameters<typeof CircadianService.analyzeCircadianAlignment>[2],
  ) {
    return CircadianService.analyzeCircadianAlignment(tx, userId, sessions);
  }

  /**
   * Get personalized sleep timing recommendations
   */
  static async getSleepTimingRecommendations(
    tx: Parameters<typeof CircadianService.getSleepTimingRecommendations>[0],
    userId: string,
  ) {
    return CircadianService.getSleepTimingRecommendations(tx, userId);
  }

  /**
   * Calculate current sleep drive
   */
  static calculateSleepDrive(lastWakeTime: Date, currentTime?: Date) {
    return CircadianService.calculateSleepDrive(lastWakeTime, currentTime);
  }

  /**
   * Predict optimal nap timing
   */
  static calculateOptimalNapTime(
    lastWakeTime: Date,
    targetBedtime: Date,
    currentTime?: Date,
  ) {
    return CircadianService.calculateOptimalNapTime(
      lastWakeTime,
      targetBedtime,
      currentTime,
    );
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Calculate sleep cycles based on duration and quality
   */
  static calculateSleepCycles(duration: number, quality: number) {
    return SleepUtils.calculateSleepCycles(duration, quality);
  }

  /**
   * Calculate sleep efficiency percentage
   */
  static calculateSleepEfficiency(bedtime: Date, wakeTime: Date) {
    return SleepUtils.calculateSleepEfficiency(bedtime, wakeTime);
  }

  /**
   * Calculate sleep consistency metrics
   */
  static calculateSleepConsistency(sessions: any[]) {
    return SleepUtils.calculateSleepConsistency(sessions);
  }

  /**
   * Validate sleep data for consistency
   */
  static validateSleepData(bedtime: Date, wakeTime?: Date) {
    return SleepUtils.validateSleepData(bedtime, wakeTime);
  }

  /**
   * Format duration in hours to readable string
   */
  static formatDuration(hours: number) {
    return SleepUtils.formatDuration(hours);
  }

  /**
   * Check if date is weekend
   */
  static isWeekend(date: Date) {
    return SleepUtils.isWeekend(date);
  }

  // ============================================================================
  // CACHE MANAGEMENT
  // ============================================================================

  /**
   * Clear all caches for a user
   */
  static clearUserCaches(userId: string) {
    SleepProfileService.clearCache(userId);
    SleepSessionService.clearCache(userId);
    SleepAnalyticsService.clearCache(userId);
    CircadianService.clearCache(userId);
  }

  /**
   * Clear all caches
   */
  static clearAllCaches() {
    SleepProfileService.clearAllCaches();
    SleepSessionService.clearAllCaches();
    SleepAnalyticsService.clearCache();
    CircadianService.clearAllCaches();
  }

  // ============================================================================
  // LEGACY COMPATIBILITY METHODS
  // ============================================================================

  /**
   * Legacy method names for backward compatibility
   * @deprecated Use the new modular services directly
   */

  /**
   * @deprecated Use createOrUpdateSleepProfile instead
   */
  static async createOrUpdateProfile(userId: string, profileData: any) {
    return this.createOrUpdateSleepProfile(userId, profileData);
  }

  /**
   * @deprecated Use getSleepProfile instead
   */
  static async getProfile(userId: string) {
    return this.getSleepProfile(userId);
  }

  /**
   * @deprecated Use createAdvancedSmartAlarm instead
   */
  static async createSmartAlarm(
    userId: string,
    targetWakeTime: Date,
    options?: any,
  ) {
    return this.createAdvancedSmartAlarm(userId, targetWakeTime, options);
  }

  /**
   * @deprecated Use getAllUserAlarms instead
   */
  static async getUserAlarms(userId: string, options?: any) {
    return this.getAllUserAlarms(userId, options);
  }

  /**
   * @deprecated Use createSleepSession instead
   */
  static async createSession(userId: string, sessionData: any) {
    return this.createSleepSession(userId, sessionData);
  }

  /**
   * @deprecated Use getSleepSessions instead
   */
  static async getSessions(userId: string, options?: any) {
    return this.getSleepSessions(userId, options);
  }

  /**
   * @deprecated Use calculateSleepAnalytics instead
   */
  static async getAnalytics(userId: string, options: any) {
    return this.calculateSleepAnalytics(userId, options);
  }

  /**
   * @deprecated Use generateSleepInsights instead
   */
  static async getInsights(userId: string) {
    return this.generateSleepInsights(userId);
  }
}

// Default export for convenience
export default SleepIntelligenceService;
