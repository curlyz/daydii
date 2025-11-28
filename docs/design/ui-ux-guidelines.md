# Wake Up - UI/UX Design Guidelines

Design principles and guidelines for the minimalistic Wake Up mobile application.

## Design Philosophy

**"Minimal friction for maximum function"**

Wake Up is designed for users who are barely awake, potentially in low-light conditions, and need to interact with the app quickly and intuitively. Every design decision prioritizes simplicity, readability, and accessibility over aesthetics.

## Core Design Principles

### 1. Morning-First Design

- **Large Touch Targets**: Minimum 44pt (iOS) / 48dp (Android) for all interactive elements
- **High Contrast**: Ensure readability in dim lighting conditions
- **Minimal Cognitive Load**: Reduce decision-making required from groggy users
- **Forgiving Interactions**: Large margins for error, easy to undo actions

### 2. Minimalistic Interface

- **Essential Information Only**: Hide secondary features behind simple navigation
- **Clean Visual Hierarchy**: Clear distinction between primary and secondary actions
- **Generous White Space**: Reduce visual clutter and improve focus
- **Progressive Disclosure**: Show more details only when needed

### 3. Accessibility-First

- **Voice Over Support**: All elements properly labeled for screen readers
- **Dynamic Type Support**: Respect user's preferred text size settings
- **High Contrast Mode**: Support for accessibility contrast settings
- **Motor Accessibility**: Easy to reach controls, no complex gestures

## Visual Design System

### Color Palette

#### Primary Colors

```
- Wake Blue: #2B5CE6 (Primary actions, brand elements)
- Dawn Orange: #FF6B35 (Alarms, time-sensitive actions)
- Night Black: #1A1A1A (Dark mode primary background)
- Morning White: #FFFFFF (Light mode primary background)
```

#### Secondary Colors

```
- Mist Gray: #F5F5F7 (Light mode secondary background)
- Shadow Gray: #2C2C2E (Dark mode secondary background)
- Text Primary: #000000 (Light mode) / #FFFFFF (Dark mode)
- Text Secondary: #6C6C70 (Light mode) / #AEAEB2 (Dark mode)
```

#### Status Colors

```
- Success Green: #30D158 (Joined activities, alarm set)
- Warning Amber: #FF9F0A (Notifications, warnings)
- Error Red: #FF3B30 (Errors, critical alerts)
- Info Gray: #8E8E93 (Secondary information)
```

### Typography

#### Font System

- **Primary Font**: System default (SF Pro on iOS, Roboto on Android)
- **Fallback**: Sans-serif system fonts
- **No Custom Fonts**: Reduces load time and ensures consistency

#### Text Scale

```
- Hero: 34pt / Bold (Alarm time display)
- Title 1: 28pt / Bold (Screen titles)
- Title 2: 22pt / Bold (Section headers)
- Title 3: 20pt / Semibold (Card titles)
- Body: 17pt / Regular (Primary content)
- Callout: 16pt / Regular (Secondary content)
- Caption: 12pt / Regular (Timestamps, metadata)
```

#### Text Guidelines

- **Line Height**: 1.4x font size for readability
- **Letter Spacing**: Default system spacing
- **Text Alignment**: Left-aligned for readability (RTL support)
- **Maximum Line Length**: 60-70 characters for body text

### Spacing System

#### Base Unit: 8pt

```
- Micro: 4pt (Element spacing)
- Small: 8pt (Component padding)
- Medium: 16pt (Section spacing)
- Large: 24pt (Screen margins)
- XLarge: 32pt (Major section breaks)
- XXLarge: 48pt (Screen-level spacing)
```

### Iconography

#### Icon Guidelines

- **Style**: Outline icons for consistency
- **Size**: 24pt standard, 32pt for primary actions
- **Stroke Width**: 2pt for consistency
- **Corner Radius**: 2pt for soft appearance

#### Core Icon Set

```
- Alarm: Clock icon for alarm functions
- Map: Location pin for community features
- Settings: Gear icon for preferences
- Profile: Person icon for user account
- Add: Plus icon for creating content
- Play: Triangle for audio controls
- Pause: Two bars for audio controls
```

## Layout Patterns

### Screen Structure

#### Standard Layout

```
┌─────────────────────────────────┐
│ Navigation Bar (44pt)           │
├─────────────────────────────────┤
│                                 │
│ Content Area                    │
│ (Safe Area - Navigation)        │
│                                 │
├─────────────────────────────────┤
│ Bottom Bar (if needed, 49pt)    │
└─────────────────────────────────┘
```

#### Safe Area Guidelines

- **Top**: Respect status bar and notch areas
- **Bottom**: Account for home indicator and gesture areas
- **Sides**: Minimum 16pt margins on all screen sizes
- **Content**: Never extend interactive elements into unsafe areas

### Navigation Patterns

#### Tab Navigation (Primary)

