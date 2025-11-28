# Daydii - Development Setup Guide

Complete setup instructions for developing the Daydii wellness mobile application.

## Prerequisites

### System Requirements

- **Node.js**: 20.0.0 or higher (required by backend)
- **Yarn**: 1.22.22 (enforced package manager - NO npm allowed)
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
yarn install

# Verify turbo is working
yarn dev --help
```

### 3. Mobile App Setup

```bash
# Navigate to mobile app
cd apps/mobile

# Install mobile dependencies
yarn install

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
yarn dev

# Or specifically mobile app
cd apps/mobile
yarn start

# Mobile app with development client (if dev build installed)
yarn dev
```

### Platform-Specific Commands

```bash
# iOS (macOS only)
yarn ios

# Android
yarn android

# Web (for testing UI only)
yarn web
```

## Build Process

### Development Scripts

```bash
# Lint code
yarn lint              # Fix auto-fixable issues
yarn lint:check        # Check for issues only

# Format code
yarn format            # Format all files
yarn format:check      # Check formatting

# Type checking
yarn type-check        # Verify TypeScript types
yarn type-check:watch  # Watch mode for development

# Build for production
yarn build             # Format + lint + type-check + expo export
```

### Quality Checks (Run Before Commits)

```bash
# Complete quality check pipeline (mobile app)
cd apps/mobile
yarn quality-check     # Runs lint:check + format:check + type-check + test:ci

# Root level quality checks
yarn quality-check     # Runs quality checks across all workspaces
```

## Device Testing

### Expo Go App

1. Install Expo Go on your device (iOS App Store / Google Play)
2. Run `yarn start` in `apps/mobile/`
3. Scan QR code with Expo Go app

### iOS Simulator

```bash
# List available simulators
xcrun simctl list devices

# Boot specific simulator
xcrun simctl boot "iPhone 15 Pro"

# Run app on simulator
yarn ios
```

### Android Emulator

```bash
# List available emulators
emulator -list-avds

# Start emulator
emulator -avd <avd-name>

# Run app on emulator
yarn android
```

## Environment Variables

**Mobile App Environment**
Create `apps/mobile/.env`:

```bash
# tRPC Backend URL
EXPO_PUBLIC_TRPC_URL=http://localhost:8080/trpc

# Clerk Authentication
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_key

# PostHog Analytics
EXPO_PUBLIC_POSTHOG_API_KEY=your_posthog_key
EXPO_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# RevenueCat Subscriptions
EXPO_PUBLIC_REVENUECAT_API_KEY=your_revenuecat_key

# Development flags
EXPO_PUBLIC_DEV_MODE=true
```

**Backend Environment**
Create `apps/backend/.env`:

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/daydii"

# Authentication
CLERK_SECRET_KEY=your_clerk_secret
JWT_SECRET=your_jwt_secret

# External APIs
POSTHOG_API_KEY=your_posthog_key

# Server Configuration
PORT=8080
NODE_ENV=development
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
│   ├── mobile/                    # React Native Expo app (rise-app)
│   │   ├── src/
│   │   │   ├── components/            # Glass morphism UI components
│   │   │   ├── screens/               # Screen components (Sleep, Habit, Sport, Focus)
│   │   │   ├── navigation/            # Custom swipe navigation
│   │   │   ├── services/              # Local services (audio, analytics, data)
│   │   │   ├── db/                    # SQLite schema + Drizzle ORM
│   │   │   ├── contexts/              # React contexts (Background, Navigation)
│   │   │   ├── hooks/                 # Custom React hooks
│   │   │   ├── lib/                   # tRPC client configuration
│   │   │   └── types/                 # TypeScript definitions
│   │   ├── App.tsx                    # Main app component
│   │   ├── jest.config.js             # Jest testing configuration
│   │   └── tsconfig.json              # TypeScript config (relaxed)
│   └── backend/                   # tRPC Hono serverless backend (@daydii/backend)
│       ├── src/
│       │   ├── trpc/                  # tRPC router configuration
│       │   │   ├── routers/           # Feature-specific routers
│       │   │   └── schemas/           # Zod validation schemas
│       │   ├── services/              # Business logic services
│       │   ├── middleware/            # Authentication + validation
│       │   └── lib/                   # Prisma client utilities
│       ├── prisma/                    # Database schema + migrations
│       └── tsconfig.json              # TypeScript config (strict)
├── packages/                      # Shared packages (currently empty)
├── docs/                          # Documentation
└── turbo.json                     # Turborepo configuration
```

### TypeScript Configuration

**Mobile App (Relaxed) - `rise-app`**

- `strict: false` for faster development iteration
- Path mapping with `@/*` aliases
- React Native + Expo type definitions
- Custom types for database and contexts
- SQLite with Drizzle ORM for local-first architecture

**Backend (Strict) - `@daydii/backend`**

- `strict: true` for production reliability
- Prisma-generated PostgreSQL database types
- tRPC end-to-end type safety
- Zod schema validation types
- Hono serverless framework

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

# Run Vitest unit tests
yarn test           # Run all tests
yarn test:watch     # Watch mode for development
yarn test:coverage  # Generate coverage report
```

**Test Coverage:**

- tRPC router procedures
- Database operations with Prisma
- Authentication middleware
- Business logic services
- API validation schemas

### Mobile Testing (Active - Jest + React Native Testing Library)

```bash
cd apps/mobile

# Run Jest unit tests
yarn test           # Run all tests
yarn test:watch     # Watch mode for development
yarn test:coverage  # Generate coverage report
yarn test:ci        # CI mode (no watch, coverage)

# Quality check includes tests
yarn quality-check  # Runs lint + format + type-check + test:ci
```

**Testing Approach:**

- **Backend**: Comprehensive unit and integration tests with Vitest
- **Mobile**: Jest + React Native Testing Library (active test suite)
- **Integration**: tRPC contract testing between mobile and backend
- **E2E**: Future Detox implementation for critical user flows

**Current Test Status:**

- Backend: ✅ Full test coverage with Vitest
- Mobile: ✅ Jest setup with React Testing Library (some failing tests need fixing)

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
yarn start --clear

# Reset Expo dependencies
npx expo install --fix

# Check bundle size
npx expo export --dump-sourcemap
```

## Performance Optimization

### Bundle Analysis

```bash
# Analyze bundle size
npx expo export --dump-sourcemap
# Note: react-native-bundle-visualizer not currently installed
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

**Database Operations**

```bash
cd apps/backend
yarn db:generate    # Generate Prisma client
yarn db:push        # Push schema to database
yarn db:studio      # Open Prisma Studio
yarn db:migrate     # Run migrations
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
yarn start --clear
rm -rf node_modules && yarn install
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

### Pre-commit Hooks (Already Configured)

Husky is already configured in the project:

```bash
# Husky hooks run automatically on git commit
# Configuration in root package.json:
{
  "lint-staged": {
    "apps/mobile/**/*.{ts,tsx}": [
      "turbo run lint --filter=rise-app",
      "turbo run format --filter=rise-app",
      "turbo run type-check --filter=rise-app"
    ]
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
          node-version: "20"
      - run: yarn install --frozen-lockfile
      - run: yarn lint:check
      - run: yarn type-check
      - run: yarn format:check
      - run: yarn test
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

# Check for major updates
npx npm-check-updates -u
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
yarn quality-check  # lint:check + format:check + type-check + test:ci
yarn build          # format + lint + type-check + expo export

# Backend health
cd apps/backend
yarn quality-check  # lint:check + format:check + type-check
yarn test           # Run all tests
yarn db:generate    # Generate Prisma client
yarn build          # TypeScript compilation
```
