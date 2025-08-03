# Development Build Setup Guide

## ✅ Setup Complete

Your Expo development build environment is now properly configured!

## Quick Start Commands

### Development Build

```bash
# iOS Development Build (Simulator)
eas build --platform ios --profile development

# iOS Development Build (Device)
eas build --platform ios --profile development --clear-cache

# Android Development Build
eas build --platform android --profile development

# Both platforms
eas build --platform all --profile development
```

### Installation & Running

```bash
# Install development build on device
eas build:install

# Start development server
npm run dev

# Or with tunnel (for physical devices)
npm run dev:tunnel
```

## Project Structure

```
apps/mobile/
├── eas.json              # EAS build configuration
├── app.json              # Expo configuration
├── .gitignore            # Development build optimized
├── ios/                  # Native iOS code
│   ├── Rise.xcodeproj/   # Xcode project (tracked)
│   └── Pods/             # CocoaPods (ignored)
└── android/              # Native Android code (when added)
```

## Configuration Files

### EAS Profiles (`eas.json`)

- **development**: Internal distribution, debug builds, simulator support
- **preview**: Internal distribution, production-like builds
- **production**: App Store/Play Store ready builds

### App Configuration (`app.json`)

- Bundle ID: `com.anatalab.rise`
- Scheme: `rise://`
- New Architecture: Enabled
- Background modes: Audio, notifications, processing
- Permissions: Camera, microphone, wake lock, notifications

## Git Configuration

### Ignored Files

✅ **iOS**: `Pods/`, `build/`, `*.xcworkspace`, user data  
✅ **Android**: `build/`, `gradle/`, `local.properties`, APKs  
✅ **Development**: `.env*`, certificates, cache, logs  
✅ **EAS**: Build artifacts and temporary files

### Tracked Files

✅ **iOS Project**: `Rise.xcodeproj/` structure (without user data)  
✅ **Configuration**: `eas.json`, `app.json`, package files  
✅ **Source Code**: All TypeScript/React Native code

## Development Workflow

### 1. First Time Setup

```bash
# Login to EAS (if not already)
eas login

# Configure project (if needed)
eas build:configure

# Create development build
eas build --platform ios --profile development
```

### 2. Daily Development

```bash
# Start development server
npm run dev

# Code changes reload automatically in development build
# No need to rebuild unless you add native dependencies
```

### 3. When to Rebuild

Rebuild development build when:

- Adding new native dependencies
- Changing app.json configuration
- Updating permissions or background modes
- Adding custom native code

### 4. Testing

```bash
# Run quality checks before commits
npm run quality-check

# Type checking
npm run type-check

# Linting and formatting
npm run lint && npm run format
```

## Native Features Enabled

### iOS Background Modes

- **Audio**: Music playback during sleep tracking
- **Background Processing**: Smart alarm calculations
- **Background App Refresh**: Data sync and updates
- **Remote Notifications**: Wake-up alerts

### Android Permissions

- **WAKE_LOCK**: Keep device awake for alarms
- **SCHEDULE_EXACT_ALARM**: Precise alarm timing
- **FOREGROUND_SERVICE**: Background sleep tracking
- **RECORD_AUDIO**: Sleep pattern analysis
- **CAMERA**: Profile pictures and sleep environment

## Troubleshooting

### Build Issues

```bash
# Clear EAS cache
eas build --platform ios --profile development --clear-cache

# Clear local cache
rm -rf node_modules && npm install
expo install --fix

# Reset iOS simulator
xcrun simctl erase all
```

### Development Server Issues

```bash
# Clear Metro cache
npx expo start --clear

# Reset packager cache
npx react-native start --reset-cache

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### iOS Pod Issues

```bash
cd ios
pod deintegrate
pod install
cd ..
```

## Deployment Profiles

### Development (`development`)

- **Purpose**: Daily development and testing
- **Distribution**: Internal (team only)
- **Debugging**: Full debugging enabled
- **Updates**: Over-the-air updates via Expo

### Preview (`preview`)

- **Purpose**: Stakeholder reviews and testing
- **Distribution**: Internal with broader access
- **Performance**: Production-like performance
- **Testing**: Final testing before production

### Production (`production`)

- **Purpose**: App Store/Play Store submission
- **Distribution**: Public store distribution
- **Optimization**: Full optimization and minification
- **Security**: Production security configurations

## Environment Management

### Environment Files

```bash
# Local development
.env.local                # Local overrides (ignored)
.env.development.local    # Development-specific (ignored)
.env.production.local     # Production-specific (ignored)
```

### EAS Secrets

```bash
# Add sensitive values to EAS
eas secret:create --scope project --name API_KEY --value "your-key"

# List secrets
eas secret:list
```

## Next Steps

1. Create your first development build: `eas build --platform ios --profile development`
2. Install on device/simulator: `eas build:install`
3. Start development server: `npm run dev`
4. Begin coding! Changes will reflect automatically in your development build.

## Resources

- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [Development Builds Guide](https://docs.expo.dev/develop/development-builds/introduction/)
- [EAS CLI Reference](https://docs.expo.dev/build-reference/eas-cli/)
