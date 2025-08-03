# Daydii Brand Identity Guide

## Brand Overview

**Daydii** is a comprehensive wellness platform that transforms daily routines through intelligent habit tracking, sleep optimization, focus sessions, and community sports discovery - all wrapped in a premium glassmorphism design.

### Brand Positioning
*"Day-by-day improvements. Intelligent wellness. Connected community."*

Daydii positions itself as a **premium daily wellness companion** that combines sophisticated tRPC-powered backend services with beautiful glassmorphism design to help users build better habits, optimize sleep, maintain focus, and discover local sports communities.

## Visual Identity

### Logo Design

The Daydii logo is a **dynamic gradient circle** that embodies:

- **Living Gradients**: Dynamic color transitions that adapt to current feature
- **Circular Completeness**: Representing daily cycles, habit completion, and holistic wellness
- **Glass Depth**: Premium glassmorphism effects with 5-layer depth system
- **Contextual Animation**: Organic breathing motion that responds to app state

#### Logo Construction

```
├── Outer Glass Ring (100% size)
│   └── Glass border with rgba(255,255,255,0.1)
├── Main Gradient Circle (85% size) 
│   └── Dynamic gradient matching current screen context
├── Glass Highlight Layer (60% size)
│   └── Glass depth effect with rgba(255,255,255,0.15)
└── Central Glass Core (25% size)
    └── Bright glass center with rgba(255,255,255,0.8)
```

#### Animation Properties

- **Breathing Scale**: 0.95x to 1.08x over 7.5 seconds
- **Context Rotation**: 360° over 30 seconds, faster during active tRPC calls
- **Glass Pulse**: 0.7 to 1.0 opacity waves with glass depth changes
- **Performance**: 60fps with React Native Reanimated native driver
- **State Responsive**: Animation intensity reflects app activity

### Dynamic Gradient System

Daydii uses **contextual gradient palettes** that adapt to current features and maintain optimal contrast:

#### Feature-Based Color Palettes

1. **Sleep Intelligence** `#1E1B4B → #7C3AED → #3B82F6`
   - Deep purples to blues
   - Night-optimized, calming
   - Perfect for sleep tracking and smart alarms

2. **Focus Sessions** `#0C4A6E → #0891B2 → #06B6D4`  
   - Ocean depths to bright cyan
   - Concentration and flow states
   - Productivity and deep work contexts

3. **Habit Tracking** `#14532D → #10B981 → #34D399`
   - Forest greens to bright emerald
   - Growth, progress, achievement
   - Daily habit completion and streaks

4. **Sports Community** `#7F1D1D → #EF4444 → #F97316`
   - Deep red to energetic orange
   - Energy, movement, community
   - Sports club discovery and social features

5. **Mixed Experiences** (Randomized palette)
   - Combinations of filtered gradients
   - Shake interactions and variety
   - Maintains darkness while providing freshness

#### Mathematical Color Filtering
```typescript
// Brightness calculation for gradient filtering
const calculateBrightness = (r: number, g: number, b: number): number => {
  return 0.299 * r + 0.587 * g + 0.114 * b;
};

const MAX_BRIGHTNESS_THRESHOLD = 100; // out of 255
const GLASS_CONTRAST_RATIO = 4.5; // WCAG AA compliance
```

All gradient colors are mathematically validated to:
- Stay below brightness threshold 100 for dark theme consistency
- Maintain 4.5:1 contrast ratio with white text for accessibility
- Work optimally with glass transparency effects

### Glass Typography System

#### Font Hierarchy with Glass Effects

- **App Name**: 34pt, Weight 700, White with glass shadow depth
- **Screen Titles**: 28pt, Weight 700, White with shadow for glass readability
- **Glass Card Titles**: 20-24pt, Weight 600, White on glass surfaces
- **tRPC Data Content**: 17pt, Weight 400, rgba(255,255,255,0.85)
- **Secondary Info**: 16pt, Weight 400, rgba(255,255,255,0.8)
- **Glass Captions**: 14pt, Weight 400, rgba(255,255,255,0.6)

#### Glass Text Shadows
All text includes depth shadows optimized for glass surfaces:
```typescript
const GLASS_TEXT_SHADOW = {
  textShadowColor: 'rgba(0, 0, 0, 0.3)',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 4
};

// Enhanced shadows for glass card headers
const GLASS_HEADER_SHADOW = {
  textShadowColor: 'rgba(0, 0, 0, 0.5)',
  textShadowOffset: { width: 0, height: 3 },
  textShadowRadius: 6
};
```

### 5-Depth Glass System

Daydii uses a **comprehensive 5-depth glassmorphism architecture**:

1. **Depth 1**: Background elements, subtle transparency (5% white)
2. **Depth 2**: Standard content cards, medium glass (10% white)
3. **Depth 3**: Primary interactive elements, strong glass (15% white)
4. **Depth 4**: Modal overlays and prominent features (20% white)
5. **Depth 5**: Critical alerts and maximum emphasis (25% white)

All glass components integrate:
- **White-only text system** for universal contrast
- **Depth-based blur effects** using native platform optimization
- **tRPC state integration** with loading, error, success glass states
- **Dynamic border highlights** that respond to interaction
- **Performance-optimized rendering** with React Native's native driver

