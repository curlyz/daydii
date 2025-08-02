# 🎯 Focus Screen - Lofi Pomodoro Timer

## Overview

The Focus screen implements a Pomodoro timer with a distinctive **lofi aesthetic** designed for mindful productivity. It combines the proven Pomodoro Technique with warm, organic visual design inspired by analog warmth and digital zen principles.

**Current Implementation**: Clean, minimal interface with horizontal progress tracking, no-emoji design, and simplified timer display showing minutes only.

---

## 🎨 Design Philosophy

### Core Lofi Principles Applied

**1. Analog Warmth meets Digital Zen**
- Soft, muted color palette inspired by vintage aesthetic
- Organic shapes with slightly imperfect, hand-drawn feel
- Generous breathing space and relaxed layout
- Subtle shadows and gradients instead of harsh edges

**2. Visual Hierarchy**
```
Timer Display (60% screen) → Primary Action → Configuration → Info
```

**3. Mobile-First UX**
- 36px timer font for subtle, non-distracting display
- 44px minimum touch targets
- Thumb-zone optimized layout
- One-handed operation support

---

## 🎨 Color Palette

### Primary Lofi Colors
```css
/* Warm Cream - Primary text, timer display */
#F5F1E8

/* Dusty Rose - Focus state, accents, progress */
#D4A574

/* Sage Green - Break state, secondary actions */
#A8B5A0

/* Soft Brown - Borders, shadows, subtle elements */
#8B6F47
```

### Usage Guidelines
- **Focus Sessions**: Dusty Rose (`#D4A574`) for progress, buttons, active states
- **Break Sessions**: Sage Green (`#A8B5A0`) for calming break indication
- **Neutral Elements**: Warm Cream (`#F5F1E8`) with soft brown shadows
- **All colors use alpha transparency** for layering and depth

---

## 🔄 Component Architecture

### State Management
```typescript
// Pomodoro Configuration
focusDuration: 15-60 minutes (5min increments)
breakDuration: 5-20 minutes
longBreakDuration: 15 minutes (fixed)
cycles: 2, 4, 6, or 8

// Timer State
isActive: boolean
isPaused: boolean
timeLeft: seconds
currentCycle: 1-8
isBreak: boolean
completedCycles: number
```

### Core Functions
```typescript
startTimer() → Begins focus/break session
pauseTimer() → Toggles pause state
resetTimer() → Resets to initial state
handleTimerComplete() → Auto-transitions between focus/break
```

---

## 🎯 Visual Components

### 1. Hero Timer Section (50% screen)

**Horizontal Progress Bar**
- Full-width 8px height with rounded corners
- Smooth left-to-right animation showing session progress
- Color-coded: Dusty Rose (focus) / Sage Green (break)
- Subtle glow effect with shadow

**Timer Display**
- 36px font weight 300 for readability
- Warm cream color with soft brown shadow
- Minutes-only format (e.g., "25m", "5m") - no seconds
- Subtitle text shows current state: "breathe & focus" / "rest & recharge"

**Cycle Progress Dots**
- Visual representation of session progress
- Completed: Sage green with glow
- Active: Dusty rose with scale animation
- Pending: Translucent cream

### 2. Primary Action Button

**Start State**
- Pill-shaped button (32px border radius)
- Dusty rose background with warm gradient
- 48px horizontal padding for prominent presence
- Soft drop shadow for depth

**Active State**
- Two circular control buttons (64px diameter)
- Play/Pause and Reset functionality
- Translucent cream background
- Iconography-based for minimal distraction

### 3. Configuration Section

**Time Pickers**
- Horizontal arrow navigation
- 48px touch targets for accessibility
- Soft background with subtle borders
- Smooth animation transitions between values

**Option Groups**
- 64px height buttons with rounded corners
- Translucent backgrounds with selective highlighting
- Visual selection indicators (14px glowing dots)

---

## 🎬 Animation System

### Progress Animation
```typescript
// Smooth horizontal progress bar animation
Animated.timing(progressAnimation, {
  toValue: progress,
  duration: 100,
  useNativeDriver: false,
}).start();
```

### State Transitions
- Soft morphing between focus/break colors
- Gentle opacity/scale animations for time changes
- Organic shape transitions without harsh cuts
- Progress ring smooth interpolation

### Micro-Interactions
- Haptic feedback on all interactions
- Gentle hover states with scale effects
- Breathing button animations
- Completion notification with success haptic

---

## 🔧 Technical Implementation

### Progress Calculation
```typescript
const totalDuration = isBreak 
  ? (currentCycle % 4 === 0 ? longBreakDuration : breakDuration) * 60
  : focusDuration * 60;
const progress = 1 - (timeLeft / totalDuration);
```

### Horizontal Progress Implementation
Using React Native's Animated.View with width interpolation:
```typescript
<Animated.View
  style={[
    styles.progressBarFill,
    {
      width: progressAnimation.interpolate({
        inputRange: [0, 1],
        outputRange: ['0%', '100%'],
      }),
    },
  ]}
/>
```

### Responsive Design
- Uses `Dimensions.get('window')` for screen-aware sizing
- Proportional spacing system (32px/24px/16px)
- Flexible layouts that adapt to different screen sizes

---

## 🎭 UX Behavior

### Timer Logic
1. **Focus Session** → Short Break → Focus Session → Short Break → Focus Session → Short Break → Focus Session → **Long Break**
2. Auto-transition between sessions with haptic notification
3. Visual state changes: background color, progress color, subtitle text
4. Cycle completion tracking with dot indicators

