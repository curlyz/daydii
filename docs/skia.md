# Skia Graphics Integration Implementation Plan

## 🎯 Overview
Implementation plan for UX-focused **React Native Skia** components in the Rise Wake Up app. Focus is on **visual appeal, smooth animations, and native performance** with seamless glass design integration.

## 🔥 Why Skia is Perfect for This Project

**Native Performance:**
- ✅ **60fps guaranteed** - GPU accelerated rendering
- ✅ **Works with React Native 0.79.5** - Your current setup
- ✅ **Smaller bundle size** - No web dependencies
- ✅ **Battery efficient** - Hardware acceleration

**Perfect Glass Integration:**
- ✅ **Blur effects** - Native backdrop filters
- ✅ **Gradient support** - Smooth color transitions
- ✅ **Transparency** - True alpha blending
- ✅ **Reanimated sync** - Smooth state-driven animations

## 📦 Current Codebase Analysis

### ✅ Existing Infrastructure
- **Glass Design System**: Complete glassmorphism components in `src/components/`
- **Screen Structure**: 4 main screens (Home, Habit, Healing, Alarm)
- **Background System**: `LivingGradient` with context management
- **Navigation**: Bottom tabs with React Navigation
- **Gesture Handler**: Already installed (enables Reanimated)

### ❌ Missing Components
- No Skia dependencies installed
- No animated graphics components
- No Skia-Glass integration wrapper

## 🚀 Implementation Plan

### Phase 1: Dependencies & Setup
```bash
npm install @shopify/react-native-skia
# Reanimated already available via gesture handler
```

**Platform Setup:**
- iOS: Auto-linking (no additional setup)
- Android: Auto-linking (no additional setup)
- Compatible with Expo development build

### Phase 2: Core Skia Components

#### 2.1 GlassCanvas Wrapper (`src/components/GlassCanvas.tsx`)
**Purpose**: Core wrapper that integrates Skia Canvas with the glass design system

**Features**:
- Glass container with Skia Canvas inside
- Loading states with glass styling
- Touch interaction handling
- Reanimated shared values integration
- TypeScript interfaces for all interactions

**Props**:
```typescript
interface GlassCanvasProps {
  children: React.ReactNode;   // Skia drawing commands
  variant?: GlassVariant;      // Glass styling variant
  depth?: GlassDepth;          // Glass depth effect
  style?: ViewStyle;
  onTouch?: (x: number, y: number) => void;
  enableInteraction?: boolean;
}
```

**Implementation Pattern**:
```typescript
import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useSharedValue } from 'react-native-reanimated';
import GlassCard from './GlassCard';

const GlassCanvas = ({ children, variant, depth, style, onTouch }) => {
  return (
    <GlassCard variant={variant} depth={depth} style={style}>
      <Canvas style={{ flex: 1 }} onTouch={onTouch}>
        {children}
      </Canvas>
    </GlassCard>
  );
};
```

#### 2.2 Smart Snooze Alarm (`src/components/SmartSnoozeAlarm.tsx`)
**Purpose**: Animated alarm clock with progressive snooze difficulty

**UX Features**:
- **Visual Clock**: Animated clock hands showing current time
- **Progressive Difficulty**: Snooze button shrinks/moves with each attempt
- **Pulse Animation**: Urgent pulsing effect as alarm continues
- **Touch Feedback**: Button responds to touch with scale/color changes

**Skia Elements**:
```typescript
// Clock face with hands
<Circle cx={150} cy={150} r={120} color="rgba(255,255,255,0.1)" />
<Path path={hourHandPath} color="#FFFFFF" strokeWidth={4} />
<Path path={minuteHandPath} color="#FFFFFF" strokeWidth={2} />

// Snooze button (gets smaller each time)
<Circle 
  cx={150} 
  cy={300} 
  r={snoozeSize} 
  color="rgba(255,100,100,0.8)"
/>
```