- **Maximum 4 Tabs**: Alarm, Community, Settings, Profile
- **Tab Height**: 49pt minimum
- **Active State**: Clear visual indication
- **Labels**: Always include text labels with icons

#### Modal Presentations

- **Use Sparingly**: Only for focused tasks
- **Clear Dismiss**: Always provide obvious way to close
- **Context Preservation**: Return to exact previous state

## tRPC Integration Patterns

### Loading States with Glass Design

#### tRPC Query Loading

```typescript
// Glass loading component for tRPC queries
function GlassQueryContainer({ query, children, loadingComponent }) {
  if (query.isLoading) return loadingComponent || <GlassActivityIndicator />;
  if (query.error) return <GlassAlert variant="error" message={query.error.message} />;
  return children(query.data);
}

// Usage with sports club data
const clubs = trpc.sports.searchClubs.useQuery({ country: 'Vietnam' });

return (
  <GlassQueryContainer query={clubs}>
    {(data) => (
      <GlassList>
        {data.map(club => <ClubCard key={club.id} club={club} />)}
      </GlassList>
    )}
  </GlassQueryContainer>
);
```

#### tRPC Mutation States

```typescript
// Glass button with mutation loading state
function JoinClubButton({ clubId }) {
  const joinClub = trpc.sports.joinClub.useMutation();

  return (
    <GlassButton
      variant="primary"
      loading={joinClub.isLoading}
      disabled={joinClub.isLoading}
      onPress={() => joinClub.mutate({ clubId })}
    >
      {joinClub.isLoading ? 'Joining...' : 'Join Club'}
    </GlassButton>
  );
}
```

## Glass Component Guidelines

### Glass Buttons with tRPC States

#### Primary Glass Button

```typescript
interface GlassButtonProps {
  variant: 'primary' | 'secondary' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  depth?: 1 | 2 | 3 | 4 | 5;
}

// Styling
- Height: 50pt minimum
- Corner Radius: 12pt
- Background: Glass effect with depth-based transparency
- Text: White, Semibold, 17pt with shadow
- Padding: 16pt horizontal, 14pt vertical
- Loading State: Animated glass shimmer effect
```

#### Secondary Glass Button

```typescript
// Glass button with border emphasis
- Height: 50pt minimum
- Corner Radius: 12pt
- Background: rgba(255, 255, 255, 0.1)
- Border: 2pt rgba(255, 255, 255, 0.3)
- Text: White, Semibold, 17pt with shadow
- Padding: 16pt horizontal, 14pt vertical
- Press Animation: Scale to 0.95 with haptic feedback
```

#### Danger Glass Button

```typescript
// Glass button with red accent for destructive actions
- Same glass structure as primary
- Border accent: rgba(239, 68, 68, 0.5) (red accent)
- Background tint: rgba(239, 68, 68, 0.1)
- Used for leave club, delete habits, etc.
- Requires confirmation modal for destructive actions
```

### Glass Cards with Data Loading

#### Standard Glass Card

```typescript
interface GlassCardProps {
  depth?: 1 | 2 | 3 | 4 | 5;
  loading?: boolean;
  error?: string;
  variant?: 'default' | 'darker' | 'lighter';
}

// Styling
- Corner Radius: 12pt
- Background: Depth-based glass transparency
- Border: Subtle white border with opacity
- Padding: 16pt all sides
- Margin: 16pt between cards
- Loading State: Animated shimmer effect
- Error State: Red accent border with error message
```

#### Interactive Glass Cards

```typescript
// Glass cards with tRPC interaction states
- Press Animation: Scale to 0.95 with increased glass depth
- Hover State: Subtle glow effect around border
- Loading State: Pulsing transparency animation
- Success State: Brief green accent glow
- Error State: Red accent border with shake animation
- Minimum touch target: 50pt height for premium feel
```

### Form Elements

#### Text Input

```
- Height: 50pt minimum
- Corner Radius: 8pt
- Border: 1pt secondary color
- Padding: 16pt horizontal
- Focus State: Wake Blue border, 2pt width
```

#### Toggle Switches

```
- Use system standard components
- Clear labels for accessibility
- Immediate visual feedback
```

## Interaction Design

### Gestures

#### Primary Gestures

- **Tap**: Primary interaction method
- **Long Press**: Secondary actions (contextual menus)
- **Swipe**: Navigation between screens or dismissing items
- **Pull to Refresh**: Update community activities

#### Avoided Gestures

- **Pinch to Zoom**: Not needed in minimalistic design
- **Complex Gestures**: No multi-finger or drawing gestures
- **Hidden Gestures**: All interactions should be discoverable

### Animations

#### Transition Principles

- **Duration**: 0.3s standard, 0.2s for small changes
- **Easing**: System default easing curves
- **Purpose**: Animations should provide spatial context
- **Performance**: 60fps on all supported devices

