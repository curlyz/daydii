# Sleep Tracking System

## Overview

Daydii implements a comprehensive sleep tracking system with AI-powered smart alarms, detailed analytics, and visualization components. The system combines traditional alarm functionality with adaptive learning and sophisticated data analysis.

## Database Architecture

### Core Sleep Tables

#### 1. Sleep Profiles (`sleepProfiles`)

Smart sleep profiling system that replaces traditional static alarms with adaptive learning.

```typescript
interface SleepProfile {
  id: string;
  userId: string;
  sleepDurationGoal: number; // hours (default: 8.0)
  latestWakeTimeWeekday: string; // HH:MM (default: "08:00")
  latestWakeTimeWeekend: string; // HH:MM (default: "10:00")
  yoloWeekendMode: boolean; // Relaxed weekend scheduling
  avgSleepOnset: number; // minutes to fall asleep (default: 20)
  sleepDebt: number; // accumulated deficit in hours
  isActive: boolean;

  // Adaptive learning parameters
  learningData: {
    bedtimePattern?: number[]; // by day of week (minutes since midnight)
    sleepOnsetPattern?: number[]; // by day of week (minutes)
    wakeQualityPattern?: number[]; // by day of week (1-5 scale)
    optimalSleepDuration?: number; // learned optimal duration
    environmentalFactors?: {
      temperature?: number;
      noise?: "quiet" | "moderate" | "loud";
      lighting?: "dark" | "dim" | "bright";
    };
  };

  // User preferences
  preferences: {
    soundFile: string;
    volume: number;
    vibrate: boolean;
    gradualWakeup: boolean;
    smartSnooze: boolean; // AI-powered snooze decisions
    communityAccountability: boolean; // share goals with friends
  };
}
```

#### 2. Smart Alarms (`smartAlarms`)

Dynamic alarms created by the AI system based on sleep profiles and learning data.

```typescript
interface SmartAlarm {
  id: string;
  userId: string;
  sleepProfileId: string;

  // Calculated times
  plannedBedtime: string; // ISO timestamp
  actualBedtime?: string; // When user actually went to bed
  plannedWakeTime: string; // Initial planned wake time
  adaptedWakeTime?: string; // Final AI-calculated wake time

  // Alarm state
  status: "scheduled" | "active" | "triggered" | "dismissed" | "snoozed";
  alarmType: "smart" | "weekend_yolo" | "sleep_debt_recovery";

  // Metadata
  metadata: {
    notificationId?: string;
    sleepSessionId?: string;
    predictedSleepQuality?: number;
    reasonForWakeTime?: string; // Explanation for user
    compromiseMode?: boolean; // Sleep goal compromised for deadline
    yoloModeActive?: boolean;
  };
}
```

#### 3. Daily Sleep Records (`dailySleepRecords`)

Enhanced daily sleep tracking with comprehensive lifestyle context.

```typescript
interface DailySleepRecord {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD format

  // Core Timing
  plannedBedtime: string; // ISO timestamp
  actualBedtime: string; // ISO timestamp
  wakeUpGoal: string; // ISO timestamp
  actualWakeUp: string; // ISO timestamp
  sleepDuration: number; // minutes
  sleepLatency: number; // minutes to fall asleep

  // Performance
  snoozeCount: number;
  snoozeTotal: number; // total snooze time in minutes
  wakeUpMethod: "music" | "podcast" | "rain_sounds";
  wakeUpSuccess: boolean;

  // Quality Indicators
  sleepQuality: number; // 1-5 scale
  morningMood: "terrible" | "poor" | "okay" | "good" | "amazing";
  energyLevel: number; // 1-5 scale

  // Lifestyle Context
  screenTimeBeforeBed: number; // minutes
  lastScreenUsage: string; // ISO timestamp
  physicalActivity: number; // minutes of exercise
  caffeineIntake: Array<{ time: Date; amount: number }>;

  // Environmental
  roomTemperature?: number;
  weatherCondition?: string;
  noiseLevel?: "quiet" | "moderate" | "noisy";

  // Habit Integration
  bedtimeRoutineCompleted: boolean;
  morningRoutineCompleted: boolean;
  meditationTime?: number; // minutes
  readingTime?: number; // minutes

  // Analytics
  sleepDebt: number; // cumulative sleep debt in minutes
  weeklyConsistency: number; // 0-100%
  optimalBedtimeRecommendation: string; // ISO timestamp
}
```