**Animations**:
```typescript
const snoozeCount = useSharedValue(0);
const buttonSize = useSharedValue(50);
const pulseScale = useSharedValue(1);

// Progressive difficulty
const handleSnooze = () => {
  snoozeCount.value += 1;
  buttonSize.value = Math.max(30, 50 - (snoozeCount.value * 5));
  
  // Pulse animation
  pulseScale.value = withRepeat(
    withSequence(
      withTiming(1.2, { duration: 200 }),
      withTiming(1, { duration: 200 })
    ),
    3, false
  );
};
```

#### 2.3 Habit Progress Rings (`src/components/HabitProgressRings.tsx`)
**Purpose**: Animated ring stack showing habit completion progress

**UX Features**:
- **Stacked Rings**: 5 rings stacked vertically, each representing a habit
- **Fill Animation**: Rings fill up with smooth color gradients
- **Completion Burst**: Particle explosion when habit completes
- **Touch Interaction**: Tap ring to see habit details

**Skia Elements**:
```typescript
// Habit ring with gradient fill
<Circle
  cx={150}
  cy={100 + (index * 60)}
  r={40}
  style="stroke"
  strokeWidth={8}
  color="rgba(255,255,255,0.2)"
/>

// Progress fill
<Circle
  cx={150}
  cy={100 + (index * 60)}
  r={40}
  style="stroke"
  strokeWidth={8}
  start={0}
  end={progress * 360}
>
  <LinearGradient
    start={vec(100, 100)}
    end={vec(200, 100)}
    colors={['#4FC3F7', '#81C784']}
  />
</Circle>

// Completion particles
{isCompleted && (
  <Group>
    {particles.map(particle => (
      <Circle
        key={particle.id}
        cx={particle.x}
        cy={particle.y}
        r={particle.size}
        color={particle.color}
        opacity={particle.opacity}
      />
    ))}
  </Group>
)}
```

**Animations**:
```typescript
const ringProgress = useSharedValue(0);
const particles = useSharedValue([]);

const completeHabit = (habitId: string) => {
  // Ring fill animation
  ringProgress.value = withTiming(1, { duration: 1000 });
  
  // Particle burst
  const newParticles = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    x: 150 + Math.random() * 100 - 50,
    y: 150 + Math.random() * 100 - 50,
    size: Math.random() * 5 + 2,
    color: `hsl(${Math.random() * 360}, 70%, 60%)`,
    opacity: 1
  }));
  
  particles.value = newParticles;
  
  // Fade out particles
  particles.value = particles.value.map(p => ({
    ...p,
    opacity: withTiming(0, { duration: 2000 })
  }));
};
```

#### 2.4 Breathing Meditation Sphere (`src/components/BreathingMeditationSphere.tsx`)
**Purpose**: Animated sphere that guides breathing exercises

**UX Features**:
- **Breathing Rhythm**: Sphere expands/contracts for inhale/exhale
- **Color Transitions**: Calming colors that shift during breathing phases
- **Progress Ring**: Visual progress around the meditation sphere
- **Phase Indicators**: Text showing "Inhale", "Hold", "Exhale"

**Skia Elements**:
```typescript
// Main breathing sphere
<Circle
  cx={150}
  cy={150}
  r={breathingRadius}
>
  <RadialGradient
    c={vec(150, 150)}
    r={breathingRadius}
    colors={breathingColors}
  />
</Circle>

// Progress ring
<Circle
  cx={150}
  cy={150}
  r={120}
  style="stroke"
  strokeWidth={4}
  color="rgba(255,255,255,0.3)"
/>

<Circle
  cx={150}
  cy={150}
  r={120}
  style="stroke"
  strokeWidth={4}
  start={0}
  end={sessionProgress * 360}
  color="#4FC3F7"
/>

// Ambient particles
{ambientParticles.map(particle => (
  <Circle
    key={particle.id}
    cx={particle.x}
    cy={particle.y}
    r={particle.size}
    color="rgba(255,255,255,0.6)"
    opacity={particle.opacity}
  />
))}
```

