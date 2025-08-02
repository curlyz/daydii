# Sleep Habit Training System

## Core Philosophy

This is **not an alarm clock**. This is a **smart sleep habit trainer** that adapts to your natural patterns and gradually guides you toward your sleep goals.

## How It Works

### 1. User Configuration

- **Target wake time**: When you want to wake up (15-minute increments)
- **Sleep duration**: How much sleep you want (6, 7, or 8 hours)
- **Wake-up method**: How you want to be awakened from sleep
- **Commitment level**: How aggressively to adjust your schedule

### 2. Adaptive Training Process

The app tracks your **actual bedtime** and calculates wake times based on real sleep patterns, gradually shifting toward your target.

#### Example Training Progression:

```
Target: Wake at 7:00 AM, 8 hours sleep

Week 1: User sleeps at 1:00 AM → App wakes at 9:00 AM (8 hrs actual)
Week 2: User sleeps at 12:30 AM → App wakes at 8:30 AM
Week 3: User sleeps at 12:00 AM → App wakes at 8:00 AM
Week 4: User sleeps at 11:30 PM → App wakes at 7:30 AM
Goal: User naturally sleeps at 11:00 PM → Wake at 7:00 AM
```

### 3. Wake-Up Methods

Choose how you want to be awakened for optimal sleep training:

#### Air Conditioner Automation

- **Smart temperature control**: Gradually adjusts room temperature 30 minutes before wake time
- **Natural awakening**: Cooler air naturally signals your body to wake up
- **Integration**: Works with smart thermostats and AC units
- **Best for**: Heavy sleepers who respond to environmental changes

#### Music

- **Gradual volume increase**: Starts at 10% volume, slowly increases over 10 minutes
- **Playlist options**: Choose from energizing, classical, or custom playlists
- **Genre selection**: Pop, rock, acoustic, electronic, or instrumental
- **Best for**: Music lovers who want to start the day with favorite songs

#### Podcast

- **Educational wake-up**: Learn something new while transitioning to consciousness
- **Categories**: News, science, self-improvement, comedy, or business
- **Auto-resume**: Continues from where you left off yesterday
- **Best for**: Curious minds who want productive mornings

#### White Noise - Rain Sounds

- **Natural soundscape**: Gentle rain sounds that gradually increase in intensity
- **Calming transition**: Less jarring than traditional alarms
- **Variations**: Light drizzle, steady rain, or thunderstorm (user choice)
- **Best for**: Sensitive sleepers who prefer gentle, natural awakening

### 4. Commitment Levels

#### Gentle

- **Adjustment rate**: 5-10 minutes earlier per week
- **Flexibility**: High - allows sleeping in occasionally
- **Minimum sleep**: Always guarantees full sleep duration
- **Snooze**: 2-3 snoozes allowed
- **Wake method**: Softer volume/intensity, longer ramp-up time

#### Balanced

- **Adjustment rate**: 10-15 minutes earlier per week
- **Flexibility**: Moderate - consistent most days
- **Minimum sleep**: Guarantees 90% of target duration
- **Snooze**: 1-2 snoozes allowed
- **Wake method**: Standard volume/intensity, moderate ramp-up

#### Strict

- **Adjustment rate**: 15-30 minutes earlier per week
- **Flexibility**: Low - consistent daily schedule
- **Minimum sleep**: May wake with 85% of target duration
- **Snooze**: No snoozing allowed
- **Wake method**: Higher volume/intensity, shorter ramp-up time

## Technical Implementation

### Wake-Up Method Integration

#### Smart Home Integration

```typescript
interface WakeUpMethod {
  type: 'ac_automation' | 'music' | 'podcast' | 'rain_sounds';
  settings: {
    volume?: number; // 0-100
    duration?: number; // minutes
    intensity?: 'low' | 'medium' | 'high';
    playlist?: string;
    temperature?: number; // for AC
  };
}

class WakeUpService {
  async executeWakeUp(method: WakeUpMethod, commitmentLevel: CommitmentLevel) {
    switch (method.type) {
      case 'ac_automation':
        await this.controlAirConditioner(method.settings);
        break;
      case 'music':
        await this.playMusic(method.settings, commitmentLevel);
        break;
      case 'podcast':
        await this.playPodcast(method.settings, commitmentLevel);
        break;
      case 'rain_sounds':
        await this.playRainSounds(method.settings, commitmentLevel);
        break;
    }
  }
}
```

#### Integration Requirements

- **Smart Thermostat API**: Nest, Ecobee, Honeywell integration
- **Music Streaming**: Spotify, Apple Music, YouTube Music APIs
- **Podcast Services**: Apple Podcasts, Spotify, Google Podcasts
- **Audio System**: React Native audio playback with volume control
- **Device Permissions**: Microphone (for ambient noise detection), location (for weather-based adjustments)

### Sleep Tracking Methods

#### Phase 1: Manual Input

- User confirms bedtime when going to sleep
- Simple "I'm going to bed now" button
- Manual correction if forgotten

#### Phase 2: Smart Detection (Future)

- Motion sensors to detect phone placement
- Screen usage patterns
- Integration with health apps

### Wake Time Calculation Algorithm

