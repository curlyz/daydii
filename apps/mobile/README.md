# Daydii Mobile App

The React Native mobile application for the Daydii habit formation and sleep wellness platform.

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run start

# Run on specific platforms
npm run android  # Android device/emulator
npm run ios      # iOS device/simulator
npm run web      # Web browser (for testing)
```

## Project Structure

```
mobile/
├── App.js                          # Main app entry point
├── index.js                        # Expo entry point
├── app.json                        # Expo configuration
├── package.json                    # Dependencies and scripts
├── docs/                           # Feature documentation
│   ├── sleep.md                    # Sleep system documentation
│   └── focus.md                    # Focus system documentation
├── src/
│   ├── components/                 # Reusable UI components
│   │   ├── sleep/                  # Sleep visualization components
│   │   │   ├── SleepRiverTimeline.tsx
│   │   │   ├── SleepMandala.tsx
│   │   │   ├── SleepLandscape.tsx
│   │   │   ├── SleepWavePatterns.tsx
│   │   │   ├── SleepArchitecture.tsx
│   │   │   └── SleepGarden.tsx
│   │   ├── AnimatedWakeUpIcons.tsx
│   │   ├── GlassCard.tsx
│   │   ├── GlassCanvas.tsx
│   │   └── LivingGradient.tsx
│   ├── screens/                    # App screens
│   │   ├── SleepScreen.tsx         # Sleep configuration
│   │   ├── SleepHistoryScreen.tsx  # Visual sleep history
│   │   ├── FocusScreen.tsx         # Pomodoro timer
│   │   ├── HabitScreen.tsx         # Habit tracking
│   │   └── HealingScreen.tsx       # Wellness features
│   ├── services/                   # Business logic
│   │   ├── WakeUpService.ts        # Audio wake-up system
│   │   └── SleepDataService.ts     # Sleep data storage
│   ├── types/                      # TypeScript interfaces
│   │   └── sleep.ts                # Sleep data schemas
│   ├── contexts/                   # React contexts
│   │   └── BackgroundContext.tsx   # Background management
│   ├── hooks/                      # Custom React hooks
│   │   └── useShakeDetection.ts    # Shake gesture detection
│   └── navigation/                 # Navigation configuration
│       ├── SwipeNavigator.tsx      # Swipe-based navigation
│       └── TabNavigator.tsx        # Tab-based navigation
└── assets/                         # Static assets
    ├── audio/                      # Audio files for wake-up
    ├── icon.png                    # App icon
    ├── splash-icon.png             # Splash screen icon
    ├── adaptive-icon.png           # Android adaptive icon
    └── favicon.png                 # Web favicon