#### Animation Types

```
- Screen Transitions: Slide or fade
- Button Press: Scale to 0.95
- Loading States: Subtle pulse or rotation
- Success States: Brief scale animation
```

### Feedback

#### Visual Feedback

- **Immediate**: Button press states
- **Progress**: Loading indicators for network requests
- **Success**: Green checkmarks for completed actions
- **Error**: Red color with clear error messages

#### Haptic Feedback

- **Light Tap**: Button presses
- **Medium Tap**: Toggle actions
- **Strong Tap**: Error states or important confirmations
- **Success**: Light tap for positive confirmations

## Dark Mode Implementation

### Color Adaptation

- **Automatic**: Respect system dark mode setting
- **Manual Override**: Allow user preference
- **True Black**: Use pure black (#000000) for OLED optimization
- **Contrast**: Maintain WCAG AA contrast ratios

### Component Adaptations

- **Cards**: Darker background with subtle borders
- **Text**: High contrast white on dark backgrounds
- **Icons**: Outline style works well in both modes
- **Shadows**: Reduce or eliminate in dark mode

## Responsive Design

### Screen Size Support

- **iPhone SE**: 320pt width minimum
- **Standard iPhones**: 375-414pt width
- **iPhone Pro Max**: 428pt width maximum
- **Android**: 320dp minimum, scale appropriately

### Layout Adaptations

- **Text Scaling**: Support Dynamic Type up to XXXLarge
- **Button Scaling**: Maintain minimum touch targets
- **Spacing**: Proportional scaling for larger screens
- **Content**: Reflow text, stack elements on small screens

## Performance Guidelines

### Image Optimization

- **Format**: WebP with JPEG fallback
- **Resolution**: 2x and 3x variants for different screen densities
- **Lazy Loading**: Load images as needed
- **Caching**: Cache frequently used images locally

### Animation Performance

- **GPU Acceleration**: Use transform and opacity for animations
- **Avoid Layout**: Don't animate properties that trigger layout
- **Reduce Motion**: Respect accessibility preferences
- **Frame Rate**: Maintain 60fps or disable on low-end devices

## Accessibility Compliance

### WCAG 2.1 AA Requirements

- **Color Contrast**: 4.5:1 for normal text, 3:1 for large text
- **Touch Targets**: Minimum 44pt x 44pt
- **Focus Indicators**: Clear visual focus for keyboard navigation
- **Alternative Text**: Descriptive labels for all images and icons

### Screen Reader Support

- **Semantic Markup**: Use proper heading hierarchy
- **Labels**: Descriptive labels for all interactive elements
- **Announcements**: Important status changes announced
- **Navigation**: Logical tab order and navigation

### Motor Accessibility

- **One-Handed Use**: Important functions reachable with thumb
- **Timing**: No time-critical interactions (except alarms)
- **Error Prevention**: Confirmation for destructive actions
- **Undo**: Ability to reverse accidental actions

## Testing Guidelines

### Usability Testing

- **Morning Context**: Test with sleepy users in low light
- **Accessibility**: Test with screen readers and voice control
- **Performance**: Test on older devices (iPhone 8, Android API 26)
- **Edge Cases**: Test with poor network connectivity

### Visual Testing

- **Multiple Devices**: Test on various screen sizes
- **Both Orientations**: Portrait and landscape support
- **Color Blindness**: Test with various color vision deficiencies
- **High Contrast**: Test with accessibility contrast settings

## Design System Maintenance

### Component Library

- **Figma**: Maintain design system in Figma
- **Code Components**: Reusable React Native components
- **Documentation**: Keep this guide updated with changes
- **Version Control**: Track design system changes

### Regular Audits

- **Performance Monitoring**: PostHog tracks Glass component performance
- **User Analytics**: Component usage tracked for optimization
- **Device Compatibility**: Glass effects tested across device types
- **Accessibility Compliance**: Regular accessibility audits of Glass components

---

## Summary

The Daydii UI/UX system is built on **React Native with Expo** and features **56 implemented Glass components** providing comprehensive design patterns for mobile wellness applications.

**Key Technologies:**

- React Native 0.79.5 with Expo 53.0.20
- SQLite with Drizzle ORM for offline-first data
- React Native Reanimated for glass animations
- PostHog for component usage analytics
- Custom SwipeNavigator for main navigation

**Design System Status:**

- ✅ **56 Glass Components** implemented and documented
- ✅ **Glass Utils** comprehensive utility system
- ✅ **Living Gradients** dynamic background system
- ✅ **Typography System** with shadow effects
- ✅ **Accessibility** WCAG compliant implementations
- ✅ **Performance** hardware-accelerated animations

**Architecture**: React Native + Expo + SQLite + Glass UI + PostHog Analytics  
**Last Updated**: August 2025  
**Status**: Production-ready with comprehensive Glass component library
