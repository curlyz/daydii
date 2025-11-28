# Daydii Developer Onboarding Guide

Welcome to the Daydii development team! This guide will help you get set up and productive quickly with our React Native mobile wellness platform.

## Table of Contents

- [Welcome & Overview](#welcome--overview)
- [Prerequisites](#prerequisites)
- [Development Environment Setup](#development-environment-setup)
- [Project Architecture](#project-architecture)
- [Development Workflow](#development-workflow)
- [Code Standards](#code-standards)
- [Testing Strategy](#testing-strategy)
- [Deployment Process](#deployment-process)
- [Resources & Contacts](#resources--contacts)

## Welcome & Overview

### What is Daydii?

Daydii is a comprehensive wellness platform that combines:

- **Smart Sleep Tracking** with AI-powered alarms
- **Habit Building** with streak tracking and analytics
- **Focus Sessions** with customizable timers and ambient sounds
- **Sports Community** discovery and participation
- **Glass Morphism Design** with smooth 60fps animations

### Tech Stack at a Glance

```mermaid
graph TB
    subgraph "Mobile App"
        RN[React Native 0.79.5]
        Expo[Expo 53.0.20]
        TS[TypeScript]
        Reanimated[React Native Reanimated 3.x]
        SQLite[SQLite + Drizzle ORM]
    end

    subgraph "Backend"
        Hono[Hono Framework]
        tRPC[tRPC API Layer]
        PlanetScale[PlanetScale MySQL]
        Redis[Upstash Redis]
    end

    subgraph "Services"
        Clerk[Clerk Auth]
        PostHog[PostHog Analytics]
        Pusher[Pusher Realtime]
        R2[Cloudflare R2 Storage]
    end

    RN --> Hono
    Hono --> PlanetScale
    Hono --> Redis
    RN --> Clerk
    RN --> PostHog
```

### Architecture Principles

1. **Offline-First**: Core features work without internet connection
2. **Type Safety**: Full TypeScript coverage with strict type checking
3. **Performance**: 60fps animations with React Native Reanimated
4. **Security**: Zero-trust security model with encryption at rest
5. **Observability**: Comprehensive logging and analytics

## Prerequisites

### Required Software

#### Node.js & Package Manager

```bash
# Install Node.js 20.x LTS
curl -fsSL https://fnm.vercel.app/install | bash
fnm install 20
fnm use 20

# Verify versions
node --version  # Should be v20.x.x
npm --version   # Should be 10.x.x

# Install Yarn 1.22.22 (REQUIRED - not Yarn 2+)
npm install -g yarn@1.22.22
yarn --version  # Should be 1.22.22
```

#### Mobile Development Tools

```bash
# Install Expo CLI
npm install -g @expo/cli@latest

# Verify Expo
npx expo --version  # Should be 53.0.20+

# For iOS development (macOS only)
xcode-select --install
# Install Xcode from App Store

# For Android development
# Install Android Studio and setup Android SDK
# Add to ~/.bashrc or ~/.zshrc:
export ANDROID_HOME=$HOME/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/tools
export PATH=$PATH:$ANDROID_HOME/tools/bin
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

#### Development Environment

```bash
# Install VSCode (recommended)
# Download from https://code.visualstudio.com/

# Install Git
git --version  # Should be 2.30+

# Configure Git
git config --global user.name "Your Name"
git config --global user.email "your.email@company.com"
```

### Required VSCode Extensions

Install these VSCode extensions for the best development experience:

```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "dbaeumer.vscode-eslint",
    "ms-vscode.vscode-json",
    "expo.vscode-expo-tools",
    "ms-vscode-remote.remote-containers",
    "bierner.lit-html",
    "ms-vscode.vscode-json5"
  ]
}
```

### Accounts & Access

You'll need access to:

- **GitHub**: Daydii repository access
- **Clerk**: Authentication service (development environment)
- **PostHog**: Analytics dashboard (read access)
- **Expo**: Development build access
- **Slack**: Team communication

## Development Environment Setup

### 1. Clone Repository

```bash
# Clone the repository
git clone https://github.com/daydii/mobile-app.git daydii
cd daydii

# Check repository structure
ls -la
# Should see: apps/, packages/, docs/, package.json, turbo.json
```

### 2. Install Dependencies

```bash
# Install root dependencies
yarn install

# Verify turbo is working
yarn build  # Should build all workspaces

# Check health
yarn lint
yarn type-check
```

### 3. Environment Configuration

#### Mobile App Environment

```bash
cd apps/mobile

# Copy environment template
cp .env.example .env.local

# Edit .env.local with your values
nano .env.local
```

Required environment variables:

```bash
# .env.local
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_key
EXPO_PUBLIC_POSTHOG_API_KEY=phc_your_posthog_key
EXPO_PUBLIC_API_URL=http://localhost:3000/api/v1
EXPO_PUBLIC_ENVIRONMENT=development
```

#### Backend Environment (if running locally)

```bash
cd apps/backend

# Copy environment template
cp .env.example .env.local

# Edit with your values
nano .env.local
```

### 4. Start Development Servers

#### Terminal 1: Mobile App

```bash
cd apps/mobile
yarn start

# This will start Expo development server
# Scan QR code with Expo Go app or press 'i' for iOS simulator
```

#### Terminal 2: Backend (Optional - for local development)

```bash
cd apps/backend
yarn dev

# Backend will be available at http://localhost:3000
```

### 5. Verify Setup

#### Health Checks

```bash
# Mobile app health check
cd apps/mobile
yarn quality-check  # Should pass all checks

# Backend health check (if running locally)
cd apps/backend
yarn lint && yarn type-check  # Should pass

# Full project health check
yarn build  # Should build successfully
```

#### Test Mobile App

1. Open Expo Go app on your phone
2. Scan QR code from terminal
3. App should load with auth screen
4. Try creating a test account
5. Navigate between screens (Sleep, Focus, Habit, Sport)

## Project Architecture

### Monorepo Structure

```
daydii/
├── apps/
│   ├── mobile/                 # React Native Expo app
│   │   ├── src/
│   │   │   ├── components/     # UI components (Glass design system)
│   │   │   ├── screens/        # Main app screens
│   │   │   ├── contexts/       # React contexts for state
│   │   │   ├── services/       # Business logic services
│   │   │   ├── db/            # SQLite database layer
│   │   │   ├── hooks/         # Custom React hooks
│   │   │   └── utils/         # Utility functions
│   │   ├── assets/            # Images, fonts, audio files
│   │   └── docs/              # Mobile-specific documentation
│   └── backend/               # Hono serverless backend
│       ├── src/
│       │   ├── routes/        # API route handlers
│       │   ├── services/      # Business logic services
│       │   ├── trpc/          # tRPC router configuration
│       │   └── db/            # Database schemas and services
│       └── prisma/            # Database schema
├── packages/                  # Shared packages (future)
├── docs/                      # Project documentation
│   ├── api/                   # API documentation
│   ├── architecture/          # Architecture docs and ADRs
│   ├── troubleshooting/       # Common issues and solutions
│   └── operations/            # Maintenance and monitoring
└── turbo.json                 # Turborepo configuration
```

### Key Architecture Patterns

#### 1. Glass Morphism Design System

All UI components follow the Glass design pattern:

```typescript
// Example: GlassButton component
import { GlassButton } from '@/components';

<GlassButton
  title="Create Habit"
  variant="primary"
  size="medium"
  onPress={handleCreateHabit}
  loading={isCreating}
/>
```

#### 2. Offline-First Data Architecture

```typescript
// Database operations are local-first
import { useAlarms } from "@/db/hooks/useAlarms";

function AlarmScreen() {
  const { alarms, createAlarm, loading } = useAlarms(userId);

  const handleCreateAlarm = async (alarmData) => {
    // Immediately updates local SQLite database
    const newAlarm = await createAlarm(alarmData);

    // Background sync handles server synchronization
    // User doesn't wait for network requests
  };
}
```

#### 3. Type-Safe API Layer

```typescript
// tRPC provides end-to-end type safety
import { trpc } from "@/lib/trpc";

function SportsScreen() {
  const { data: clubs, isLoading } = trpc.sports.getNearbyClubs.useQuery({
    lat: userLocation.lat,
    lng: userLocation.lng,
    radius: 10,
  });

  // TypeScript knows exact shape of 'clubs' data
  // No manual type definitions needed
}
```

### Development Principles

#### 1. Animation-First Development

```typescript
// ✅ CORRECT: Use React Native Reanimated
import {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

const scale = useSharedValue(1);

const animatedStyle = useAnimatedStyle(() => ({
  transform: [{ scale: scale.value }],
}));

// ❌ WRONG: Legacy Animated API is banned
import { Animated } from "react-native"; // ESLint error
```

#### 2. Context-Driven State Management

```typescript
// Most app state is managed through React contexts
import { useBackground } from "@/contexts/Background.context";
import { useNavigation } from "@/contexts/NavigationPreferences.context";

function Screen() {
  const { setGradient } = useBackground();
  const { setCurrentScreen } = useNavigation();

  useEffect(() => {
    setGradient("sleep"); // Updates living gradient background
    setCurrentScreen("sleep"); // Updates navigation state
  }, []);
}
```

## Development Workflow

### 1. Git Workflow

#### Branch Naming Convention

```bash
# Feature branches
git checkout -b feature/sleep-analytics-dashboard
git checkout -b feature/habit-streak-visualization

# Bug fixes
git checkout -b fix/animation-memory-leak
git checkout -b fix/database-migration-error

# Documentation
git checkout -b docs/api-documentation-update
```

#### Commit Message Format

```bash
# Use conventional commit format
git commit -m "feat(sleep): add smart alarm calculation logic"
git commit -m "fix(animation): resolve worklet memory leak"
git commit -m "docs(api): update authentication examples"
git commit -m "refactor(database): optimize query performance"
```

### 2. Development Process

#### Daily Development Cycle

```bash
# 1. Start your day
git checkout main
git pull origin main
git checkout -b feature/your-feature-name

# 2. Development
cd apps/mobile
yarn start  # Start Expo development server

# Make your changes...

# 3. Quality checks (run frequently)
yarn quality-check  # lint + format + type-check

# 4. Commit your changes
git add .
git commit -m "feat(feature): implement feature description"

# 5. Push and create PR
git push origin feature/your-feature-name
# Create pull request on GitHub
```

#### Pre-Commit Checklist

```bash
# Always run before committing
cd apps/mobile
yarn quality-check  # Must pass

# Verify app still works
yarn start
# Test your changes on device/simulator

# Check for console errors
# Verify animations are smooth
# Test offline functionality
```

### 3. Code Review Process

#### PR Requirements

- [ ] All quality checks pass (`yarn quality-check`)
- [ ] No TypeScript errors
- [ ] No ESLint violations
- [ ] Animation performance verified (60fps)
- [ ] Offline functionality tested
- [ ] Documentation updated if needed

#### Review Checklist

- **Functionality**: Does the code work as intended?
- **Performance**: Are animations smooth? Queries optimized?
- **Security**: No sensitive data exposed? Input validation?
- **Type Safety**: Full TypeScript coverage?
- **Architecture**: Follows established patterns?

## Code Standards

### TypeScript Standards

#### Type Safety Requirements

```typescript
// ✅ GOOD: Explicit types for props
interface AlarmCardProps {
  alarm: SmartAlarm;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

// ✅ GOOD: Type-safe database operations
const createAlarm = async (
  data: CreateSmartAlarmInput,
): Promise<SmartAlarm> => {
  return db.insert(smartAlarms).values(data).returning();
};

// ❌ BAD: Using 'any' type
const handleData = (data: any) => {
  // ESLint error
  // ...
};
```

#### Import Organization

```typescript
// 1. React and React Native imports
import React, { useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";

// 2. Third-party libraries
import { useSharedValue, withSpring } from "react-native-reanimated";
import { useAuth } from "@clerk/clerk-expo";

// 3. Internal imports (using path mapping)
import { useBackground } from "@/contexts/Background.context";
import { GlassButton, GlassCard } from "@/components";
import { analytics } from "@/services/analytics";
```

### Component Standards

#### Glass Component Pattern

```typescript
// All UI components should follow Glass design system
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useUIColors } from '@/hooks/useUIColors.hook';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  blur?: boolean;
}

export default function GlassCard({ children, style, blur = true }: GlassCardProps) {
  const colors = useUIColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.glass }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  }
});
```

#### Hook Pattern

```typescript
// Custom hooks for business logic
import { useState, useEffect, useCallback } from "react";
import { getUserAlarms, createAlarm } from "@/db/services/Alarm.service";

export function useAlarms(userId: string) {
  const [alarms, setAlarms] = useState<SmartAlarm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAlarms = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await getUserAlarms(userId);
      setAlarms(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const createNewAlarm = useCallback(async (alarmData: CreateAlarmInput) => {
    const newAlarm = await createAlarm(alarmData);
    setAlarms((prev) => [newAlarm, ...prev]);
    return newAlarm;
  }, []);

  useEffect(() => {
    loadAlarms();
  }, [loadAlarms]);

  return {
    alarms,
    loading,
    error,
    createAlarm: createNewAlarm,
    refresh: loadAlarms,
  };
}
```

### Database Standards

#### Drizzle ORM Patterns

```typescript
// Schema definition
export const smartAlarms = sqliteTable("smart_alarms", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => nanoid()),
  userId: text("user_id").notNull(),
  targetWakeTime: text("target_wake_time").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
  updatedAt: integer("updated_at", { mode: "timestamp" }).$defaultFn(
    () => new Date(),
  ),
});

// Service layer
export async function getUserSmartAlarms(
  userId: string,
): Promise<SmartAlarm[]> {
  return db
    .select()
    .from(smartAlarms)
    .where(eq(smartAlarms.userId, userId))
    .orderBy(desc(smartAlarms.createdAt));
}

// Hook usage
export function useSmartAlarms(userId: string) {
  const [alarms, setAlarms] = useState<SmartAlarm[]>([]);

  const loadAlarms = useCallback(async () => {
    const result = await getUserSmartAlarms(userId);
    setAlarms(result);
  }, [userId]);

  // ... rest of hook implementation
}
```

## Testing Strategy

### Testing Philosophy

- **Unit Tests**: Critical business logic and utilities
- **Integration Tests**: Database operations and API integrations
- **E2E Tests**: Critical user journeys
- **Manual Testing**: UI/UX and platform-specific behavior

### Running Tests

```bash
# Currently, tests are not fully configured
cd apps/mobile
yarn test  # Will show "No tests configured"

# For manual testing
yarn start
# Test core features:
# 1. Authentication flow
# 2. Creating habits/alarms
# 3. Navigation between screens
# 4. Offline functionality
# 5. Animation performance
```

### Testing Checklist

#### Before Committing

- [ ] App starts without errors
- [ ] Authentication works
- [ ] Core features functional
- [ ] Animations run at 60fps
- [ ] No memory leaks
- [ ] Offline mode works
- [ ] Type checking passes

#### Device Testing

```bash
# iOS Simulator
yarn ios

# Android Emulator
yarn android

# Physical Device (recommended)
# Scan QR code from 'yarn start'
```

## Deployment Process

### Development Builds

#### EAS Development Builds

```bash
# Build development version for testing
cd apps/mobile

# iOS development build
eas build --platform ios --profile development

# Android development build
eas build --platform android --profile development

# Build for both platforms
eas build --platform all --profile development
```

#### Local Development Builds

```bash
# Local iOS build (requires Xcode)
eas build --platform ios --profile development --local

# Local Android build
eas build --platform android --profile development --local
```

### Production Deployment

Production deployments are handled by the CI/CD pipeline:

1. **Create PR** with your changes
2. **Code Review** by team members
3. **Merge to main** triggers CI/CD pipeline
4. **Automated quality checks** run
5. **EAS builds** created automatically
6. **App Store deployment** (manual approval required)

### Deployment Checklist

#### Pre-Deployment

- [ ] All tests pass
- [ ] Performance benchmarks met
- [ ] Security scans clean
- [ ] Documentation updated
- [ ] Database migrations tested

#### Post-Deployment

- [ ] Health checks pass
- [ ] Error rates normal
- [ ] Performance metrics stable
- [ ] User feedback monitoring

## Resources & Contacts

### Documentation

#### Internal Documentation

- [Project Overview](../../README.md)
- [Architecture Guide](../architecture/README.md)
- [API Documentation](../api/README.md)
- [Troubleshooting Guide](../troubleshooting/README.md)
- [Operations Guide](../operations/README.md)

#### External Resources

- [React Native Documentation](https://reactnative.dev/docs/getting-started)
- [Expo Documentation](https://docs.expo.dev/)
- [React Native Reanimated](https://docs.swmansion.com/react-native-reanimated/)
- [Drizzle ORM](https://orm.drizzle.team/)
- [tRPC Documentation](https://trpc.io/docs)
- [Clerk Documentation](https://clerk.com/docs)

### Team Contacts

#### Development Team

- **Technical Lead**: [Name] - [email]
- **Senior Developer**: [Name] - [email]
- **Mobile Developer**: [Name] - [email]
- **Backend Developer**: [Name] - [email]

#### Support Channels

- **General Questions**: #engineering (Slack)
- **Technical Issues**: #tech-support (Slack)
- **Code Reviews**: GitHub PR reviews
- **Urgent Issues**: @channel in #engineering

### Learning Path

#### Week 1: Setup & Basics

- [ ] Complete environment setup
- [ ] Read architecture documentation
- [ ] Run app locally and explore features
- [ ] Make a small UI change (add button, change text)
- [ ] Complete first code review

#### Week 2: Core Features

- [ ] Study database schema and services
- [ ] Implement a simple CRUD feature
- [ ] Learn animation patterns
- [ ] Understand offline-first architecture
- [ ] Write your first comprehensive feature

#### Week 3: Advanced Topics

- [ ] Study backend integration patterns
- [ ] Learn performance optimization techniques
- [ ] Understand security patterns
- [ ] Contribute to documentation
- [ ] Mentor newer team members

#### Month 1 Goals

- [ ] Independent feature development
- [ ] Code review participation
- [ ] Architecture decision contributions
- [ ] Process improvement suggestions

---

## Welcome to the Team! 🎉

You're now equipped with everything you need to be productive on the Daydii development team. Remember:

- **Ask questions** - We're here to help
- **Read the docs** - They're comprehensive and up-to-date
- **Test your code** - Quality is our top priority
- **Share knowledge** - Help improve our documentation and processes

**First Task**: Set up your development environment and make a small change to the mobile app. Create a PR and get it reviewed. This will verify your setup is working correctly.

**Questions?** Reach out in #engineering on Slack or ping your buddy directly.

---

_Last Updated: [Current Date]_  
_Next Review: [Review Date]_
