# Glassmorphism Typography System

A comprehensive, accessibility-compliant typography system for React Native glassmorphism designs, integrated with Daydii's hybrid tRPC + SQLite architecture.

## Components Overview

### Core Components

1. **GlassText** - Styled text with proper shadows (body, caption, callout variants)
2. **GlassHeading** - Section headings (hero, title1, title2, title3 variants)
3. **GlassLabel** - Form labels and captions with state support
4. **GlassTitle** - Page/screen titles with dramatic effects
5. **CustomGlassText** - Fully customizable typography component

## Technical Specifications

### Typography Scale

```typescript
const TYPOGRAPHY_SCALE = {
  hero: { fontSize: 34, fontWeight: 700, lineHeight: 40 },
  title1: { fontSize: 28, fontWeight: 700, lineHeight: 34 },
  title2: { fontSize: 22, fontWeight: 700, lineHeight: 28 },
  title3: { fontSize: 20, fontWeight: 600, lineHeight: 25 },
  body: { fontSize: 17, fontWeight: 400, lineHeight: 22 },
  callout: { fontSize: 16, fontWeight: 400, lineHeight: 21 },
  caption: { fontSize: 12, fontWeight: 400, lineHeight: 16 },
};
```

### Glass Text Shadow

```typescript
const GLASS_TEXT_SHADOW = {
  textShadowColor: 'rgba(0, 0, 0, 0.3)',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 4,
};
```

### Font Weights

- 300 (light)
- 400 (regular)
- 500 (medium)
- 600 (semibold)
- 700 (bold)

## Component Usage

### GlassText

Basic text component with glassmorphism styling, commonly used throughout Daydii screens:

```tsx
import { GlassText } from '@/components';
import { analytics } from '@/services/analytics';

// Sleep screen content
<GlassText variant="body">
  Your sleep quality has improved by 15% this week.
</GlassText>

// Sports community features with tRPC data
<GlassText variant="callout" weight={600}>
  {club.name} - {club.memberCount} members
</GlassText>

// Habit tracking details from SQLite
<GlassText variant="caption">
  Streak: {habit.currentStreak} days
</GlassText>
```

### GlassHeading

Section headings with proper hierarchy:

```tsx
import { GlassHeading } from '../components';

<GlassHeading variant="hero" centered>
  Hero Heading
</GlassHeading>

<GlassHeading variant="title1">
  Main Section Title
</GlassHeading>

<GlassHeading variant="title2">
  Subsection Title
</GlassHeading>
```

### GlassLabel

Form labels with state support:

```tsx
import { GlassLabel } from '../components';

<GlassLabel>Normal Label</GlassLabel>

<GlassLabel required>Required Field</GlassLabel>

<GlassLabel error>Error Label</GlassLabel>

<GlassLabel disabled>Disabled Label</GlassLabel>
```

### GlassTitle

Dramatic page/screen titles:

```tsx
import { GlassTitle } from '../components';

<GlassTitle variant="hero" glow centered>
  Welcome Screen Title
</GlassTitle>

<GlassTitle variant="title1" centered={false}>
  Left Aligned Title
</GlassTitle>
```

### CustomGlassText

Fully customizable typography:

```tsx
import { CustomGlassText } from '../components';

<CustomGlassText
  fontSize={24}
  fontWeight={500}
  shadowIntensity="strong"
  color="#E0E0E0"
>
  Custom styled text
</CustomGlassText>;
```

## Predefined Styles

Use `glassTextStyles` for common patterns:

```tsx
import { GlassText, glassTextStyles } from '../components';

<GlassText style={glassTextStyles.bodyEmphasis}>
  Emphasized body text
</GlassText>

<GlassText style={glassTextStyles.errorText}>
  Error message
</GlassText>

<GlassText style={glassTextStyles.successText}>
  Success message
</GlassText>
```

Available predefined styles:

- `heroDisplay`
- `screenTitle`
- `sectionTitle`
- `cardTitle`
- `bodyText`
- `bodyEmphasis`
- `calloutText`
- `captionText`
- `errorText`
- `successText`
- `warningText`

## Accessibility Features

### Dynamic Type Support

All components support iOS Dynamic Type scaling:

```tsx
<GlassText allowFontScaling={true} maxFontSizeMultiplier={1.5}>
  Accessible text
</GlassText>
```

### Screen Reader Support

```tsx
<GlassText
  accessibilityLabel="This text supports screen readers"
  accessibilityHint="Example of accessible typography"
>
  Screen reader accessible text
</GlassText>

<GlassHeading
  variant="title1"
  accessibilityRole="header"
>
  Properly marked heading
</GlassHeading>
```

### Text Fitting

```tsx
<GlassText adjustsFontSizeToFit numberOfLines={2} minimumFontScale={0.8}>
  Text that adapts to available space
</GlassText>
```

## Props Reference

### BaseGlassTypographyProps

Common props for all typography components:

```typescript
interface BaseGlassTypographyProps extends AccessibilityProps {
  children: React.ReactNode;
  style?: TextStyle;
  numberOfLines?: number;
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number;
  allowFontScaling?: boolean;
  maxFontSizeMultiplier?: number;
  selectable?: boolean;
  onPress?: () => void;
  onLongPress?: () => void;
  testID?: string;
}
```