### Configuration UX
- Settings only accessible when timer is inactive
- Immediate visual feedback on selection changes
- Smooth transitions prevent jarring state changes
- Smart defaults: 25min focus, 5min break, 4 cycles
- Clean, emoji-free interface for professional aesthetic

### Accessibility Features
- High contrast color ratios
- Large touch targets (44px minimum)
- Screen reader compatible labels
- Haptic feedback for audio-impaired users
- Support for system font scaling

---

## 🌸 Lofi Details

### Organic Shapes
- Slightly asymmetrical shadows for hand-drawn feel
- Varied corner radius (16px-32px) for organic appearance
- Soft, layered drop shadows instead of harsh borders

### Typography Choices
- Light weight fonts (200-400) for elegance
- Generous letter spacing for readability
- Italic styling for secondary text to add personality
- Consistent hierarchy: 64px → 20px → 16px → 14px

### Texture & Depth
- Multiple soft shadows for layered depth perception
- Subtle transparency overlays for texture
- Gradient backgrounds that feel hand-crafted
- Warm color temperature throughout

---

## 🎵 Audio Integration

### AudioController Integration
The Focus screen now includes full AudioController integration for ambient focus sounds:

```typescript
const { audioState, playPreview, stopPreview, emergencyStop } = useAudioController();
```

### Sound Options
- **Music**: Ambient lofi music for focus sessions
- **Rain Sounds**: Natural soundscape for concentration
- **Silent**: No audio during focus sessions

### Audio Behavior
```typescript
// Start focus sound when timer begins (focus sessions only)
if (focusSound !== 'off' && !isBreak) {
  await playPreview(focusSound);
}

// Pause/resume audio with timer state
if (!isPaused && focusSound !== 'off' && !isBreak) {
  await playPreview(focusSound);
} else {
  await stopPreview();
}

// Emergency stop on shake detection
useShakeDetection({
  onShake: async () => {
    await emergencyStop();
    setBackground('focus');
  },
});
```

### Audio State Management
- Plays during focus sessions only (not during breaks)
- Automatically pauses/resumes with timer
- Stops on timer reset or completion
- Emergency stop via shake detection
- Seamless transitions between focus/break states

---

## 🚀 Integration Points

### Background Context
```typescript
useShakeDetection({
  threshold: 1.2,
  debounce: 800,
  onShake: () => setBackground('focus'),
});
```

### Navigation Integration
- Follows app's glassmorphism design language
- Consistent with other screen patterns
- Shake detection for gradient changes
- Seamless integration with tab navigator

### State Persistence
- Configuration saved to local storage
- Timer state maintained during app backgrounding
- Progress preservation across sessions
- Audio preferences maintained across sessions

---

## 📱 Mobile Considerations

### Performance Optimizations
- Native driver animations where possible
- Efficient re-renders with proper memoization
- Minimal state updates during timer countdown
- Smooth 60fps animations

### Battery Efficiency
- Timer uses efficient interval management
- Animations pause when app is backgrounded
- Cleanup timers properly on unmount

### Platform Adaptations
- iOS: Leverage haptic engine fully
- Android: Graceful haptic fallbacks
- Screen reader compatibility
- Support for system accessibility settings

---

## 🎯 Success Metrics

### User Engagement
- **Session Completion Rate**: Target 80%+ completion rate for started sessions
- **Daily Return Rate**: Users returning within 24 hours
- **Cycle Progression**: Users completing full 4-cycle sessions

### UX Quality
- **Time to Start**: <3 seconds from screen load to timer start
- **Configuration Speed**: <30 seconds to customize settings
- **Visual Clarity**: Timer readable from 2 feet away

---

## 🔮 Future Enhancements

### Smart Features
- **Adaptive Timing**: Learn user patterns and suggest optimal durations
- **Context Awareness**: Calendar integration for meeting-aware sessions
- **Performance Insights**: Focus quality tracking and recommendations

### Advanced UX
- **Custom Color Themes**: User-defined lofi color palettes
- **Ambient Sounds**: Optional background audio integration
- **Gesture Controls**: Swipe gestures for quick time adjustments

---

## 📋 Implementation Checklist

### Core Features ✅
- [x] Pomodoro timer functionality
- [x] Horizontal progress visualization
- [x] Focus/break state management
- [x] Cycle tracking and progression
- [x] Configuration interface
- [x] Minutes-only timer display
- [x] Emoji-free clean interface
- [x] AudioController integration
- [x] Focus sound selection (Music/Rain/Silent)
- [x] Pause/resume audio with timer
- [x] Emergency stop via shake detection

### Lofi Design ✅
- [x] Warm color palette implementation
- [x] Organic shape styling
- [x] Breathing animations
- [x] Soft shadows and gradients
- [x] Typography hierarchy

### UX Optimizations ✅
- [x] Mobile-optimized touch targets
- [x] Haptic feedback integration
- [x] Accessibility considerations
- [x] State transition animations
- [x] Visual hierarchy clarity

### Integration ✅
- [x] Background context integration
- [x] Shake detection functionality
- [x] Consistent design language
- [x] Navigation compatibility

---

**Design Inspiration**: *Cozy coffee shop on a rainy afternoon - warm, focused, but beautifully relaxed*

**Key Differentiator**: This isn't just another timer - it's a mindful companion that feels handcrafted, personal, and inherently calming while maintaining peak functionality.