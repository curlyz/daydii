/**
 * Shared types for Sleep Intelligence Services
 * Contains all common interfaces and types used across sleep modules
 */

// Advanced sleep science types
export interface SleepCycleData {
  lightSleep: number;
  deepSleep: number;
  remSleep: number;
  awakeTime: number;
  efficiency: number;
}

export interface CircadianProfile {
  chronotype:
    | 'extreme_morning'
    | 'moderate_morning'
    | 'slight_morning'
    | 'intermediate'
    | 'slight_evening'
    | 'moderate_evening'
    | 'extreme_evening';
  melatoninOnset: string; // HH:mm format
  coreBodyTempMin: string; // HH:mm format
  optimalBedtime: string;
  optimalWakeTime: string;
  alertnessPeak: string;
  sleepDrive: number; // 0-100
}

export interface SleepDebtData {
  currentDebt: number; // hours
  chronicDebt: number; // hours over 2 weeks
  recoveryNeeded: number; // hours
  recoveryStrategy:
    | 'weekend_catchup'
    | 'gradual_adjustment'
    | 'power_naps'
    | 'full_reset';
}

export interface SleepQualityFactors {
  duration: number;
  efficiency: number;
  consistency: number;
  timing: number;
  recovery: number;
  environmental: number;
  mood: number;
}

export interface EnvironmentalFactors {
  lightExposure?: 'too_bright' | 'optimal' | 'too_dark';
  temperature?: 'too_hot' | 'optimal' | 'too_cold';
  noise?: 'too_loud' | 'optimal' | 'too_quiet';
  humidity?: 'too_dry' | 'optimal' | 'too_humid';
}

export interface SleepInsight {
  type:
    | 'pattern'
    | 'debt'
    | 'improvement'
    | 'concern'
    | 'circadian'
    | 'efficiency'
    | 'onboarding';
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
  action?: string;
}

export interface SleepPrediction {
  type: 'duration' | 'quality';
  description: string;
  confidence: number;
  timeframe: string;
}

export interface SleepRecommendation {
  category:
    | 'duration'
    | 'quality'
    | 'consistency'
    | 'circadian'
    | 'environment';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  actions: string[];
  expectedImprovement: string;
  timeToEffect: string;
}

export interface SleepWindow {
  optimalBedtime: Date;
  earliestWakeTime: Date;
  bedtimeReminder: Date;
  smartWakeWindow: number;
  analysis: {
    targetDuration: number;
    sleepCycles: number;
    sleepOnsetTime: number;
    debtRecovery: number;
    circadianAlignment: number;
  };
  confidence: number;
}

export interface SleepConsistency {
  bedtimeVariation: number;
  waketimeVariation: number;
  consistency: number;
}

export interface SleepTrends {
  duration: {
    trend: number;
    current: number;
    average: number;
  };
  quality: {
    trend: number;
    current: number;
    average: number;
  };
  mood: {
    trend: number;
    current: number;
    average: number;
  };
  energy: {
    trend: number;
    current: number;
    average: number;
  };
}

export interface SleepAnalytics {
  overview: {
    totalSessions: number;
    avgDuration: number;
    avgQuality: number;
    avgMood: number;
    avgEnergy: number;
    avgEfficiency: number;
    sleepDebt: number;
  };
  trends: SleepTrends;
  consistency: SleepConsistency;
  qualityFactors: SleepQualityFactors;
  sleepDebt: SleepDebtData;
  circadianAlignment: {
    alignment: number;
    chronotype: CircadianProfile['chronotype'];
    optimalBedtime: string;
    currentAvgBedtime: string;
    recommendation: string;
  };
  recommendations: string[];
}

export interface SleepPatterns {
  weekdayWeekendDifference: number;
  totalSessions: number;
  weekdaySessions: number;
  weekendSessions: number;
  patterns: {
    socialJetLag: boolean;
    irregularSchedule: boolean;
    shortSleepDuration: boolean;
  };
}

export interface AlarmPatterns {
  averageWakeTime: Date | null;
  weekdayWeekendDifference: number;
  consistencyScore: number;
  smartAlarmUsage: number;
}

export interface EnvironmentalRecommendations {
  temperature: {
    optimal: string;
    reasoning: string;
  };
  lighting: {
    optimal: string;
    reasoning: string;
  };
  noise: {
    optimal: string;
    reasoning: string;
  };
  humidity: {
    optimal: string;
    reasoning: string;
  };
}

// Sleep science constants
export const SLEEP_CONSTANTS = {
  SLEEP_CYCLE_DURATION: 90, // minutes
  OPTIMAL_SLEEP_EFFICIENCY: 85, // percentage
  CHRONIC_DEBT_THRESHOLD: 10, // hours over 2 weeks
  MAX_DAILY_DEBT: 3, // hours per day
  CIRCADIAN_RHYTHM_PERIOD: 24.2, // hours (actual human circadian rhythm)
} as const;

// Alarm types
export type AlarmType = 'smart' | 'weekend_yolo' | 'sleep_debt_recovery';

// Session creation data
export interface SleepSessionData {
  bedtime: Date;
  wakeTime?: Date;
  plannedWakeTime?: Date;
  qualityScore?: number;
  moodRating?: number;
  energyLevel?: number;
  notes?: string;
  smartAlarmId?: string;
  environmentalFactors?: EnvironmentalFactors;
}

// Profile creation data
export interface SleepProfileData {
  targetSleepDuration?: number;
  targetBedtime?: string;
  targetWakeTime?: string;
  smartAlarmWindow?: number;
  isSmartAlarmEnabled?: boolean;
  preferences?: Record<string, any>;
  goals?: string[];
  environmentalPreferences?: EnvironmentalFactors;
}

// Smart alarm options
export interface SmartAlarmOptions {
  bedtimeReminder?: boolean;
  allowWeekendMode?: boolean;
  prioritizeRecovery?: boolean;
  environmentalOptimization?: boolean;
}

// Analytics options
export interface AnalyticsOptions {
  timeframe: 'week' | 'month' | 'quarter' | 'year';
}

// Session query options
export interface SessionQueryOptions {
  limit?: number;
  offset?: number;
  startDate?: Date;
  endDate?: Date;
  includeAnalytics?: boolean;
}

// Alarm query options
export interface AlarmQueryOptions {
  includeInactive?: boolean;
}