#### 4. Sleep Analytics (`sleepAnalytics`)

Materialized views and analytics summaries for visualization components.

```typescript
interface SleepAnalytics {
  id: string;
  userId: string;
  type: "weekly" | "monthly";
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD

  // Weekly Summary Data
  averageSleepDuration?: number;
  consistencyScore?: number; // 0-100%
  successRate?: number; // percentage of goals met
  dominantPattern?: "consistent" | "improving" | "declining";
  landscapePoints?: number[]; // mountain/valley heights for visualization
  waveAmplitude?: number; // consistency wave strength
  streakDays: number;
  bestDay?: string; // day of week
  challengingDay?: string; // day of week

  // Monthly Analytics Data
  gardenGrowthStage?: "seeds" | "sprouts" | "saplings" | "trees" | "flowers";
  architecturalProgress?: number; // building blocks height
  riverFlowSmoothness?: number; // 0-100% flow consistency
  chronotype?: "early_bird" | "night_owl" | "flexible";
  optimalSleepDuration?: number; // minutes
  naturalBedtime?: string; // ISO timestamp
  naturalWakeTime?: string; // ISO timestamp

  // Correlation Analysis
  correlationData?: {
    screenTimeImpact?: {
      strength: number;
      description: string;
      confidence: number;
    };
    exerciseImpact?: {
      strength: number;
      description: string;
      confidence: number;
    };
    caffeineImpact?: {
      strength: number;
      description: string;
      confidence: number;
    };
  };

  // Visual Theme Data
  visualData?: {
    colorProfile?: {
      primary: string;
      secondary: string;
      accent: string;
      intensity: number;
    };
    visualMotif?: { type: string; complexity: number; symmetry: number };
  };
}
```

#### 5. Sleep Streaks (`sleepStreaks`)

Streak tracking for motivation and gamification.

```typescript
interface SleepStreak {
  id: string;
  userId: string;
  currentStreak: number;
  bestStreak: number;
  streakType: "sleep_goal" | "consistency" | "quality";
  lastUpdated: string;

  metadata: {
    streakStartDate?: string;
    lastSuccessDate?: string;
    goalsMet?: number;
    totalDays?: number;
  };
}
```

## Visualization Components

### Sleep Garden (`/apps/mobile/src/components/sleep/SleepGarden.tsx`)

Garden metaphor showing sleep habit growth over time.

**Features:**

- Growth stages based on consistency
- Visual representation of sleep health
- Seasonal changes reflecting patterns

### Sleep Landscape (`/apps/mobile/src/components/sleep/SleepLandscape.tsx`)

Mountain/valley landscape representing sleep consistency.

**Data Mapping:**

- Mountains = consistent good sleep
- Valleys = poor sleep periods
- Terrain smoothness = overall consistency

### Sleep River Timeline (`/apps/mobile/src/components/sleep/SleepRiverTimeline.tsx`)

River flow metaphor for sleep pattern consistency.

**Visual Elements:**

- Flow smoothness = consistency score
- River width = sleep duration
- Color intensity = sleep quality

### Sleep Architecture (`/apps/mobile/src/components/sleep/SleepArchitecture.tsx`)

Building blocks representing sleep habit construction.

**Metaphor:**

- Blocks = daily sleep achievements
- Building height = progress level
- Foundation stability = consistency

### Sleep Wave Patterns (`/apps/mobile/src/components/sleep/SleepWavePatterns.tsx`)

Wave visualization for sleep rhythm analysis.

**Data Representation:**

- Wave amplitude = sleep variability
- Wave frequency = sleep schedule consistency
- Wave harmonics = quality patterns

