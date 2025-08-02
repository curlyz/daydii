# Daydii Mobile App

A comprehensive React Native mobile application featuring integrated authentication, subscriptions, and wellness tracking. Built with production-ready architecture connecting Clerk (auth), RevenueCat (subscriptions), and Supabase (database).

## ✅ IMPLEMENTATION STATUS: COMPLETE

This project demonstrates a fully functional integration of modern mobile app services with real-time data synchronization, secure authentication, and native subscription management.

## Overview

Daydii transforms your daily wellness routine by combining:
- **Sleep Tracking**: Monitor and optimize sleep patterns
- **Focus Management**: Pomodoro-style productivity sessions
- **Habit Building**: Track and build sustainable daily habits  
- **Wellness & Healing**: Mindfulness and meditation features
- **Sports Communities**: Discover and join local sports clubs
- **Premium Features**: Subscription-based enhanced functionality

## 🚀 Core Features

### 🔐 Authentication & User Management
- **OAuth Integration** - Google, Apple, Discord sign-in via Clerk
- **Secure Sessions** - JWT-based authentication with auto-refresh
- **Profile Sync** - Real-time user data synchronization across services

### 💰 Subscription Management  
- **Native Payments** - iOS App Store & Google Play integration
- **Feature Gating** - Smart premium access control
- **RevenueCat Integration** - Professional subscription management
- **Purchase Restoration** - Seamless subscription recovery

### 🗄️ Real-time Database
- **Supabase Backend** - PostgreSQL with live updates
- **Row Level Security** - Database-level access control
- **Auto-sync** - Cross-service data synchronization
- **Type Safety** - Auto-generated TypeScript types

### 🎯 Wellness Features
- **Sleep Tracking** - Monitor sleep patterns and goals
- **Focus Sessions** - Pomodoro-style productivity tools
- **Habit Building** - Daily habit tracking and insights
- **Mindfulness** - Meditation and wellness features
- **Sports Clubs** - Discover local fitness communities

### 🧪 Testing & Debug
- **Integration Testing** - Built-in service verification
- **Debug Interface** - Real-time system status monitoring
- **Cross-service Validation** - End-to-end testing tools

## Project Structure

```
daydii/
├── apps/
│   └── mobile/          # React Native Expo app
├── packages/            # Shared packages (future backend, UI components)
├── turbo.json          # Monorepo build configuration
└── README.md           # This file
```

## 🛠️ Tech Stack

### Frontend
- **React Native** - Cross-platform mobile development
- **Expo** - Development platform and deployment  
- **TypeScript** - Type-safe development
- **Custom Navigation** - Swipe-based navigation system

### Authentication
- **Clerk** - OAuth authentication and user management
- **JWT Tokens** - Secure API authentication
- **OAuth Providers** - Google, Apple, Discord integration

### Subscriptions  
- **RevenueCat** - Subscription management and analytics
- **Native Payments** - iOS App Store & Google Play integration
- **Feature Gates** - Premium access control system

### Backend & Database
- **Supabase** - PostgreSQL database with real-time features
- **Row Level Security** - Database access control
- **Auto-generated Types** - TypeScript database types
- **Real-time Sync** - Live data updates

### Development
- **Turborepo** - Monorepo build management
- **npm** - Package management
- **ESLint & Prettier** - Code quality tools

## 🚀 Getting Started

### Prerequisites
- **Node.js 18+** 
- **npm 10+**
- **Expo CLI** - `npm install -g @expo/cli`
- **iOS Simulator** (for iOS development)
- **Android Studio** (for Android development)
- **Service Accounts**: Clerk, Supabase, RevenueCat

### Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure environment (see detailed setup below)
cd apps/mobile
cp .env.example .env
# Fill in your service credentials

# 3. Run the app
npm run start
```

### 🔧 Detailed Service Setup

**Important**: Follow the comprehensive setup guide in `apps/mobile/.env.example` which includes:

1. **Clerk Authentication Setup**
   - Create Clerk application
   - Enable OAuth providers (Google, Apple, Discord)  
   - Configure JWT template for Supabase

2. **Supabase Database Setup**
   - Create Supabase project
   - Run migration: `supabase/migrations/20250102000000_initial_schema.sql`
   - Configure Row Level Security policies

3. **RevenueCat Subscription Setup**
   - Create RevenueCat app
   - Configure products and entitlements
   - Connect to App Store Connect / Google Play Console

4. **Environment Configuration**
   ```bash
   # Copy and configure environment variables
   cp apps/mobile/.env.example apps/mobile/.env
   # Fill in all service credentials (see .env.example for details)
   ```

### 🧪 Testing the Integration

1. **Run the app**: `npm run start`
2. **Access test interface**: Tap the 🧪 button in any screen
3. **Verify services**: Check authentication, database, and subscriptions
4. **Test features**: Try premium features and subscription flow

### Development Commands

```bash
npm run dev      # Start all apps in development mode
npm run build    # Build all apps for production
npm run lint     # Run linting across all packages
npm run test     # Run tests across all packages
npm run clean    # Clean all build artifacts
```

## Mobile App Commands

```bash
cd apps/mobile

npm run start    # Start Expo development server
npm run android  # Run on Android device/emulator
npm run ios      # Run on iOS device/simulator
npm run web      # Run in web browser
```

## Business Model

Wake Up operates on a freemium subscription model:
- **Free Tier**: Basic alarm functionality
- **Premium Tier**: Full community features, custom radio, advanced scheduling

## Contributing

1. Follow the minimalistic design principles
2. Ensure all changes maintain the clean, distraction-free user experience
3. Test on both iOS and Android platforms
4. Consider the early morning user context in all UX decisions

## Architecture Goals

- **Performance**: Fast startup times for morning usage
- **Reliability**: Alarm functionality must be bulletproof
- **Scalability**: Community features designed for growth
- **Accessibility**: Usable even when users are barely awake

## License

Proprietary - All rights reserved