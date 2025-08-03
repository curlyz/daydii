import { WakeUpMethodType } from '../services/notification/WakeUp.service';

export interface DailySleepRecord {
  id: string;
  date: Date;

  // Core Timing
  plannedBedtime: Date;
  actualBedtime: Date;
  wakeUpGoal: Date;
  actualWakeUp: Date;
  sleepDuration: number; // minutes
  sleepLatency: number; // minutes to fall asleep

  // Performance
  snoozeCount: number;
  snoozeTotal: number; // total snooze time in minutes
  wakeUpMethod: WakeUpMethodType;
  wakeUpSuccess: boolean; // woke up within 15min of goal

  // Quality Indicators
  sleepQuality: 1 | 2 | 3 | 4 | 5; // user-rated
  morningMood: 'terrible' | 'poor' | 'okay' | 'good' | 'amazing';
  energyLevel: 1 | 2 | 3 | 4 | 5;

  // Lifestyle Context
  screenTimeBeforeBed: number; // minutes in last 2 hours
  lastScreenUsage: Date;
  physicalActivity: number; // minutes of exercise
  caffeineIntake: Array<{ time: Date; amount: number }>;

  // Environmental
  roomTemperature?: number;
  weatherCondition?: string;
  noiseLevel?: 'quiet' | 'moderate' | 'noisy';

  // Habit Integration
  bedtimeRoutineCompleted: boolean;
  morningRoutineCompleted: boolean;
  meditationTime?: number;
  readingTime?: number;

  // Analytics
  sleepDebt: number; // cumulative sleep debt in minutes
  weeklyConsistency: number; // 0-100%
  optimalBedtimeRecommendation: Date;
}

export interface WeeklySleepSummary {
  id: string;
  weekStartDate: Date;
  weekEndDate: Date;

  // Visual Pattern Data
  averageSleepDuration: number;
  consistencyScore: number; // 0-100%
  successRate: number; // percentage of goals met
  dominantPattern: SleepPattern;

  // Visual Representation Data
  landscapePoints: number[]; // mountain/valley heights for each day
  waveAmplitude: number; // consistency wave strength
  colorDominance: ColorProfile; // week's color theme

  // Streak Information
  streakDays: number;
  bestDay: string; // day of week
  challengingDay: string; // day of week
}

export interface MonthlySleepAnalytics {
  id: string;
  month: number;
  year: number;

  // Growth Visualization
  gardenGrowthStage: 'seeds' | 'sprouts' | 'saplings' | 'trees' | 'flowers';
  architecturalProgress: number; // building blocks height
  riverFlowSmoothness: number; // 0-100% flow consistency

  // Pattern Recognition
  chronotype: 'early_bird' | 'night_owl' | 'flexible';
  optimalSleepDuration: number;
  naturalBedtime: Date;
  naturalWakeTime: Date;

  // Correlation Insights
  screenTimeImpact: CorrelationData;
  exerciseImpact: CorrelationData;
  caffeineImpact: CorrelationData;

  // Visual Themes
  dominantColorScheme: ColorProfile;
  primaryVisualMotif: VisualMotif;
}

export interface CorrelationData {
  strength: number; // -1 to 1
  description: string;
  confidence: number; // 0-100%
}

export interface ColorProfile {
  primary: string;
  secondary: string;
  accent: string;
  intensity: number; // 0-100%
}

export interface VisualMotif {
  type: 'flowing' | 'geometric' | 'organic' | 'rhythmic' | 'chaotic';
  complexity: number; // 0-100%
  symmetry: number; // 0-100%
}

export type SleepPattern =
  | 'consistent'
  | 'improving'
  | 'declining'
  | 'chaotic'
  | 'weekend_warrior'
  | 'steady_builder';

// Visual Component Data Structures
export interface SleepVisualizationData {
  type: 'river' | 'mandala' | 'landscape' | 'waves' | 'blocks' | 'garden';
  data: ProcessedSleepData;
  colorScheme: ColorProfile;
  animationConfig: AnimationSettings;
  interactionMethods: GestureHandler[];
}

export interface ProcessedSleepData {
  visualPatterns: ShapePattern[];
  colorIntensities: number[];
  rhythmSignatures: WaveForm[];
  textureMaps: TextureData[];
}

export interface ShapePattern {
  type: 'solid' | 'dotted' | 'wave' | 'geometric' | 'organic';
  density: number; // 0-100%
  smoothness: number; // 0-100%
  symmetry: number; // 0-100%
}

export interface WaveForm {
  amplitude: number[];
  frequency: number;
  phase: number;
  harmonics: number[];
}

export interface TextureData {
  roughness: number; // 0-100%
  opacity: number; // 0-100%
  blendMode: 'normal' | 'multiply' | 'overlay' | 'soft-light';
}

export interface AnimationSettings {
  duration: number; // milliseconds
  easing: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'spring';
  delay: number; // milliseconds
  loop: boolean;
}

export interface GestureHandler {
  type: 'tap' | 'swipe' | 'pinch' | 'long-press';
  action: string;
  sensitivity: number; // 0-100%
}

// Sleep History View Types
export type SleepHistoryViewType =
  | 'timeline'
  | 'daily_detail'
  | 'weekly_landscape'
  | 'monthly_garden'
  | 'insights';

export interface SleepHistoryViewState {
  currentView: SleepHistoryViewType;
  selectedDate: Date;
  timeRange: {
    start: Date;
    end: Date;
  };
  visualizationConfig: SleepVisualizationData;
}

// Mock Data Generation Types (for development)
export interface MockSleepDataConfig {
  daysToGenerate: number;
  startDate: Date;
  basePattern: SleepPattern;
  variability: number; // 0-100% how much random variation
  trendDirection: 'improving' | 'declining' | 'stable';
}