## Smart Alarm Logic

### AI-Powered Wake Time Calculation

```typescript
// Example smart alarm calculation logic
function calculateOptimalWakeTime(profile: SleepProfile, date: Date): Date {
  const baseWakeTime = isWeekend(date)
    ? profile.latestWakeTimeWeekend
    : profile.latestWakeTimeWeekday;

  // Apply learning data adjustments
  const dayOfWeek = date.getDay();
  const qualityPattern = profile.learningData.wakeQualityPattern;
  const historicalSuccess = qualityPattern?.[dayOfWeek] || 3;

  // Adjust based on sleep debt
  const debtAdjustment = Math.min(profile.sleepDebt * 15, 60); // Max 1hr earlier

  // Calculate optimal time
  const optimalTime = new Date(baseWakeTime);
  optimalTime.setMinutes(optimalTime.getMinutes() - debtAdjustment);

  return optimalTime;
}
```

### Yolo Weekend Mode

```typescript
interface YoloWeekendLogic {
  enabled: boolean;
  flexibilityMinutes: number; // Extra sleep allowance
  smartSnoozeLimit: number; // Intelligent snooze extension
  compromiseDetection: boolean; // Detect when to be strict vs flexible
}
```

## Data Services

### Database Services (`/apps/mobile/src/db/services/`)

**Sleep Profile Service:**

```typescript
// Core sleep profile operations
class SleepProfileService {
  async createProfile(userId: string, goals: SleepGoals): Promise<SleepProfile>;
  async updateLearningData(
    profileId: string,
    data: LearningData,
  ): Promise<void>;
  async calculateSleepDebt(profileId: string): Promise<number>;
  async getOptimalBedtime(
    profileId: string,
    targetWakeTime: Date,
  ): Promise<Date>;
}
```

**Smart Alarm Service:**

```typescript
// AI-powered alarm scheduling
class SmartAlarmService {
  async scheduleSmartAlarm(profileId: string, date: Date): Promise<SmartAlarm>;
  async adaptWakeTime(
    alarmId: string,
    contextFactors: ContextFactors,
  ): Promise<Date>;
  async handleYoloMode(alarmId: string): Promise<void>;
  async processWakeUpResult(
    alarmId: string,
    result: WakeUpResult,
  ): Promise<void>;
}
```

## Analytics Engine

### Pattern Recognition

```typescript
interface SleepPatternAnalysis {
  chronotype: "early_bird" | "night_owl" | "flexible";
  optimalSleepDuration: number; // minutes
  consistencyTrend: "improving" | "stable" | "declining";
  environmentalSensitivity: {
    temperature: number; // -1 to 1 impact score
    noise: number;
    light: number;
  };
}
```

### Correlation Analysis

```typescript
interface LifestyleCorrelations {
  screenTime: {
    bedtimeDelay: number; // minutes delayed per hour of screen time
    qualityImpact: number; // quality reduction score
    confidence: number; // statistical confidence 0-1
  };
  exercise: {
    qualityBoost: number; // quality improvement score
    optimalTiming: number; // hours before bedtime
    confidence: number;
  };
  caffeine: {
    latencyIncrease: number; // additional minutes to fall asleep
    cutoffTime: number; // latest safe consumption time
    confidence: number;
  };
}
```

## Integration Points

### Notification System Integration

```typescript
// Schedule smart alarms via notification service
await notificationService.scheduleAlarm({
  id: smartAlarm.id,
  title: "Smart Wake-Up",
  body: smartAlarm.metadata.reasonForWakeTime || "Time to wake up!",
  scheduledFor: new Date(smartAlarm.adaptedWakeTime),
  isRecurring: false,
  snoozeMinutes: profile.preferences.smartSnooze ? 9 : 5, // Smart snooze timing
});
```

### Background Audio Integration

