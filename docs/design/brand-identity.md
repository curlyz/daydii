# Daydii Brand Identity Guide

## Brand Overview

**Daydii** (formerly "Wake Up") is a React Native mobile wellness application that combines smart alarm systems, sleep tracking, habit building, focus sessions, and sports community discovery. The app uses Expo with offline-first SQLite architecture and glassmorphism design patterns.

### Brand Positioning

_"Day-by-day improvements through intelligent daily wellness."_

Daydii is a mobile-first wellness companion built with React Native, Expo, and Drizzle ORM that helps users optimize sleep patterns, build sustainable habits, maintain focus, and connect with local sports communities through a premium glass-inspired interface.

## Visual Identity

### Logo Design

The Daydii logo assets exist as static SVG files:

- **App Logo Component**: `src/components/brand/AppLogo.tsx`
- **Morning Logo Component**: `src/components/brand/MorningLogo.tsx`
- **Asset Files**: Located in `assets/` directory as SVG files

#### Available Logo Components

```typescript
// Simple logo components without complex animations
<AppLogo />      // Main app logo
<MorningLogo />  // Morning-themed variant
```

**Note**: The logo system is currently basic static components. Complex dynamic gradients, contextual animations, and glass effects described in original documentation are not implemented.

### Background Gradient System

Daydii uses **LivingGradient** animation component with predefined palettes defined in `BackgroundContext`:

#### Implemented Background Presets

```typescript
// From BackgroundContext.tsx - actual implementation
const SCREEN_CONFIG = {
  Sleep: {
    gradients: [
      /* Sleep-themed gradients */
    ],
    animation: "breathing",
  },
  Focus: {
    gradients: [
      /* Focus-themed gradients */
    ],
    animation: "wave",
  },
  Habit: {
    gradients: [
      /* Habit-themed gradients */
    ],
    animation: "heartbeat",
  },
  Sport: {
    gradients: [
      /* Sport-themed gradients */
    ],
    animation: "wind",
  },
};
```

**Implementation**: Background gradients are managed by `BackgroundContext` and rendered via `LivingGradient` component with support for screen-specific theming and shake-to-change interactions.

#### Color System Implementation

```typescript
// From useUIColors.hook.ts - actual implementation
const staticColors = {
  primary: "#ff6b35", // Orange primary
  secondary: "#1e3a8a", // Blue secondary
  active: "#059669", // Green active
  focus: "#5b21b6", // Purple focus
  disabled: "#6b7280", // Gray disabled
  success: "#059669", // Green success
  warning: "#f59e0b", // Amber warning
  error: "#dc2626", // Red error
};
```

**Implementation**: The app uses static color definitions via `useUIColors` hook to prevent render loops. Colors are not dynamically calculated or brightness-filtered as originally documented.

### Typography System

#### Implemented Glass Typography Components

```typescript
// From src/components/ui/display/Typography.tsx
export const GlassText: React.FC<GlassTextProps>;
export const GlassHeading: React.FC<GlassHeadingProps>;
export const GlassLabel: React.FC<GlassLabelProps>;
export const GlassTitle: React.FC<GlassTitleProps>;
export const CustomGlassText: React.FC<CustomGlassTextProps>;
```

#### Text Shadow Implementation

```typescript
// From glassUtils.ts - actual implementation
export const createGlassTextStyle = (
  baseStyle: TextStyle = {},
  variant: GlassVariant = "default",
): TextStyle => {
  const textShadowIntensity = variant === "lighter" ? 0.4 : 0.3;
  return {
    color: "#FFFFFF",
    textShadowColor: `rgba(0, 0, 0, ${textShadowIntensity})`,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    ...baseStyle,
  };
};
```

### Glass Effect System

Daydii implements a **5-depth glassmorphism system** via `glassUtils.ts`:

```typescript
// From glassUtils.ts - actual implementation
export const GLASS_DEPTHS = {
  1: {
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    borderWidth: 0.5,
  },
  2: {
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    borderWidth: 0.5,
  },
  3: { shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, borderWidth: 1 },
  4: { shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, borderWidth: 1 },
  5: {
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    borderWidth: 1.5,
  },
};

export const GLASS_VARIANTS = {
  default: { backgroundColor: "rgba(255, 255, 255, 0.25)" /* ... */ },
  lighter: { backgroundColor: "rgba(255, 255, 255, 0.35)" /* ... */ },
  darker: { backgroundColor: "rgba(255, 255, 255, 0.15)" /* ... */ },
  // ... other variants
};
```

**Core Glass Components**: `GlassCard`, `GlassButton`, `GlassProgressBar`, `GlassStatusIndicator` are implemented in `src/components/ui/layout/Card.tsx`.

## Brand Voice & Messaging

### Brand Personality

- **Intelligent Daily Companion**: React Native mobile app with SQLite offline-first architecture
- **Encouraging Progress**: Celebrates small daily improvements through habit tracking
- **Premium Design**: Glass-inspired UI components with smooth animations
- **Data-Driven Wellness**: PostHog analytics with local-first data architecture
- **Community-Focused**: Sports club discovery with potential social features