### GlassTextProps

```typescript
interface GlassTextProps extends BaseGlassTypographyProps {
  variant?: 'body' | 'caption' | 'callout';
  weight?: FontWeight;
}
```

### GlassHeadingProps

```typescript
interface GlassHeadingProps extends BaseGlassTypographyProps {
  variant?: 'hero' | 'title1' | 'title2' | 'title3';
  weight?: FontWeight;
  centered?: boolean;
}
```

### GlassLabelProps

```typescript
interface GlassLabelProps extends BaseGlassTypographyProps {
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
}
```

### GlassTitleProps

```typescript
interface GlassTitleProps extends BaseGlassTypographyProps {
  variant?: 'hero' | 'title1';
  gradient?: boolean;
  glow?: boolean;
  centered?: boolean;
}
```

### CustomGlassTextProps

```typescript
interface CustomGlassTextProps extends BaseGlassTypographyProps {
  fontSize?: number;
  fontWeight?: FontWeight;
  lineHeight?: number;
  color?: string;
  shadowIntensity?: 'light' | 'normal' | 'strong';
}
```

## Design Principles

### Visual Hierarchy

1. **Hero** - 34pt, bold - Main page titles
2. **Title1** - 28pt, bold - Primary section headers
3. **Title2** - 22pt, bold - Secondary section headers
4. **Title3** - 20pt, semibold - Tertiary headers
5. **Body** - 17pt, regular - Main content text
6. **Callout** - 16pt, regular - Highlighted information
7. **Caption** - 12pt, regular - Supporting details

### Color Usage

- **Primary text**: `#FFFFFF` with text shadows
- **Error text**: `#FF453A`
- **Success text**: `#30D158`
- **Warning text**: `#FF9F0A`
- **Disabled text**: 50% opacity

### Shadow Intensities

- **Light**: `rgba(0, 0, 0, 0.2)` shadow, 2px radius
- **Normal**: `rgba(0, 0, 0, 0.3)` shadow, 4px radius
- **Strong**: `rgba(0, 0, 0, 0.5)` shadow, 6px radius

## Best Practices

### Semantic Hierarchy

```tsx
// Page structure
<GlassTitle variant="hero">Page Title</GlassTitle>
<GlassHeading variant="title1">Main Section</GlassHeading>
<GlassHeading variant="title2">Subsection</GlassHeading>
<GlassText variant="body">Content text</GlassText>
<GlassText variant="caption">Supporting details</GlassText>
```

### Form Patterns

```tsx
// Form labeling
<GlassLabel required>Email Address</GlassLabel>
<TextInput />
<GlassLabel error>Password is required</GlassLabel>
```

### Content Patterns

```tsx
// Card content
<GlassHeading variant="title3">Card Title</GlassHeading>
<GlassText variant="body">Card description text</GlassText>
<GlassText variant="caption">Metadata</GlassText>
```

## Performance Considerations

- **React Native Optimized**: Text shadows use native driver for 60fps performance
- **Accessibility Compliant**: All components support `allowFontScaling` for iOS Dynamic Type
- **Memory Efficient**: Components are memoized and reuse style objects
- **Database Integration**: Typography works seamlessly with SQLite data rendering
- **tRPC Loading States**: Built-in support for loading text placeholders during API calls
- **Font System**: Uses system fonts for optimal performance and consistency

## Testing

To test accessibility:

```tsx
// Add testID for automation
<GlassText testID="welcome-message" variant="body">
  Welcome text
</GlassText>

// Test screen reader compatibility
<GlassHeading
  variant="title1"
  accessibilityRole="header"
  testID="page-title"
>
  Page Title
</GlassHeading>
```

## Integration Examples

### With tRPC Data

```tsx
// Sports community integration
import { useSportsClubs } from '@/services/api/SimpleAPI.service';

function ClubsList() {
  const { clubs, isLoading } = useSportsClubs();

  if (isLoading) {
    return <GlassText variant="body">Loading clubs...</GlassText>;
  }

  return (
    <ScrollView>
      {clubs.map(club => (
        <GlassHeading key={club.id} variant="title2">
          {club.name}
        </GlassHeading>
      ))}
    </ScrollView>
  );
}
```

### With SQLite Data

```tsx
// Habit tracking from local database
import { useHabits } from '@/hooks/useDatabase';

function HabitCard({ habit }: { habit: HabitType }) {
  return (
    <Card>
      <GlassHeading variant="title3">{habit.name}</GlassHeading>
      <GlassText variant="body">{habit.description}</GlassText>
      <GlassText variant="caption">
        Current streak: {habit.currentStreak} days
      </GlassText>
    </Card>
  );
}
```

### Migration Guide

```tsx
// Legacy Text component
<Text style={{ color: '#FFFFFF', fontSize: 17 }}>
  Some text
</Text>

// Modern Glass Text with analytics
<GlassText
  variant="body"
  onPress={() => analytics.track('text_interaction')}
>
  Some text
</GlassText>
```