```typescript
function calculateOptimalWakeTime(
  actualBedtime: Date,
  targetWakeTime: Date,
  sleepDuration: number,
  commitmentLevel: 'gentle' | 'balanced' | 'strict',
  wakeUpMethod: WakeUpMethod,
  weekNumber: number
): { wakeTime: Date; prepTime: Date } {
  const idealWakeTime = new Date(
    actualBedtime.getTime() + sleepDuration * 60 * 60 * 1000
  );
  const adjustmentRate = getAdjustmentRate(commitmentLevel);
  const weeklyAdjustment = weekNumber * adjustmentRate;
  
  const finalWakeTime = new Date(idealWakeTime.getTime() - weeklyAdjustment);
  
  // Calculate preparation time based on wake-up method
  const prepDuration = getWakeUpPrepDuration(wakeUpMethod, commitmentLevel);
  const prepTime = new Date(finalWakeTime.getTime() - prepDuration);

  return { wakeTime: finalWakeTime, prepTime };
}

function getWakeUpPrepDuration(
  method: WakeUpMethod, 
  commitment: CommitmentLevel
): number {
  const baseDuration = {
    'ac_automation': 30 * 60 * 1000, // 30 minutes
    'music': 10 * 60 * 1000,         // 10 minutes
    'podcast': 5 * 60 * 1000,        // 5 minutes
    'rain_sounds': 15 * 60 * 1000    // 15 minutes
  };
  
  const multiplier = commitment === 'gentle' ? 1.5 : 
                    commitment === 'strict' ? 0.7 : 1.0;
                    
  return baseDuration[method.type] * multiplier;
}
```

### Safety Guards

1. **Minimum Sleep Protection**
   - Never wake user with less than 5 hours sleep
   - Adjust targets if user consistently sleeps very late

2. **Gradual Progression**
   - Maximum 30-minute adjustment per week (even on strict)
   - Pause adjustments if user struggles to adapt

3. **Weekend Flexibility**
   - Allow 1-2 hour later wake times on weekends
   - Resume regular schedule on Monday

## User Interface Design

### Sleep Configuration Screen

```
┌─ Sleep Training Setup ─┐
│                        │
│ Sleep Duration         │
│ ○ 6 hrs ● 7 hrs ○ 8hrs │
│                        │
│ Target Wake Time       │
│ ┌─ ‹  7:00 AM  › ──┐   │
│ │ (tap arrows)      │   │
│ └───────────────────┘   │
│                        │
│ Wake-Up Method         │
│ ○ AC Auto ● Music      │
│ ○ Podcast ○ Rain       │
│                        │
│ Commitment Level       │
│ ○ Gentle ● Balanced    │
│ ○ Strict               │
│                        │
│ ┌─ Start Training ──┐  │
│ │                   │  │
│ └───────────────────┘  │
└────────────────────────┘
```

### Daily Sleep Dashboard

```
┌─ Tonight's Plan ───────┐
│                        │
│ Bedtime Suggestion     │
│ 11:30 PM               │
│ (for 7:45 AM wake)     │
│                        │
│ Current Streak: 12 days│
│                        │
│ ┌─ Going to Bed ────┐  │
│ │                   │  │
│ └───────────────────┘  │
│                        │
│ Progress This Week     │
│ ████████░░ 80%         │
│                        │
└────────────────────────┘
```

## Success Metrics

### Individual Progress

- **Consistency score**: How often user hits target wake time
- **Adaptation rate**: How quickly approaching target
- **Sleep quality**: Self-reported energy levels
- **Streak tracking**: Consecutive days of successful wake times

### Habit Formation Indicators

- Naturally going to bed earlier without prompts
- Waking up before alarm consistently
- Improved morning energy levels
- Reduced reliance on snooze function

## Integration with Habit System

### Morning Routine Connection

- Link wake time success to morning habit completion
- Bonus points for consistent sleep schedule
- Early wake time unlocks additional habit challenges

### Evening Routine Integration

- Bedtime reminders based on target schedule
- Wind-down habit prompts (reading, meditation)
- Phone usage reduction before bed

## Data Privacy

- All sleep data stored locally on device
- No cloud sync of sensitive sleep patterns
- Optional anonymous analytics for app improvement
- User controls all data sharing preferences

## Future Enhancements

### Phase 2 Features

- **Advanced Wake Methods**: Smart lights (Philips Hue), voice assistants, vibrating bed
- **Sleep cycle optimization**: Wake during light sleep phases using wearable data
- **Partner coordination**: Synchronized wake times for couples with different schedules
- **Seasonal adjustment**: Automatic daylight savings time and seasonal pattern adaptation
- **Weather integration**: Adjust wake methods based on weather conditions

### Phase 3 Features

- **AI-powered coaching**: Personalized sleep advice based on patterns and preferences
- **Environmental tracking**: Temperature, humidity, air quality, noise level monitoring
- **Travel optimization**: Automatic time zone adjustment and jet lag mitigation
- **Calendar integration**: Optimal bedtime suggestions based on next day's schedule
- **Health app sync**: Integration with fitness trackers, heart rate monitors
- **Smart home ecosystem**: Full integration with IoT devices for optimal sleep environment

---

_This system focuses on sustainable habit formation rather than rigid scheduling, helping users naturally develop healthier sleep patterns through gradual, intelligent adaptation and personalized wake-up experiences that work with their lifestyle and preferences._