```

## Development Environment

### Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (macOS only)
- Android Studio with emulator

### Platform Setup

#### iOS Development

1. Install Xcode from Mac App Store
2. Open iOS Simulator via Xcode
3. Run `npm run ios`

#### Android Development

1. Install Android Studio
2. Create/start an Android Virtual Device
3. Run `npm run android`

## Key Features Implementation

### 💤 Visual Sleep History System

- Art-over-analytics philosophy with 6 unique visualization types
- Sleep River Timeline: flowing water patterns showing consistency
- Sleep Mandala: circular patterns representing daily sleep harmony  
- Sleep Landscape: mountain terrain showing weekly sleep quality
- Sleep Wave Patterns: abstract rhythms of sleep habits
- Sleep Architecture: building blocks of habit formation
- Sleep Garden: growth metaphor from seeds to flowers

### ⏰ Smart Wake-Up System

- Intelligent audio wake-up with gradual volume ramping
- Multiple wake-up methods: Music, Podcast, Rain Sounds
- Commitment levels: Gentle, Balanced, Strict training
- Shake-to-stop panic audio control
- Smooth fade-in/fade-out audio transitions

### 🎯 Focus & Productivity (Coming Soon)

- Pomodoro timer with lofi aesthetics
- Ambient background environments
- Deep work session tracking
- Mindful productivity approach

### 🎨 Glassmorphism UI Design

- Living gradient backgrounds with particle effects
- Gesture-responsive visual elements
- Smooth swipe navigation between screens
- Haptic feedback for subtle user interaction
- No overwhelming metrics - pure visual storytelling

## Technical Considerations

### Performance Optimization

- SVG-based visualizations for smooth 60fps animations
- Particle system optimization based on device capability
- Lazy loading for visual components
- Efficient gesture handling with React Native Reanimated
- Battery usage optimization for background audio

### Platform-Specific Features

- iOS: Expo Haptics for subtle feedback
- Android: Foreground services for reliable wake-up alarms
- Cross-platform audio handling with expo-av
- Platform-adaptive UI components

### Data Privacy & Storage

- Local-first architecture with AsyncStorage
- No cloud sync of sensitive sleep data
- Optional anonymous analytics for app improvement
- User controls all data sharing preferences
- Encrypted storage for sensitive information

## Development Scripts

```bash
npm run start     # Start Expo development server
npm run android   # Launch Android app
npm run ios       # Launch iOS app
npm run web       # Launch web version (testing only)
npm run build     # Build for production (Expo export)
```

## Configuration

### Expo Configuration (app.json)

- App name, icons, and splash screens
- Platform-specific settings
- Permissions for location, notifications, audio
- Build configurations for stores

### Environment Variables

Create `.env` file for:

- Analytics keys (optional)
- Audio streaming URLs (for wake-up sounds)
- Any future cloud service endpoints
- Feature flags for experimental features

## Testing Strategy

### Manual Testing

- Morning wake-up scenarios with different audio methods
- Sleep history visualization accuracy
- Gesture responsiveness and haptic feedback
- Cross-platform visual consistency
- Audio fade-in/fade-out smoothness
- Shake-to-stop functionality

### Recommended Testing Tools

- Expo Go for device testing
- React Native Testing Library (future)
- Detox for E2E testing (future)

## Deployment

### Development Builds

```bash
# Create development build
eas build --profile development --platform ios
eas build --profile development --platform android
```

### Production Releases

```bash
# Build for app stores
eas build --profile production --platform all
eas submit --platform ios
eas submit --platform android
```

## Common Issues

### Audio System

- Test embedded audio files vs. fallback URLs
- Ensure proper audio session management for iOS
- Handle audio interruptions (calls, other apps)
- Test volume ramping on different devices

### Visual Performance

- Monitor particle count on lower-end devices
- Test SVG rendering performance
- Ensure smooth animations at 60fps
- Handle memory usage with complex visualizations

### Platform Differences

- iOS: Haptic feedback intensity variations
- Android: Audio latency differences
- Cross-platform gesture detection consistency
- Background processing limitations

## Architecture Notes

### State Management

React's built-in state with Context API for global background management. Sleep data managed through dedicated service layer with AsyncStorage persistence.

### Navigation

Custom SwipeNavigator for gesture-based screen transitions. Minimalist approach with swipe navigation between main features: Sleep, Focus, Habit, Healing.

### Data Persistence

- **AsyncStorage** for sleep records and user preferences
- **Local-first approach** for privacy and offline functionality
- **Service layer pattern** for data operations (SleepDataService)
- **Structured data schemas** with TypeScript interfaces

## Contributing

1. **Art Over Analytics**: Prioritize visual storytelling over numerical data
2. **Gesture-First Design**: Make interactions feel natural and fluid
3. **Test on both iOS and Android**: Ensure cross-platform consistency
4. **Morning Context**: Consider low-light, drowsy-user scenarios
5. **Performance**: Maintain 60fps animations and smooth interactions
6. **Privacy by Design**: Keep data local and give users control
7. **Haptic Feedback**: Use subtle tactile responses appropriately

## Sleep History Visualization Guide

### Adding New Visualization Types

1. Create component in `src/components/sleep/`
2. Follow the interface: `{ viewState, onDateSelect, onTimeRangeChange }`
3. Use SVG for scalable graphics
4. Implement smooth entrance animations
5. Add to `SleepHistoryScreen` view configs
6. Update documentation

### Design Principles

- **No raw numbers**: Transform data into visual metaphors
- **Organic motion**: Use natural animation curves and physics
- **Color consistency**: Follow the sleep color palette
- **Touch responsiveness**: Provide immediate visual feedback