**Animations**:
```typescript
const breathingPhase = useSharedValue<'inhale' | 'hold' | 'exhale' | 'pause'>('inhale');
const sphereRadius = useSharedValue(60);
const breathingColors = useSharedValue(['#4FC3F7', '#81C784']);

const startBreathingCycle = () => {
  const cycle = () => {
    // Inhale phase
    breathingPhase.value = 'inhale';
    sphereRadius.value = withTiming(90, { duration: 4000 });
    breathingColors.value = ['#4FC3F7', '#81C784'];
    
    setTimeout(() => {
      // Hold phase
      breathingPhase.value = 'hold';
      // Keep radius, change colors
      breathingColors.value = ['#81C784', '#4FC3F7'];
    }, 4000);
    
    setTimeout(() => {
      // Exhale phase
      breathingPhase.value = 'exhale';
      sphereRadius.value = withTiming(60, { duration: 6000 });
      breathingColors.value = ['#FFB74D', '#FF8A65'];
    }, 6000);
    
    setTimeout(() => {
      // Pause phase
      breathingPhase.value = 'pause';
      // Brief pause before next cycle
      setTimeout(cycle, 1000);
    }, 12000);
  };
  
  cycle();
};
```

#### 2.5 Morning Sunrise Wake-Up (`src/components/MorningSunriseWakeUp.tsx`)
**Purpose**: Animated sunrise simulation for natural wake-up

**UX Features**:
- **Gradient Progression**: Background transitions from dark to bright
- **Sun Animation**: Sun rises from horizon with realistic movement
- **Cloud Movement**: Subtle cloud animations across the sky
- **Interactive Control**: Tap to speed up or slow down sunrise

**Skia Elements**:
```typescript
// Sky gradient background
<Rect x={0} y={0} width={400} height={300}>
  <LinearGradient
    start={vec(0, 0)}
    end={vec(0, 300)}
    colors={skyColors}
  />
</Rect>

// Sun with glow effect
<Circle cx={sunX} cy={sunY} r={30}>
  <RadialGradient
    c={vec(sunX, sunY)}
    r={50}
    colors={['#FFD700', '#FFA500', 'transparent']}
  />
</Circle>

// Horizon line
<Rect x={0} y={250} width={400} height={50} color="#2E7D32" />

// Floating clouds
{clouds.map(cloud => (
  <Group key={cloud.id} transform={[{ translateX: cloud.x }]}>
    <Circle cx={0} cy={cloud.y} r={20} color="rgba(255,255,255,0.8)" />
    <Circle cx={15} cy={cloud.y} r={25} color="rgba(255,255,255,0.8)" />
    <Circle cx={-15} cy={cloud.y} r={18} color="rgba(255,255,255,0.8)" />
  </Group>
))}
```

**Animations**:
```typescript
const sunProgress = useSharedValue(0);
const sunX = useSharedValue(50);
const sunY = useSharedValue(250);
const skyColors = useSharedValue(['#0D1B2A', '#1B263B', '#415A77']);

const startSunrise = () => {
  // 15-minute sunrise sequence
  sunProgress.value = withTiming(1, { duration: 15 * 60 * 1000 });
  
  // Sun movement arc
  sunX.value = withTiming(350, { duration: 15 * 60 * 1000 });
  sunY.value = withTiming(100, { 
    duration: 15 * 60 * 1000,
    easing: Easing.out(Easing.quad)
  });
  
  // Sky color transition
  skyColors.value = withTiming(
    ['#FFB74D', '#FFC107', '#FFEB3B'], 
    { duration: 15 * 60 * 1000 }
  );
};
```

### Phase 3: Screen Integration

#### 3.1 Alarm Screen Integration
**File**: `src/screens/AlarmScreen.tsx`

