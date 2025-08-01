# Rise Brand Identity Guide

## Brand Overview

**Rise** is an intelligent sleep companion that transforms your relationship with mornings through advanced circadian rhythm optimization and adaptive wake-up scheduling.

### Brand Positioning
*"Rise Naturally. Rise Intelligently. Rise with Purpose."*

Rise positions itself as a **premium sleep wellness platform** that combines sophisticated algorithms with beautiful design to help users wake up naturally according to their biological clock, not arbitrary time constraints.

## Visual Identity

### Logo Design

The Rise logo is an **organic sunrise symbol** that embodies:

- **Living Gradients**: Dynamic color transitions that breathe and flow
- **Circular Form**: Representing cycles, completion, and holistic wellness
- **Layered Depth**: Premium glassmorphism effects with multiple visual layers
- **Gentle Animation**: Organic breathing motion that never feels jarring

#### Logo Construction

```
├── Outer Glow Ring (100% size)
│   └── Subtle white glow with opacity 0.1
├── Main Gradient Circle (85% size) 
│   └── Dynamic gradient from current background palette
├── Inner Highlight (60% size)
│   └── Depth highlight with rgba(255,255,255,0.15)
└── Central Bright Spot (25% size)
    └── Sun core with rgba(255,255,255,0.8)
```

#### Animation Properties

- **Breathing Scale**: 0.95x to 1.08x over 7.5 seconds
- **Gentle Rotation**: 360° over 30 seconds  
- **Opacity Pulse**: 0.7 to 1.0 opacity waves
- **Performance**: 60fps with minimal CPU impact

### Color System

Rise uses **mathematically filtered dark gradients** that never exceed brightness thresholds:

#### Primary Color Palettes

1. **Deep Purples** `#1E1B4B → #7C3AED`
   - Core brand colors
   - Night-friendly, premium feel
   - Excellent contrast for white text

2. **Ocean Depths** `#0C4A6E → #0891B2`  
   - Calming, flow-state colors
   - Associated with deep sleep

3. **Cosmic Night** `#0F172A → #475569`
   - Sophisticated, minimal
   - Perfect for focus states

4. **Crimson Fire** `#7F1D1D → #EF4444`
   - Energy, motivation, dawn
   - Used sparingly for accents

5. **Mystic Forest** `#14532D → #10B981`
   - Growth, healing, wellness
   - Habit tracking contexts

6. **Dark Vibrant** (Mixed palette)
   - Random combinations of filtered colors
   - Ensures variety while maintaining darkness

#### Brightness Formula
```
brightness = 0.299*R + 0.587*G + 0.114*B
MAX_THRESHOLD = 100 (out of 255)
```

All colors are mathematically validated to stay below brightness threshold 100, ensuring they work perfectly in low-light morning conditions.

### Typography

#### Font Hierarchy

- **App Name**: 34pt, Weight 700, White with shadow
- **Taglines**: 17pt, Weight 400, rgba(255,255,255,0.9)  
- **Card Titles**: 20-24pt, Weight 600, White
- **Body Text**: 16pt, Weight 400, rgba(255,255,255,0.8)
- **Descriptions**: 14pt, Weight 400, rgba(255,255,255,0.75)

#### Text Shadows
All primary text includes subtle shadows for depth:
```css
textShadowColor: 'rgba(0, 0, 0, 0.3)'
textShadowOffset: { width: 0, height: 2 }
textShadowRadius: 4
```

### Glassmorphism System

Rise uses a **5-depth glassmorphism system**:

1. **Depth 1**: Subtle glass, minimal blur
2. **Depth 2**: Standard cards, medium blur  
3. **Depth 3**: Primary content, strong blur
4. **Depth 4**: Modal overlays, heavy blur
5. **Depth 5**: Maximum depth, intense effects

All glass elements feature:
- White-only text for maximum contrast
- Transparent backgrounds with blur
- Subtle border highlights
- Layered shadow effects

