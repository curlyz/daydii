# Daydii (formerly Wake Up)

A comprehensive wellness platform combining smart alarm systems, sleep tracking, habit building, focus sessions, and sports community discovery. Built with React Native for mobile and tRPC backend for type-safe API communication.

## Overview

Daydii is a sophisticated wellness platform that combines:

- **Smart Sleep Intelligence**: AI-powered sleep optimization with adaptive alarm scheduling
- **Habit Tracking**: Advanced habit building with streak analytics and progress insights
- **Sports Community**: Discover and join local sports clubs and activities
- **Focus Sessions**: Meditation and productivity features for mental wellness
- **Offline-First Architecture**: Core features work without internet connection
- **Type-Safe Backend**: Full-stack type safety with tRPC and TypeScript

## Architecture: Simple Feature Classification

### 📱 Offline-First Features (Core App)

These features work entirely without internet connection:

**Sleep Intelligence**

- Smart alarm scheduling with adaptive algorithms
- Sleep session recording and analytics
- Sleep profile management with learning data
- Notification-based wake-up system

**Habit Tracking**

- Habit creation and completion tracking
- Streak calculations and progress analytics
- Local reminders and notifications
- Personal insights and trends

**Focus & Wellness**

- Meditation sessions and breathing exercises
- Productivity timers and focus tracking
- Personal wellness dashboard

### 🌐 Online-Only Features (Enhanced Experience)

These features require internet connection:

**Sports Community**

- Discover local sports clubs and activities
- Join/leave clubs with member management
- Community events and social interactions
- Location-based activity recommendations

**AI-Powered Insights (Future)**

- Server-side sleep pattern analysis
- Cross-user analytics and benchmarking
- Personalized wellness recommendations

### 🎨 Glass Morphism Design System

- Beautiful glass effects with dynamic backgrounds
- Living gradients that adapt to user context
- Consistent theming across all components
- Night-mode optimized for sleep features

## Monorepo Structure

```
daydii/
├── apps/
│   ├── mobile/          # React Native Expo app (main application)
│   └── backend/         # tRPC Hono serverless backend
├── packages/
│   └── shared-types/    # Shared TypeScript types for tRPC
├── docs/                # Documentation and guides
├── turbo.json          # Turborepo build configuration
└── README.md           # This file
```

### Mobile App (`apps/mobile/`)

- **Name**: Rise (app name: "rise-app")
- React Native 0.79.5 with Expo 53.0.20
- React 19.0.0 with New Architecture enabled
- SQLite database with Drizzle ORM for offline-first architecture
- Glass morphism design system with living gradients
- Custom swipe navigation with react-native-pager-view
- PostHog analytics and Clerk authentication
- Jest test suite with coverage reporting (configured but tests in development)

### Backend (`apps/backend/`)

- **Name**: @daydii/backend
- Hono serverless framework with tRPC integration
- PostgreSQL with Prisma ORM for type-safe database operations
- Clerk JWT authentication with middleware validation
- Platform-neutral deployment (Railway, Fly.io, Cloud Run)
- Vitest test suite with comprehensive coverage
- Docker support for development and production

## Technology Stack

### Frontend (Mobile)

- **Framework**: React Native 0.79.5 with Expo 53.0.20
- **React Version**: 19.0.0 with New Architecture enabled
- **Language**: TypeScript 5.8.3 with relaxed strictness
- **Database**: SQLite with Drizzle ORM (offline-first)
- **State Management**: React Context (Background, Navigation, Modal)
- **Animations**: react-native-reanimated 3.17.4 (mandatory)
- **Navigation**: Custom swipe-based with react-native-pager-view
- **Authentication**: Clerk OAuth (Google, Apple, Discord)
- **Analytics**: PostHog for product analytics
- **Testing**: Jest with React Native Testing Library (configured)

### Backend (API)

- **Framework**: Hono 4.8.12 serverless with tRPC integration
- **Language**: TypeScript 5.3.0 with strict mode
- **Database**: PostgreSQL with Prisma ORM 5.17.0
- **Authentication**: Clerk JWT validation with bcryptjs
- **API**: Type-safe tRPC procedures with Zod validation
- **Testing**: Vitest with coverage reporting
- **Deployment**: Platform-neutral (Railway, Fly.io, Cloud Run, Docker)

### Development

- **Build System**: Turborepo 2.0.0 for monorepo orchestration
- **Package Manager**: Yarn Classic 1.22.22 - enforced project-wide
- **Code Quality**: ESLint, Prettier, TypeScript compilation checks
- **Testing**: Vitest for backend, Jest for mobile (both with coverage reporting)
- **Git Hooks**: Husky with lint-staged for pre-commit quality checks

## Getting Started

### Prerequisites

- **Node.js**: 20.0.0 or higher (backend requirement)
- **Yarn**: 1.22.22 (enforced project-wide)
- **Expo CLI**: Latest version (`yarn global add @expo/cli`)
- **Platform Tools**:
  - iOS: Xcode with iOS Simulator (macOS only)
  - Android: Android Studio with SDK
  - **Database**: PostgreSQL for backend development

### Installation

```bash
# Clone repository
git clone <repository-url>
cd daydii

# Install dependencies (uses Yarn workspaces)
yarn install

# Start all development services
yarn dev
```

### Quick Start Commands

```bash
# Mobile app development
cd apps/mobile
yarn start          # Expo development server
yarn ios            # iOS simulator
yarn android        # Android emulator
yarn quality-check  # Lint + format + type-check + test (run before commits)

# Backend development
cd apps/backend
yarn dev            # Hono server with hot reload
yarn db:studio      # Prisma database studio
yarn test           # Vitest test runner
yarn quality-check  # Lint + format + type-check
```