Replace existing content with:
```typescript
import SmartSnoozeAlarm from '../components/SmartSnoozeAlarm';
import MorningSunriseWakeUp from '../components/MorningSunriseWakeUp';

const AlarmScreen = () => {
  const [isAlarmActive, setIsAlarmActive] = useState(false);
  const [snoozeCount, setSnoozeCount] = useState(0);
  
  return (
    <View style={styles.container}>
      <LivingGradient gradient={currentGradient} style={styles.background} />
      
      {/* Background sunrise animation */}
      <MorningSunriseWakeUp 
        isActive={isAlarmActive}
        onSunriseComplete={() => setIsAlarmActive(true)}
      />
      
      {/* Main alarm interface */}
      <SmartSnoozeAlarm
        isActive={isAlarmActive}
        snoozeCount={snoozeCount}
        onSnooze={() => setSnoozeCount(prev => prev + 1)}
        onDismiss={() => setIsAlarmActive(false)}
      />
    </View>
  );
};
```

#### 3.2 Habit Screen Integration
**File**: `src/screens/HabitScreen.tsx`

Add to existing layout:
```typescript
import HabitProgressRings from '../components/HabitProgressRings';

const HabitScreen = () => {
  const [habits, setHabits] = useState([
    { id: '1', name: 'Drink Water', progress: 0.75, completed: false },
    { id: '2', name: 'Meditation', progress: 1.0, completed: true },
    { id: '3', name: 'Exercise', progress: 0.3, completed: false },
    { id: '4', name: 'Read', progress: 0, completed: false },
    { id: '5', name: 'Journal', progress: 0.5, completed: false },
  ]);

  return (
    <View style={styles.container}>
      <LivingGradient gradient={currentGradient} style={styles.background} />
      
      {/* Add Skia habit rings */}
      <HabitProgressRings
        habits={habits}
        onHabitComplete={(habitId) => {
          setHabits(prev => prev.map(h => 
            h.id === habitId ? { ...h, completed: true, progress: 1.0 } : h
          ));
        }}
      />
      
      {/* Keep existing glass cards below */}
      <ScrollView>
        {/* Existing habit cards */}
      </ScrollView>
    </View>
  );
};
```

#### 3.3 Healing Screen Integration
**File**: `src/screens/HealingScreen.tsx`

Add to existing mindfulness content:
```typescript
import BreathingMeditationSphere from '../components/BreathingMeditationSphere';

const HealingScreen = () => {
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(300); // 5 minutes
  
  return (
    <View style={styles.container}>
      <LivingGradient gradient={currentGradient} style={styles.background} />
      
      <ScrollView>
        {/* Add breathing meditation sphere */}
        <BreathingMeditationSphere
          isActive={isSessionActive}
          duration={sessionDuration}
          onSessionStart={() => setIsSessionActive(true)}
          onSessionComplete={() => setIsSessionActive(false)}
        />
        
        {/* Keep existing mindfulness cards */}
        <GlassCard>
          <Text>Today's Healing Intention</Text>
        </GlassCard>
      </ScrollView>
    </View>
  );
};
```

### Phase 4: State Management Integration

#### 4.1 Alarm Context (`src/contexts/AlarmContext.tsx`)
```typescript
interface AlarmState {
  isActive: boolean;
  snoozeCount: number;
  sunriseProgress: number;
  nextAlarmTime: Date;
  alarmSound: 'gentle' | 'nature' | 'classical';
}

const AlarmContext = createContext<{
  state: AlarmState;
  actions: {
    setAlarm: (time: Date) => void;
    snoozeAlarm: () => void;
    dismissAlarm: () => void;
    startSunrise: () => void;
  };
}>(null);
```

#### 4.2 Habit Context (`src/contexts/HabitContext.tsx`)
```typescript
interface HabitState {
  habits: Habit[];
  dailyProgress: number;
  streakCount: number;
  completedToday: string[];
  weeklyStats: { day: string; completed: number }[];
}

const HabitContext = createContext<{
  state: HabitState;
  actions: {
    completeHabit: (habitId: string) => void;
    resetDailyProgress: () => void;
    updateHabitOrder: (habits: Habit[]) => void;
  };
}>(null);
```