## Brand Voice & Messaging

### Brand Personality

- **Intelligent Daily Companion**: Sophisticated tRPC backend with simple mobile experience
- **Encouraging Progress**: Celebrates small daily improvements without pressure
- **Premium Accessibility**: High-quality glass design available to all users
- **Data-Driven Wellness**: Type-safe analytics with human-centered insights
- **Community-Focused**: Connects users through sports and shared wellness goals

### Key Messages

#### Primary Value Proposition
*"Build better days through intelligent habits, optimized sleep, focused productivity, and connected community. Day-by-day improvements that last."*

#### Core Benefits
1. **Smart Sleep Optimization**: AI-powered alarms that work with your chronotype
2. **Habit Intelligence**: Track streaks and patterns with offline-first reliability
3. **Focus Enhancement**: Pomodoro and deep work sessions with analytics
4. **Sports Community**: Discover local clubs and connect with active neighbors
5. **Unified Wellness**: All daily wellness needs in one premium glass interface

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

### Logo Usage with Glass Integration

#### Contextual Sizes
- **Hero Display**: 80px (App launch and main screens)
- **Header Standard**: 48px (Navigation headers with glass backgrounds)
- **Tab Navigation**: 32px (Glass tab bar integration)
- **In-Content**: 24px (Glass cards and inline usage)
- **Loading States**: Animated between 40-60px during tRPC calls

#### Glass Animation Guidelines
- **Gentle Glass Motion**: Organic breathing with glass depth changes
- **Context Responsive**: Faster animation during active tRPC operations
- **Performance Optimized**: React Native Reanimated native driver
- **Accessibility Aware**: Respects reduced motion preferences
- **State Integration**: Animation reflects app loading, success, error states
- **60fps Target**: Maintains smooth glass effects across all devices

### Dynamic Background Integration

The logo seamlessly integrates with Daydii's living gradient system:
- **Feature Context**: Adapts colors based on current screen (sleep, focus, habit, sport)
- **Glass Harmony**: Logo glass effects complement background gradient depth
- **tRPC State Reflection**: Logo animation responds to backend data loading states
- **Shake Interactions**: Logo participates in gradient cycling when users shake device
- **Contrast Maintenance**: Always maintains optimal readability across gradient changes

### Glass Accessibility Standards

- **WCAG AA Compliance**: 4.5:1 contrast ratio maintained across all gradients
- **Premium Touch Targets**: 50pt minimum for glass interactive elements
- **Glass Text Readability**: White text with shadows optimized for all gradient backgrounds
- **Screen Reader Integration**: Glass components properly announced by VoiceOver/TalkBack
- **Motion Sensitivity**: Glass animations respect accessibility preferences
- **Color Independence**: Information never conveyed by color alone in glass interfaces

## Technical Specifications

### Logo Component with Glass Integration

```typescript
interface DaydiiLogoProps {
  size?: number;                    // Default: 60px
  style?: ViewStyle;               // Optional styling
  animated?: boolean;              // Default: true
  glassDepth?: 1 | 2 | 3 | 4 | 5; // Glass depth level
  contextGradient?: string[];       // Current screen gradient
  tRPCLoading?: boolean;           // Reflects backend state
  onPress?: () => void;            // Interactive logo support
}
```

### File Assets

- **Dynamic Logo**: `/assets/daydii-logo.svg` (512x512) with gradient support
- **App Icon**: Contextual gradient background with glass logo overlay
- **Splash Screen**: Logo on contextual gradient with glass loading animation
- **Glass Components**: Vector assets optimized for transparency effects
- **tRPC Assets**: Loading state variants for different backend operations

### Performance Requirements

- **Glass Logo Animation**: <3% CPU usage with native driver optimization
- **Gradient Transitions**: 1.5 second maximum with React Native Reanimated
- **tRPC Integration**: Logo state changes respond within 100ms of backend calls
- **60fps Glass Effects**: All transparency and blur animations maintain smooth framerate
- **Memory Optimization**: Shared values for glass effects, proper cleanup on unmount
- **Device Scaling**: Graceful degradation on older devices while maintaining glass aesthetics

## Brand Extensions

### tRPC-Powered Ecosystem

1. **Sports Community**: Logo variations for club discovery and social features
2. **Analytics Dashboard**: Simplified logo for data visualization screens
3. **Marketing Materials**: Glass logo treatments for web, social media, video
4. **Developer Tools**: Logo variations for tRPC playground and API documentation
5. **Wearable Integration**: Simplified glass logo for smartwatch companions

### Brand Consistency Across Platform

- **Gradient Integrity**: Always use mathematically filtered gradient palettes
- **Glass Depth Standards**: Maintain 5-depth system across all components
- **tRPC State Consistency**: Unified loading, error, success states in glass design
- **Animation Principles**: Organic motion with React Native performance optimization
- **Accessibility First**: Never compromise WCAG AA standards for aesthetic choices
- **Context Awareness**: Logo and gradients always reflect current feature context

---

**Brand Identity Version**: 2.0 - Daydii Glassmorphism Era
**Architecture**: tRPC + React Native + Glassmorphism
**Last Updated**: January 2025
**Next Review**: Quarterly assessment with user feedback integration