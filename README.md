# Wake Up

A minimalistic mobile app that connects you with your morning community while providing smart alarm clock features with custom radio integration.

## Overview

Wake Up transforms your morning routine by combining:
- **Community Morning Activities**: Join others on an interactive map for morning activities
- **Smart Alarm Clock**: Custom radio integration for personalized wake-up experience
- **Minimalistic Design**: Clean, distraction-free interface perfect for groggy mornings
- **Premium Service**: Subscription-based model for sustained community engagement

## Core Features

### 🗺️ Community Map
- Discover morning activities in your area
- Join community runs, walks, yoga sessions, and more
- Real-time activity updates and participant tracking
- Location-based activity recommendations

### ⏰ Smart Alarm System
- Custom radio station integration
- Gradual wake-up sequences
- Weather-aware scheduling
- Smart snooze with activity reminders

### 🎨 Minimalistic Experience
- Distraction-free morning interface
- Large, touch-friendly controls
- Dark mode optimized for early hours
- Simplified navigation for sleepy users

## Project Structure

```
daydii/
├── apps/
│   └── mobile/          # React Native Expo app
├── packages/            # Shared packages (future backend, UI components)
├── turbo.json          # Monorepo build configuration
└── README.md           # This file
```

## Tech Stack

- **Frontend**: React Native with Expo
- **Build System**: Turborepo for monorepo management
- **Package Manager**: npm
- **Mobile Platform**: iOS & Android via Expo

## Getting Started

### Prerequisites
- Node.js 18+
- npm 10+
- Expo CLI
- iOS Simulator (for iOS development)
- Android Studio (for Android development)

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run mobile app
cd apps/mobile
npm run start
```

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