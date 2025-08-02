# Wake Up Mobile App

The React Native mobile application for the Wake Up community alarm platform.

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
├── App.js              # Main app entry point
├── index.js            # Expo entry point
├── app.json            # Expo configuration
├── package.json        # Dependencies and scripts
└── assets/             # App icons and splash screens
    ├── icon.png        # App icon
    ├── splash-icon.png # Splash screen icon
    ├── adaptive-icon.png # Android adaptive icon
    └── favicon.png     # Web favicon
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

### 🗺️ Community Map Integration

- Location services for activity discovery
- Real-time user positioning
- Activity join/leave functionality
- Push notifications for nearby activities

### ⏰ Alarm Clock System

- Background task execution
- Audio streaming for custom radio
- Local notification scheduling
- Wake-up sequence management

### 🎨 Minimalistic UI Design

- Large touch targets for morning usability
- High contrast colors for visibility
- Simplified navigation structure
- Dark mode optimization

## Technical Considerations

### Performance Optimization

- Lazy loading for community features
- Efficient map rendering
- Background audio handling
- Battery usage optimization

### Platform-Specific Features

- iOS: HealthKit integration for activity tracking
- Android: Foreground services for reliable alarms
- Push notifications via Expo Notifications

### Offline Functionality

- Cached alarm schedules
- Offline activity history
- Local user preferences storage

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

- API endpoints
- Maps API keys
- Radio streaming URLs
- Analytics keys

## Testing Strategy

### Manual Testing

- Morning usage scenarios
- Alarm reliability tests
- Community feature integration
- Cross-platform consistency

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

### Location Services

- Ensure proper permissions in app.json
- Test on physical devices for GPS accuracy
- Handle permission denied scenarios

### Background Tasks

- iOS: Configure background modes
- Android: Implement foreground services
- Test alarm reliability across platforms

### Audio Streaming

- Handle network interruptions
- Implement proper audio session management
- Test with various radio stream formats

## Architecture Notes

### State Management

Currently using React's built-in state. Consider Redux Toolkit or Zustand for complex state as the app grows.

### Navigation

Using React Navigation for screen transitions. Optimized for minimal navigation depth to match minimalistic design.

### Data Persistence

AsyncStorage for local data. Consider SQLite for complex relational data in future versions.

## Contributing

1. Follow minimalistic design principles
2. Test on both iOS and Android
3. Consider morning usage context in all UX decisions
4. Optimize for low-light conditions
5. Ensure alarm functionality is bulletproof