```typescript
// Wake-up method execution
await wakeUpService.executeWakeUp({
  method: {
    type: dailyRecord.wakeUpMethod,
    settings: { volume: profile.preferences.volume },
  },
  commitmentLevel: determineCommitmentLevel(profile, smartAlarm),
  targetTime: new Date(smartAlarm.adaptedWakeTime),
  prepTime: new Date(smartAlarm.plannedBedtime),
});
```

### Habit System Integration

```typescript
// Bedtime/morning routine correlation
interface SleepHabitIntegration {
  bedtimeRoutineImpact: number; // sleep quality improvement
  morningRoutineConsistency: number; // routine completion rate
  habitStreakBonus: number; // sleep score bonus for habit streaks
}
```

## Implementation Status

✅ **Working:**

- Comprehensive database schema with all sleep tracking tables
- Sleep profile management with adaptive learning
- Smart alarm creation and scheduling
- Daily sleep record tracking with lifestyle context
- Sleep analytics materialized views
- Streak tracking and gamification
- Multiple visualization components (Garden, Landscape, River, Architecture, Waves)
- AI-powered wake time calculation
- Yolo weekend mode logic

⚠️ **Partial:**

- Learning data collection (structure ready, needs data pipeline)
- Correlation analysis (database ready, needs analysis engine)
- Visualization data binding (components exist, need real data)
- Smart snooze logic (framework ready, needs ML implementation)

❌ **Not Implemented:**

- Machine learning pipeline for pattern recognition
- Advanced chronotype detection algorithms
- Environmental sensor integration
- Social features and community accountability
- Advanced sleep stage detection
- Health app integrations (HealthKit, Google Fit)

## Usage Examples

### Create Sleep Profile

```typescript
import { sleepProfileService } from "@/db/services/SleepProfile.service";

const profile = await sleepProfileService.createProfile("user-123", {
  sleepDurationGoal: 8.0,
  latestWakeTimeWeekday: "07:30",
  latestWakeTimeWeekend: "09:00",
  yoloWeekendMode: true,
  preferences: {
    soundFile: "gentle-music",
    volume: 0.4,
    vibrate: true,
    gradualWakeup: true,
    smartSnooze: true,
    communityAccountability: false,
  },
});
```

### Schedule Smart Alarm

```typescript
import { smartAlarmService } from "@/db/services/SmartAlarm.service";

const smartAlarm = await smartAlarmService.scheduleSmartAlarm(
  profile.id,
  new Date("2024-01-01"), // Target date
);

console.log(smartAlarm.metadata.reasonForWakeTime);
// "Based on your sleep pattern, waking 15 minutes earlier will improve your morning energy"
```

### Record Daily Sleep Data

```typescript
import { dailySleepRecordService } from "@/db/services/DailySleepRecord.service";

await dailySleepRecordService.recordSleep({
  userId: "user-123",
  date: "2024-01-01",
  actualBedtime: "2024-01-01T23:15:00Z",
  actualWakeUp: "2024-01-02T07:30:00Z",
  sleepQuality: 4,
  morningMood: "good",
  energyLevel: 4,
  screenTimeBeforeBed: 45,
  physicalActivity: 30,
  bedtimeRoutineCompleted: true,
  wakeUpMethod: "music",
  wakeUpSuccess: true,
});
```

### Query Sleep Analytics

```typescript
import { sleepAnalyticsService } from "@/db/services/SleepAnalytics.service";

const weeklyAnalytics = await sleepAnalyticsService.getWeeklyAnalytics(
  "user-123",
  new Date("2024-01-01"),
);

console.log({
  consistencyScore: weeklyAnalytics.consistencyScore,
  dominantPattern: weeklyAnalytics.dominantPattern,
  landscapePoints: weeklyAnalytics.landscapePoints, // For visualization
});
```

## Dependencies

```json
{
  "drizzle-orm": "SQLite ORM for database operations",
  "expo-sqlite": "SQLite database driver",
  "@shopify/react-native-skia": "Advanced visualizations",
  "react-native-reanimated": "Sleep wave animations",
  "expo-notifications": "Smart alarm scheduling"
}
```
