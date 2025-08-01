# Wake Up - Development Setup Guide

Complete setup instructions for developing the Wake Up mobile application.

## Prerequisites

### System Requirements
- **Node.js**: 18.0.0 or higher
- **npm**: 10.0.0 or higher (specified in package.json)
- **Git**: Latest version for version control
- **Code Editor**: VS Code recommended with React Native extensions

### Platform-Specific Requirements

#### macOS (iOS Development)
- **Xcode**: Latest version from Mac App Store
- **iOS Simulator**: Included with Xcode
- **Command Line Tools**: `xcode-select --install`

#### Windows/Linux (Android Development)
- **Android Studio**: Latest version with SDK
- **Java JDK**: Version 11 or higher
- **Android SDK**: API level 29+ (installed via Android Studio)

#### Cross-Platform
- **Expo CLI**: Installed globally (`npm install -g @expo/cli`)
- **EAS CLI**: For production builds (`npm install -g eas-cli`)

## Project Setup

### 1. Clone Repository
```bash
git clone <repository-url>
cd daydii
```

### 2. Install Dependencies
```bash
# Install root dependencies (Turborepo)
npm install

# Verify turbo is working
npm run dev --help
```

### 3. Mobile App Setup
```bash
# Navigate to mobile app
cd apps/mobile

# Install mobile dependencies
npm install

# Verify Expo setup
npx expo --version
```

## Development Environment Configuration

### VS Code Extensions
Install these recommended extensions:
```
- React Native Tools (Microsoft)
- ES7+ React/Redux/React-Native snippets
- Prettier - Code formatter
- ESLint
- TypeScript and JavaScript Language Features
- Expo Tools
```

### VS Code Settings
Create `.vscode/settings.json`:
```json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "emmet.includeLanguages": {
    "typescript": "typescriptreact",
    "javascript": "javascriptreact"
  }
}
```

## Running the Application

### Development Server
```bash
# From project root - starts all apps
npm run dev

# Or specifically mobile app
cd apps/mobile
npm run start
```

### Platform-Specific Commands
```bash
# iOS (macOS only)
npm run ios

# Android
npm run android

# Web (for testing UI only)
npm run web
```

## Build Process

### Development Scripts
```bash
# Lint code
npm run lint           # Check for issues
npm run lint:fix       # Fix auto-fixable issues

# Format code
npm run format         # Format all files
npm run format:check   # Check formatting

# Type checking
npm run type-check     # Verify TypeScript types

# Build for production
npm run build          # Export static files
```

### Quality Checks (Run Before Commits)
```bash
# Complete quality check pipeline
npm run lint:check && npm run format:check && npm run type-check
```

## Device Testing

### Expo Go App
1. Install Expo Go on your device (iOS App Store / Google Play)
2. Run `npm run start` in `apps/mobile/`
3. Scan QR code with Expo Go app

### iOS Simulator
```bash
# List available simulators
xcrun simctl list devices

# Boot specific simulator
xcrun simctl boot "iPhone 15 Pro"

# Run app on simulator
npm run ios
```

### Android Emulator
```bash
# List available emulators
emulator -list-avds

# Start emulator
emulator -avd <avd-name>

# Run app on emulator
npm run android
```

## Environment Variables

### Mobile App Environment
Create `apps/mobile/.env`:
```bash
# API Configuration
API_BASE_URL=https://api.wakeup.dev
API_TIMEOUT=30000

# Maps Integration
GOOGLE_MAPS_API_KEY=your_google_maps_key
MAPBOX_ACCESS_TOKEN=your_mapbox_token

# Radio Services
RADIO_API_KEY=your_radio_api_key
RADIO_BASE_URL=https://radio-api.example.com

# Analytics (optional)
ANALYTICS_KEY=your_analytics_key

# Development flags
DEV_MODE=true
ENABLE_FLIPPER=true
MOCK_API=false
```

### Security Notes
- Never commit API keys to git
- Use different keys for development/production
- Consider using Expo SecureStore for sensitive data

## TypeScript Configuration

