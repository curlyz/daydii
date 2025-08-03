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

## Project Structure

### Monorepo Architecture
```
daydii/
├── apps/
│   ├── mobile/                    # React Native Expo app
│   │   ├── src/
│   │   │   ├── components/            # Glass morphism UI components
│   │   │   ├── screens/               # Screen components (Sleep, Habit, Sport, Focus)
│   │   │   ├── navigation/            # Custom swipe navigation
│   │   │   ├── services/
│   │   │   │   ├── database/          # Offline SQLite services
│   │   │   │   └── api/               # Online tRPC services
│   │   │   ├── db/                    # SQLite schema + Drizzle ORM
│   │   │   ├── contexts/              # React contexts (Background, Navigation)
│   │   │   ├── hooks/                 # Custom React hooks
│   │   │   ├── lib/                   # tRPC client configuration
│   │   │   └── types/                 # TypeScript definitions
│   │   ├── App.tsx                    # Main app component
│   │   └── tsconfig.json              # TypeScript config (relaxed)
│   └── backend/                   # tRPC Hono serverless backend
│       ├── src/
│       │   ├── trpc/                  # tRPC router configuration
│       │   │   ├── routers/           # Feature-specific routers
│       │   │   └── schemas/           # Zod validation schemas
│       │   ├── services/              # Business logic services
│       │   ├── middleware/            # Authentication + validation
│       │   └── lib/                   # Prisma client + utilities
│       ├── prisma/                    # Database schema + migrations
│       └── tsconfig.json              # TypeScript config (strict)
├── packages/                      # Shared packages (future)
├── docs/                          # Documentation
└── turbo.json                     # Turborepo configuration
```

### TypeScript Configuration

**Mobile App (Relaxed)**
- `strict: false` for faster development iteration
- Path mapping with `@/*` aliases
- React Native + Expo type definitions
- Custom types for database and contexts

**Backend (Strict)**
- `strict: true` for production reliability
- Prisma-generated database types
- tRPC end-to-end type safety
- Zod schema validation types

### Type Safety Principles
- **End-to-End**: PostgreSQL → Prisma → tRPC → React Native
- **No `any` Types**: Use proper interfaces and Zod schemas
- **Database Types**: Auto-generated from Prisma schema
- **API Types**: Auto-generated from tRPC router
- **Component Props**: Explicit interface definitions

## Testing Strategy

### Backend Testing (Active)
```bash
cd apps/backend

# Install testing dependencies (already included)
yarn test           # Run Vitest unit tests
yarn test:watch     # Watch mode for development
yarn test:coverage  # Generate coverage report
```

**Test Coverage:**
- tRPC router procedures
- Database operations with Prisma
- Authentication middleware
- Business logic services
- API validation schemas

### Mobile Testing (Planned)
```bash
cd apps/mobile

# Current status: Manual testing with debug interfaces
echo 'No tests configured'

# Future: React Native Testing Library + Jest
# yarn test           # Unit tests
# yarn test:e2e       # Detox E2E tests
```

**Testing Approach:**
- **Backend**: Comprehensive unit and integration tests
- **Mobile**: Manual testing with real-time debug tools
- **Integration**: tRPC contract testing between mobile and backend
- **E2E**: Future Detox implementation for critical user flows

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

### Mobile App Deployment (EAS)
```bash
cd apps/mobile

# Login to Expo
eas login

# Configure build profiles
eas build:configure

# Development builds
eas build --profile development --platform all
eas build --profile development --platform ios
eas build --profile development --platform android

# Production builds
eas build --profile production --platform all

# Submit to app stores
eas submit --profile production --platform all
```

### Backend Deployment (Multiple Platforms)

**Railway (Recommended)**
```bash
cd apps/backend
yarn deploy:railway
```

**Fly.io**
```bash
cd apps/backend
yarn deploy:fly
```

**Google Cloud Run**
```bash
cd apps/backend
yarn deploy:cloudrun
```