## Brand Voice & Messaging

### Brand Personality

- **Intelligent but Approachable**: Sophisticated algorithms explained simply
- **Caring but Not Pushy**: Gentle guidance without judgment
- **Premium but Accessible**: High-quality experience for everyone
- **Scientific but Human**: Research-backed with emotional understanding

### Key Messages

#### Primary Value Proposition
*"Stop fighting brutal mornings. Set sleep goals, not wake times. Get perfectly timed alarms that adapt to your actual schedule."*

#### Core Benefits
1. **Circadian Optimization**: Work with your biology, not against it
2. **Adaptive Intelligence**: Learns your patterns and adjusts automatically  
3. **Recovery Windows**: Prioritizes sleep debt repayment
4. **Sleep Pressure Monitoring**: Tracks biological need, not just hours

#### Tagline Variations
- "Rise Naturally"
- "Rise Intelligently"  
- "Rise with Purpose"
- "Your Intelligent Sleep Companion"
- "Discover Your Chronotype"

### Content Tone

#### Scientific Credibility
- Reference circadian rhythms, chronotypes, homeostatic sleep drive
- Use precise terminology: "sleep architecture," "biological need"
- Explain the "why" behind recommendations

#### Empathetic Support  
- "Stop fighting your biology"
- "Never lose track of sleep you owe yourself"
- "2 minutes to discover your circadian blueprint"

#### Motivational Energy
- "Ready to rise with purpose?"
- "Transform your mornings"
- "Map My Chronotype" (not just "Set Profile")

## Implementation Guidelines

### Logo Usage

#### Sizes
- **Large Display**: 80px (HomeScreen hero)
- **Standard**: 48px (AlarmScreen header)  
- **Small**: 32px (Tab navigation)
- **Icon**: 24px (Inline usage)

#### Animation Guidelines
- Always use gentle, organic motion
- Never jarring or attention-seeking
- 30-second rotation cycle maximum
- Breathing animation should feel natural
- Performance: 60fps target, 50fps minimum

### Background Integration

The logo automatically adapts to current background gradients:
- Inherits colors from `currentGradient.colors`
- Maintains contrast through layered highlighting
- Responds to gradient direction changes
- Stays readable across all color palettes

### Accessibility

- **High Contrast**: White text on dark gradients
- **Large Touch Targets**: 44pt minimum for interactive elements
- **Readable Fonts**: Clear hierarchy, appropriate sizing
- **Night Mode Optimized**: Dark colors reduce eye strain
- **Animation Respect**: Can be disabled for motion sensitivity

## Technical Specifications

### Logo Component

```typescript
interface RiseLogoProps {
  size?: number;        // Default: 60px
  style?: ViewStyle;    // Optional styling
  animated?: boolean;   // Default: true
}
```

### File Assets

- **SVG Logo**: `/assets/rise-logo.svg` (512x512)
- **App Icon**: Generated from SVG with dark background
- **Splash Screen**: Logo on `#1E1B4B` background
- **Favicon**: 32x32 rendered from SVG

### Performance Requirements

- **Logo Animation**: <5% CPU usage
- **Gradient Transitions**: 1.5 second duration maximum
- **60fps Target**: All animations maintain smooth framerate
- **Memory Efficient**: Reuse animation values, clean up listeners

## Brand Extensions

### Future Considerations

1. **Community Features**: Logo variations for social elements
2. **Wearable Integration**: Simplified logo for small screens
3. **Marketing Materials**: Logo treatments for web, print, video
4. **Merchandise**: Logo applications for physical products

### Brand Consistency

- Always use official color palettes
- Maintain mathematical brightness filtering
- Preserve organic animation principles  
- Keep glassmorphism depth system consistent
- Never compromise on readability or accessibility

---

**Brand Identity Version**: 1.0
**Last Updated**: January 2025
**Next Review**: Quarterly brand assessment