#### 4.3 Meditation Context (`src/contexts/MeditationContext.tsx`)
```typescript
interface MeditationState {
  isActive: boolean;
  sessionType: 'breathing' | 'mindfulness' | 'body-scan';
  duration: number;
  breathingPhase: 'inhale' | 'hold' | 'exhale' | 'pause';
  totalSessions: number;
  totalMinutes: number;
}

const MeditationContext = createContext<{
  state: MeditationState;
  actions: {
    startSession: (type: string, duration: number) => void;
    pauseSession: () => void;
    completeSession: () => void;
    updateBreathingPhase: (phase: string) => void;
  };
}>(null);
```

## 🎨 Design Integration with Glass System

### Skia + Glass Perfect Combination:
```typescript
// Glass card with Skia canvas inside
<GlassCard variant="lighter" depth={3} style={styles.card}>
  <Canvas style={styles.canvas}>
    {/* Skia animations here */}
    <Circle cx={150} cy={150} r={60}>
      <LinearGradient
        start={vec(100, 100)}
        end={vec(200, 200)}
        colors={['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.2)']}
      />
    </Circle>
  </Canvas>
</GlassCard>
```

### Color Palette Integration:
```typescript
// Use your existing glass design tokens
const glassColors = {
  primary: 'rgba(255,255,255,0.15)',
  secondary: 'rgba(255,255,255,0.08)',
  accent: '#4FC3F7',
  success: '#81C784',
  warning: '#FFB74D',
  danger: '#FF8A65',
};
```

## 🔧 Technical Implementation

### Component Architecture:
```
src/components/
├── skia/
│   ├── GlassCanvas.tsx              (Core wrapper)
│   ├── SmartSnoozeAlarm.tsx         (Alarm animations)
│   ├── HabitProgressRings.tsx       (Habit tracking)
│   ├── BreathingMeditationSphere.tsx (Meditation)
│   └── MorningSunriseWakeUp.tsx     (Sunrise)
├── contexts/
│   ├── AlarmContext.tsx
│   ├── HabitContext.tsx
│   └── MeditationContext.tsx
```

### Export Integration (`src/components/index.ts`):
```typescript
// Skia Components
export { default as GlassCanvas } from './skia/GlassCanvas';
export { default as SmartSnoozeAlarm } from './skia/SmartSnoozeAlarm';
export { default as HabitProgressRings } from './skia/HabitProgressRings';
export { default as BreathingMeditationSphere } from './skia/BreathingMeditationSphere';
export { default as MorningSunriseWakeUp } from './skia/MorningSunriseWakeUp';

// Context Providers
export { AlarmProvider, useAlarm } from './contexts/AlarmContext';
export { HabitProvider, useHabit } from './contexts/HabitContext';
export { MeditationProvider, useMeditation } from './contexts/MeditationContext';
```

## 🎯 Success Criteria

### Visual Goals:
- ✅ Smooth 60fps animations on all devices
- ✅ Seamless integration with existing glass design
- ✅ Interactive elements respond naturally to touch
- ✅ Loading states maintain glass aesthetic

### UX Goals:
- ✅ **Alarm**: Progressively harder to snooze, beautiful sunrise wake-up
- ✅ **Habits**: Satisfying completion animations, visual progress tracking
- ✅ **Meditation**: Calming breathing guidance, immersive experience
- ✅ **Overall**: Enhanced app experience with smooth graphics

### Technical Goals:
- ✅ TypeScript types for all Skia interactions
- ✅ Reanimated integration for state-driven animations
- ✅ Context providers for state management
- ✅ Performance monitoring and optimization

## 🚦 Implementation Steps

1. **Install Skia dependencies**
2. **Create GlassCanvas wrapper component**
3. **Implement SmartSnoozeAlarm with clock animations**
4. **Implement HabitProgressRings with particle effects**
5. **Implement BreathingMeditationSphere with breathing rhythms**
6. **Implement MorningSunriseWakeUp with gradient transitions**
7. **Create state management contexts**
8. **Integrate components into existing screens**
9. **Add TypeScript exports to index.ts**
10. **Test animations and touch interactions**

---

**Ready to build beautiful, performant graphics with Skia!** 🎨⚡

*This will give you everything Spline promised, but actually working in React Native with native performance!*