### Turborepo Commands (Root Level)

```bash
yarn dev         # Start all workspaces in development mode
yarn build       # Build all workspaces for production
yarn lint        # Run linting across all workspaces
yarn format      # Format code across all workspaces
yarn type-check  # TypeScript compilation check
yarn test        # Run tests across all workspaces
yarn clean       # Clean build artifacts
```

### Mobile App Specific Commands

```bash
cd apps/mobile

# Development
yarn start          # Expo development server
yarn dev            # Expo development client
yarn dev:tunnel     # Expo development client with tunnel
yarn ios            # iOS simulator
yarn android        # Android emulator
yarn web            # Web browser (testing only)

# Code Quality (CRITICAL: Run before committing)
yarn quality-check  # Runs lint:check + format:check + type-check + test:ci
yarn lint           # ESLint with auto-fix
yarn format         # Prettier format
yarn type-check     # TypeScript compilation check
yarn test           # Jest test runner
yarn test:coverage  # Jest with coverage reporting

# Building & EAS
yarn build          # Export for production (includes quality checks)
yarn build:dev      # EAS development build
yarn build:preview  # EAS preview build
yarn build:production # EAS production build
```

### Backend Specific Commands

```bash
cd apps/backend

# Development
yarn dev            # Hono server with hot reload (tsx watch)
yarn start          # Production server
yarn docker:dev     # Docker development environment
yarn docker:down    # Stop Docker environment
yarn docker:clean   # Clean Docker volumes

# Database
yarn db:generate    # Generate Prisma client
yarn db:migrate     # Run database migrations (dev)
yarn db:push        # Push schema changes
yarn db:studio      # Prisma Studio GUI
yarn db:reset       # Reset database
yarn db:seed        # Seed database

# Quality & Testing
yarn test           # Vitest test runner
yarn test:watch     # Vitest in watch mode
yarn test:coverage  # Test coverage report
yarn quality-check  # Lint + format + type-check

# Deployment
yarn deploy:railway # Deploy to Railway
yarn deploy:fly     # Deploy to Fly.io
yarn deploy:cloudrun # Deploy to Google Cloud Run
yarn deploy:docker  # Build and run Docker container
```

## Business Model

Daydii is designed as a comprehensive wellness platform with a planned freemium subscription model:

### Current Implementation

- All features are currently available without payment restrictions
- Payment integration and subscription tiers are planned for future implementation
- Focus on core functionality and user experience first

### Planned Subscription Tiers

**Free Tier**

- Smart alarm system with basic scheduling
- Habit tracking with streak analytics
- Focus sessions and meditation features
- Basic sleep analytics

**Premium Tier (Planned)**

- Advanced sleep intelligence with AI insights
- Unlimited habit tracking with detailed analytics
- Sports community access with club memberships
- Priority customer support

**Pro Tier (Planned)**

- Server-side AI analysis and recommendations
- Cross-device sync and backup
- Advanced analytics dashboard
- Early access to new features

## Development Guidelines

### Code Quality Standards

1. **Type Safety**: Never compromise on TypeScript strictness
2. **Offline-First**: Core features must work without network
3. **Glass Design**: Follow established glass morphism patterns
4. **Animation Safety**: Only use react-native-reanimated (no legacy Animated API)
5. **Quality Gates**: All commits must pass lint, format, and type-check

### Feature Development

1. **Classify First**: Determine if feature is offline-first or online-only
2. **No Hybrid States**: Avoid complex sync logic and conflict resolution
3. **Performance**: Optimize for 60fps animations and instant responses
4. **Accessibility**: Design for users in low-light/sleepy conditions

### Testing Requirements

- **Mobile**: Jest test suite configured with React Native Testing Library, coverage reporting enabled
- **Backend**: Comprehensive unit and integration tests with Vitest and coverage reporting
- **Cross-Platform**: Test on both iOS and Android devices
- **Network States**: Test offline/online transitions gracefully
- **Quality Gates**: Both apps have pre-commit hooks ensuring code quality before commits

## Architectural Highlights

### Smart Sleep Intelligence

- **Revolutionary Approach**: Duration-based alarms instead of time-based
- **Adaptive Learning**: AI algorithms learn user sleep patterns
- **Sleep Debt Tracking**: Accumulates and suggests recovery schedules
- **YOLO Weekend Mode**: Flexible weekend scheduling prioritizing rest

### Advanced Animation System

- **Living Gradients**: Dynamic backgrounds with heartbeat, wave, wind animations
- **Glass Morphism**: Complete component library with consistent theming
- **Performance Optimized**: All animations run on UI thread with reanimated
- **Context-Driven**: Screen-specific themes and navigation persistence

### Type-Safe Full Stack

- **End-to-End Types**: PostgreSQL → Prisma → tRPC → React Native
- **Offline-First Database**: SQLite with Drizzle ORM for local operations
- **Simple Classification**: Features are either 100% offline or 100% online
- **No Sync Complexity**: Clear separation eliminates conflict resolution

### Production-Ready Backend

- **Platform-Neutral**: Deploys to Railway, Fly.io, Cloud Run, or Docker containers
- **Security-First**: Clerk JWT authentication with bcryptjs password hashing
- **Performance**: Optimized database queries with Prisma ORM indexing
- **Testing**: Comprehensive test coverage with Vitest
- **Development**: Docker support for local development environment
- **Type Safety**: Full-stack type safety with tRPC and shared types package

## License

Proprietary - All rights reserved