### Key Messages

#### Primary Value Proposition

_"Build better days through intelligent habits, optimized sleep, focused productivity, and connected community. Day-by-day improvements that last."_

#### Core Benefits

1. **Smart Sleep Systems**: SQLite-based sleep profiles and smart alarm scheduling
2. **Habit Tracking**: Offline-first habit completion tracking with streaks
3. **Focus Sessions**: Timer-based focus sessions with progress tracking
4. **Sports Discovery**: Browse and discover local sports clubs and activities
5. **Unified Experience**: All wellness features in one React Native mobile app

#### Tagline Variations

- "Day-by-day improvements"
- "Intelligent daily wellness"
- "Build better habits, connect with community"
- "Your comprehensive wellness companion"
- "Smart habits, better sleep, active community"
- "Premium wellness, simplified"

### Content Tone

#### Scientific Credibility with Simplicity

- Reference habit formation, circadian science, focus research
- Use accessible terminology: "smart alarms," "habit streaks," "focus sessions"
- Explain the "why" behind AI recommendations with simple language

#### Encouraging Progress

- "Small steps, big changes"
- "Every day is a chance to improve"
- "Your progress, your pace"
- "Connect with others who share your goals"

#### Motivational Community

- "Join the wellness community near you"
- "Build habits that stick"
- "Focus better, sleep smarter, move more"
- "Track progress, celebrate wins"

## Implementation Guidelines

### Logo Component Usage

#### Available Components

```typescript
// Simple static logo components
import { AppLogo, MorningLogo } from '@/components';

<AppLogo />      // Main app logo
<MorningLogo />  // Morning variant
```

#### Asset Files

- **SVG Assets**: Located in `assets/` directory
- **App Icon**: `assets/icon.png`, `assets/adaptive-icon.png`
- **Splash Screen**: `assets/splash-icon.png`

**Note**: Complex contextual animations, size variants, and tRPC state integration are not currently implemented.

### Background Integration

Logo components work with Daydii's gradient system:

- **Screen Context**: Background gradients managed by `BackgroundContext`
- **LivingGradient**: Animated background gradients via `LivingGradient` component
- **Navigation**: Background changes based on current screen (Sleep, Focus, Habit, Sport)
- **Shake Interactions**: Background gradient cycling when device is shaken
- **Static Contrast**: Logo components maintain consistent visibility

### Glass Accessibility Standards

- **WCAG AA Compliance**: 4.5:1 contrast ratio maintained across all gradients
- **Premium Touch Targets**: 50pt minimum for glass interactive elements
- **Glass Text Readability**: White text with shadows optimized for all gradient backgrounds
- **Screen Reader Integration**: Glass components properly announced by VoiceOver/TalkBack
- **Motion Sensitivity**: Glass animations respect accessibility preferences
- **Color Independence**: Information never conveyed by color alone in glass interfaces

## Technical Specifications

### Actual Logo Component Interfaces

```typescript
// Simple logo components without complex props
export default AppLogo: React.FC;
export default MorningLogo: React.FC;
```

**Current Implementation**: Logo components are basic functional components without size props, animation controls, glass depth integration, or tRPC state handling.

### File Assets

```
assets/
├── icon.png                 // App icon
├── adaptive-icon.png        // Android adaptive icon
├── splash-icon.png         // Splash screen icon
├── app-icon.svg           // Vector app icon
├── rise-logo.svg          // Logo SVG file
└── favicon.png            // Web favicon
```

**Current Assets**: Basic static PNG/SVG files without dynamic gradient support or loading state variants.

### Performance Characteristics

- **Static Rendering**: Logo components are simple functional components with minimal overhead
- **Background Animations**: `LivingGradient` handles background animations with React Native Reanimated
- **Memory Usage**: Basic component rendering without complex state management
- **Device Compatibility**: Standard React Native component compatibility

**Note**: Advanced performance optimization features like CPU monitoring, tRPC integration, and complex glass effects are not implemented.

## Brand Extensions

### Mobile App Ecosystem

1. **Sports Features**: Logo usage within sports club discovery screens
2. **Sleep Tracking**: Logo integration with sleep and alarm interfaces
3. **Habit Tracking**: Logo presence in habit completion screens
4. **Marketing**: Logo usage for app store, social media, promotional materials
5. **Future Platforms**: Potential web or desktop applications

### Brand Consistency

- **Component Standards**: Use established Glass component variants from design system
- **Background Integration**: Maintain consistent gradient usage via `BackgroundContext`
- **Animation Principles**: Use React Native Reanimated for smooth animations
- **Accessibility**: Follow WCAG guidelines with proper contrast ratios
- **Mobile-First**: Optimize all brand elements for React Native mobile experience
- **Context Awareness**: Adapt branding elements to current app screen and feature

---

**Brand Identity Version**: 2.0 - Daydii Mobile App
**Architecture**: React Native + Expo + SQLite + Glassmorphism UI
**Last Updated**: August 2025
**Implementation Status**: Basic branding with significant gaps in advanced features