**Docker (Self-Hosted)**
```bash
cd apps/backend
yarn deploy:docker
```

### Build Profiles

**Mobile EAS Configuration** (`apps/mobile/eas.json`):
```json
{
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": {
        "EXPO_PUBLIC_TRPC_URL": "http://localhost:8080/trpc"
      }
    },
    "staging": {
      "distribution": "internal",
      "env": {
        "EXPO_PUBLIC_TRPC_URL": "https://daydii-staging.railway.app/trpc"
      }
    },
    "production": {
      "autoIncrement": true,
      "env": {
        "EXPO_PUBLIC_TRPC_URL": "https://api.daydii.app/trpc"
      }
    }
  }
}
```

**Backend Deployment Configs:**
- `fly.toml` - Fly.io configuration
- `railway.toml` - Railway configuration
- `cloudrun.yaml` - Google Cloud Run
- `Dockerfile` - Container deployment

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

### Mobile ESLint Configuration
Strictly enforced rules for React Native development:
- `@typescript-eslint/recommended`
- `@react-native-community/eslint-config`
- **react-native-reanimated safety rules** (prevents worklet crashes)
- **Import restrictions** (bans legacy Animated API)
- **Render safety** (prevents direct .value access)

### Backend ESLint Configuration
Production-grade rules for server development:
- `@hono/eslint-config`
- `@typescript-eslint/recommended`
- `eslint-plugin-security` (security best practices)
- `eslint-plugin-sonarjs` (code quality)
- `eslint-plugin-unicorn` (modern patterns)

### Prettier Configuration (Monorepo-Wide)
- 2-space indentation
- Single quotes for strings
- Semicolons required
- Trailing commas where valid
- Consistent formatting across workspaces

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

### Mobile App Security
- **Offline-First**: Core features work without network exposure
- **Clerk Authentication**: Secure OAuth with Google, Apple, Discord
- **Secure Storage**: SQLite database with encryption
- **Environment Variables**: Sensitive keys via Expo SecureStore
- **Input Validation**: Client-side validation with TypeScript types

### Backend Security
- **JWT Authentication**: Clerk token validation on all protected routes
- **Input Validation**: Zod schemas for all tRPC procedures
- **Rate Limiting**: Configurable per-route request limits
- **CORS Protection**: Restricted origins for production
- **SQL Injection Prevention**: Prisma ORM with parameterized queries
- **Security Headers**: Comprehensive security middleware

### Development Security
- **Environment Separation**: Different keys for dev/staging/production
- **Secrets Management**: Never commit API keys or passwords
- **Dependency Updates**: Regular security patch application
- **2FA Enforcement**: Required for all team development accounts

## Project Maintenance

### Regular Tasks
- **Dependencies**: Update monthly with testing
- **Documentation**: Keep setup guides current
- **Performance**: Monitor mobile + backend metrics
- **Platform Testing**: Latest iOS/Android/Node.js versions
- **Database**: Review query performance and indexes
- **Security**: Apply patches promptly

### Dependency Management

**Monorepo Dependencies**
```bash
# Check outdated across all workspaces
yarn outdated

# Update specific workspace
cd apps/mobile && yarn upgrade
cd apps/backend && yarn upgrade

# Or use tools for major updates
yarn dlx npm-check-updates -u
```

**Critical Dependencies to Monitor**
- **Mobile**: React Native, Expo SDK, react-native-reanimated
- **Backend**: Hono, tRPC, Prisma, PostgreSQL
- **Security**: Authentication libraries, validation schemas
- **Performance**: Database drivers, caching libraries

### Health Monitoring
```bash
# Mobile app health
cd apps/mobile
yarn quality-check  # Code quality
yarn build          # Build success

# Backend health
cd apps/backend
yarn quality-check  # Code quality + tests
yarn db:generate    # Database schema sync
yarn build          # TypeScript compilation
```