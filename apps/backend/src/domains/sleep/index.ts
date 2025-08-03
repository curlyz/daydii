/**
 * Sleep Domain Exports
 * Clean domain layer for sleep intelligence functionality
 */

// Value Objects
export { SleepCycle } from './value-objects/SleepCycle.js';
export { SleepDebt } from './value-objects/SleepDebt.js';
export { CircadianProfile } from './value-objects/CircadianProfile.js';
export { SleepQuality } from './value-objects/SleepQuality.js';

// Services
export { SleepCycleCalculator } from './services/SleepCycleCalculator.js';
export { CircadianAnalyzer } from './services/CircadianAnalyzer.js';
export { SleepRecommendationEngine } from './services/SleepRecommendationEngine.js';
export { SleepAnalyticsAggregator } from './services/SleepAnalyticsAggregator.js';

// Repository
export type { SleepRepository } from './repositories/SleepRepository.js';
export { PrismaSleepRepository } from './repositories/PrismaSleepRepository.js';

// Types for tRPC compatibility
export type { SleepCycleData } from './value-objects/SleepCycle.js';
export type {
  SleepDebtData,
  RecoveryStrategy,
} from './value-objects/SleepDebt.js';
export type {
  Chronotype,
  TimeString,
} from './value-objects/CircadianProfile.js';
export type { SleepQualityFactors } from './value-objects/SleepQuality.js';
export type { SleepWindow } from './services/SleepCycleCalculator.js';
export type {
  CircadianAlignment,
  SleepPatternData,
} from './services/CircadianAnalyzer.js';
export type {
  SleepRecommendation,
  EnvironmentalRecommendations,
} from './services/SleepRecommendationEngine.js';
export type {
  SleepAnalytics,
  SleepTrend,
  SleepConsistency,
  SleepOverview,
} from './services/SleepAnalyticsAggregator.js';
export type {
  SleepSessionData,
  SleepProfileData,
  SmartAlarmData,
} from './repositories/SleepRepository.js';