### Project Structure
```
apps/mobile/
├── src/
│   ├── components/     # Reusable UI components
│   ├── screens/        # Screen components
│   ├── navigation/     # Navigation configuration
│   ├── services/       # API and business logic
│   ├── hooks/          # Custom React hooks
│   ├── utils/          # Utility functions
│   ├── types/          # TypeScript type definitions
│   └── assets/         # Images, fonts, etc.
├── App.tsx             # Main app component
├── index.js            # Expo entry point
├── tsconfig.json       # TypeScript configuration
└── package.json        # Dependencies and scripts
```

### TypeScript Best Practices
- Enable strict mode in tsconfig.json
- Use proper typing for all components
- Avoid `any` type - use proper interfaces
- Leverage React Native's built-in types

## Testing Setup

### Unit Testing (Future)
```bash
# Install testing dependencies
npm install --save-dev jest @testing-library/react-native

# Run tests
npm run test
```

### E2E Testing (Future)
```bash
# Install Detox for E2E testing
npm install --save-dev detox

# Run E2E tests
npm run e2e
```

## Debugging

### React Native Debugger
1. Install React Native Debugger app
2. Enable remote debugging in Expo
3. Debug Redux, network requests, and performance

### Flipper Integration
```bash
# Enable Flipper in development builds
# Add to apps/mobile/.env
ENABLE_FLIPPER=true
```

### Common Debug Commands
```bash
# Clear Metro cache
npx expo start --clear

# Reset Expo cache
npx expo install --fix

# Check bundle size
npx expo export --dump-sourcemap
```

## Performance Optimization

### Bundle Analysis
```bash
# Analyze bundle size
npx expo export --dump-sourcemap
npx react-native-bundle-visualizer
```

### Image Optimization
- Use appropriate image formats (WebP, PNG, JPEG)
- Provide 2x and 3x variants for different screen densities
- Compress images before adding to project

### Memory Management
- Monitor memory usage with performance tools
- Optimize large lists with FlatList
- Use lazy loading for heavy components

## Deployment Preparation

### EAS Build Setup
```bash
# Login to Expo
eas login

# Configure build profiles
eas build:configure

# Create development build
eas build --profile development --platform all
```

### Build Profiles
Create `apps/mobile/eas.json`:
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  }
}
```

## Troubleshooting

### Common Issues

#### Metro bundler issues
```bash
# Clear all caches
npx expo start --clear
rm -rf node_modules && npm install
```

#### iOS simulator issues
```bash
# Reset iOS simulator
xcrun simctl erase all
```

#### Android emulator issues
```bash
# Cold boot emulator
emulator -avd <avd-name> -cold-boot

# Wipe emulator data
emulator -avd <avd-name> -wipe-data
```

#### Expo/EAS issues
```bash
# Update Expo CLI
npm install -g @expo/cli@latest

# Clear Expo cache
npx expo install --fix
```

### Getting Help
1. Check Expo documentation: https://docs.expo.dev/
2. React Native documentation: https://reactnative.dev/docs
3. Stack Overflow with `react-native` and `expo` tags
4. Expo Discord community

## Code Quality Standards

### ESLint Configuration
The project uses ESLint with these configs:
- `@typescript-eslint/recommended`
- `eslint:recommended`
- `prettier` (for formatting)

### Prettier Configuration
Prettier handles code formatting with these settings:
- 2-space indentation
- Single quotes for strings
- Semicolons required
- Trailing commas where valid

### Pre-commit Hooks (Recommended)
Install Husky for pre-commit checks:
```bash
npm install --save-dev husky lint-staged

# Add to package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged"
    }
  },
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"]
  }
}
```

## Continuous Integration

### GitHub Actions (Example)
Create `.github/workflows/ci.yml`:
```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm run lint:check
      - run: npm run type-check
      - run: npm run format:check
```

## Security Considerations

### Development Security
- Never commit sensitive data (API keys, passwords)
- Use environment variables for configuration
- Regularly update dependencies for security patches
- Enable 2FA on development accounts

### Code Security
- Validate all user inputs
- Sanitize data before storage/display
- Use HTTPS for all API communications
- Implement proper authentication flows

## Project Maintenance

### Regular Tasks
- Update dependencies monthly
- Review and update documentation
- Monitor performance metrics
- Test on latest iOS/Android versions

### Dependency Updates
```bash
# Check outdated packages
npm outdated

# Update with care (test thoroughly)
npm update

# Or use tools like npm-check-updates
npx npm-check-updates -u
```